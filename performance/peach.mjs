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
  const s=new Scene({...data,geometry:data.geometry.slice(0),tracks:data.tracks.slice(0)});
  s.uploadShape=()=>{};
  return s;
});
assert.ok(scenes[1].visibility);
// Normalise the intentional LOD and geometry repairs in the reference. Compare all
// other draws, including which boat and pavilion instances made it through visibility.
const referenceHull=scenes[0].items.find(o=>o.id===718);
referenceHull.ranges.fill(referenceHull.ranges[0]);
for(const id of [1121,1122,1123,1125,518,530,542,550]){
  const ref=scenes[0].items.find(o=>o.id===id);
  if(ref)ref.ranges[2]=ref.ranges[1];
  const opt=scenes[1].items.find(o=>o.id===id);
  assert.equal(opt.ranges[2],opt.ranges[1],`LOD2 repair missing for mesh ${id}`);
}
for(const id of [515,528,539,547]){
  const ref=scenes[0].items.find(o=>o.id===id);
  if(ref)ref.ranges.fill(ref.ranges[0]);
  const opt=scenes[1].items.find(o=>o.id===id);
  assert.equal(opt.ranges[2],opt.ranges[0],`Wall repair missing for mesh ${id}`);
}
for(const id of [587,588]){
  const ref=scenes[0].items.find(o=>o.id===id);
  const opt=scenes[1].items.find(o=>o.id===id);
  assert.ok(opt.n>ref.n+1000,`Sculpted roast chicken missing for mesh ${id}`);
  assert.equal(opt.ranges[2],opt.ranges[1],`Table feast LOD2 repair missing for mesh ${id}`);
  ref.ranges=opt.ranges;
}
for(const id of [1121,1122,1123,1124,1125]){
  const ref=scenes[0].items.find(o=>o.id===id);
  if(ref)ref.landmark=true;
}
// Mirror the intentional farming-villager hand wrist shift on the reference so
// all other 34,997 instances stay verified bit-for-bit.
const refUpdate=scenes[0].update.bind(scenes[0]);
scenes[0].update=(...args)=>{
  refUpdate(...args);
  const shifts=scenes[1]._handShifts||[];
  for(const {farmerInst,handInst,delta:[dx,dy,dz]} of shifts){
    const fk=farmerInst*12,hk=handInst*12,m=scenes[0].m;
    if(m[fk+11]<-200||m[hk+11]<-200)continue;
    m[hk+9]+=m[fk]*dx+m[fk+3]*dy+m[fk+6]*dz;
    m[hk+10]+=m[fk+1]*dx+m[fk+4]*dy+m[fk+7]*dz;
    m[hk+11]+=m[fk+2]*dx+m[fk+5]*dy+m[fk+8]*dz;
  }
};
function checkHull(scene,id){
  const hull=scene.items.find(o=>o.id===id);
  assert.equal(hull.kind,7);
  assert.equal(hull.ranges[0].len,66606);
  for(const range of hull.ranges)assert.equal(range,hull.ranges[0]);
}
checkHull(scenes[1],718);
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

// XR needs objects outside the film's crop. Check the actual submissions,
// including embedded props whose parent mesh is still visible at low detail.
const roomScene=new modules[1].Scene({...data,geometry:data.geometry.slice(0),tracks:data.tracks.slice(0),extend:true});
roomScene.uploadShape=()=>{};
roomScene.immersive=true;
function inspectShot(time,yaw=0){
  const fast=time<200;
  const s=roomScene;
  s.update(time,1.08,{...control,fast,detail:fast ? .28 : 1,yaw});
  const a=s.vp.elements;
  for(let k=0;k<16;k+=4){a[k]*=18/s.v[3]*.76;a[k+1]*=18/s.v[3]*.82}
  s.stream=fast?new Int32Array(s.capacity):null;
  return s.gather(0).draws;
}
function coverage(){
  const blooms=inspectShot(25);
  assert.ok(blooms.some(({o,range})=>o.kind===1&&range===o.ranges[0]&&range.len>o.ranges[2].len));
  const aerial=inspectShot(84);
  const count=k=>aerial.reduce((n,{o,count})=>n+(o.kind===k?count:0),0);
  assert.ok(count(4)>6000&&count(19)>1500&&count(1)>300);
  for(const [time,id] of [[209,1091],[227,1107],[235,1107]]){
    assert.ok(inspectShot(time).some(({o,range})=>o.id===id&&range===o.ranges[0]));
    assert.ok(inspectShot(time,Math.PI).some(({o})=>o.extension));
  }
  // Verify lakeside pavilion supports stay intact from afar and angled views,
  // and close-up faces, working hands, and banquet dishes keep full detail.
  for(const [time,yaw] of [[84,0],[95,0],[104,0.45]]){
    const pav=inspectShot(time,yaw);
    for(const id of [1122,1123,1125]){
      assert.ok(pav.some(({o,range})=>o.id===id&&range===o.ranges[1]),`Pavilion ${id} missing or broken at t=${time}`);
    }
  }
  const farm=inspectShot(117);
  for(const id of [757,801,802])assert.ok(farm.some(({o,range})=>o.id===id&&range===o.ranges[0]),`Farming ${id} not LOD0`);
  const feast=inspectShot(160);
  for(const id of [849,854,587])assert.ok(feast.some(({o,range})=>o.id===id&&range===o.ranges[0]),`Feast ${id} not LOD0`);
  return [count(4),count(19),count(1)];
}
const visible=coverage();
assert.deepEqual(coverage(),visible);
roomScene.visibility=null;
assert.deepEqual(coverage(),visible);
console.log('Aerial grass, distant treetops, foliage',visible);
