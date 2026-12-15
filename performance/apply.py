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
      if(typeof level==='number' && level<.35){layer}.fixedFoveation=.35;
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
ticket.sub('(11420428/1e6)', f"({(root / 'hogwarts/scenery.bin').stat().st_size}/1e6)")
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

stereo = File('taohuayuan/stereo.mjs')
stereo.sub("ui.level()==='light' ? .43 : .49", "ui.level()==='light' ? .49 : .61")
stereo.save()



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
world.save()
device = File('taohuayuan/wuling/device.js')
device.sub("g.shaderSource(shader,header+", """const preamble=text.includes('gl_DrawID')?header.replace('#version 300 es','#version 300 es\\n#extension GL_ANGLE_multi_draw : require'):header;
    g.shaderSource(shader,preamble+""")
device.save()
fast = File('taohuayuan/fast.mjs')
fast.sub('  const animator=faceAnimator(world)', snippet('sky.js')+'\n'+snippet('petals.js')+'\n  const animator=faceAnimator(world)')
fast.sub('    collect(xr)', '    refreshSky()\n    collect(xr)')
fast.sub('      setup(sky)\n      g.uniformMatrix4fv(sky.inv,false,world.vp.clone().invert().elements)', '''      setup(dome)
      bind(5,cloud.color,dome.cloudMap)
      g.uniformMatrix4fv(dome.projector,false,cloudVP.elements)
      g.uniformMatrix4fv(dome.inv,false,inverse.copy(world.vp).invert().elements)''')
fast.sub("paint.indexOf('void main()'))+`", "paint.indexOf('void main()'))+`\n    uniform sampler2D cutouts;")
fast.sub('''      if(leaf&&discardBloom(uv))discard;
      vec3 c=albedo;''','''      vec3 c=albedo;
      if(leaf&&uv.x>=1.&&uv.y>=1.){
        vec4 petal=textureLod(cutouts,(uv-1.)/3.,0.);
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
fast.sub('    setup(p,pass)\n    if(p===lit)', '''    if(p===lit&&tiles){
      setup(grove,pass)
      bind(6,mask.color,grove.cutouts)
      bind(7,metadata,grove.drawInfo)
      g.bindVertexArray(canopy.vao)
      canopy.ext.multiDrawElementsInstancedWEBGL(g.TRIANGLES,sizes,0,g.UNSIGNED_INT,offsets,0,instances,0,tiles)
      world.batches-=tiles-1
    }
    setup(p,pass)
    if(p===lit)''')
fast.sub('    for(const {o,count,first,range} of list){', '''    for(const {o,count,first,range,packed} of list){
      if(packed)continue''')
fast.sub('    animator.dispose()', '    animator.dispose()\n    if(grove){g.deleteProgram(grove.id);g.deleteTexture(metadata)}')
fast.save()
