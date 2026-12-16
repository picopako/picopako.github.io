// Render an identical simulated XR view across mobile and full-quality paths.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const [dir,version='.',mode='auto',...shots]=process.argv.slice(2);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:648,height:600}});
  page.on('pageerror',e=>console.error(e.message));
  const style=process.env.STYLE||'real';
  await page.goto('http://127.0.0.1:18641/'+version+'/taohuayuan/wuling/?gpu=gl&check&muted=1&t=20.5&style='+style);
  await page.waitForFunction(()=>window.inspector?.engine?.world||document.body.dataset.ready==='error',null,{timeout:90000});
  assert.equal(await page.getAttribute('body','data-ready'),'yes',await page.locator('#progress').textContent());
  const runtime=await page.evaluate(()=>({style:inspector.style,wasm:!!inspector.engine.world.visibility}));
  console.log(runtime);
  assert.equal(runtime.style,style);
  await page.evaluate(async ([width,overhead])=>{
    const {stereoViews}=await import('../stereo.mjs');
    const T=await import('../vendor/three.module.js');
    const {gl:g,world,frame}=inspector.engine,h=Math.round(width/1.08);
    const fb=g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER,fb);
    for(const [format,slot] of [[g.RGBA8,g.COLOR_ATTACHMENT0],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){
      const rb=g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER,rb);
      g.renderbufferStorage(g.RENDERBUFFER,format,width,h);
      g.framebufferRenderbuffer(g.FRAMEBUFFER,slot,g.RENDERBUFFER,rb);
    }
    const xr=Object.assign(stereoViews(),{width,height:h,framebuffer:fb,turn:0});
    xr.anchor({position:new T.Vector3(),orientation:new T.Quaternion()});
    if(overhead){
      const prepare=xr.prepare.bind(xr);
      xr.prepare=w=>{
        if(w.v[30]<-200)throw Error('No boat in this shot');
        w.eye.set(w.v[28],w.v[29],3.3);
        w.aim.copy(w.eye);w.aim.y+=1;
        prepare(w);
      };
    }
    const proj=new T.PerspectiveCamera(88,width/h,.05,1720).projectionMatrix.elements;
    window.capture=(time,yaw,pitch,detail)=>{
      const orientation=new T.Quaternion().setFromEuler(new T.Euler(pitch*Math.PI/180,yaw*Math.PI/180,0,"YXZ"));
      xr.views=[{viewport:{x:0,y:0,z:width,w:h},projectionMatrix:proj,
        transform:{orientation,matrix:new T.Matrix4().makeRotationFromQuaternion(orientation).elements}}];
      const stats=frame(time,{x:0,y:0,pitch:0,yaw:0,zoom:1,detail,fast:detail<1},0,xr);
      const px=new Uint8Array(width*h*4);
      g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.readPixels(0,0,width,h,g.RGBA,g.UNSIGNED_BYTE,px);
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=h;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,h);
      for(let y=0;y<h;y++)pixels.data.set(px.subarray(y*width*4,(y+1)*width*4),(h-1-y)*width*4);
      ctx.putImageData(pixels,0,0);
      return {stats,data:canvas.toDataURL().split(',')[1],err:g.getError()};
    };
  },[Number(process.env.WIDTH||864),process.env.BOAT==='1']);
  for(const shot of shots.length?shots:['20.5','25','72','84','125','209','227','235']){
    const [t,yaw=0,pitch=0]=shot.split(',').map(Number);
    const {stats,data,err}=await page.evaluate(args=>window.capture(...args),[t,yaw,pitch,{auto:.28,high:.4,full:1.21,light:.21}[mode]]);
    console.log(shot,stats.faces,stats.calls,err);
    assert.equal(err,0);
    writeFileSync(dir+'/'+shot+'.png',Buffer.from(data,'base64'));
  }
}finally{await browser.close()}
