"""Apply reviewed changes to the pinned releases, never to the source archives."""
from pathlib import Path
from base64 import b64encode
import sys
import gzip

root = Path(sys.argv[1])
here = Path(__file__).parent


def snippet(name):
    return (here / name).read_text().rstrip()


class File:
    def __init__(self, name):
        self.path = root / name
        self.compressed = name.endswith('.bin')
        self.src = (gzip.decompress(self.path.read_bytes()).decode() if self.compressed
                    else self.path.read_text())

    def sub(self, old, new):
        if self.src.count(old) != 1:
            raise RuntimeError(f'Check {self.path} before updating {old[:60]!r}')
        self.src = self.src.replace(old, new)

    def between(self, start, end, new):
        a = self.src.index(start)
        self.sub(self.src[a:self.src.index(end, a)], new)

    def save(self):
        if self.compressed:
            self.path.write_bytes(gzip.compress(self.src.encode(), compresslevel=6, mtime=0))
        else:
            self.path.write_text(self.src)


scene = File('taohuayuan/wuling/scene.js')
wasm = b64encode((here / 'visibility.wasm').read_bytes()).decode()
scene.src += '\n' + snippet('visibility.js').replace('__WASM__', wasm) + '\n'
scene.sub('this.rows=Math.ceil', 'this.visibility=createVisibility(this);\n    this.rows=Math.ceil')
scene.sub('this.sampleTick=control.fast', 'this.visibility?.sample();\n      this.sampleTick=control.fast')
scene.sub('const draws=[];', '''const accel=!water&&this.visibility;
    if(accel)accel.cull(planes);
    const draws=[];''')
start = scene.src.index('        const id=ids[j]*12;')
end = scene.src.index('        if(!water){', start)
original = scene.src[start:end].replace('const id=', 'id=').replace('const X=', 'X=').replace('const Y=', 'Y=').replace('const Z=', 'Z=').replace('const radius=', 'radius=')
scene.between('      instance:for(let j=0;', '        if(!water){', '''      const begin=accel?o.listStart+1:0, end=accel?accel.visible[o.listStart]+1:ids.length;
      instance:for(let j=begin;j<end;j++){
        let id,X,Y,Z,radius;
        if(accel){
          const index=accel.visible[j], b=index*4, bounds=accel.bounds;
          id=accel.offsets[index];
          X=bounds[b];Y=bounds[b+1];Z=bounds[b+2];radius=bounds[b+3];
          if(mirror&&Z+radius<this.plane)continue;
        }else{
''' + original + '        }\n')
scene.save()

keys = File('keycap-courier-xr/src/render.js')
keys.src += '\n' + snippet('boxes.js') + '\n'
keys.sub('const pr=gl.createProgram(), vs=shader(gl.VERTEX_SHADER,V)',
         """const ext=gl.getExtension('ANGLE_instanced_arrays');
 const pr=gl.createProgram(), vs=shader(gl.VERTEX_SHADER,ext?instanceShader:V)""")
keys.sub(' const raw=new ArrayBuffer(batchLimits.boxes*24*16)',
         ''' if(ext)return {gl,clear,...instancedBoxes(gl,ext,pr,matrix,buf,index)};
 const raw=new ArrayBuffer(batchLimits.boxes*24*16)''')
keys.save()

rally = File('bonbon-rally/pico.js')
rally.between('  function writeInstance(', '  // Each instance', snippet('instances.js')+'\n\n')
rally.sub('      obj.count=0', '''      const primary=prepareSlots(obj,matrices,colors)
      const distant=split?prepareSlots(split.far,matrices,colors):null
      obj.count=0''')
rally.sub('writeInstance(obj,matrices,colors,id)', 'writeInstance(primary,id)')
rally.sub('let target=obj', 'let target=primary')
rally.sub('if(!near)target=split.far', 'if(!near)target=distant')
rally.sub('writeInstance(target,matrices,colors,id)', 'writeInstance(target,id)')
rally.save()

drive = File('sprite-stack-drive/xr-drive.mjs')
drive.sub('    gl.useProgram(colorProgram);gl.bindBuffer', '    gl.bindBuffer')
enable = '    gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(color);'
disable = '    gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(color);'
drive.sub(enable, '')
drive.sub(disable, '')
drive.sub('  function drawColor(slot,matrix) {', '''  function beginColor(){
    gl.useProgram(colorProgram);
''' + enable + '''
  }
  function endColor(){
''' + disable + '''
  }
  function drawColor(slot,matrix) {''')
drive.sub('volume,drawColor,stage:', 'volume,beginColor,endColor,drawColor,stage:')
drive.sub('renderer.drawColor(surface,transform);', 'renderer.beginColor();\n        renderer.drawColor(surface,transform);')
drive.sub('renderer.draw(renderer.menu,transform);', 'renderer.endColor();\n        renderer.draw(renderer.menu,transform);')
drive.save()

for path, layer in [('sprite-stack-drive/xr-drive.mjs','layer'), ('keycap-courier-xr/src/app.js','nextLayer')]:
    game = File(path)
    line = next(line for line in game.src.splitlines() if f'const {layer}=new XRWebGLLayer(' in line)
    game.sub(line, line + f'''
    try {{
      const level={layer}.fixedFoveation;
      if(typeof level==='number' && level<.65){layer}.fixedFoveation=.65;
    }} catch {{ /* Runtime controls peripheral shading. */ }}''')
    game.save()

# Patch the Object3D traversal only in the bundles loaded by these locked entries.
for path in [
    'hogwarts/scenery.bin',
    'hogwarts/engine/BL5ICTOK.js',
    'mossmere/assets/three-BT1xzvM9.js',
    'citadel-downhill/assets/xr-D-y9Hl1M.js',
    'stillwater-aquarium/assets/aquascape-Cy4-u17r.js',
]:
    engine = File(path)
    engine.sub('updateMatrix(){this.matrix.compose', '\n'+snippet('transforms.js')+
               '\nupdateMatrix(){this._picoLocal=null;this.matrix.compose')
    engine.sub('){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||',
               '){this._picoSyncLocal(),(this.matrixWorldNeedsUpdate||')
    if path.startswith('hogwarts/'):
        # Scene root has no parent. Revalidate branches after a hidden interval.
        visible = '''{
          const root=this;
          root._picoSyncLocal();
          const changed=root.matrixWorldNeedsUpdate;
          if(changed){root.matrixWorld.copy(root.matrix);root.matrixWorldNeedsUpdate=false}
          for(const child of root.children){
            if(child.visible){
              child.updateMatrixWorld(changed||child._picoHidden===true);
              child._picoHidden=false;
            }else child._picoHidden=true;
          }
        }'''
        if engine.compressed:
            engine.sub('w.updateWorldMatrix(!1,!1);for(let j of w.children)j.visible&&j.updateMatrixWorld(!0)', visible)
        else:
            engine.sub('s.updateWorldMatrix(false,false);\n  for(const child of s.children)if(child.visible)child.updateMatrixWorld(true);', visible)
    engine.save()

ticket = File('hogwarts/ride.js')
ticket.sub('(11425165/1e6)', f"({(root / 'hogwarts/scenery.bin').stat().st_size}/1e6)")
ticket.save()

mountains = File('open-shanshui/app.mjs')
mountains.sub('  cards.push({mesh,p,base});', '''  mesh.updateMatrix();
  mesh.matrixAutoUpdate=false;
  cards.push({mesh,p,base,order:cards.length});''')
mountains.sub('    c.mesh.position.y = c.base.y - (1 - e) * (c.p.height + 60);',
              '''    const y = c.base.y - (1 - e) * (c.p.height + 60);
    if(c.mesh.position.y!==y){
      c.mesh.position.y=y;
      c.mesh.updateMatrix();
    }''')
mountains.sub('function updateBudget(){', '''const ranked=cards.filter(c=>!c.p.colossus);
function updateBudget(){''')
mountains.between(' const ranked=cards.filter', '\n}\nfunction applyStage', ''' for(const c of ranked)c.score=Math.max(c.p.width,c.p.height)/Math.max(150,c.base.distanceTo(center));
 ranked.sort((a,b)=>b.score-a.score || a.order-b.order);
 for(let i=0;i<ranked.length;i++)ranked[i].rank=i;
 for(const c of cards){
  c.mesh.visible=!!c.p.colossus||c.rank<(lowCost?131:179);
  if(c.mesh.visible)c.mesh.geometry=volumes.get(c.p.painting,c.p.colossus||c.rank<(lowCost?20:35)?'near':'far');
 }''')
mountains.save()

# Reuse the shared edge of each opaque voxel face. Keep the authored diagonal and winding.
diorama = File('sprite-stack-drive/xr-diorama.mjs')
diorama.sub('function meshVolume(v) {', 'function meshVolume(v,indexed=false) {')
diorama.sub('for(const k of INDICES)', 'for(const k of (indexed?CORNERS:INDICES))')
diorama.sub('const INDICES=', 'const CORNERS=[0,1,2,3];\nconst INDICES=')
diorama.src += '''
export function faceIndices(faces){
  const out=new Uint16Array(faces*6);
  for(let f=0;f<faces;f++)for(let i=0;i<6;i++)out[f*6+i]=f*4+INDICES[i];
  return out;
}
'''
diorama.save()
drive = File('sprite-stack-drive/xr-drive.mjs')
drive.sub('makeScene,meshVolume,pinchStep', 'makeScene,meshVolume,faceIndices,pinchStep')
drive.sub('  function volume(data,previous) {', '''  const faces=gl.createBuffer();
  let capacity=0;
  function volume(data,previous) {''')
drive.sub('    const slot=uploadColor({buffer:previous?.buffer??gl.createBuffer()},meshVolume(data),gl.STATIC_DRAW);', '''    const points=meshVolume(data,true), count=points.length/24;
    const indexed=count<=16384;
    if(indexed&&count>capacity){
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faceIndices(count),gl.STATIC_DRAW);
      capacity=count;
    }
    if(previous?.source)meshes.delete(previous.source);
    const slot=uploadColor({source:data,buffer:previous?.buffer??gl.createBuffer(),indexed},indexed?points:meshVolume(data),gl.STATIC_DRAW);
    if(indexed)slot.count=count*6;''')
