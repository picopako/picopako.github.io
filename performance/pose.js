  // Keep a padded stereo pair at the film cadence. On every display tick,
  // transform each ray from the current eye into that eye's previous image.
  // A rotated frustum is convex: if all four corners fit, the interior fits.
  function stereoFilm(){
    const present=program(g,screen,`
      in vec2 st;out vec4 frag;
      uniform sampler2D picture;
      uniform mat4 rays;
      uniform float side;
      void main(){
        vec4 q=rays*vec4(st*2.-1.,0.,1.);
        vec2 uv=.5+.5*q.xy/q.w;
        // Recover fine ink edges lost in the second bilinear filter.
        // Stay inside this eye even at the shared texture seam.
        vec2 stepUV=1./vec2(textureSize(picture,0));
        vec2 pos=vec2((uv.x+side)*.5,uv.y);
        pos.x=clamp(pos.x,.5*side+1.5*stepUV.x,.5*(side+1.)-1.5*stepUV.x);
        vec3 c=texture(picture,pos).rgb;
        vec3 around=textureOffset(picture,pos,ivec2(1,0)).rgb+
                    textureOffset(picture,pos,ivec2(-1,0)).rgb+
                    textureOffset(picture,pos,ivec2(0,1)).rgb+
                    textureOffset(picture,pos,ivec2(0,-1)).rgb;
        frag=vec4(c+clamp(.66*(c-.25*around),-.061,.061),1.);
      }`);
    const eyes=[0,1].map(()=>({
      projection:new Matrix4(),rotation:new Matrix4(),stored:new Matrix4(),rays:new Matrix4(),
      position:new Vector3(),viewport:{}
    }));
    const inverse=new Matrix4(),point=new Vector3();
    const film={views:eyes};
    let pair,last=-Infinity,detail,turn,previous,late=0,stable=0,pressure=0;
    function fits(eye){
      const m=eye.rays.elements;
      for(let y=-1;y<=1;y+=2)for(let x=-1;x<=1;x+=2){
        const w=m[3]*x+m[7]*y+m[15];
        if(Math.abs(m[0]*x+m[4]*y+m[12])>.997*w||
           Math.abs(m[1]*x+m[5]*y+m[13])>.997*w)return false;
      }
      return true;
    }
    function display(seconds,control,xr){
      const dt=xr.timestamp-previous;
      previous=xr.timestamp;
      // Adapt only after repeated misses. Rebuild buffers infrequently and
      // recover more slowly than we reduce load. UI stays at XR resolution.
      if(dt>0&&dt<200){
        const missed=dt>1450/(xr.hz||90);
        late=missed?late+3:Math.max(0,late-1);
        stable=missed?0:stable+1;
        if(late>=12){pressure=Math.min(2,pressure+1);late=0}
        if(stable>=180){pressure=Math.max(0,pressure-1);stable=0}
      }
      const scale=control.detail>1 ? 1.15 : control.detail<.5 ? .93 : [1.08,.90,.75][pressure];
      const w=Math.round(xr.width*scale),h=Math.round(xr.height*scale);
      const age=seconds-last;
      let fresh=!pair||pair.w!==2*w||pair.h!==h||turn!==xr.turn||detail!==control.detail||
        age<0||age+1e-6>=(control.detail>1?1/45:pressure?1/24:1/30);
      if(!fresh&&age>0){
        for(let k=Math.floor(last*24)+2;k<=Math.floor(seconds*24)+1;k++)
          if(world.raw.cuts.has(k))fresh=true;
      }
      for(let i=0;i<2;i++){
        const eye=eyes[i],view=xr.views[i];
        eye.transform=view.transform;
        eye.projection.fromArray(view.projectionMatrix);
        eye.rotation.fromArray(view.transform.matrix);
        point.setFromMatrixPosition(eye.rotation);
        eye.rotation.setPosition(0,0,0);
        if(!fresh){
          eye.rays.multiplyMatrices(eye.stored,eye.rotation).multiply(inverse.copy(eye.projection).invert());
          if(point.distanceToSquared(eye.position)>.000144||!fits(eye))fresh=true;
        }
      }
      let stats;
      if(fresh){
        if(!pair||pair.w!==2*w||pair.h!==h){
          pair?.free();
          pair=target(g,2*w,h,false,false,1,true);
        }
        for(let i=0;i<2;i++){
          const eye=eyes[i],m=eye.projection.elements;
          eye.position.setFromMatrixPosition(inverse.fromArray(eye.transform.matrix));
          // Widen each asymmetric lens about its actual viewport centre.
          for(let k=0;k<16;k+=4){m[k]/=1.22;m[k+1]/=1.16}
          eye.projectionMatrix=m;
          eye.stored.multiplyMatrices(eye.projection,inverse.copy(eye.rotation).invert());
          eye.rays.makeScale(1/1.22,1/1.16,1);
          Object.assign(eye.viewport,{x:i*w,y:0,z:w,w:h});
        }
        Object.assign(film,{width:w,height:h,turn:xr.turn,framebuffer:pair.fb,prepare:xr.prepare,project:xr.project});
        const budget=pressure&&control.detail===.74
          ? {...control,detail:pressure===1 ? .59 : .45} : control;
        stats=renderFrame(seconds,budget,0,film);
        last=seconds;turn=xr.turn;detail=control.detail;
      }else stats={faces:0,calls:0};
      g.bindFramebuffer(g.FRAMEBUFFER,xr.framebuffer);
      g.bindVertexArray(null);
      g.disable(g.SCISSOR_TEST);g.disable(g.BLEND);g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);
      g.colorMask(true,true,true,true);g.depthMask(true);
      g.clear(g.DEPTH_BUFFER_BIT);
      g.useProgram(present.id);
      bind(0,pair.color,present.picture);
      for(let i=0;i<2;i++){
        const v=xr.views[i].viewport;
        g.viewport(v.x,v.y,v.z,v.w);
        g.uniformMatrix4fv(present.rays,false,eyes[i].rays.elements);
        g.uniform1f(present.side,i);
        g.drawArrays(g.TRIANGLES,0,3);
      }
      return {...stats,calls:stats.calls+2,reprojected:!fresh,pressure,filmWidth:w};
    }
    display.dispose=()=>{pair?.free();g.deleteProgram(present.id)};
    return display;
  }
  let film;
  function frame(seconds,control,widthLimit,xr){
    if(art&&xr?.views.length===2&&xr.views[0].projectionMatrix&&control.detail<1.51){
      film??=stereoFilm();
      return film(seconds,control,xr);
    }
    if(film){film.dispose();film=null}
    return renderFrame(seconds,control,widthLimit,xr);
  }
