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
  const style=process.env.STYLE||'ink';
  await page.goto('http://127.0.0.1:18641/'+version+'/taohuayuan/wuling/?gpu=gl&check&muted=1&t=20.5&style='+style);
  await page.waitForFunction(()=>window.inspector?.engine?.world||document.body.dataset.ready==='error',null,{timeout:90000});
  assert.equal(await page.getAttribute('body','data-ready'),'yes',await page.locator('#progress').textContent());
  const runtime=await page.evaluate(()=>({style:inspector.style,wasm:!!inspector.engine.world.visibility}));
  console.log(runtime);
  assert.equal(runtime.style,style);
  const sweep=process.env.SWEEP==='1';
  const art=['ink','rain'].includes(style);
  await page.evaluate(async ([width,overhead,stereo,art,sweep])=>{
    const {stereoViews}=await import('../stereo.mjs');
    const T=await import('../vendor/three.module.js');
    const {gl:g,world,frame}=inspector.engine,h=Math.round(width/1.08);
    const fb=g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER,fb);
    for(const [format,slot] of [[g.RGBA8,g.COLOR_ATTACHMENT0],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){
      const rb=g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER,rb);
      g.renderbufferStorage(g.RENDERBUFFER,format,stereo?width*2:width,h);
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
    window.capture=(time,yaw,pitch,detail,shift=0,stamp=1000*time)=>{
      const orientation=new T.Quaternion().setFromEuler(new T.Euler(pitch*Math.PI/180,yaw*Math.PI/180,0,"YXZ"));
      xr.views=(stereo?[-.032,.032]:[0]).map((offset,i)=>({
        viewport:{x:i*width,y:0,z:width,w:h},projectionMatrix:proj.slice(),
        transform:{orientation,matrix:new T.Matrix4().makeRotationFromQuaternion(orientation)
          .multiply(new T.Matrix4().makeTranslation(offset+shift,0,0)).elements}
      }));
      const control={x:0,y:0,pitch:0,yaw:0,zoom:1,detail,fast:!art&&detail<1};
      if(sweep){
        xr.hz=90;xr.timestamp=stamp;
        xr.views[0].projectionMatrix[8]=.095;
        xr.views[1].projectionMatrix[8]=-.095;
      }else if(stereo)frame(Math.max(0,time-1/20),control,0,xr);
      const start=performance.now();
      const stats=frame(time,control,0,xr);
      const px=new Uint8Array(width*h*4);
      g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.readPixels(0,0,width,h,g.RGBA,g.UNSIGNED_BYTE,px);
      if(stereo){
        const right=new Uint8Array(px.length);
        g.readPixels(width,0,width,h,g.RGBA,g.UNSIGNED_BYTE,right);
        let leftLight=0,rightLight=0,delta=0;
        for(let i=0;i<px.length;i+=64){
          leftLight+=px[i];rightLight+=right[i];delta+=Math.abs(px[i]-right[i]);
        }
        if(sweep)for(const eye of [px,right]){
          for(const x of [0,width-1]){
            let dark=0;
            for(let y=0;y<h;y++){
              const k=4*(y*width+x);
              dark+=eye[k]+eye[k+1]+eye[k+2]<6;
            }
            if(dark>h*.1)throw Error('Black border at '+time+' / '+yaw);
          }
        }
        if(!leftLight||!rightLight||!delta)throw Error('Missing or identical stereo views');
      }
      const ms=performance.now()-start;
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=h;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,h);
      for(let y=0;y<h;y++)pixels.data.set(px.subarray(y*width*4,(y+1)*width*4),(h-1-y)*width*4);
      ctx.putImageData(pixels,0,0);
      return {stats,ms,data:canvas.toDataURL().split(',')[1],err:g.getError()};
    };
  },[Number(process.env.WIDTH||864),process.env.BOAT==='1',sweep||process.env.STEREO==='1',art,sweep]);
  const levels=art?{auto:.74,light:.39,high:1.21,full:1.51}:{auto:.28,high:.4,full:1.21,light:.21};
  if(sweep){
    const log=[];
    for(let i=0;i<=24;i++){
      const yaw=i<=6?i*1.8:i<=18?(12-i)*1.8:(i-24)*1.8;
      const {stats,err,ms,data}=await page.evaluate(args=>window.capture(...args),[20.5+i/90,yaw,0,levels[mode]]);
      assert.equal(err,0);
      if(i%3===0||i===1||i===2)writeFileSync(dir+'/'+i+'.png',Buffer.from(data,'base64'));
      if(i)log.push({yaw,ms,...stats});
    }
    writeFileSync(dir+'/turn.json',JSON.stringify(log,null,2));
    if(art&&mode==='auto'&&log[0].reprojected!==undefined){
      assert.ok(log.filter(x=>x.reprojected).length>=12);
      // No time advance. A small turn reuses the pair, a large turn or a
      // physical step must immediately restore stereo parallax in both eyes.
      const test=await page.evaluate(()=>{
        const t=20.5+24/90;
        let stamp=t*1000;
        const sample=(yaw,x,ms)=>{
          const {stats,err}=window.capture(t,yaw,0,.74,x,stamp+=ms);
          if(err)throw Error('WebGL '+err);
          return stats;
        };
        const a=sample(1,0,11),b=sample(41,0,11),c=sample(41,.04,11);
        let slow;
        for(let i=0;i<8;i++)slow=sample(41,.04,25);
        return [a.reprojected,b.reprojected,c.reprojected,slow.pressure,slow.filmWidth<c.filmWidth];
      });
      assert.deepEqual(test,[true,false,false,2,true]);
    }
    const sum=k=>log.reduce((a,b)=>a+b[k],0);
    console.log({frames:log.length,reused:log.filter(x=>x.reprojected).length,
      faces:sum('faces'),calls:sum('calls'),softwareMs:Math.round(sum('ms'))});
  }else for(const shot of shots.length?shots:['20.5','25','72','84','125','209','227','235']){
    const [time,yaw=0,pitch=0,quality=mode]=shot.split(',');
    assert.ok(levels[quality],quality);
    const {stats,data,err}=await page.evaluate(args=>window.capture(...args),[+time,+yaw,+pitch,levels[quality]]);
    console.log(shot,stats.faces,stats.calls,err);
    assert.equal(err,0);
    writeFileSync(dir+'/'+shot+'.png',Buffer.from(data,'base64'));
  }
}finally{await browser.close()}