drive.sub('    gl.useProgram(colorProgram);', '    gl.useProgram(colorProgram);\n    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);')
drive.sub('    gl.drawArrays(gl.TRIANGLES,0,slot.count);', '''    if(slot.indexed)gl.drawElements(gl.TRIANGLES,slot.count,gl.UNSIGNED_SHORT,0);
    else gl.drawArrays(gl.TRIANGLES,0,slot.count);''')
drive.save()


tank = File('stillwater-aquarium/assets/aquascape-Cy4-u17r.js')
tank.between('function _M(s,t,{size:e,width:n,depth:i,waterY:r,time:o,dt:a})', 'function xM({size:', '\n'+snippet('water.js')+'\n')
# The half-metre grid fits easily within 1024 cells per axis. Cache fish speed once per grid rebuild.
tank.sub('const e=(n,i,r)=>`${n},${i},${r}`;', 'const e=(n,i,r)=>n*1048576+i*1024+r;')
tank.sub('for(const r of n)if(!(Math.hypot(r.v.x,r.v.z)<.025))', 'for(const r of n)if(!((r._flowSpeed=Math.hypot(r.v.x,r.v.z))<.025))')
tank.sub('const c=Math.hypot(a.v.x,a.v.z);if(c<.025)', 'const c=a._flowSpeed??Math.hypot(a.v.x,a.v.z);if(c<.025)')
tank.sub('const[n,i]=Tf(t);return e.x=s.q[0]', 'const n=t*t*(3-t)/2,i=4*t*t*(1-t);return e.x=s.q[0]')
tank.sub('const _=(g+1)/t.length,[m,p]=Tf(_),x=t[g]', 'const _=(g+1)/t.length,m=_*_*(3-_)/2,p=4*_*_*(1-_),x=t[g]')
tank.save()



town = File('mossmere/assets/index-DL61j2fg.js')
town.sub('return l.add(m),(b,g=!0,y=e,w=t)=>{p.projection.',
         '''// Release window-only multisampling and blur targets while the stereo layer is live.
s.xr.addEventListener("sessionstart",()=>{
  a.setSize(1,1);r.setSize(1,1);n.setSize(1,1)
});
return l.add(m),(b,g=!0,y=e,w=t)=>{p.projection.''')
town.save()

world = File('taohuayuan/wuling/world.js')
world.src += '\n'+snippet('canopy.js')+'\n'
world.sub('  for(const o of items){','  const canopy=navigator.xr&&packCanopy(gl,items,attribute);\n  for(const o of items){')
world.sub('  gl.bindVertexArray(null);\n}', '  gl.bindVertexArray(null);\n  return canopy;\n}')
world.sub('    initGeometry(gl,this.items);','    this.canopy=initGeometry(gl,this.items);')
world.sub('../fast.mjs?v=4','../fast.mjs?v=5')
world.sub('./scene.js?v=4','./scene.js?v=5')
world.save()
device = File('taohuayuan/wuling/device.js')
device.sub("g.shaderSource(shader,header+", """const preamble=text.includes('gl_DrawID')?header.replace('#version 300 es','#version 300 es\\n#extension GL_ANGLE_multi_draw : require'):header;
    g.shaderSource(shader,preamble+""")
device.sub('target(g,w,h,depthOnly,hdr){','target(g,w,h,depthOnly,hdr,levels=1){')
device.sub('g.TEXTURE_2D,1,internal,w,h','g.TEXTURE_2D,bind===g.COLOR_ATTACHMENT0?levels:1,internal,w,h')
device.sub('../fast.mjs?v=4','../fast.mjs?v=5')
device.sub('./world.js?v=4','./world.js?v=5')
device.save()
fast = File('taohuayuan/fast.mjs')
fast.sub('  const animator=faceAnimator(world)', snippet('sky.js')+'\n'+snippet('petals.js')+'\n  const animator=faceAnimator(world)')
fast.sub('  function collect(xr){', '  function collect(xr,cut){')
fast.sub('    const cut=lastTick!==world.tick&&world.raw.cuts.has(world.tick)\n','')
fast.sub('      setup(sky)\n      g.uniformMatrix4fv(sky.inv,false,world.vp.clone().invert().elements)', '''      setup(dome)
      bind(5,cloud.color,dome.cloudMap)
      g.uniformMatrix4fv(dome.projector,false,cloudVP.elements)
      g.uniformMatrix4fv(dome.inv,false,inverse.copy(world.vp).invert().elements)''')
fast.sub("paint.indexOf('void main()'))+`", "paint.indexOf('void main()'))+`\n    uniform sampler2D cutouts;")
fast.sub('''      if(leaf&&discardBloom(uv))discard;
      vec3 c=albedo;''','''      vec3 c=albedo;
      vec2 gx=dFdx(uv),gy=dFdy(uv);
      if(leaf&&uv.x>=1.&&uv.y>=1.){
        vec4 petal=textureGrad(cutouts,(uv-1.)/3.,gx*.24,gy*.24);
        if(petal.a<.5)discard;
        c*=mix(vec3(1.),petal.rgb*2.,.38);
      }''')
fast.sub('    if(p===river){', '    if(p===lit)bind(6,mask.color,p.cutouts)\n    if(p===river){')
fast.sub('    mirror.free()', '    mirror.free();cloud.free();mask.free();g.deleteProgram(dome.id)')
# Fade sub-pixel frequencies, retaining the nearby wake and authored wave shape.
fast.sub('      vec2 slope=.018*sin', '''      float footprint=max(length(dFdx(q)),length(dFdy(q)));
      vec2 slope=.018*(1.-smoothstep(.12,.38,footprint))*sin''')
fast.sub('        .013*sin(q.yx', '        .013*(1.-smoothstep(.045,.155,footprint))*sin(q.yx')
fast.sub('  const lit=program(g,vert,grade+paint.slice','  const litSource=grade+paint.slice')
fast.sub('  `)\n  const sky=program', '  `\n  const lit=program(g,vert,litSource)\n'+snippet('crowns.js')+'\n  const sky=program')
fast.sub('      groups=main.draws','      groups=main.draws\n      batchCanopy()')
fast.sub('    g.bindVertexArray(null)\n  }\n  const render=xr=>{', '''    if(p===lit&&tiles){
      setup(grove,pass)
      bind(6,mask.color,grove.cutouts)
      bind(7,metadata,grove.drawInfo)
      g.bindVertexArray(canopy.vao)
      canopy.ext.multiDrawElementsInstancedWEBGL(g.TRIANGLES,pass===2?mirrorSizes:sizes,0,
        g.UNSIGNED_INT,pass===2?mirrorOffsets:offsets,0,instances,0,tiles)
      world.batches-=tiles-1
    }
    g.bindVertexArray(null)
  }
  const render=xr=>{''')
fast.sub('    for(const {o,count,first,range} of list){', '''    for(const draw of list){
      if(draw.packed)continue
      const {o,count,first}=draw
      const range=pass===2?draw.reflection:draw.range''')
fast.sub('    animator.dispose()', '    animator.dispose()\n    if(grove){g.deleteProgram(grove.id);g.deleteTexture(metadata)}')
# Ordinary culls do not invalidate the projected reflection. Refresh both caches on cuts.
fast.sub('    collect(xr)', '''    let cut=world.tick<lastTick
    if(world.tick>lastTick){
      for(const k of world.raw.cuts)if(lastTick<k&&k<=world.tick){cut=true;break}
    }
    const skyDrawn=refreshSky(cut)
    collect(xr,cut)''')
fast.sub('      reflectionDirty=true','''      reflectionDirty=!water||cut||world.time<then||world.time-then>.45||
        front.dot(lastDirection)<.988||xr.turn!==xr.lastTurn||origin.distanceTo(world.eye)>.86''')
fast.sub('    if(water&&(reflectionDirty||Math.abs(world.time-lastReflection)>.13)){',
         '''    const age=Math.abs(world.time-lastReflection)
    if(water&&(reflectionDirty||age>.13&&(!skyDrawn||age>.19))){''')
fast.save()

# A narration seek must never drive the viewpoint. Preserve the window's
# preview button and use one clock through mode changes and tracking loss.
(root/'taohuayuan/story.mjs').write_text(snippet('story.mjs')+'\n')
main = File('taohuayuan/wuling/main.js')
main.src = "import {createStory} from '../story.mjs';\n" + main.src
main.between('async function soundAt(', 'const choices=', '''const story=createStory(audio,()=>{buttons();wake();last=0});
''')
main.between('async function play(){','function toggle()', '''function play(){
  if(!engine)return;
  if(preview||story.ended)seek(0);
  story.play();
}
''')
main.sub('audio.onseeked=()=>{dirty=true};','')
main.sub('audio.onplay=audio.onpause=audio.onended=()=>{buttons();wake();last=0};','')
main.sub('  audio.currentTime=clamp(Number(t)||0,0,247.999);', '  story.seek(t);')
main.sub('  const t=audio.currentTime;', '  const t=story.tick(now);')
main.sub('if(toc.open||prefs.open||e.altKey','if(tour?.active||e.repeat&&e.code==="Space"||toc.open||prefs.open||e.altKey')
main.sub("document.addEventListener('visibilitychange',()=>{last=0;dirty=true});", """document.addEventListener('visibilitychange',()=>{
  if(!tour?.active)document.hidden?story.suspend():story.resume();
  last=0;dirty=true;
});""")
main.sub('      audio, toggle, seek, sections:viewingSections,','      story, toggle, seek, sections:viewingSections,')
main.sub('onEnter(){cancelAnimationFrame(busy);fingers.clear()}', '''onEnter(){
        cancelAnimationFrame(busy);fingers.clear();
        story.resume();
        if(preview)play();
      }''')
main.sub('onExit(){reset();last=0;wake();draw(performance.now())}', '''onExit(){
        document.hidden?story.suspend():story.resume();
        reset();last=0;wake();draw(performance.now());
      }''')
main.between('    const [source]=await Promise.all([','    if(!switching){',"""    story.load('runtime/'+mixes[style]+'.m4a?v=13');
    const source=await loadWorld(document.body.dataset.folder,p=>progress(p*.83),style);
""")
main.sub('window.inspector={engine,seek,style,', 'window.inspector={engine,seek,story,play,toggle,style,')
for field in ['currentTime','paused','ended','pause()']:
    main.src = main.src.replace('audio.'+field,'story.'+field)
