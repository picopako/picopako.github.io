import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dirs=process.argv.slice(2).map(s=>resolve(s));
const source=(i,path)=>readFileSync(dirs[i]+'/'+path,'utf8');
const moduleAt=(i,path)=>import(pathToFileURL(dirs[i]+'/'+path));
const THREE=await moduleAt(0,'open-shanshui/vendor/three.module.js');

function time(test){
  for(let i=0;i<50;i++)test(i);
  const samples=[];
  for(let i=0;i<240;i++){
    const begin=performance.now();
    test(i);
    samples.push(performance.now()-begin);
  }
  samples.sort((a,b)=>a-b);
  return [samples[120],samples[228]].map(n=>+n.toFixed(3));
}
for(const path of ['mossmere/assets/three-BT1xzvM9.js','hogwarts/engine/BL5ICTOK.js',
  'citadel-downhill/assets/xr-D-y9Hl1M.js','stillwater-aquarium/assets/aquascape-Cy4-u17r.js']){
  const trees=dirs.map((_,i)=>{
    const src=source(i,path);
    const start=src.indexOf(i?'_picoSyncLocal(){':'updateMatrix(){this.matrix.compose');
    const methods=src.slice(start,src.indexOf('toJSON(',start));
    const Node=Function('Base','return class extends Base {'+methods+'}')(THREE.Object3D);
    const root=new Node();
    const nodes=Array.from({length:1400},(_,k)=>{
      const n=new Node();
      n.position.set(k*.12,k,-k);
      n.pivot=null;
      root.add(n);return n;
    });
    root.pivot=null;
    for(let k=50;k<nodes.length;k++)nodes[k%50].add(nodes[k]);
    return {root,nodes};
  });
  const update=({root,nodes},i)=>{
    const n=nodes[11];
    n.rotation.y=i*.03;
    nodes[10].scale.setScalar(1+i%3);
    if(i%7===0){root.position.x=i;root.updateWorldMatrix(false,false)}
    if(i%5===0)nodes[5+i%4].add(nodes[313]);
    nodes[45].matrixAutoUpdate=i%5!==0;
    if(i%5===0){nodes[45].matrix.makeTranslation(i,1,2);nodes[45].matrixWorldNeedsUpdate=true}
    nodes[48].position.z=i;nodes[48].updateMatrix();
    nodes[44].pivot=new THREE.Vector3(1,i,3);
    nodes[44].rotation.x=i*.2;
    for(let k=55;k<155;k++)nodes[k].position.x=i;
    root.updateMatrixWorld(i%12===0);
  };
  for(let i=0;i<28;i++){
    for(const tree of trees)update(tree,i);
    trees[0].nodes.forEach((n,k)=>assert.deepEqual(trees[1].nodes[k].matrixWorld.elements,n.matrixWorld.elements));
  }
  console.log(path,'1400 nodes median,p95 ms',trees.map(tree=>time(i=>update(tree,i))));
}
const cull=dirs.map((_,i)=>{
  const mod={exports:{}};
  Function('module',source(i,'bonbon-rally/pico.js'))(mod);
  return mod.exports.cullScenery;
});
function attribute(n,itemSize){
  return {itemSize,array:new Float32Array(n*itemSize),updateRanges:[],
    clearUpdateRanges(){this.updateRanges=[]},addUpdateRange(start,count){this.updateRanges.push({start,count})}};
}
const n=4096;
const matrices=Float32Array.from({length:n*16},(_,k)=>80*Math.sin(k*3.7));
const colors=Float32Array.from({length:n*3},(_,k)=>Math.abs(Math.cos(k)));
const radii=Float32Array.from({length:n},(_,k)=>k%8+1);
function mesh(){return {instanceMatrix:attribute(n,16),instanceColor:attribute(n,3)}}
const cars=cull.map(fn=>{
  const obj=mesh(),far=mesh(),near=new Uint8Array(n);
  const lod={profile:{near:24,range:1},batches:new Map([[obj,{near,far}]])};
  const camera={userData:{lod},rotation:{y:0},position:{x:0,z:0},fov:80,aspect:1.5};
  const batches=[{obj,matrices,colors,radii}];
  return {obj,far,near,run(i){
    camera.rotation.y=i*.004;camera.position.z=i*.01;
    fn(batches,camera);
  }};
});
let bytes=[0,0];
for(let i=0;i<90;i++){
  cars.forEach((car,k)=>car.run(i<30?0:i));
  assert.deepEqual(cars[0].near,cars[1].near);
  for(const name of ['obj','far']){
    const [a,b]=cars.map(c=>c[name]);
    assert.equal(a.count,b.count);
    for(const attr of ['instanceMatrix','instanceColor']){
      const len=a.count*a[attr].itemSize;
      assert.deepEqual(a[attr].array.subarray(0,len),b[attr].array.subarray(0,len));
      if(i%8!==4)[a,b].forEach((m,k)=>{
        for(const r of m[attr].updateRanges)bytes[k]+=r.count*4;
        m[attr].clearUpdateRanges();
      });
    }
  }
}
console.log('Rally bytes',bytes,'stationary',cars.map(c=>time(()=>c.run(0))),'moving',cars.map(c=>time(i=>c.run(i))));
assert.ok(bytes[1]<bytes[0]);

const water=dirs.map((_,i)=>{
  const s=source(i,'stillwater-aquarium/assets/aquascape-Cy4-u17r.js');
  return Function(s.slice(s.indexOf('function mM(s,t,e)'),s.indexOf('function xM({size:'))+';return [_M,gM()]')();
});
const school=Array.from({length:38},(_,i)=>({phase:i*.6,v:{x:Math.cos(i),z:Math.sin(i*2)},
  p:{x:3*Math.sin(i),y:1.6*Math.cos(i*3),z:1.8*Math.sin(i*7)}}));
const tanks=water.map(()=>new Float32Array(64*64));
const opts={size:64,width:6,depth:3.6,waterY:1.72,dt:1/90};
for(let i=0;i<25;i++){
  opts.time=i/15;
  const energy=water.map(([wake,grid],k)=>{
    grid.update(school,opts.time);
    return wake(school,tanks[k],opts);
  });
  assert.equal(energy[0],energy[1]);
  assert.deepEqual(...tanks);
  for(let k=0;k<50;k++){
    const point={x:k/9-3,y:Math.sin(k),z:Math.cos(k)};
    assert.deepEqual(...water.map(([,grid])=>grid.sample(point)));
  }
}
console.log('water ms',water.map(([wake],k)=>time(()=>wake(school,tanks[k],opts))));

const vox=await Promise.all(dirs.map((_,i)=>moduleAt(i,'sprite-stack-drive/xr-diorama.mjs')));
const size=12**3,voxels={w:12,h:12,n:12,area:144,
  occ:Uint8Array.from({length:size},(_,i)=>Number(i%3!==0)),
  rgb:Uint8Array.from({length:size*3},(_,i)=>i%255)};
const original=vox[0].meshVolume(voxels), indexed=vox[1].meshVolume(voxels,true);
const indices=vox[1].faceIndices(indexed.length/24);
assert.deepEqual(original,Float32Array.from({length:indices.length*6},(_,i)=>indexed[indices[Math.floor(i/6)]*6+i%6]));
console.log('voxel vertices',original.length/6,indexed.length/6);
