  const canopy=world.canopy
  let grove=null
  if(canopy){
    try{
      const vs=vert.replace('uniform vec4 origin,stepSize;','uniform highp sampler2D drawInfo;')
        .replace('int id=int(origin.w)',`
          vec4 origin=texelFetch(drawInfo,ivec2(0,gl_DrawID),0);
          vec4 stepSize=texelFetch(drawInfo,ivec2(1,gl_DrawID),0);
          int id=int(origin.w)`)
      grove=program(g,vs,litSource)
    }catch(e){console.warn('Individual canopy draws',e)}
  }
  const capacity=grove?canopy.capacity:0
  const offsets=new Int32Array(capacity),sizes=new Int32Array(capacity)
  const instances=new Int32Array(capacity),info=new Float32Array(capacity*8)
  let tiles=0,metadata
  if(grove){
    metadata=g.createTexture()
    g.activeTexture(g.TEXTURE7)
    g.bindTexture(g.TEXTURE_2D,metadata)
    g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,2,capacity)
    for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.NEAREST)
  }
  function batchCanopy(){
    tiles=0
    if(!grove)return
    for(const draw of groups){
      const {o,range,first,count}=draw
      if(o.canopyAt===undefined||range!==o.ranges[2])continue
      const at=tiles*8
      info.set(o.offset,at);info[at+3]=first
      info.set(o.extent,at+4);info[at+7]=0
      offsets[tiles]=o.canopyAt
      sizes[tiles]=range.len
      instances[tiles]=count
      draw.packed=true
      tiles++
    }
    if(!tiles)return
    g.activeTexture(g.TEXTURE7)
    g.bindTexture(g.TEXTURE_2D,metadata)
    g.texSubImage2D(g.TEXTURE_2D,0,0,0,2,tiles,g.RGBA,g.FLOAT,info)
  }
