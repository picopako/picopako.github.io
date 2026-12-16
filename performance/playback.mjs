// Run against performance/serve.mjs with the same Playwright + IWER setup as immersive.mjs.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {controllerShortcuts,createStory} from './story.mjs';

const events=[];
const input=controllerShortcuts(()=>events.push('pause'),d=>events.push(d));
const neutral={source:'controller',controlsFree:true,steer:0,grip:false};
for(const source of ['head','gaze','select','hand']){
  input(neutral);
  input({...neutral,source,grip:true,steer:1,pressed:true,rightPinch:true});
  input({...neutral,grip:true,steer:1});
}
assert.deepEqual(events,[]);
input(neutral);
input({...neutral,grip:true});
input({...neutral,grip:true});
input({...neutral,menu:true});
input({...neutral,steer:1});
input(neutral);
input({...neutral,steer:-1});
input({...neutral,steer:-1});
assert.deepEqual(events,['pause',-1]);

const silent=Object.assign(new EventTarget(),{readyState:0,paused:true,pause(){}});
const clock=createStory(silent,()=>{});
clock.play();
clock.tick(0);
clock.tick(20);
clock.suspend();
assert.equal(clock.tick(2000),.02);
clock.resume();
assert.equal(clock.tick(4000),.02);
clock.pause();
clock.suspend();
clock.resume();
assert.equal(clock.tick(6000),.02);
clock.seek(247.98);
clock.play();
clock.tick(7000);
assert.equal(clock.tick(7100),248);
assert.ok(clock.ended&&clock.paused);

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const runtime=readFileSync(resolve(dirname(require.resolve('iwer')),'../build/iwer.min.js'),'utf8');
const [version='v1',level='auto']=process.argv.slice(2);
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:540,height:360},deviceScaleFactor:.5});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.setDefaultTimeout(90000);
  await page.addInitScript({content:runtime+`
    localStorage.setItem('wuling-quality',${JSON.stringify(level)});
    window.device=new IWER.XRDevice(IWER.metaQuest3);
    device.installRuntime({forceInstall:true});
    const request=XRSession.prototype.requestAnimationFrame;
    XRSession.prototype.requestAnimationFrame=function(f){
      window.activeSession=this;
      return request.call(this,f)
    };
  `});
  // Emulate an origin which ignores Range even when the browser requests it.
  await page.route('**/reading.m4a*',async route=>{
    const response=await route.fetch({headers:{range:''}});
    await route.fulfill({status:200,body:await response.body(),contentType:'audio/mp4'});
  });
  await page.goto('http://127.0.0.1:18641/'+version+'/taohuayuan/wuling/?check&gpu=gl&muted=1');
  await page.waitForFunction(()=>window.inspector?.story&&document.querySelector('#sound').readyState>=1);
  assert.equal(await page.evaluate(()=>inspector.story.currentTime),20.5);
  assert.ok(await page.evaluate(()=>document.querySelector('#sound').src.startsWith('blob:')));
  async function enter(){
    const before=await page.evaluate(()=>window.tourStats?.frames||0);
    await page.locator('.pico-enter').click();
    await page.waitForFunction(n=>window.tourStats?.frames>=n+4,before);
    return page.evaluate(()=>tourStats);
  }
  const first=await enter();
  console.log(level,'first',first);
  assert.ok(first.playing && first.time>0 && first.time<5 && first.views===2 && !first.glError);
  // A tracking reset can interrupt playback, but must not lose the user's intent.
  const interrupted=await page.evaluate(()=>{
    activeSession.dispatchEvent(new Event('visibilitychange'));
    return inspector.story.suspended;
  });
  assert.ok(interrupted);
  await page.waitForFunction(t=>!inspector.story.suspended&&tourStats.time>t,first.time);
  await page.evaluate(()=>inspector.seek(72));
  await page.waitForFunction(()=>tourStats.time>72);
  await page.evaluate(()=>{
    const a=document.querySelector('#sound');
    a.pause();
    a.currentTime=0;
  });
  await page.waitForFunction(()=>tourStats.time>72.2);
  await page.waitForFunction(()=>document.querySelector('#sound').currentTime>=72);
  const paused=await page.evaluate(()=>{
    inspector.toggle();
    document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' '}));
    return inspector.story.currentTime;
  });
  await page.evaluate(()=>activeSession.end());
  await page.locator('.pico-enter').waitFor({state:'visible'});
  const again=await enter();
  assert.equal(again.time,paused);
  assert.ok(!again.playing&&!again.glError);
  // Point both tracked controllers at real panel coordinates. A stationary
  // trigger must never fire twice, even when select and gamepad both report it.
  const aim=async (hand,x,y)=>{
    await page.evaluate(([hand,x,y])=>{
      const c=device.controllers[hand];
      c.connected=true;
      c.position.set(device.position.x+x,device.position.y+y,device.position.z-.35);
      c.quaternion.set(0,0,0,1);
    },[hand,x,y]);
    await frames(2);
  };
  const frames=async n=>{
    const before=await page.evaluate(()=>tourStats.frames);
    await page.waitForFunction(t=>tourStats.frames>=t,before+n);
  };
  const trigger=async (hand,value)=>{
    await page.evaluate(([hand,v])=>device.controllers[hand].updateButtonValue('trigger',v),[hand,value]);
    await frames(2);
  };
  const read=()=>page.evaluate(()=>[tourStats.source,tourStats.menu,tourStats.hover,tourStats.playing,tourStats.time]);
  await page.evaluate(()=>inspector.seek(208));
  await aim('right',.16,-.15);
  await trigger('right',1);
  await trigger('right',0);
  assert.deepEqual((await read()).slice(0,2),['controller',true]);
  await aim('right',0,.127);
  assert.deepEqual((await read()).slice(0,4),['controller',true,1,false]);
  await trigger('right',1);
  await frames(2);
  assert.equal((await read())[3],true);
  await trigger('right',0);
  await trigger('right',1);
  await trigger('right',0);
  assert.equal((await read())[3],false);
  await aim('left',.341,.127);
  await trigger('left',1);
  await trigger('left',0);
  const next=await read();
  console.log('Controller next',next);
  assert.ok(next[4]===212.01&&next[2]===2&&!next[3]);
  await aim('left',0,-.115);
  assert.equal((await read())[2],4);
  await trigger('left',1);
  await trigger('left',0);
  assert.equal((await read())[1],false);
  await page.evaluate(()=>{for(const c of Object.values(device.controllers))c.connected=false});
  await frames(3);
  assert.notEqual((await read())[0],'controller');
  await page.evaluate(()=>{inspector.seek(247.999);inspector.play()});
  await page.waitForFunction(()=>tourStats.time===248&&!tourStats.playing);
  await page.evaluate(()=>inspector.play());
  await page.waitForFunction(()=>tourStats.playing&&tourStats.time>0&&tourStats.time<5);
  assert.deepEqual(errors,[]);
  console.log('Passed media reset, exit and re-entry at',paused,'and explicit replay');
}finally{await browser.close()}