main.sub('../stereo.mjs?v=4','../stereo.mjs?v=5')
main.sub('./device.js?v=4','./device.js?v=5')
main.save()

index = File('taohuayuan/wuling/index.html')
index.sub('main.js?v=4','main.js?v=5')
index.save()

stereo = File('taohuayuan/stereo.mjs')
stereo.src = "import {controllerShortcuts} from './story.mjs'\n" + stereo.src
stereo.sub('audio=ui.audio','story=ui.story')
stereo.sub('let pinch=false, stepHeld=false, lastInk=-1','let lastInk=-1\n  const shortcuts=controllerShortcuts(ui.toggle,skip)')
stereo.sub('time<=audio.currentTime+.02','time<=story.currentTime+.02')
stereo.sub("hint:'右捏播放或暂停 · 左捏下一段|Pinch R to play · L for next'", "hint:'对准按钮捏合或停留 1 秒 · 移开收起|Aim and pinch or hold for 1 s'")
stereo.sub('pinch=stepHeld=false','shortcuts()')
stereo.between('    input(v){', '\n  })', '''    input:shortcuts,
    release(){shortcuts()},
    interrupt(){story.suspend()}''')
stereo.sub('    const t=audio.currentTime','    story.resume()\n    const t=story.tick(now)')
stereo.sub('menu:vr.menu,source:vr.source,time:t,','menu:vr.menu,source:vr.source,time:t,playing:!story.paused,')
stereo.sub('./pico.mjs?v=4','./pico.mjs?v=5')
stereo.sub("['light','auto'].includes(ui.level())", "['light','auto','high'].includes(ui.level())")
stereo.sub("ui.level()==='light' ? .43 : .49", "{light:.49,auto:.61,high:.76}[ui.level()]")
stereo.sub("ui.level()==='light' ? .21 : .28", "{light:.21,auto:.28,high:.4}[ui.level()]")
stereo.sub('  inkSurface.width=896;inkSurface.height=504', '''  function sizeInk(){
    const width=ui.level()==='light'?896:1344
    if(inkSurface.width!==width){inkSurface.width=width;inkSurface.height=width*9/16}
  }''')
stereo.sub('    enter(){ui.onEnter();','    enter(){sizeInk();ui.onEnter();')
stereo.sub('    anchor:stereo.anchor,', '''    playLabel:()=>story.ended?'重播|Replay':story.paused?'播放|Play':'暂停|Pause',
    anchor:stereo.anchor,''')
stereo.sub('source:vr.source,time:t,', 'source:vr.source,hz:renderer.xr.getSession()?.frameRate,time:t,')
stereo.save()

scene = File('taohuayuan/wuling/scene.js')
scene.sub('(important||kind===10)&&d<6.5?1:2)', '''(important||kind===10)&&d<6.5?1:
          this.detail>=.4&&kind===1&&d<9&&projected>55&&o.ranges[1]!==o.ranges[2]?1:2)''')
scene.save()

pico = File('taohuayuan/pico.mjs')
pico.sub('  function interrupt() {','  function interrupt() {\n    if(state.active)opts.interrupt?.()')
pico.sub('    opts.input?.(state)', '    state.controlsFree=free\n    opts.input?.(state)')
pico.sub('focus(!pointer&&h>=0?state.source+h:null,now,confirm)', 'focus(!pointer&&h>=0?h:null,now,confirm)')
pico.sub("      const dual=sources.some(s=>isController(s)&&s.handedness==='left')\n",'')
pico.sub("if(s.handedness==='right'&&dual)spin=x","if(s.handedness==='right')spin=x")
pico.sub('    click = true','    click = !!transient')
pico.sub('    const key=hit+state.source','    const label=tr(opts.playLabel())\n    const key=hit+state.source+label')
pico.sub('      text(b.text,b.x','      text(i===1?label:b.text,b.x')
pico.sub('      await renderer.xr.setSession(session)', '''      if(session.updateTargetFrameRate&&session.supportedFrameRates?.includes(90)&&session.frameRate!==90){
        session.updateTargetFrameRate(90).catch(()=>{})
      }
      await renderer.xr.setSession(session)''')
pico.save()

guide = File('taohuayuan/全空间版.md')
guide.sub('双手柄时右摇杆横拨转向','右摇杆横拨转向')
guide.sub('空手时，右手捏合播放或暂停，左手捏合跳到下一段。','空手时，请打开控制面再播放、暂停或选段。控制面外捏合不会改变进度。')
guide.sub('初始画面静止，开启朗读后会跟随原作移动和切镜。','首次从桃林预览进入全空间时自动从片头播放。已选段、已播放或手动暂停时保留当前进度和状态。')
guide.sub('「写实」的自动、流畅档采用移动端渲染。','「写实」的自动、流畅、高清档采用移动端渲染。高清档提高双眼分辨率和近处枝叶精度。')
guide.sub('水墨、听雨和高画质档','水墨、听雨和精细档')
guide.save()

# The realistic, ink and rain editions share the same scene geometry.
scene = File('taohuayuan/wuling/scene.js')
scene.src+='\n'+snippet('courtyard.js')+'\n'
scene.sub('    this.detail=1;', """    this.art=data.style==='ink'||data.style==='rain';
    this.detail=1;""")
scene.sub('    this.capacity=this.items.reduce','    if(data.extend)encloseCourtyards(this);\n    this.capacity=this.items.reduce')
scene.sub('      if((o.kind===2)!==water)continue;', '''      if((o.kind===2)!==water||o.extension&&!this.immersive)continue;''')
scene.sub('        if(!water){\n          if(interior', '''        if(!water){
          if(this.immersive){
            if(!interior&&X<-90&&Y>85&&Y<148&&radius<25)continue;
            if(interior&&Math.abs(X-eye.x)>18&&X<-80)continue;
            if(!interior&&id>=this.raw.rest.length)continue;
          }else if(id>=this.raw.rest.length)continue;
          if(interior''')
scene.sub('    const eco=this.detail<.74;', '''    const scenic=this.stream&&this.immersive;
    const eco=this.detail<.74;''')
scene.sub('        const px=screen*radius/Math.max(.014,d);',snippet('scenic.js'))
scene.sub('        if(o.kind===4&&radius<1.5', '        if(!scenic&&o.kind===4&&radius<1.5')
scene.sub('        if(eco&&kind===4','        if(!scenic&&eco&&kind===4')
scene.sub('    const eco=this.detail<.74;', '''    const vp=this.vp.elements;
    const eco=this.detail<.74;''')
scene.sub('        const lod=this.stream?',snippet('detail.js')+'this.stream?')
scene.sub('        const range=this.stream&&o.mobileRange||o.ranges[lod];','''        const room=this.immersive&&interior&&kind===16;
        let range=o.ranges[lod];
        if(shadow&&this.sunRegion!=null)range=o.ranges[this.art&&kind===1?1:2];
        else if(room)range=o.ranges[0];
        else if(scenic&&o.fieldRange&&lod===2)range=o.fieldRange;
        else if(scenic&&this.art&&o.fieldRange&&lod===1)range=o.ranges[2];
        else if(this.stream&&o.mobileRange)range=o.mobileRange;''')
scene.save()
world = File('taohuayuan/wuling/world.js')
world.src+='\n'+snippet('grass.js')+'\n'
world.sub('    this.canopy=initGeometry(gl,this.items);','    if(navigator.xr)for(const o of this.items)fieldBlades(o);\n    this.canopy=initGeometry(gl,this.items);')
world.sub('    super(data);',"    super({...data,extend:!!navigator.xr});")
world.sub('scene.js?v=5','scene.js?v=6')
world.sub('fast.mjs?v=5','fast.mjs?v=6')
world.save()
device = File('taohuayuan/wuling/device.js')
device.sub('    const cssW=canvas.clientWidth', '''    world.immersive=!!xr;
    if(xr&&art&&control.detail<1.51){
      control={...control,fast:true};
      if(world.detail!==control.detail)world.rebuild=true;
    }
    // Small courtyard sets fit the full lighting path. Their furniture and
    // architectural trim are parts of one mesh, lost at coarser levels.
    if(xr&&control.fast&&control.detail>.21&&!art&&world.raw.cam[Math.min(5951,Math.floor(seconds*24))*32]<-80){
      control={...control,fast:false,detail:1};
    }
    const cssW=canvas.clientWidth''')
device.sub('world.js?v=5','world.js?v=6')
device.sub('fast.mjs?v=5','fast.mjs?v=6')
device.save()

controller = File('taohuayuan/controller.mjs')
controller.sub("!s.hand && (s.gamepad || s.gripSpace)", "!s.hand")
controller.sub('sources,select=null)', 'sources,select=null,clickRay=null,aiming=false)')
controller.sub('const ray=frame.getPose(s.targetRaySpace,ref)?.transform',
               'const ray=(s===select&&clickRay)||frame.getPose(s.targetRaySpace,ref)?.transform')
controller.sub('const held=now-t.last<2800','const held=now-t.last<2800||(aiming&&owner===s)')
controller.sub('d>.035||angle<.996','d>.018||angle<.9985')
controller.sub("buttons[0]?.pressed?4:pressed?3:moved?2:1",
               "buttons[0]?.pressed?4:aiming&&s===owner?3:pressed||moved?2:1")
controller.save()

pico = File('taohuayuan/pico.mjs')
pico.sub("controller.mjs?v=3","controller.mjs?v=4")
pico.sub('  let controllerSelect=null', '''  let controllerSelect=null,clickRay=null,aiming=false
  const starts=new WeakSet()''')
pico.sub("session.addEventListener('selectstart', select)", """session.addEventListener('selectstart', select)
      session.addEventListener('select', select)""")
pico.sub("session.removeEventListener('selectstart',select)", """session.removeEventListener('selectstart',select)
    session.removeEventListener('select',select)""")
pico.sub('    controllers.reset()', '''    controllers.reset()
    clickRay=null;aiming=false''')
