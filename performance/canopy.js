// Pack only referenced vertices across shared foliage levels. A single VAO lets ANGLE submit different
// static scenery and foliage together without duplicating their instances.
function packCanopy(gl,items,attribute){
  const ext=gl.getExtension('WEBGL_multi_draw')
  if(!ext)return
  const classic=gl.canvas.dataset.style!=='petal'
  const meshes=items.filter(o=>!o.morph&&o.ranges[2].len&&
    ([1,4,7,8,17,19].includes(o.kind)||classic&&[0,6,11,16,18].includes(o.kind)||o.kind===9&&o.ranges[2].len<150000))
  const parts=[]
  for(const o of meshes){
    const ranges=new Set([o.fieldRange||o.ranges[2]])
    if(classic&&gl.canvas.dataset.style!=='real'&&o.fieldRange)ranges.add(o.ranges[2])
    if(classic&&[1,4,7,16].includes(o.kind))ranges.add(o.ranges[1])
    for(const range of ranges)parts.push({o,range})
  }
  if(!parts.length || parts.length>gl.getParameter(gl.MAX_TEXTURE_SIZE))return
  const length=parts.reduce((sum,part)=>sum+part.range.len,0)
  const indices=new Uint32Array(length)
  const packed=new Uint32Array(length*5)
  let cursor=0,vertex=0,previous,remap
  for(const {o,range} of parts){
    const {at,len}=range
    const Index=o.long?Uint32Array:Uint16Array
    const src=new Index(o.indices.buffer,o.indices.byteOffset+at,len)
    const raw=new DataView(o.vertices.buffer,o.vertices.byteOffset,o.vertices.byteLength)
    if(previous!==o){previous=o;remap=new Uint32Array(o.n)}
    range.canopyAt=cursor*4
    for(let j=0;j<len;j++){
      const v=src[j]
      if(!remap[v]){
        for(let k=0;k<5;k++)packed[vertex*5+k]=raw.getUint32(v*20+k*4,true)
        remap[v]=++vertex
      }
      indices[cursor++]=remap[v]-1
    }
  }
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  upload(gl,gl.ARRAY_BUFFER,packed.subarray(0,vertex*5))
  attribute(0,4,gl.UNSIGNED_SHORT,false,20,0)
  attribute(1,4,gl.BYTE,true,20,8)
  attribute(2,4,gl.UNSIGNED_BYTE,true,20,12)
  attribute(3,2,gl.HALF_FLOAT,false,20,16)
  upload(gl,gl.ELEMENT_ARRAY_BUFFER,indices)
  gl.bindVertexArray(null)
  return {vao,ext,capacity:parts.length}
}
