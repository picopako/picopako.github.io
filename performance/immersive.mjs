import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const runtime=readFileSync(resolve(dirname(require.resolve('iwer')),'../build/iwer.min.js'),'utf8');
const [version='v1',...games]=process.argv.slice(2);
const controls={'hogwarts':'#launch','bonbon-rally':'#enterVR','keycap-courier-xr':'#xr','open-shanshui':'#vr','citadel-downhill':'#enter','stillwater-aquarium':'#immersive','sprite-stack-drive':'#xrDrive',mossmere:'.pico-xr-launch button',taohuayuan:'.pico-enter'};
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
 for(const game of games.length?games:Object.keys(controls)){
   const page=await browser.newPage({viewport:{width:540,height:360},deviceScaleFactor:.5});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message.slice(0,135)));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,135))});
   try{
    await page.addInitScript({content:runtime+`
      const device=new IWER.XRDevice(IWER.metaQuest3);
      device.installRuntime({forceInstall:true});
      const request=XRSession.prototype.requestAnimationFrame;
      window.count=0;
      XRSession.prototype.requestAnimationFrame=function(f){
        return request.call(this,(t,frame)=>{f(t,frame);window.count++})
      };
    `});
    const query=game==='taohuayuan'?'?check&gpu=gl&muted=1&style='+(process.env.STYLE||'real'):'';
    await page.goto('http://127.0.0.1:18641/'+version+'/'+game+'/'+query,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(q=>!!document.querySelector(q+':not(:disabled)'),controls[game],{timeout:95000});
    await page.locator(controls[game]).evaluate(b=>b.click());
    await page.waitForFunction(()=>window.count>=6,null,{timeout:90000});
    if(query){
      const {style,views,glError}=await page.evaluate(()=>({style:inspector.style,...tourStats}));
      if(style!==(process.env.STYLE||'real')||views!==2||glError)errors.push({style,views,glError});
    }
    console.log(game,'frames',await page.evaluate(()=>window.count),errors.slice(0,4));
    if(errors.length)process.exitCode=1;
   }catch(e){console.error(game,e.message.slice(0,110),errors.slice(0,4));process.exitCode=1}
   finally{await page.close()}
 }
}finally{await browser.close()}
