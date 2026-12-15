export function renderTest(){
    const {gl:g,world,frame}=inspector.engine;
    const fb=g.createFramebuffer(),c=g.createRenderbuffer(),d=g.createRenderbuffer();
    g.bindFramebuffer(g.FRAMEBUFFER,fb);
    for(const [buffer,format,slot] of [[c,g.RGBA8,g.COLOR_ATTACHMENT0],[d,g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){
      g.bindRenderbuffer(g.RENDERBUFFER,buffer);
      g.renderbufferStorage(g.RENDERBUFFER,format,800,400);
      g.framebufferRenderbuffer(g.FRAMEBUFFER,slot,g.RENDERBUFFER,buffer);
    }
    const views=[0,1].map(i=>({viewport:{x:i*400,y:0,z:400,w:400},transform:{orientation:{x:0,y:0,z:0,w:1}}}));
    const xr={width:400,height:400,framebuffer:fb,views,turn:0,
      prepare(w){this.original=w.vp.clone()},project(w){w.vp.copy(this.original)}};
    const controls={x:0,y:0,yaw:0,pitch:0,zoom:1,detail:.28,fast:true};
    const canopy=world.canopy;
    const out=[];
    for(const enabled of [false,true]){
      world.canopy=enabled?canopy:null;
      const stats=frame(20.5,controls,0,xr);
      g.bindFramebuffer(g.FRAMEBUFFER,fb);
      const pixels=new Uint8Array(800*400*4);
      g.readPixels(0,0,800,400,g.RGBA,g.UNSIGNED_BYTE,pixels);
      out.push({stats,pixels,err:g.getError()});
      inspector.engine.releaseXR();
    }
    let changed=0,energy=0;
    out[0].pixels.forEach((v,i)=>{if(v!==out[1].pixels[i])changed++;energy+=v});
    return {capacity:canopy?.capacity,calls:out.map(x=>x.stats.calls),errors:out.map(x=>x.err),changed,energy};
}
