// Time the player control and count WebGL draws across a real print.
// Run once per Pages preview, using the same browser for comparison.
import {chromium} from 'playwright';
import {checkDelivery,pressPost} from './check-bookshop.mjs';
import assert from 'node:assert/strict';

const site=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/').href;
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();
  const errors=[];
  if(process.env.CAMERA_UTC){
    // 03:00 UTC puts Lang Erxia in front of the library window in Beijing.
    await page.clock.setFixedTime(new Date('2026-12-26T'+process.env.CAMERA_UTC+':05:00Z'));
  }
  if(process.env.ENCODER==='stall'){
    await page.addInitScript(()=>{
      const encode=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(done,format,...args){
        if(format==='image/jpeg')return;
        return encode.call(this,done,format,...args);
      };
    });
  }
  page.setDefaultTimeout(60_000);
  page.setDefaultNavigationTimeout(120_000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.text().startsWith('camera '))console.log(msg.text());});
  await page.addInitScript(()=>{
    let time=performance.now(),draws=0,press=0;
    const gl=WebGL2RenderingContext.prototype;
    for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const draw=gl[method];
      gl[method]=function(...args){draws++;return draw.apply(this,args);};
    }
    const log=(label,ms=0)=>console.log('camera '+JSON.stringify({label,ms:+ms.toFixed(1),wallMs:Math.round(performance.now()),draws}));
    window.addEventListener('click',e=>{
      const now=performance.now(),button=e.target.closest('button');
      log(button?.textContent.slice(0,18)||e.target.tagName,now-time);
      time=now;draws=0;
      if(button?.matches('.hunt-primary')&&button.textContent==='在这里拍照对照')press=now;
    },true);
    window.addEventListener('click',()=>{
      if(!press)return;
      log('shutter handler',performance.now()-press);press=0;
    });
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      if(this.canvas.width!==720||this.canvas.height!==480)return draw.apply(this,args);
      const start=performance.now();
      try{return draw.apply(this,args);}finally{log('copy to paper',performance.now()-start);}
    };
    const data=HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL=function(...args){
      if(args[0]!=='image/jpeg')return data.apply(this,args);
      const start=performance.now();
      try{return data.apply(this,args);}finally{log('encode',performance.now()-start);}
    };
  });
  await checkDelivery(page,site);
  if(process.env.INTERRUPT==='1'){
    // Hold the browser's asynchronous reply until a new camera is open.
    await page.goto(site+'zh/#campus-post');
    await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    const trigger=page.locator('#photo-hunt-tab');
    const panel=page.locator('#photo-hunt-dialog[open]');
    for(const action of ['sun','board','camera'])await pressPost(page,action).click();
    await page.locator('.stage[data-camera-view=first]').waitFor();
    await page.evaluate(()=>{
      const original=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(cb,type,...args){
        if(type!=='image/jpeg')return original.call(this,cb,type,...args);
        HTMLCanvasElement.prototype.toBlob=original;
        original.call(this,blob=>{window.releasePhoto=()=>cb(blob);},type,...args);
      };
    });
    await trigger.click();
    await panel.locator('.hunt-primary').click();
    await page.waitForFunction(()=>window.releasePhoto!==undefined);
    assert.equal(await panel.getAttribute('aria-busy'),'true');
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    await trigger.click();
    await panel.locator('.hunt-primary').waitFor();
    await page.evaluate(()=>window.releasePhoto());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await panel.getAttribute('aria-busy'),null);
    assert.equal(await panel.locator('.hunt-cell,.hunt-feedback').count(),0);
    await panel.locator('.hunt-primary').click();
    await panel.locator('[data-cell="4"]').click();
    await panel.locator('.matched').waitFor();
    console.log('PASS Escape and new exposure while the previous image is still developing');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS camera, collect, ordinary hunt');
}finally{await browser.close();}
