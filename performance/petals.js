  // Bake the original cutout function once. The 3 x 3 atlas includes its authored UV gutters.
  const mask=target(g,1536,1536,false,false)
  const petals=program(g,screen,`
    in vec2 st;out vec4 frag;
    void main(){
      vec2 uv=1.+3.*st;
      vec3 tint=colorBloom(uv,vec3(.5));
      frag=vec4(tint,discardBloom(uv)?0.:1.);
    }`)
  g.bindFramebuffer(g.FRAMEBUFFER,mask.fb)
  g.viewport(0,0,mask.w,mask.h)
  g.clear(g.DEPTH_BUFFER_BIT)
  g.useProgram(petals.id)
  g.drawArrays(g.TRIANGLES,0,3)
  g.deleteProgram(petals.id)