pico.sub('    if(isController(src)){controllerSelect=src;return}', '''    if(isController(src)){
      // A complete click can fit between two display frames. Keep the ray
      // from the event, and consume the select paired with a selectstart.
      if(e.type==='selectstart')starts.add(src)
      else if(starts.delete(src))return
      controllerSelect=src
      clickRay=e.frame.getPose(src.targetRaySpace,reference)?.transform
      return
    }
    if(e.type==='select')return''')
pico.sub('sources,controllerSelect)', 'sources,controllerSelect,clickRay,state.menu&&aiming)')
pico.sub('    controllerSelect=null\n    if(changed)', '    controllerSelect=null;clickRay=null\n    if(changed)')
pico.sub('trigger=selected||!!pointer.buttons[0]?.pressed', 'trigger=selected||!!pointer.buttons[0]?.pressed||pointer.buttons[0]?.value>.65')
pico.sub('  const cursor = label', '''  const beam=mesh(new T.CylinderGeometry(.0012,.0023,1,8),0xffdec0,7)
  beam.material.opacity=.82
  beam.visible=false
  const axis=vector().set(0,1,0),along=vector()
  const cursor = label''')
pico.sub('    current=hovering?h:-1', '''    current=hovering?h:-1
    aiming=!!pointer&&hovering
    state.hover=current''')
pico.sub('    center.m.visible=state.menu', '''    beam.visible=!!pointer
    center.m.visible=state.menu&&!pointer''')
pico.sub('      cursor.m.position.set(0,0,-dist+.05).applyQuaternion(pose.orientation).add(pose.position)', '''      const length=Math.max(.01,dist-.012)
      along.set(0,0,-1).applyQuaternion(pose.orientation)
      cursor.m.position.copy(pose.position).addScaledVector(along,length)
      if(pointer){
        beam.position.copy(pose.position).addScaledVector(along,length*.5)
        beam.quaternion.setFromUnitVectors(axis,along)
        beam.scale.y=length
        beam.material.color.setHex(current>=0?0x92ffce:0xffdec0)
      }''')
pico.save()
stereo = File('taohuayuan/stereo.mjs')
stereo.sub('pico.mjs?v=5','pico.mjs?v=6')
stereo.sub('menu:vr.menu,source:vr.source','menu:vr.menu,hover:vr.hover,source:vr.source')
stereo.sub("侧键播放或暂停 · 扳机确认 · 左摇杆选段","射线指向按钮 · 扳机确认 · 左摇杆选段")
stereo.save()
main=File('taohuayuan/wuling/main.js')
main.sub('stereo.mjs?v=5','stereo.mjs?v=6')
main.sub('device.js?v=5','device.js?v=6')
main.save()
index=File('taohuayuan/wuling/index.html')
index.sub('main.js?v=5','main.js?v=6')
index.save()

# Cache depth for stationary trees and architecture, shared by the two eyes.
scene=File('taohuayuan/wuling/scene.js')
scene.sub('      this.tracks.animate(this.tick,this.m);', '''      // The full path writes wind transforms. Begin the next mobile segment
      // from rest so that seeking to a shot gives the same visible set.
      if(this.immersive&&control.fast&&this.sampleTick===null)this.m.set(this.raw.rest);
      this.tracks.animate(this.tick,this.m);''')
scene.sub('    const span=Math.max(2.2,Math.min(85,length*1.388+1.54));', '''    const grove=control.fast&&this.immersive;
    const room=grove&&pos.x< -80;
    const span=room?20:grove?55:Math.max(2.2,Math.min(85,length*1.388+1.54));
    const center=room?vec(pos.x< -135?-151:-114,118,2):grove?vec(0,pos.y< -37?-66:pos.y<54?1:110,3):aim;
    this.sunRegion=grove?(room?center.x:center.y)+(this.sun.y<0?1000:0):null;''')
scene.sub('const sunPos=aim.clone()', 'const sunPos=center.clone()')
scene.sub('lookAt(sunPos,aim,UP)','lookAt(sunPos,center,UP)')
scene.sub('      if(shadow&&(kind===3', '''      if(shadow&&this.sunRegion!=null&&(o.morph||!(kind===1||kind===7||kind===16)))continue;
      if(shadow&&(kind===3''')
scene.save()
device=File('taohuayuan/wuling/device.js')
device.sub('  let mobile;', '  let mobile,region=null;')
device.sub('      mobile??=mobileRenderer', '''      if(world.sunRegion!=null&&region!==world.sunRegion){
        set(shade);use(sun,1);world.draw(sun,1);
        region=world.sunRegion;xr.shadowTime=-1;world.rebuild=true;
        world.faces=world.batches=0;
      }
      mobile??=mobileRenderer''')
device.sub('    // Head motion does not change', '    region=null;\n    // Head motion does not change')
device.save()
fast=File('taohuayuan/fast.mjs')
fast.sub('c*=mix(vec3(1.),petal.rgb*2.,.38);','c*=mix(vec3(1.),petal.rgb*2.,.93);')
fast.sub('      if(k==4)c*=.72;', '')
fast.sub('    let cut=world.tick<lastTick', '''    let cut=world.rebuild||world.tick<lastTick
    world.rebuild=false''')
fast.sub('    if(water&&(reflectionDirty||age>.13', '    if(water?.length&&(reflectionDirty||age>.13')
fast.sub('      if(P.y>38.',snippet('lighting.glsl')+'\n      if(P.y>38.')
fast.sub('air,1.-exp(-.007*max(0.,distanceToEye-9.))','air,1.-exp(-.0048*max(0.,distanceToEye-9.))')
fast.save()
pico=File('taohuayuan/pico.mjs')
pico.sub('    if(now-last>550 || last>now) { clearInput();opts.release?.() }','''    if(now-last>550 || last>now) {
      // A slow frame must not turn a held trigger into another press.
      const held=previous,heldMenu=menuKey
      clearInput();opts.release?.()
      previous=held;menuKey=heldMenu
    }''')
pico.sub('const confirm=(edge||click)&&(!blocked||changed&&!!pointer)', 'const confirm=(edge||click)&&(!blocked||selected||changed&&!!pointer)')
pico.save()
guide=File('taohuayuan/全空间版.md')
guide.sub('指向按钮按扳机确认。','将手柄射线移到按钮上，射线变绿后按扳机确认。对准面板时保持手柄控制，不会因停留而触发按钮。')
guide.sub('或放下后静止且无输入约 2.8 秒','或指向面板外且静止无输入约 2.8 秒')
guide.sub('水墨、听雨和精细档保留完整渲染流程，','水墨和听雨默认双眼独立成像，转头时按最新姿态更新视野。精细档保留完整渲染流程，')
guide.save()

# The two simpler hulls omit the floorboards.
# Reuse the intact index range for the boat alone, including its reflection.
scene = File('taohuayuan/wuling/scene.js')
scene.sub('    this.items=readMeshes(data.geometry,this.raw.byMesh);', '''    this.items=readMeshes(data.geometry,this.raw.byMesh);
    const hull=this.items.find(o=>o.id===718);
    if(hull?.kind===7&&hull.n===42488)hull.ranges.fill(hull.ranges[0]);''')
scene.save()
for file, old, new in [
    ('world.js','scene.js?v=6','scene.js?v=8'),
    ('world.js','fast.mjs?v=6','fast.mjs?v=8'),
    ('device.js','fast.mjs?v=6','fast.mjs?v=8'),
    ('native.js',"from './scene.js'","from './scene.js?v=8'"),
    ('device.js','world.js?v=6','world.js?v=8'),
    ('main.js','device.js?v=6','device.js?v=8'),
    ('main.js',"from './native.js'","from './native.js?v=8'"),
    ('index.html','main.js?v=6','main.js?v=8'),
]:
    source = File('taohuayuan/wuling/'+file)
    source.sub(old,new)
    source.save()

# Ink's WASM brush changes the lens as well as the wind. Apply it on every
# interpolated camera sample, even between two successive animation poses.
scene=File('taohuayuan/wuling/scene.js')
scene.sub('if(!control.fast||this.sampleTick!==f)', 'if(!control.fast||this.sampleTick!==f||this.conduct&&this.brushTime!==seconds)')
scene.sub('vegetation(this.raw,this.m,this.time,control.fast)', 'vegetation(this.raw,this.m,this.time,control.fast&&!this.weatherAt)')
scene.sub('      if(this.conduct)this.conduct(v,this.time);', """      if(this.conduct){
        this.conduct(v,this.time);
        this.brushTime=seconds;
        this.brushLens=v;
      }""")
scene.sub('    if(this.weatherAt)this.weatherAt', '''    else if(this.conduct)v.set(this.brushLens);
    if(this.weatherAt)this.weatherAt''')
scene.sub("from './brush.js'", "from './brush.js?v=8'")
scene.save()
brush=File('taohuayuan/wuling/brush.js')
# The courtyard extension replaces scene.m after opening the brush. Only
# original pose IDs exist in the WASM heap. Leave the extra trees untouched.
brush.sub('    matrices.set(m);','    matrices.set(scene.m.subarray(0,matrices.length));')
brush.sub('    m.set(matrices);','    scene.m.set(matrices);')
brush.save()

device=File('taohuayuan/wuling/device.js')
device.sub("const sharp=['ink','rain'].includes(canvas.dataset.style)?", """const art=['ink','rain'].includes(canvas.dataset.style);
  const sharp=art?""")
device.sub('if(!control.fast&&(!base','if((!control.fast||art)&&(!base')
# Allocate the film mirror only when a full-quality shot needs it.
device.sub('wet.free();mirror.free()', 'wet.free();mirror?.free();mirror=null')
device.sub('      mirror=target(g,Math.ceil(w*.51),Math.ceil(h*.51),false,hdr);', '')
device.sub('    if(overWater)drawBackground(mirror,2);', """    if(overWater){
      mirror??=target(g,Math.ceil(w*.51),Math.ceil(h*.51),false,hdr);
      drawBackground(mirror,2);
    }""")
device.sub('paint,bind,use,target);','paint,bind,use,target,art?artPasses():null);')
# Split the original eye pass at its framebuffer boundaries, keeping depth
# copies, water bindings and the final grading common to both renderers.
device.sub('      set(wet);','''      copyPlate();
      use(river,0);
      bind(4,mirror.color,river.reflection);
      bindWater(river);
      g.uniform4fv(river.boat,v,28,4);
      world.draw(river,0,true);
    }
    resolveEye(xr,viewport,overWater,xr&&sharp?sharp:cinema);
  }
  function copyPlate(){
      set(wet);''')
