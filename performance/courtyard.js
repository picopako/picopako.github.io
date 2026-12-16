// The two late sets were built for forward-facing cameras. Close the open
// back with the opposite tiled wall and trees from the same courtyard.
function encloseCourtyards(scene){
  const extras=[]
  for(const id of [1090,1106]){
    const wall=scene.items.find(o=>o.id===id)
    if(!wall||wall.kind!==16||wall.long)throw Error('Check courtyard geometry')
    const center=scene.m.subarray(wall.ids[0]*12,wall.ids[0]*12+12)
    const back=id===1090?9:6.5
    const vertices=wall.vertices.slice()
    const v=new DataView(vertices.buffer)
    const front=i=>wall.offset[1]+v.getUint16(i*20+2,true)*wall.extent[1]>back-.55
    const src=new Uint16Array(wall.indices.buffer,wall.indices.byteOffset,wall.ranges[0].len)
    const indices=[]
    for(let i=0;i<src.length;i+=3){
      if(front(src[i])&&front(src[i+1])&&front(src[i+2]))indices.push(src[i],src[i+1],src[i+2])
    }
    for(let i=0;i<vertices.length;i+=20){
      for(let j=0;j<2;j++){
        v.setUint16(i+j*2,65535-v.getUint16(i+j*2,true),true)
        v.setInt8(i+8+j,-v.getInt8(i+8+j))
      }
    }
    const range={at:0,len:indices.length}
    const offset=[-wall.offset[0]-65535*wall.extent[0],
      -wall.offset[1]-65535*wall.extent[1]+back-9.85,wall.offset[2]]
    scene.items.push({...wall,id:-id,vertices,offset,indices:new Uint8Array(new Uint16Array(indices).buffer),
      ranges:[range,range,range],y:-9.85,r:9,extension:true})
    // Instance all three parts of the same tree with one transform, so the
    // trunk, branches and leaves stay aligned. Leave the main sightline clear.
    for(const [dx,dy,scale] of [[-4.7,-11,.94],[3.9,-11.4,1.23],[7.8,-7.8,.86],[-7.9,-5.8,1.14]]){
      for(let part=0;part<3;part++){
        const o=scene.items.find(o=>o.id===15+part)
        const original=scene.m.subarray((wall.ids[0]+1+part)*12,(wall.ids[0]+2+part)*12)
        const m=original.slice()
        for(let j=0;j<9;j++)m[j]*=scale
        m[9]=center[9]+dx;m[10]=center[10]+dy;m[11]*=scale
        const next=scene.m.length/12+extras.length
        extras.push(m)
        o.ids.push(next)
      }
    }
  }
  const m=new Float32Array(scene.m.length+extras.length*12)
  m.set(scene.m)
  extras.forEach((a,i)=>m.set(a,scene.m.length+i*12))
  scene.m=m
  for(const o of scene.items)if(o.bins[0].length<o.ids.length)o.bins=o.bins.map(()=>new Int32Array(o.ids.length))
}
