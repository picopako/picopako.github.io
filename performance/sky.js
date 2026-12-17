  // Clouds are at infinity. Cache their radiance, never a foreground pixel or a head pose.
  const cloud=target(g,896,832,false,false)
  const cloudVP=world.vp.clone(),inverse=cloudVP.clone()
  const cloudDir=world.eye.clone(),viewDir=cloudDir.clone()
  let skyTime=-Infinity
  const dome=program(g,screen,grade+`
    in vec2 st;out vec4 frag;
    uniform mat4 inv,projector;
    uniform sampler2D cloudMap;
    void main(){
      vec4 p=inv*vec4(st*2.-1.,.7,1.);
      vec3 d=p.xyz/p.w-eye;
      vec4 q=projector*vec4(d,0.);
      vec2 uv=.5+.5*q.xy/q.w;
      if(q.w>0. && all(lessThan(abs(uv-.5),vec2(.499))))
        frag=textureLod(cloudMap,uv,0.);
      else frag=vec4(grade(sky(normalize(d))),1.);
    }`)
  function refreshSky(cut){
    const m=world.vp.elements
    viewDir.set(m[3],m[7],m[11]).normalize()
    if(!cut && Math.abs(world.time-skyTime)<.125 && viewDir.dot(cloudDir)>(art ? .982 : .997))return
    skyTime=world.time
    cloudDir.copy(viewDir)
    cloudVP.copy(world.vp)
    const a=cloudVP.elements
    for(let k=0;k<16;k+=4){a[k]*=art ? .66 : .77;a[k+1]*=art ? .72 : .8}
    g.bindFramebuffer(g.FRAMEBUFFER,cloud.fb)
    g.viewport(0,0,cloud.w,cloud.h)
    g.clear(g.DEPTH_BUFFER_BIT)
    setup(sky)
    g.uniformMatrix4fv(sky.inv,false,inverse.copy(cloudVP).invert().elements)
    g.drawArrays(g.TRIANGLES,0,3)
    return true
  }