device.between('      use(river,0);\n      bind(4,mirror.color,river.reflection);bind(5,base.color',
               '    if(xr){\n      g.bindFramebuffer', '''  }
  function bindWater(p){
    bind(5,base.color,p.baseMap);bind(6,base.depth,p.underneath);
    g.uniform4fv(p.taps,world.waves);
  }
  function resolveEye(xr,viewport,overWater,grade){
    const {v}=world;
''')
device.sub('    const grade=xr&&sharp?sharp:cinema;\n','')
device.sub("  progress(1,'done');",snippet('art.js')+"\n  progress(1,'done');")
device.save()

fast=File('taohuayuan/fast.mjs')
fast.sub('paint,bind,use,target){','paint,bind,use,target,art){')
fast.sub('vec3 grade(vec3 c){', 'vec3 grade(vec3 c){\n      if(INK||RAIN)return c;')
fast.sub('const litSource=grade+', 'const litSource=art?art.pigment:grade+')
fast.sub('const river=program(g,vert,grade+', 'const river=program(g,vert,art?art.surface:grade+')
fast.sub('target(g,896,832,false,false)', 'target(g,896,832,false,!!art?.hdr)')
fast.sub('target(g,416,384,false,false)', 'target(g,art?576:416,art?528:384,false,!!art?.hdr)')
fast.sub('      bind(4,mirror.color,p.reflection)', '''      bind(4,mirror.color,p.reflection)
      art?.bindWater(p)''')
fast.sub('      g.viewport(v.x,v.y,v.z,v.w)', '''      if(art)art.begin()
      else g.viewport(v.x,v.y,v.z,v.w)''')
fast.sub('      if(water)draw(river,water)', '      if(!art&&water)draw(river,water)')
fast.sub('''      g.drawArrays(g.TRIANGLES,0,3)
    }
  }
  render.dispose=()=>{''','''      g.drawArrays(g.TRIANGLES,0,3)
      if(art){
        const wet=!!water?.length
        if(wet){art.copyPlate();draw(river,water)}
        art.finish(xr,v,wet)
        g.enable(g.DEPTH_TEST)
        world.batches+=wet?2:1
      }
    }
  }
  render.dispose=()=>{
    art?.dispose()''')
fast.save()

# The XR swapchain still receives both current eye poses every callback.
device=File('taohuayuan/wuling/device.js')
device.src="import {Matrix4,Vector3} from '../vendor/three.module.js';\n"+device.src
device.sub('function target(g,w,h,depthOnly,hdr,levels=1)', 'function target(g,w,h,depthOnly,hdr,levels=1,colorOnly=false)')
device.sub('const depth=add(g.DEPTH_COMPONENT24', 'const depth=colorOnly?null:add(g.DEPTH_COMPONENT24')
device.sub('  function frame(seconds,control,widthLimit=1600,xr=null){',snippet('pose.js')+'\n  function renderFrame(seconds,control,widthLimit=1600,xr=null){')
device.sub('releaseXR(){mobile?.dispose();', 'releaseXR(){film?.dispose();film=null;mobile?.dispose();')
device.save()
stereo=File('taohuayuan/stereo.mjs')
stereo.sub('    stereo.turn=vr.turn', '''    stereo.turn=vr.turn
    stereo.timestamp=now
    stereo.hz=renderer.xr.getSession()?.frameRate''')
stereo.save()
fast=File('taohuayuan/fast.mjs')
fast.sub('a[i]*=.76;a[i+1]*=.82','a[i]*=art ? .88 : .76;a[i+1]*=art ? .91 : .82')
fast.sub('origin.distanceTo(world.eye)>.86||front.dot(lastDirection)<.988||', '''origin.distanceTo(world.eye)>.86||front.dot(lastDirection)<(art ? .997 : .988)||''')
fast.sub('front.dot(lastDirection)<.988||xr.turn!==xr.lastTurn', '(!art&&front.dot(lastDirection)<.988)||xr.turn!==xr.lastTurn')
fast.sub('world.faces+=faces;world.batches+=groups.length+1','world.faces+=reflectedFaces;world.batches+=groups.length+1')
fast.sub('  let lastReflection=-Infinity','  const reflectedDir=world.eye.clone()\n  let lastReflection=-Infinity')
fast.sub('    if(water?.length&&(reflectionDirty||age>.13&&(!skyDrawn||age>.19))){', '''    const facing=reflectedDir.dot(front)
    const refresh=art
      ? facing<.961||(!skyDrawn&&(facing<.987||age>.17))||age>.24
      : age>.13&&(!skyDrawn||age>.19)
    if(water?.length&&(reflectionDirty||refresh)){
      reflectedDir.copy(front)''')
fast.save()

# Repair pavilion/architecture/table-food LODs, smooth close-up organic normals,
# and eliminate redundant per-frame allocations, idle pose recomputation, and
# occluded sky/shadow work without degrading visual quality.
tracks=File('taohuayuan/wuling/tracks.js')
tracks.sub('  const a = lookup ? lookup[i] : i\n  const b = t ? (lookup ? lookup[i + 1] : i + 1) : a',
           '''  const a = lookup ? lookup[i] : i
  const b = t ? (lookup ? lookup[i + 1] : i + 1) : a
  if (!track._live && a === b && track._dst === dst && track._key === a) return
  track._dst = dst
  track._key = a === b ? a : -1''')
tracks.sub('''  if (rank) {
    for (let row = 0, v = 0, k = 0; row < order.length; ++row) {
      const offset = 3 * order[row]
      for (let axis = 0; axis < 3; ++axis, ++v) {
        let p = origin[v]
        for (let j = 0; j < rank; ++j) p += points[k++] * weights[j]
        dst[offset + axis] = p
        normal[offset + axis] = f0 * normals[start + v] + f1 * normals[end + v]
      }
    }
    return
  }''', '''  if (rank) {
    if (!t) {
      const inv = 1 / 127
      for (let row = 0, v = 0, k = 0; row < order.length; ++row) {
        const offset = 3 * order[row]
        for (let axis = 0; axis < 3; ++axis, ++v) {
          let p = origin[v]
          for (let j = 0; j < rank; ++j) p += points[k++] * weights[j]
          dst[offset + axis] = p
          normal[offset + axis] = inv * normals[start + v]
        }
      }
      return
    }
    for (let row = 0, v = 0, k = 0; row < order.length; ++row) {
      const offset = 3 * order[row]
      for (let axis = 0; axis < 3; ++axis, ++v) {
        let p = origin[v]
        for (let j = 0; j < rank; ++j) p += points[k++] * weights[j]
        dst[offset + axis] = p
        normal[offset + axis] = f0 * normals[start + v] + f1 * normals[end + v]
      }
    }
    return
  }
  if (!t) {
    const x = origin[0], y = origin[1], z = origin[2]
    const sx = scale[0], sy = scale[1], sz = scale[2], inv = 1 / 127
    for (let row = 0, u = start; row < order.length; ++row, u += 3) {
      const offset = 3 * order[row]
      dst[offset] = x + sx * points[u]
      dst[offset + 1] = y + sy * points[u + 1]
      dst[offset + 2] = z + sz * points[u + 2]
      normal[offset] = inv * normals[u]
      normal[offset + 1] = inv * normals[u + 1]
      normal[offset + 2] = inv * normals[u + 2]
    }
    return
  }''')
tracks.sub('  return { animate, deform, shapes, morphIds: new Set(shapes.keys()) }', '''  const animated = new Set()
  for (const group of groups) for (const id of group.ids) animated.add(id)
  for (const pose of poses) animated.add(pose.offset / 12)
  for (let k = 0; k < copies.length; k += 2) animated.add(copies[k] / 12)
  function reset() {
    for (const pose of poses) pose._key = -1
  }
  function keepLive(instSet) {
    for (const pose of poses) if (instSet.has(pose.offset / 12)) pose._live = true
  }
  return { animate, deform, shapes, animated, reset, keepLive, morphIds: new Set(shapes.keys()) }''')
tracks.save()

scene=File('taohuayuan/wuling/scene.js')
scene.src+='\n'+snippet('models.js')+'\n'
scene.sub('    if(data.style!==\'ink\')restorePalette(this.items,data.geometry);',
          '''    if(data.style!=='ink')restorePalette(this.items,data.geometry);
    refineModels(this);''')
scene.sub('this.visibility?.sample();', 'this.visibility?.sample(!control.fast||!!this.conduct||!!this.weatherAt);')
scene.sub('if(this.immersive&&control.fast&&this.sampleTick===null)this.m.set(this.raw.rest);',
          'if(this.immersive&&control.fast&&this.sampleTick===null){this.m.set(this.raw.rest);this.tracks.reset?.();}')
scene.sub('      this.tracks.animate(this.tick,this.m);',
          '      this.tracks.animate(this.tick,this.m);\n      syncFarmingHands(this);')
scene.sub('if(!water&&kind!==3&&kind!==19&&kind!==9&&d-radius>58)continue;',
          'if(!water&&kind!==3&&kind!==19&&kind!==9&&d-radius>(scenic&&o.landmark?68:58))continue;')
scene.sub('if((kind===1||kind===7)&&d-radius>38)continue;',
          'if((kind===1||kind===7)&&!(scenic&&o.landmark)&&d-radius>38)continue;')
scene.sub('if(kind===5&&radius<.16&&d>10)continue;',
          'if(kind===5&&radius<.16&&d>(scenic?14:10))continue;')
# Pre-allocate scratch math objects to avoid per-frame GC spikes.
scene.sub('    this.shadowSize=2048;', '''    this.shadowSize=2048;
    this._v=new Float32Array(32);this._frustum=new Frustum();
    this._fwd=vec();this._pos=vec();this._aim=vec();this._dir=vec();
    this._right=vec();this._up=vec();this._sunPos=vec();
    this._sun=vec();this._mirEye=vec();
    this._P=new Matrix4();this._R=new Matrix4();this._S=new Matrix4();
    this._M=new Matrix4();this._mirScale=new Matrix4();this._light=new Matrix4();''')
