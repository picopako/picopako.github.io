function createVisibility(scene) {
  try {
    const bytes=Uint8Array.from(atob('__WASM__'), ch=>ch.charCodeAt(0));
    const {memory,__heap_base,transform,filter}=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    let top=__heap_base.value;
    const reserve=bytes=>{const ptr=top;top+=Math.ceil(bytes/8)*8;return ptr;};
    const n=scene.items.length, count=scene.capacity;
    // Classify groups so static scenery transforms only once instead of every animation tick.
    const instCount=scene.m.length/12;
    const animMask=new Uint8Array(instCount);
    const breezeMask=new Uint8Array(instCount);
    const {fields,breezeInt}=scene.raw;
    for(let j=0;j<fields[1];j++)animMask[fields[0]+j]=1;
    if(scene.tracks?.animated)for(const idx of scene.tracks.animated)if(idx<instCount)animMask[idx]=1;
    for(let i=0;i<breezeInt.length;i+=4)if(breezeInt[i]<instCount)breezeMask[breezeInt[i]]=1;
    const fastGroups=[], fullGroups=[];
    scene.items.forEach((o,i)=>{
      let hasAnim=false, hasBreeze=false;
      for(const id of o.ids){
        if(animMask[id])hasAnim=true;
        if(breezeMask[id])hasBreeze=true;
        if(hasAnim&&hasBreeze)break;
      }
      if(hasAnim)fastGroups.push(i);
      if(hasAnim||hasBreeze)fullGroups.push(i);
    });
    const groups=reserve(n*40), fastPtr=reserve(fastGroups.length*40), fullPtr=reserve(fullGroups.length*40);
    const ids=reserve(count*4), matrices=reserve(scene.m.byteLength);
    const world=reserve(count*32), planes=reserve(6*32), out=reserve((count+n)*4);
    if(top>memory.buffer.byteLength)memory.grow(Math.ceil((top-memory.buffer.byteLength)/65536));
    const u32=new Uint32Array(memory.buffer), f64=new Float64Array(memory.buffer);
    const input=new Float32Array(memory.buffer,matrices,scene.m.length);
    const visible=new Uint32Array(memory.buffer,out,count+n);
    const bounds=new Float64Array(memory.buffer,world,count*4);
    const offsets=new Uint32Array(memory.buffer,ids,count);
    let j=0;
    const groupRange=new Uint32Array(n*2);
    scene.items.forEach((o,i)=>{
      const g=groups+i*40;
      o.listStart=j+i;
      groupRange[i*2]=j;
      u32[g/4]=j;
      for(const id of o.ids)offsets[j++]=id*12;
      groupRange[i*2+1]=j;
      u32[g/4+1]=j;
      f64.set([o.x,o.y,o.z,o.r],g/8+1);
    });
    const fillSubset=(ptr,list)=>{
      list.forEach((idx,k)=>{
        const g=ptr+k*40, o=scene.items[idx];
        u32[g/4]=groupRange[idx*2];
        u32[g/4+1]=groupRange[idx*2+1];
        f64.set([o.x,o.y,o.z,o.r],g/8+1);
      });
    };
    fillSubset(fastPtr,fastGroups);
    fillSubset(fullPtr,fullGroups);
    let dirty=true, initialized=false, prevDynamicFull=true;
    return {bounds,offsets,visible,
      sample(dynamicFull=true){
        dirty=true;
        if(dynamicFull!==prevDynamicFull){initialized=false;prevDynamicFull=dynamicFull;}
      },
      cull(frustum){
        // The mobile renderer reuses a padded draw list. Transform only on a new cull.
        if(dirty){
          input.set(scene.m);
          if(!initialized){
            transform(n,groups,ids,matrices,world);
            initialized=true;
          }else if(prevDynamicFull){
            if(fullGroups.length)transform(fullGroups.length,fullPtr,ids,matrices,world);
          }else{
            if(fastGroups.length)transform(fastGroups.length,fastPtr,ids,matrices,world);
          }
          dirty=false;
        }
        let p=planes/8;
        for(const {normal,constant} of frustum){
          f64[p++]=normal.x;f64[p++]=normal.y;f64[p++]=normal.z;f64[p++]=constant;
        }
        filter(n,groups,world,planes,out);
      }
    };
  } catch(error) {
    console.warn('Using JS visibility',error);
    return null;
  }
}