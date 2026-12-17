import {renderTest} from './render-test.mjs';
// Run against the test-only loopback server. Compare GPU pixels in an isolated Chromium.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const version=process.argv[2]||'v1';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:620,height:480}});
  page.on('pageerror',e=>console.error(e.message.slice(0,260)));
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,160))});
  await page.goto('http://127.0.0.1:18641/');
  const keys=await page.evaluate(async version=>{
    const pics=[],stats=[];
    for(const prefix of ['/','/'+version+'/']){
      const {renderer,perspective,tabletop,multiply}=await import(prefix+'keycap-courier-xr/src/render.js');
      const c=document.createElement('canvas');
      c.width=720;c.height=600;
      const r=renderer(c);
      r.begin();
      for(let i=0;i<900;i++)r.box((i%30-15)*.09,-.4+Math.sin(i)*.075,(Math.floor(i/30)-16)*.081,.08,.1,.072,i*57821);
      r.upload();r.clear(null);r.draw(0,0,c.width,c.height,multiply(perspective(c.width/c.height),tabletop()));
      stats.push(r.stats());
      const p=new Uint8Array(c.width*c.height*4);
      r.gl.readPixels(0,0,c.width,c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);
      pics.push(p);
    }
    let max=0,diff=0;
    pics[0].forEach((v,i)=>{const d=Math.abs(v-pics[1][i]);max=Math.max(max,d);diff+=d});
    return {stats,max,diff};
  },version);
  console.log('Keycap',keys);
  assert.ok(keys.max<=1);
  assert.equal(keys.stats[1].vertexUploadBytes,900*28);
  await page.goto('http://127.0.0.1:18641/'+version+'/taohuayuan/wuling/?style=real&check&gpu=gl&muted=1&t=20.5');
  await page.waitForFunction(()=>window.inspector?.engine?.world,null,{timeout:90000});
  const result=await page.evaluate(renderTest);
  console.log('Peach',result);
  assert.deepEqual(result.errors,[0,0]);
  assert.ok(result.energy>800*400*255);
  assert.ok(result.capacity&&result.calls[1]<result.calls[0]);
  assert.ok(result.changed<800*400*4*.002);
}finally{await browser.close()}