scene.sub('    const v=cam.slice(a,a+32);', '''    const v=this._v;
    v.set(cam.subarray(a,a+32));''')
scene.sub('''    const forward=vec().fromArray(v,4).normalize();
    const pos=vec().fromArray(v);
    const aim=pos.clone().addScaledVector(forward,v[7]);
    const dir=pos.clone().sub(aim);''', '''    const forward=this._fwd.fromArray(v,4).normalize();
    const pos=this._pos.fromArray(v);
    const aim=this._aim.copy(pos).addScaledVector(forward,v[7]);
    const dir=this._dir.copy(pos).sub(aim);''')
scene.sub('    const right=vec().crossVectors(UP,dir).normalize(),up=vec().crossVectors(dir,right);',
          '    const right=this._right.crossVectors(UP,dir).normalize(),up=this._up.crossVectors(dir,right);')
scene.sub('    this.sun=vec().fromArray(v,16).normalize();',
          '    this.sun=this._sun.fromArray(v,16).normalize();')
scene.sub('''    const P=new Matrix4().makePerspective(-halfWidth,halfWidth,halfHeight,-halfHeight,near,far);
    const R=new Matrix4().makeBasis(right,up,dir).setPosition(pos).invert();
    this.vp=P.multiply(R);''', '''    const P=this._P.makePerspective(-halfWidth,halfWidth,halfHeight,-halfHeight,near,far);
    const R=this._R.makeBasis(right,up,dir).setPosition(pos).invert();
    this.vp=P.multiply(R);''')
scene.sub('''    this.mirror=this.vp.clone().multiply(new Matrix4().makeScale(1,1,-1).setPosition(0,0,2*this.plane));
    this.mirrorEye=pos.clone();this.mirrorEye.z=2*this.plane-pos.z;''', '''    this.mirror=this._M.copy(this.vp).multiply(this._mirScale.makeScale(1,1,-1).setPosition(0,0,2*this.plane));
    this.mirrorEye=this._mirEye.copy(pos);this.mirrorEye.z=2*this.plane-pos.z;''')
scene.sub('    const sunPos=center.clone().addScaledVector(this.sun,142);',
          '    const sunPos=this._sunPos.copy(center).addScaledVector(this.sun,142);')
scene.sub('    const S=new Matrix4().lookAt(sunPos,center,UP).setPosition(sunPos).invert();',
          '    const S=this._S.lookAt(sunPos,center,UP).setPosition(sunPos).invert();')
scene.sub('    this.light=new Matrix4().makeOrthographic(-span,span,span,-span,1,390).multiply(S);',
          '    this.light=this._light.makeOrthographic(-span,span,span,-span,1,390).multiply(S);')
scene.sub('    const planes=new Frustum().setFromProjectionMatrix(matrix).planes;',
          '    const planes=this._frustum.setFromProjectionMatrix(matrix).planes;')
scene.save()

fast=File('taohuayuan/fast.mjs')
fast.sub('const close=world.focus<5&&b.range!==o.ranges[2]\n          const interval=close?1:o.kind===5?12:4',
         'const close=world.focus<7.5&&b.range!==o.ranges[2]\n          const interval=close?1:4')
fast.sub('if(k==25||k==23)c+=', 'if(k==13)c+=vec3(.16,.09,.035)*pow(sat(dot(n,normalize(vec3(.35,-.52,.78)-d))),28.);\n      if(k==25||k==23)c+=')
fast.sub('reflectedVP.clone().invert().elements', 'inverse.copy(reflectedVP).invert().elements')
fast.save()

device=File('taohuayuan/wuling/device.js')
device.sub('  let mobile,region=null;', '  let mobile,region=null,deskShadowTime=-1,deskShadowDetail=-1,deskShadowSpan=-1;\n  const invVP=new Matrix4(),deskShadowAim=new Vector3();')
device.sub('g.uniform3fv(p.eye,(pass===2?world.mirrorEye:world.eye).toArray());',
           'const eyePos=pass===2?world.mirrorEye:world.eye;g.uniform3f(p.eye,eyePos.x,eyePos.y,eyePos.z);')
device.sub('''  function drawBackground(t,pass){
    set(t);
    use(dome,pass);
    g.uniformMatrix4fv(dome.inv,false,(pass===2?world.mirror:world.vp).clone().invert().elements);
    g.disable(g.DEPTH_TEST);g.drawArrays(g.TRIANGLES,0,3);
    g.enable(g.DEPTH_TEST);use(lit,pass);world.draw(lit,pass);
  }''', '''  function drawBackground(t,pass){
    set(t);
    g.enable(g.DEPTH_TEST);use(lit,pass);world.draw(lit,pass);
    use(dome,pass);
    g.uniformMatrix4fv(dome.inv,false,invVP.copy(pass===2?world.mirror:world.vp).invert().elements);
    g.depthMask(false);g.drawArrays(g.TRIANGLES,0,3);g.depthMask(true);
  }''')
device.sub('world.vp.clone().invert().elements', 'invVP.copy(world.vp).invert().elements')
device.sub('    if(!xr || xr.shadowTime!==seconds || xr.shadowDetail!==control.detail){',
           '    if(xr ? (xr.shadowTime!==seconds || xr.shadowDetail!==control.detail) : (deskShadowTime!==seconds || deskShadowDetail!==control.detail || deskShadowSpan!==world.span || !deskShadowAim.equals(world.aim))){')
device.sub('      if(xr){xr.shadowTime=seconds;xr.shadowDetail=control.detail;}',
           '      if(xr){xr.shadowTime=seconds;xr.shadowDetail=control.detail;}else{deskShadowTime=seconds;deskShadowDetail=control.detail;deskShadowSpan=world.span;deskShadowAim.copy(world.aim);}')
device.save()

for name in ['index.html','main.js','device.js','world.js','native.js','scene.js']:
    f=File('taohuayuan/wuling/'+name)
    f.src=f.src.replace('?v=8','?v=10').replace('stereo.mjs?v=6','stereo.mjs?v=10').replace('tracks.js?v=4','tracks.js?v=10')
    for dependency in ['palette.js','load.js']:
        f.src=f.src.replace("from './"+dependency+"'", "from './"+dependency+"?v=10'")
    f.save()
fw=File('taohuayuan/face-worker.mjs')
fw.sub('tracks.js?v=4','tracks.js?v=10')
fw.save()
fast=File('taohuayuan/fast.mjs')
fast.sub('face-worker.mjs?v=4','face-worker.mjs?v=10')
fast.save()

# ---- Cross-game XR rendering, UI, and interaction upgrades (aligned with Taohuayuan, Starflight, Hogwarts) ----

# 1. Keycap Courier XR: 90 Hz, 0.78 framebuffer scale, visible EXIT keycap with 1s gaze dwell, haptics.
kc_ctrl = File('keycap-courier-xr/src/spatial-controls.js')
kc_ctrl.sub("export const deck={x:.61,y:-.63,z:-1.48,w:.72,h:.60};",
            "export const deck={x:.61,y:-.63,z:-1.48,w:.89,h:.60};")
kc_ctrl.sub(" {id:'run',x:.80,y:-.57,w:.36,h:.12},\n];",
            " {id:'run',x:.80,y:-.57,w:.36,h:.12},\n {id:'exit',x:1.33,y:-.57,w:.14,h:.27},\n];")
kc_ctrl.sub(" let runner=null,pulse=null;",
            " let runner=null,pulse=null,exitSince=null,exitProgress=0,gazeAim=null;")
kc_ctrl.sub(" function update(sources,getMatrix,isOpen=()=>false){",
            " function update(sources,getMatrix,isOpen=()=>false,viewerMatrix=null,now=0,onExit=null){")
kc_ctrl.sub("    const hit=controlHit(matrix);\n    if(hit)aim.set(src,hit);else aim.delete(src);\n   }\n }",
            """    const hit=controlHit(matrix);
    if(hit)aim.set(src,hit);else aim.delete(src);
   }
   let gazeHit=null;
   for(const src of sources){
     if(src.targetRayMode==='gaze'){const h=controlHit(getMatrix(src));if(h){gazeHit=h;break}}
   }
   if(!gazeHit&&viewerMatrix)gazeHit=controlHit(viewerMatrix);
   gazeAim=gazeHit?.id==='exit'?gazeHit:null;
   if(gazeAim){
     exitSince??=now;
     exitProgress=Math.min(1,Math.max(0,(now-exitSince)/1000));
     if(exitProgress>=1&&onExit){exitSince=null;exitProgress=0;onExit();}
   }else{exitSince=null;exitProgress=0;}
 }""")
kc_ctrl.sub(" function start(src,matrix,onJump,now=0){",
            " function start(src,matrix,onJump,now=0,onExit=null){")
kc_ctrl.sub("   if(hit?.id==='run'){",
            """   if(hit?.id==='exit'){
     if(onExit)onExit();
     return;
   }
   if(hit?.id==='run'){""")
kc_ctrl.sub(" function resetLive(){held.clear();aim.clear();lost.clear();tracked.clear();openFrames.clear();runner=pulse=null}",
            " function resetLive(){held.clear();aim.clear();lost.clear();tracked.clear();openFrames.clear();runner=pulse=null;exitSince=null;exitProgress=0;gazeAim=null}")
kc_ctrl.sub(" return {update,start,stop,clear,suspend,stopRun,down,hasPriority,held,aim,get running(){return runner!==null}};",
            " return {update,start,stop,clear,suspend,stopRun,down,hasPriority,held,aim,get running(){return runner!==null},get exitProgress(){return exitProgress},get gazeAim(){return gazeAim}};")
kc_ctrl.sub(" stop:['11111','11111','11111','11111','11111'],\n};",
            " stop:['11111','11111','11111','11111','11111'],\n exit:['10001','01010','00100','01010','10001'],\n};")
kc_ctrl.sub("   const over=[...controls.aim.values()].some(v=>v.id===b.id);",
            "   const over=[...controls.aim.values()].some(v=>v.id===b.id)||controls.gazeAim?.id===b.id;")
kc_ctrl.sub("   const action=b.id==='jump',base=action?0xf5bc65:0x63c8bd;",
            "   const isExit=b.id==='exit',action=b.id==='jump',base=isExit?0xd94b66:action?0xf5bc65:0x63c8bd;")
