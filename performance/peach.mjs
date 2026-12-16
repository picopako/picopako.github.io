import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [base,optimized]=process.argv.slice(2).map(dir=>resolve(dir,'taohuayuan/wuling'));
globalThis.window=globalThis;
globalThis.location={protocol:'http:'};
globalThis.matchMedia=()=>({matches:false});
globalThis.document={createElement:()=>({remove(){}}),head:{appendChild(el){
  Function(readFileSync(el.src.split('?')[0],'utf8'))(); el.onload();
}}};
globalThis.fetch=async file=>new Response(readFileSync(file));
const {loadWorld}=await import(pathToFileURL(base+'/load.js'));
const modules=await Promise.all([base,optimized].map(path=>import(pathToFileURL(path+'/scene.js'))));
const data=await loadWorld(base+'/scene',()=>{});
const scenes=modules.map(({Scene})=>{
  const s=new Scene({...data,geometry:data.geometry.slice(0)});
  s.uploadShape=()=>{};
  return s;
});
assert.ok(scenes[1].visibility);
const control={zoom:1,yaw:0,pitch:0,x:0,y:0};
function frame(s,time,verify){
  s.update(time,1.12,control);
  const result=[];
  for(const pass of [1,2,0,2,0,3]){
    if(pass===0)s.vp.elements[8]+=.048;
    const {draws,cursor}=s.gather(pass%3,pass===3);
    if(verify)result.push([draws.map(({o,count,first,range})=>[o.id,count,first,range.at,range.len]),
      (s.stream||s.mtx).slice(0,s.stream?cursor/12:cursor)]);
  }
  return result;
}
for(const fast of [false,true]){
  control.fast=fast;
  control.detail=fast ? .28 : .85;
  for(const s of scenes)s.stream=fast?new Int32Array(s.capacity):null;
  for(const time of [0,.01,5,11,20,32,50,59,75,90,112.6,118,130,158,173,196,220,245,246]){
    control.yaw=Math.sin(time)*.4;
    assert.deepEqual(frame(scenes[1],time,true),frame(scenes[0],time,true));
  }
  const samples=[[],[]];
  for(let i=-80;i<360;i++){
    const time=(Math.floor((i+80)/40)*19)+(i+80)/90;
    for(const k of [i&1,1-(i&1)]){
      const t=performance.now();
      frame(scenes[k],time,false);
      if(i>=0)samples[k].push(performance.now()-t);
    }
  }
  console.log({fast,instances:scenes[0].capacity,ms:samples.map(report)});
}
function report(a){
  a.sort((x,y)=>x-y);
  return {median:+a[a.length>>1].toFixed(3),p95:+a[Math.floor(a.length*.95)].toFixed(3)};
}
// Unsupported or disabled WASM must still exercise the original scalar culling.
scenes[1].visibility=null;
for(const time of [0,20.5,125])assert.deepEqual(frame(scenes[1],time,true),frame(scenes[0],time,true));
