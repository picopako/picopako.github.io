import {renderTest} from './render-test.mjs';
// Only attach to the designated local test origin via the developer's USB debug port.
import {writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
const origin='http://127.0.0.1:18641/';
const targets=await (await fetch('http://127.0.0.1:18642/json/list')).json();
const local=targets.filter(t=>t.url.startsWith(origin)&&t.type==='page');
if(local.length!==1)throw Error('Open one local PicoPako test page');
const ws=new WebSocket(local[0].webSocketDebuggerUrl);
await new Promise(resolve=>{ws.onopen=resolve});
let seq=0;
async function evaluate(expression,gesture=false){
  const id=++seq;
  const reply=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Timeout')),30000);
    ws.onmessage=({data})=>{
      const m=JSON.parse(data);
      if(m.id!==id)return;
      clearTimeout(timer);
      if(m.error||m.result.exceptionDetails)reject(new Error(m.error?.message||m.result.exceptionDetails.exception?.description));
      else resolve(m.result.result.value);
    };
  });
  ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,userGesture:gesture}}));
  return reply;
}
async function profile(method){
  const id=++seq;
  const result=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Profiler timeout')),12000);
    ws.onmessage=({data})=>{
      const m=JSON.parse(data);
      if(m.id===id){clearTimeout(timer);resolve(m.result)}
    };
  });
  ws.send(JSON.stringify({id,method:'Profiler.'+method}));
  return result;
}
function install(){
  if(window.xrBench)return;
  const sample=window.xrBench={state:'ready',dt:[],cpu:[],skipped:0};
  let last=0,lastVisible=false;
  const proto=XRSession.prototype, raf=proto.requestAnimationFrame;
  proto.requestAnimationFrame=function(cb){
    return raf.call(this,(t,f)=>{
      const before=performance.now(), visible=this.visibilityState==='visible';
      if(t!==last){
        if(visible && lastVisible && last && t-last>0 && t-last<250){
          sample.dt.push(t-last);
        }else if(last)sample.skipped++;
        last=t;lastVisible=visible;
      }
      sample.hz=this.frameRate;
      sample.state=this.visibilityState;
      window.xrTestSession=this;
      try{
        const result=cb(t,f);
        if(visible && window.captureEye && window.tourStats?.frames>1){
          window.captureEye=false;
          const gl=inspector.engine.gl,layer=this.renderState.baseLayer;
          const previous=gl.getParameter(gl.FRAMEBUFFER_BINDING);
          if(layer)gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
          const w=tourStats.width,h=tourStats.height,bytes=new Uint8Array(w*h*4);
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          gl.bindFramebuffer(gl.FRAMEBUFFER,previous);
          window.eyeInfo={...tourStats,err:gl.getError(),foveation:(layer||this.renderState.layers[0]).fixedFoveation};
          const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
          for(let y=0;y<h;y++)pixels.data.set(bytes.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
          ctx.putImageData(pixels,0,0);
          window.eyePNG=canvas.toDataURL('image/png').split(',')[1];
        }
        return result;
      }
      finally{if(visible)sample.cpu.push(performance.now()-before)}
    });
  };
  addEventListener('error',e=>sample.error=e.message);
  addEventListener('unhandledrejection',e=>sample.error=String(e.reason));
}
const status=`({path:location.pathname,vis:document.visibilityState,xr:!!navigator.xr,entry:document.querySelector(".pico-enter")?.innerText,stats:window.tourStats,
  controls:[...document.querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetWidth).map(b=>[b.id,b.innerText.slice(0,24)]).slice(0,12),
  bench:xrBenchStatus()})`.replace('xrBenchStatus()',`window.xrBench&&[xrBench.state,xrBench.hz,xrBench.dt.length,xrBench.skipped,xrBench.error]`);
const games={
 'keycap-courier-xr':'#xr','sprite-stack-drive':'#xrDrive','open-shanshui':'#vr',
 'citadel-downhill':'#enter','stillwater-aquarium':'#immersive','bonbon-rally':'#enterVR',
 'taohuayuan':'.pico-enter','hogwarts':'#launch','mossmere':'.pico-xr-launch button'
};
const [action,...args]=process.argv.slice(2);
const start=s=>evaluate(`(${install})();document.querySelector(${JSON.stringify(s)})?.click()`,true);
const waitFor=async (predicate,timeout=30000)=>{
  const end=Date.now()+timeout;
  do {
    try{if(await evaluate(predicate))return true}catch{}
    await sleep(350);
  }while(Date.now()<end);
  return false;
};
function report(s){
  if(!s?.dt.length)return s?.state;
  const pct=(a,p)=>+a.slice().sort((a,b)=>a-b)[Math.floor(a.length*p)].toFixed(2);
  const frames=s.dt.length;
  return {hz:s.hz,frames,skipped:s.skipped,fps:+(1000*frames/s.dt.reduce((a,b)=>a+b)).toFixed(2),
    p95:pct(s.dt,.95),long:s.dt.filter(t=>t>50).length,
    cpu50:pct(s.cpu,.5),cpu95:pct(s.cpu,.95),error:s.error};
}
async function run(game,dir){
  const selector=games[game];
  if(!selector || (dir&&!/^v[0-9]+$/.test(dir)))throw Error('unknown build');
  await evaluate('window.xrTestSession?.end().catch(()=>{});true');
  await sleep(600);
  const url=origin+(dir?dir+'/':'')+game+'/'+(game==='taohuayuan'?'wuling/?check&muted=1&t=20.5':'');
  await evaluate('location.replace('+JSON.stringify(url)+')');
  await sleep(850);
  if(!await waitFor(`location.href.startsWith(${JSON.stringify(url)}) && document.querySelector(${JSON.stringify(selector+':not(:disabled)')}) && !!navigator.xr`,105000)){
    console.log('not ready',game,await evaluate(status));return;
  }
  await sleep(1100);
  await start(selector);
  if(!await waitFor('window.xrBench?.dt.length>20',30000)){
    console.log('no frames',game,await evaluate(status));return;
  }
  await sleep(2100);
  if(game==='taohuayuan'){
    if(process.env.SHOTS){
      for(const t of process.env.SHOTS.split(',').map(Number)){
        if(!Number.isFinite(t))throw Error('invalid timestamp');
        await evaluate('inspector.seek('+t+');true');
        await sleep(850);
        await evaluate('window.eyePNG=null;window.captureEye=true');
        if(!await waitFor('!!window.eyePNG',5500))throw Error('Missing eye buffer');
        const info=await evaluate('window.eyeInfo');
        if(Math.abs(t-info.time)>.06 || info.err)throw Error('Invalid capture '+JSON.stringify(info));
        const png=await evaluate('window.eyePNG');
        writeFileSync(process.env.OUT+'/'+(dir||'base')+'-'+t+'.png',Buffer.from(png,'base64'));
        console.log(JSON.stringify(await evaluate('window.eyeInfo')));
      }
    }
    await evaluate('inspector.seek(17.5);if(inspector.play)inspector.play();else document.querySelector("#sound").play();true',true);
    await sleep(550);
  }
  await evaluate('xrBench.dt.length=xrBench.cpu.length=xrBench.skipped=0;true');
  await sleep(Number(process.env.SAMPLE_MS||10000));
  const result=await evaluate('window.xrBench');
  const tour=await evaluate('window.tourStats');
  console.log(JSON.stringify({game,dir:dir||'baseline',...report(result),tour}));
  if(process.env.PROFILE){
    await profile('enable');
    await profile('start');
    await sleep(4400);
    const {profile:{nodes}}=await profile('stop');
    const hits=new Map();
    for(const {callFrame:f,hitCount} of nodes){
      if(!hitCount)continue;
      const key=f.url.split('/').at(-1)+':'+(1+f.lineNumber)+':'+f.columnNumber+' '+f.functionName;
      hits.set(key,(hits.get(key)||0)+hitCount);
    }
    console.log([...hits.entries()].sort((a,b)=>b[1]-a[1]).slice(0,20));
    await profile('disable');
  }
  await evaluate('window.xrTestSession?.end();true');
  await sleep(850);
}
try{
 if(action==='offscreen')console.log(await evaluate(`window.inspector&&!window.tourStats?.frames?(${renderTest})() : null`));
 if(action==='features')console.log(await evaluate(`(()=>{
   const gl=[...document.querySelectorAll('canvas')].map(c=>c.getContext('webgl2')).find(Boolean);
   return {secure:isSecureContext,webNN:typeof navigator.ml,createContext:typeof navigator.ml?.createContext,
    gpu:typeof navigator.gpu,chromium:navigator.userAgent.match(/Chrome.[0-9]+/)?.[0],
    extensions:gl?.getSupportedExtensions().filter(x=>/multiview|multi_draw|clip_cull|fovea/i.test(x))};
 })()`));
 if(action==='home')await evaluate('location.replace("/")');
 if(action==='run')for(const game of args)for(const dir of (process.env.PAIR||',v1').split(','))await run(game,dir);
 if(action==='summary')console.log(report(await evaluate('window.xrBench')));
 if(action==='start')await start(args[0]);
 if(action==='stop')await evaluate('window.xrTestSession?.end();true');
 if(action==='stats')console.log(await evaluate('JSON.stringify(window.xrBench)'));
 if(action==='status'||!action)console.log(await evaluate(status));
}finally{ws.close()}