kc_ctrl.sub("   r.box(b.x+.008,b.y+.010,z,b.w-.016,b.h-.020,.009,down?0xf9f0b1:over?0xcbffea:base);",
            "   r.box(b.x+.008,b.y+.010,z,b.w-.016,b.h-.020,.009,down?0xf9f0b1:over?(isExit?0xff9bb0:0xcbffea):base);")
kc_ctrl.sub("   for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(icon[j][i]==='1'){\n     r.box(ox+i*unit,oy-(j+1)*unit,z+.010,unit+.0005,unit+.0005,.002,0x193744)\n   }",
            """   for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(icon[j][i]==='1'){
     r.box(ox+i*unit,oy-(j+1)*unit,z+.010,unit+.0005,unit+.0005,.002,isExit?0xfff6f8:0x193744)
   }
   if(isExit&&controls.exitProgress>0){
     r.box(b.x+.014,b.y+.016,z+.013,(b.w-.028)*controls.exitProgress,.013,.004,0xffdf72);
   }""")
kc_ctrl.sub(" for(const hit of controls.aim.values())r.box(hit.x-.007,hit.y-.007,z+.017,.014,.014,.003,0xf9ffdb);",
            " for(const hit of controls.aim.values())r.box(hit.x-.007,hit.y-.007,z+.017,.014,.014,.003,0xf9ffdb);\n if(controls.gazeAim)r.box(controls.gazeAim.x-.007,controls.gazeAim.y-.007,z+.017,.014,.014,.003,0xffdf72);")
kc_ctrl.save()

kc_app = File('keycap-courier-xr/src/app.js')
kc_app.sub("const sim=game(state,(name)=>{if(['lose','win','complete'].includes(name)){controls.stopRun();status={lose:'lost',win:'win',complete:'end'}[name]}});",
           """function haptic(strength=.28,ms=22){
 if(!session)return;
 for(const src of session.inputSources)if(!src.hand)src.gamepad?.hapticActuators?.[0]?.pulse?.(strength,ms)?.catch?.(()=>{});
}
const sim=game(state,(name)=>{if(['lose','win','complete'].includes(name)){controls.stopRun();status={lose:'lost',win:'win',complete:'end'}[name];if(name!=='lose')haptic(.45,40);else haptic(.2,25);}});""")
kc_app.sub("const nextLayer=new XRWebGLLayer(acquired,r.gl);",
           "const nextLayer=new XRWebGLLayer(acquired,r.gl,{framebufferScaleFactor:.78});")
kc_app.sub("acquired.updateRenderState({baseLayer:nextLayer,depthNear:.05,depthFar:50});",
           """acquired.updateRenderState({baseLayer:nextLayer,depthNear:.05,depthFar:50});
   if(acquired.supportedFrameRates?.includes(90)&&acquired.updateTargetFrameRate&&acquired.frameRate!==90){
     acquired.updateTargetFrameRate(90).catch(()=>{});
   }""")
kc_app.sub("controls.update(Array.from(s.inputSources),src=>ray(frame,src),src=>handIsOpen(frame,src,space));",
           "controls.update(Array.from(s.inputSources),src=>ray(frame,src),src=>handIsOpen(frame,src,space),pose.transform.matrix,now,()=>s.end().catch(()=>{}));")
kc_app.sub("controls.start(e.inputSource,ray(e.frame,e.inputSource),()=>sim.jump(),e.frame?.predictedDisplayTime??performance.now());",
           "controls.start(e.inputSource,ray(e.frame,e.inputSource),()=>{sim.jump();haptic(.28,22);},e.frame?.predictedDisplayTime??performance.now(),()=>{haptic(.3,25);acquired.end().catch(()=>{});});")
kc_app.sub("Controller optional.", "Look at or click the red X key to exit. Controller optional.")
kc_app.sub("手柄可选。", "注视 1 秒或点按红色 X 键可退出。手柄可选。")
kc_app.save()

# 2. Bonbon Rally: 90 Hz, optional hand-tracking for PICO 4 / controller support, 1s exit dwell, haptics.
br = File('bonbon-rally/pico.js')
br.sub("session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local','hand-tracking']})",
       "session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local'],optionalFeatures:['hand-tracking']})")
br.sub("        await xr.setSession(session)\n        dialog.close()",
       """        await xr.setSession(session)
        if(session.supportedFrameRates?.includes(90)&&session.updateTargetFrameRate&&session.frameRate!==90){
          session.updateTargetFrameRate(90).catch(()=>{})
        }
        dialog.close()""")
br.sub("      if(dwell>=1.5 && !exiting){", "      if(dwell>=1 && !exiting){")
br.sub("      label.fillRect(64,116,384*clamp(dwell/1.5),12)", "      label.fillRect(64,116,384*clamp(dwell),12)")
br.sub("      const hands={}\n      if(pose && frame.session.visibilityState==='visible'){\n        for(const src of frame.session.inputSources)\n          if(src.hand) hands[src.handedness]=sample(src.hand,frame,space)\n      }\n      input=drive(hands.left,hands.right,input,dt,cfg)",
       """      const hands={}, pads=[]
      if(pose && frame.session.visibilityState==='visible'){
        for(const src of frame.session.inputSources){
          if(src.hand) hands[src.handedness]=sample(src.hand,frame,space)
          else if(src.gamepad) pads.push(src)
        }
      }
      if(!hands.left && !hands.right && pads.length){
        let sx=0, th=0, brk=false, drft=false, trig=false
        for(const src of pads){
          const gp=src.gamepad, ax=gp.axes||[], bt=gp.buttons||[]
          const x=ax.length>=4?ax[2]:ax[0]||0, y=ax.length>=4?ax[3]:ax[1]||0
          if(Math.abs(x)>.16 && Math.abs(x)>Math.abs(sx)) sx=Math.sign(x)*(Math.abs(x)-.16)/.84
          if(y<-.18) th=Math.max(th,Math.min(1,(-y-.18)/.82))
          if(y>.35) brk=true
          if(bt[0]?.pressed||bt[0]?.value>.5){ trig=true; th=Math.max(th,bt[0].value||1) }
          if(bt[1]?.pressed||bt[4]?.pressed) drft=true
        }
        if(trig && dwell>0 && !exiting){
          for(const p of pads) p.gamepad?.hapticActuators?.[0]?.pulse?.(.28,24)?.catch?.(()=>{})
          exiting=true
          queueMicrotask(()=>frame.session.end().catch(()=>{exiting=false;dwell=0}))
        }
        const blend=cfg.smooth?1-Math.exp(-dt*1000/cfg.smooth):1
        const activeDrive=trig||th>0||Math.abs(sx)>0||drft
        input={grip:activeDrive||!tutorial,brake:brk,steer:(input?.steer||0)+(sx-(input?.steer||0))*blend,throttle:brk?0:Math.max(th,tutorial?0:.65),drift:drft&&Math.abs(sx)>.15}
        if(race.player.drift>=.52 && !input._pulsed){
          for(const p of pads) p.gamepad?.hapticActuators?.[0]?.pulse?.(.32,26)?.catch?.(()=>{})
          input._pulsed=true
        }
      }else{
        input=drive(hands.left,hands.right,input,dt,cfg)
      }""")
br.save()

# 3. Sprite Stack Drive: LINEAR HUD filtering, 0.78 scale, 1.0s exit dwell, rounded HUD UI, haptics.
ssd = File('sprite-stack-drive/xr-drive.mjs')
ssd.sub("    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);\n    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);",
        "    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);\n    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);")
ssd.sub('framebufferScaleFactor:document.getElementById("xrQuality")?.value==="performance" ? .68 : .85',
        'framebufferScaleFactor:document.getElementById("xrQuality")?.value==="performance" ? .68 : .78')
ssd.sub("const dwell=exitStart===null?0:Math.min(1,(now-exitStart)/1250);",
        "const dwell=exitStart===null?0:Math.min(1,(now-exitStart)/1000);")
ssd.sub("  for(let i=0;i<LABELS.length;i++) {\n    const x=i*w*CELL+5, hot=i===hover, on=controls[KEYS[i]]||(i===0&&controls.steer<0)||(i===3&&controls.steer>0);\n    ctx.fillStyle=on?'#a8eee0':hot?'#315b60':i===6?'#512f3d':'#233a4b';\n    ctx.fillRect(x,51,w*CELL-10,61);\n    ctx.fillStyle=on?'#112d32':'#eefff2';ctx.textAlign='center';ctx.font='bold 21px system-ui';\n    ctx.fillText(LABELS[i],x+(w*CELL-10)/2,89);\n    if(i===6&&dwell>0) {ctx.fillStyle='#ffb76f';ctx.fillRect(x,106,(w*CELL-10)*dwell,6);}\n    ctx.textAlign='left';\n  }",
        """  for(let i=0;i<LABELS.length;i++) {
    const x=i*w*CELL+5, bw=w*CELL-10, hot=i===hover, on=controls[KEYS[i]]||(i===0&&controls.steer<0)||(i===3&&controls.steer>0);
    ctx.fillStyle=on?'#a8eee0':hot?(i===6?'#8d334c':'#356970'):i===6?'#5c2739':'#21384a';
    ctx.beginPath();ctx.roundRect(x,51,bw,61,12);ctx.fill();
    ctx.lineWidth=hot||on?3:1.5;ctx.strokeStyle=on?'#e8fff9':hot?'#89f2e2':i===6?'#d46c84':'#47697f';ctx.stroke();
    ctx.fillStyle=on?'#112d32':'#f2fff6';ctx.textAlign='center';ctx.font='bold 21px system-ui';
    ctx.fillText(LABELS[i],x+bw/2,89);
    if(i===6&&dwell>0) {ctx.fillStyle='#ffd479';ctx.fillRect(x+8,104,(bw-16)*dwell,5);}
    ctx.textAlign='left';
  }""")
ssd.sub("        if(hit===5)driver.cycle();else close();",
        "        input?.gamepad?.hapticActuators?.[0]?.pulse?.(.32,26)?.catch?.(()=>{});\n        if(hit===5)driver.cycle();else close();")
ssd.save()

