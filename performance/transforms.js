// Only skip implicit local composition. Always traverse children and honour parent force.
// Explicit updateMatrix calls invalidate the snapshot, including world-space queries.
_picoSyncLocal(){
  if(!this.matrixAutoUpdate){
    this._picoLocal=null;
    return;
  }
  if(this.pivot || !this.matrixWorldAutoUpdate || this.isCamera || this.isBone){
    this.updateMatrix();
    return;
  }
  const p=this.position,q=this.quaternion,s=this.scale;
  const a=this._picoLocal;
  if(a && !this.matrixWorldNeedsUpdate && this.parent?.id===this._picoParent &&
    p.x===a[0] && p.y===a[1] && p.z===a[2] &&
    q.x===a[3] && q.y===a[4] && q.z===a[5] && q.w===a[6] &&
    s.x===a[7] && s.y===a[8] && s.z===a[9])return;
  this.updateMatrix();
  const v=a||new Array(10);
  v[0]=p.x;v[1]=p.y;v[2]=p.z;
  v[3]=q.x;v[4]=q.y;v[5]=q.z;v[6]=q.w;
  v[7]=s.x;v[8]=s.y;v[9]=s.z;
  this._picoLocal=v;
  this._picoParent=this.parent?.id;
}
