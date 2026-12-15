  // Source transforms and colours are immutable. A repeated slot needs no copy or GPU write.
  const written=new WeakMap()
  function prepareSlots(mesh,matrices,colors){
    const out=mesh.instanceMatrix.array
    let cache=written.get(mesh)
    if(!cache || cache.out!==out || cache.matrices!==matrices || cache.colors!==colors ||
       cache.rgb!==mesh.instanceColor?.array){
      cache={mesh,out,matrices,colors,rgb:mesh.instanceColor?.array,
        ids:new Uint32Array(out.length/16),first:Infinity,last:0}
      written.set(mesh,cache)
    }
    return cache
  }
  function writeInstance(cache,id){
    const index=cache.mesh.count++
    if(cache.ids[index]===id+1)return
    cache.ids[index]=id+1
    cache.first=Math.min(cache.first,index)
    cache.last=index+1
    const {out,matrices,colors}=cache
    for(let k=0;k<16;k++)out[index*16+k]=matrices[id*16+k]
    if(colors)for(let k=0;k<3;k++)cache.rgb[index*3+k]=colors[id*3+k]
  }

  function upload(mesh){
    const cache=written.get(mesh)
    if(!cache || !cache.last)return
    for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
      if(!attribute)continue
      // A culled object may still have an upload waiting for the next render.
      let first=cache.first*attribute.itemSize, end=cache.last*attribute.itemSize
      for(const range of attribute.updateRanges||[]){
        first=Math.min(first,range.start)
        end=Math.max(end,range.start+range.count)
      }
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(first,end-first)
      attribute.needsUpdate=true
    }
    cache.first=Infinity
    cache.last=0
  }
