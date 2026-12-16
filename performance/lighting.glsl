      if(!QICHUN&&pass==0){
        // One hardware-filtered shadow lookup. This map contains stationary
        // branches and buildings only. It is shared by the whole shot.
        vec3 q=(shadowMatrix*vec4(P+n*eps,1.)).xyz*.5+.5;
        float edge=max(abs(q.x-.5),abs(q.y-.5));
        q.z-=.00023;
        float shade=(1.-texture(shadows,q))*(1.-smoothstep(.44,.497,edge));
        lighting*=mix(vec3(1.),leaf?vec3(.64,.69,.77):vec3(.55,.61,.72),shade);
        if(k==4){
          float blade=smoothstep(.01,.34,local.z);
          c*=mix(vec3(.43,.51,.37),vec3(1.02,1.,.89),blade);
        }
        if(k==1){
          float through=max(0.,-nd)*(1.-shade);
          c*=c.r>c.g*1.12?vec3(1.01,.97,.98):vec3(.81,.89,.79);
          lighting+=light.rgb*sun.w*(.095*through);
        }
      }
