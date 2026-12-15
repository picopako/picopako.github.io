function createVisibility(scene) {
  try {
    const bytes=Uint8Array.from(atob('__WASM__'), ch=>ch.charCodeAt(0));
    const {memory,__heap_base,transform,filter}=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    let top=__heap_base.value;
    const reserve=bytes=>{const ptr=top;top+=Math.ceil(bytes/8)*8;return ptr;};
    const n=scene.items.length, count=scene.capacity;
    const groups=reserve(n*40), ids=reserve(count*4), matrices=reserve(scene.m.byteLength);
    const world=reserve(count*32), planes=reserve(6*32), out=reserve((count+n)*4);
    if(top>memory.buffer.byteLength)memory.grow(Math.ceil((top-memory.buffer.byteLength)/65536));
    const u32=new Uint32Array(memory.buffer), f64=new Float64Array(memory.buffer);
    const input=new Float32Array(memory.buffer,matrices,scene.m.length);
    const visible=new Uint32Array(memory.buffer,out,count+n);
    const bounds=new Float64Array(memory.buffer,world,count*4);
    const offsets=new Uint32Array(memory.buffer,ids,count);
    let j=0;
    scene.items.forEach((o,i)=>{
      const g=groups+i*40;
      o.listStart=j+i;
      u32[g/4]=j;
      for(const id of o.ids)offsets[j++]=id*12;
      u32[g/4+1]=j;
      f64.set([o.x,o.y,o.z,o.r],g/8+1);
    });
    let dirty=true;
    return {bounds,offsets,visible,
      sample(){dirty=true},
      cull(frustum){
        // The mobile renderer reuses a padded draw list. Transform only on a new cull.
        if(dirty){
          input.set(scene.m);
          transform(n,groups,ids,matrices,world);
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
