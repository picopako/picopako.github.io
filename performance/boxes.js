// Each instance holds two opposite corners and RGB. The static mesh supplies face shading.
const instanceShader=`
attribute vec4 corner;
attribute vec3 lo, hi, rgb;
uniform mat4 camera;
varying vec3 tint;
void main(){
  vec3 p=mix(lo,hi,corner.xyz);
  gl_Position=camera*vec4(p,1.0);
  tint=floor(rgb*corner.w+0.5)/255.0;
}`;

function instancedBoxes(gl,ext,pr,matrix,buf,index){
 const mesh=gl.createBuffer(), stride=28;
 const corners=new Float32Array(24*4);
 let at=0;
 for(const face of faces)for(let i=0;i<4;i++){
   corners.set(face[i],at);corners[at+3]=face[4];at+=4;
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
 gl.bufferData(gl.ARRAY_BUFFER,corners,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,makeBoxIndices(1),gl.STATIC_DRAW);
 const attr=name=>gl.getAttribLocation(pr,name);
 const corner=attr('corner'),lo=attr('lo'),hi=attr('hi'),rgb=attr('rgb');
 const raw=new ArrayBuffer(batchLimits.boxes*stride);
 const data=new Float32Array(raw),bytes=new Uint8Array(raw);
 let n=0,dropped=0;
 function begin(){n=dropped=0}
 function box(x,y,z,w,h,d,t){
   if(n===batchLimits.boxes){dropped++;return}
   const i=n++*7;
   data[i]=x;data[i+1]=y;data[i+2]=z;
   data[i+3]=x+w;data[i+4]=y+h;data[i+5]=z+d;
   bytes[i*4+24]=t>>>16;bytes[i*4+25]=t>>>8;bytes[i*4+26]=t;
 }
 function upload(){
   gl.useProgram(pr);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
   gl.enableVertexAttribArray(corner);
   gl.vertexAttribPointer(corner,4,gl.FLOAT,false,16,0);
   ext.vertexAttribDivisorANGLE(corner,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   gl.bufferData(gl.ARRAY_BUFFER,bytes.subarray(0,n*stride),gl.DYNAMIC_DRAW);
   for(const id of [lo,hi,rgb]){
     gl.enableVertexAttribArray(id);
     ext.vertexAttribDivisorANGLE(id,1);
   }
   gl.vertexAttribPointer(lo,3,gl.FLOAT,false,stride,0);
   gl.vertexAttribPointer(hi,3,gl.FLOAT,false,stride,12);
   gl.vertexAttribPointer(rgb,3,gl.UNSIGNED_BYTE,false,stride,24);
   gl.enable(gl.DEPTH_TEST);
 }
 function draw(x,y,w,h,m){
   gl.viewport(x,y,w,h);gl.uniformMatrix4fv(matrix,false,m);
   if(n)ext.drawElementsInstancedANGLE(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0,n);
 }
 function stats(){return {boxes:n,dropped,trianglesPerView:n*12,vertexUploadBytes:n*stride}}
 return {begin,box,upload,draw,stats};
}
