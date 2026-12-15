// Contiguous scratch space for all the cells touched by one fish. Preserve row order,
// double precision, the mean subtraction and each write to the original Float32 grid.
let wakeWeights=new Float64Array(0)
function _M(fish,velocity,{size,width,depth,waterY,time,dt}){
  if(wakeWeights.length<size*size)wakeWeights=new Float64Array(size*size)
  let energy=0
  for(const body of fish){
    const speed=Math.hypot(body.v.x,body.v.z)
    if(speed<.001)continue
    const y=Math.max(.05,waterY-body.p.y)
    const strength=.16*speed*speed*Math.exp(-y*2.1)*dt
    const dx=body.v.x/speed,dz=body.v.z/speed
    const x=body.p.x-dx*.16,z=body.p.z-dz*.16
    const radius=.1+y*.12, n=size-1
    const range=Math.ceil(radius/Math.min(width,depth)*n*3)
    const centerX=Math.round((x/width+.5)*n),centerZ=Math.round((.5-z/depth)*n)
    const x0=Math.max(1,centerX-range),x1=Math.min(n-1,centerX+range)
    const z0=Math.max(1,centerZ-range),z1=Math.min(n-1,centerZ+range)
    const stroke=Math.sin(time*15+body.phase)
    let sum=0,count=0
    for(let row=z0;row<=z1;row++){
      const b=(.5-row/n)*depth-z
      for(let col=x0;col<=x1;col++){
        const a=(col/n-.5)*width-x
        const along=a*dx+b*dz,across=-a*dz+b*dx
        const w=(across/radius*stroke+along/radius*.35)*Math.exp(-(along*along+across*across)/(radius*radius))
        wakeWeights[count++]=w
        sum+=w
      }
    }
    const mean=sum/Math.max(1,count)
    let index=0
    for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){
      const amount=(wakeWeights[index++]-mean)*strength
      velocity[row*size+col]+=amount
      energy+=amount*amount
    }
  }
  return energy
}
