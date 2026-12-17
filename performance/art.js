  // Keep both art styles in linear colour until the final eye-specific pass.
  // Only the reflection uses a shared projection. Refraction reads this eye's depth.
  function artPasses(){
    const surface=water.replace('uniform vec4 boat', 'uniform mat4 projector;uniform vec4 boat')
      .replace('vec3 refl=texture',`
        vec4 q=projector*vec4(P,1.);
        vec2 reflected=.5+.5*q.xy/max(.001,q.w);
        vec3 refl=texture`)
      .replace('clamp(uv+delta','clamp(reflected+delta');
    // Same spiral footprint and integral for occlusion and brush outlines.
    const filter=finish.replace('k<12','k<6').replace('(k+1)/12.', '(k+1)/6.')
      .replace('ao,edge,z','ao*2.,edge*2.,z').replace('lens.w,ao)','lens.w,ao*2.)');
    const grade=program(g,screen,filter);
    const pigment=paint.replace('uniform int pass;', 'uniform int pass;uniform sampler2D cutouts;')
      .replace('if((k==1||k==19||k==4)&&discardBloom(uv))discard;',`
        vec2 gx=dFdx(uv),gy=dFdy(uv);
        bool masked=(k==1||k==19||k==4)&&uv.x>=1.&&uv.y>=1.;
        vec4 petal=vec4(.5);
        if(masked){
          petal=textureGrad(cutouts,(uv-1.)/3.,gx*.24,gy*.24);
          if(petal.a<.5)discard;
        }`)
      .replaceAll('colorBloom(uv,c)','(c*petal.rgb*2.)');
    return {
      hdr,surface,pigment,
      begin:()=>set(base),copyPlate,bindWater,
      finish:(xr,viewport,wet)=>resolveEye(xr,viewport,wet,grade),
      dispose:()=>g.deleteProgram(grade.id)
    };
  }