# 4. Open Shanshui: foveation 0.7, anisotropy 4, controller laser beam + haptics + stick fly + menu toggle.
os_app = File('open-shanshui/app.mjs')
os_app.sub("const scrollTex=new THREE.CanvasTexture(scrollCanvas);scrollTex.colorSpace=THREE.SRGBColorSpace;",
           "const scrollTex=new THREE.CanvasTexture(scrollCanvas);scrollTex.colorSpace=THREE.SRGBColorSpace;scrollTex.anisotropy=4;")
os_app.sub("const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;",
           "const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;")
os_app.sub("const fallback=!menuOpen&&!trackedHands&&now-noHandsSince>=2300;",
           "const fallback=!menuOpen&&!trackedHands&&now-noHandsSince>=400;")
os_app.sub("const pointer=new THREE.Mesh(new THREE.RingGeometry(.008,.012,24),new THREE.MeshBasicMaterial({color:0x9e342c,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));\npointer.visible=false;pointer.renderOrder=21;scene.add(pointer);",
           """const pointer=new THREE.Mesh(new THREE.RingGeometry(.008,.012,24),new THREE.MeshBasicMaterial({color:0x9e342c,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
pointer.visible=false;pointer.renderOrder=21;scene.add(pointer);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.0012,.0023,1,8),new THREE.MeshBasicMaterial({color:0xffdec0,transparent:true,opacity:.82,depthTest:false,depthWrite:false,toneMapped:false}));
beam.visible=false;beam.renderOrder=22;scene.add(beam);
const beamAxis=new THREE.Vector3(0,1,0), beamDir=new THREE.Vector3(), beamOrigin=new THREE.Vector3();
let padMenuLatch=false;""")
os_app.sub(" return true;\n}\nfunction pollControls(now,frame,pose){",
           """ if(session&&!liveHand&&!trackedHands){
  for(const src of session.inputSources)if(!src.hand)src.gamepad?.hapticActuators?.[0]?.pulse?.(.32,26)?.catch?.(()=>{});
 }
 return true;
}
function pollControls(now,frame,pose){""")
os_app.sub(" const usingController=!liveHand&&!trackedHands&&controllerAim;",
           """ let padBeam=null, padToggle=false;
 if(!liveHand&&!trackedHands){
  for(const input of inputs){
   if(input.hand||!input.gamepad)continue;
   const gp=input.gamepad, bt=gp.buttons||[], ax=gp.axes||[];
   if(bt[4]?.pressed||bt[5]?.pressed)padToggle=true;
   if(xrMode==='fly'&&!menuOpen&&ax.length>=2){
    const x=ax.length>=4?ax[2]:ax[0], y=ax.length>=4?ax[3]:ax[1];
    if(Math.abs(x)>.18||Math.abs(y)>.18){
     travel.set(0,0,-1).applyQuaternion(poseRotation).applyEuler(rig.rotation);travel.y=0;
     if(travel.lengthSq()<.01)travel.set(0,0,-1).applyEuler(rig.rotation);
     travel.normalize();
     if(input.handedness==='right'){
      rig.position.y=THREE.MathUtils.clamp(rig.position.y-y*.04,(L.cloud_sea_top_m+90)*compression,30);
     }else{
      right.crossVectors(travel,THREE.Object3D.DEFAULT_UP).normalize();
      rig.position.addScaledVector(travel,-y*.05).addScaledVector(right,x*.05);
      rig.position.x=THREE.MathUtils.clamp(rig.position.x,-105,105);
      rig.position.z=THREE.MathUtils.clamp(rig.position.z,-105,105);
     }
    }
   }
   const ray=readTarget(frame,input,reference);
   if(ray&&!padBeam){
    const hit=candidates.get(input);
    const p=ray.transform.position, q=ray.transform.orientation;
    beamOrigin.set(p.x,p.y,p.z).applyEuler(rig.rotation).add(rig.position);
    rayRotation.set(q.x,q.y,q.z,q.w);
    beamDir.set(0,0,-1).applyQuaternion(rayRotation).applyEuler(rig.rotation).normalize();
    const len=hit?Math.max(.05,beamOrigin.distanceTo(hit.point)-.01):1.45;
    padBeam={len,hot:!!hit?.id};
   }
  }
 }
 if(padToggle&&!padMenuLatch){if(menuOpen)hideMenu();else showMenu();}
 padMenuLatch=padToggle;
 beam.visible=Boolean(padBeam&&(menuOpen||seal.mesh.visible));
 if(beam.visible){
  beam.position.copy(beamOrigin).addScaledVector(beamDir,padBeam.len*.5);
  beam.quaternion.setFromUnitVectors(beamAxis,beamDir);
  beam.scale.y=padBeam.len;
  beam.material.color.setHex(padBeam.hot?0x92ffce:0xffdec0);
 }
 const usingController=!liveHand&&!trackedHands&&controllerAim;""")
os_app.sub("scroll.visible=false; pointer.visible=false;",
           "scroll.visible=false; pointer.visible=false; beam.visible=false; padMenuLatch=false;")
os_app.sub("await renderer.xr.setSession(s); if(session!==s)return;",
           "await renderer.xr.setSession(s); if(session!==s)return;\n  renderer.xr.setFoveation?.(.7);")
os_app.save()

# 5. Citadel Downhill: 0.76 scale, 0.72 foveation, anisotropy 4, 1.0s exit dwell, exit UI styling, haptics.
cd = File('citadel-downhill/assets/xr-D-y9Hl1M.js')
cd.sub("e.xr.setFramebufferScaleFactor(.79),e.xr.setFoveation(.55);",
       "e.xr.setFramebufferScaleFactor(.76),e.xr.setFoveation(.72);")
cd.sub("let f=d,p=new ii(u);p.colorSpace=Ie;",
       "let f=d,p=new ii(u);p.colorSpace=Ie,p.anisotropy=4;")
cd.sub("f=(s-T)/1500,f>=1&&L(2)",
       "f=(s-T)/1000,f>=1&&L(2)")
cd.sub("I().forEach((n,r)=>{let i=32+320*r;f.fillStyle=r===e?`#f0d28e`:`#d7c291`,f.beginPath(),f.roundRect(i,270,292,120,16),f.fill(),f.fillStyle=`#20373a`,f.font=`bold 38px system-ui`,f.textAlign=`center`,f.fillText(n,i+146,330,270),f.textAlign=`left`,r===2&&t>0&&(f.fillStyle=`#a25a43`,f.fillRect(i+14,374,Math.min(264,t*264),6))})",
       "I().forEach((n,r)=>{let i=32+320*r,x=r===2;f.fillStyle=r===e?(x?`#d95a72`:`#f7dc9b`):(x?`#8f3246`:`#d7c291`),f.beginPath(),f.roundRect(i,270,292,120,18),f.fill(),r===e&&(f.strokeStyle=`#fff6dc`,f.lineWidth=4,f.stroke()),f.fillStyle=x?`#fff5f7`:`#20373a`,f.font=`bold 38px system-ui`,f.textAlign=`center`,f.fillText(n,i+146,330,270),f.textAlign=`left`,x&&t>0&&(f.fillStyle=`#ffd875`,f.fillRect(i+14,374,Math.min(264,t*264),7))})")
cd.sub("function L(e){e<0||(A=``,",
       "function L(e){if(e<0)return;if(y)for(let q of y.inputSources)!q.hand&&q.gamepad?.hapticActuators?.[0]?.pulse?.(.32,26)?.catch?.(()=>{});(A=``,")
cd.save()

# 6. Mossmere: 0.70 scale + 0.75 foveation, controller haptics, controller B/Y panel toggle.
mm = File('mossmere/assets/index-DL61j2fg.js')
mm.sub("o.xr.setFramebufferScaleFactor(.66),o.xr.setFoveation?.(.65)",
       "o.xr.setFramebufferScaleFactor(.70),o.xr.setFoveation?.(.75)")
mm.sub("if(ht=O+qu,ft=null,Ga.set(G,O),L===bs&&(dt=L),",
       "if(ht=O+qu,ft=null,Ga.set(G,O),L===bs&&(dt=L),X&&!en()){for(const q of X.inputSources)!q.hand&&q.gamepad?.hapticActuators?.[0]?.pulse?.(.28,22)?.catch?.(()=>{})}if(")
mm.sub("L===es||L===Qo)return L===es&&K&&Vr(K),Oo(L===es,O),!0;",
       "L===es||L===Qo)return L===es&&K&&Vr(K),Oo(L===es,O),!0;")
mm.sub("let st=null,ue=1/0,Xe=null;",
       "let st=null,ue=1/0,Xe=null,pM=!1;if(!en()){for(const Ft of X.inputSources)if(!Ft.hand&&(Ft.gamepad?.buttons?.[4]?.pressed||Ft.gamepad?.buttons?.[5]?.pressed))pM=!0}pM&&!this._pML&&(pe?Oo(!1,L):(Vr(K),Oo(!0,L))),this._pML=pM;")
mm.save()

# 7. Stillwater Aquarium: 0.72 foveation, anisotropy 4, 1.0s exit dwell, brighter jade hover ray, haptics.
sw = File('stillwater-aquarium/assets/aquascape-Cy4-u17r.js')
sw.sub("d.setFramebufferScaleFactor(.72),d.setFoveation?.(.65);",
       "d.setFramebufferScaleFactor(.72),d.setFoveation?.(.72);")
sw.sub("const _=g.getContext(\"2d\"),m=new uf(g);m.colorSpace=Te;",
       "const _=g.getContext(\"2d\"),m=new uf(g);m.colorSpace=Te,m.anisotropy=4;")
sw.sub("const vM=1400,", "const vM=1000,")
sw.sub("opacity:.18,toneMapped:!1,depthWrite:!1",
       "opacity:.55,toneMapped:!1,depthWrite:!1")
sw.sub("if(O===\"exit\"){w();return}",
       "if(C&&!q)for(const zt of C.inputSources)!zt.hand&&zt.gamepad?.hapticActuators?.[0]?.pulse?.(.28,22)?.catch?.(()=>{});if(O===\"exit\"){w();return}")
sw.sub("(it!==M||vt)&&(M=it,Ft())",
       "(it!==M||vt)&&(M=it,Ft(),R.forEach(zt=>zt.line.material.color.setHex(F?9633742:p)))")
sw.save()
