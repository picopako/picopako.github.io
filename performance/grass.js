// Keep each field clump in place. Far away, broad tapered blades preserve
// coverage at subpixel sizes. Reuse its original transform, palette and height.
function fieldBlades(o){
  if(o.kind!==4||o.morph||o.long||o.n>65000||o.extent[2]*65535>.85||o.ranges[2].len<72)return
  const count=24
  const vertices=new Uint8Array(o.vertices.length+count*60)
  vertices.set(o.vertices)
  const view=new DataView(vertices.buffer)
  const indices=new Uint8Array(o.indices.length+count*6)
  indices.set(o.indices)
  const range=new Uint16Array(indices.buffer,o.indices.length,count*3)
  let seed=o.id*79
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<count;i++){
    const angle=2.39996*i+o.id
    const r=.37*Math.sqrt((i+.5)/count)
    const x=.5+Math.cos(angle)*r,y=.5+Math.sin(angle)*r
    const a=random()*6.2832,u=Math.cos(a),v=Math.sin(a)
    const width=.035+.038*random(),height=.48+.51*random()
    const sample=Math.floor(random()*o.n)*20
    for(let j=0;j<3;j++){
      const k=o.n+i*3+j,p=k*20,tip=j===2
      range[i*3+j]=k
      const sign=j===0?-1:1
      const dx=tip?-.1*v:sign*width*u
      const dy=tip?.1*u:sign*width*v
      view.setUint16(p,(x+dx)*65535,true)
      view.setUint16(p+2,(y+dy)*65535,true)
      view.setUint16(p+4,tip?65535*height:0,true)
      view.setUint16(p+6,view.getUint16(sample+6,true),true)
      view.setInt8(p+8,v*88);view.setInt8(p+9,-u*88);view.setInt8(p+10,91)
      for(let c=12;c<15;c++)vertices[p+c]=Math.min(255,vertices[sample+c]*(tip?1.08:.85))
      vertices[p+15]=255
    }
  }
  o.fieldRange={at:o.indices.length,len:range.length}
  o.vertices=vertices;o.indices=indices;o.n+=count*3
}
