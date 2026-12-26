// Generate the stock stills from the game's actual cameras. No external
// photos, player data, save files or UI are included in these prints.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=resolve(process.argv[3]||'output/playwright/roll-'+Date.now());
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const context=await browser.newContext({viewport:{width:1140,height:760},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const wait=n=>page.evaluate(total=>new Promise(done=>{
    const tick=()=>--total?requestAnimationFrame(tick):done();
    requestAnimationFrame(tick);
  }),n);
  await page.goto(new URL('zh/',root).href);
  await page.locator('#scene[data-ready=true]').waitFor({timeout:120000});
  const period=page.locator('#campus-time'),toggle=page.locator('.tools-toggle');
  const closeTools=async()=>{
    if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')==='true')await toggle.click();
  };
  if(!await period.isVisible())await toggle.click();
  await page.locator('#render-quality').selectOption('high');
  await closeTools();
  for(const [id,time] of [['gate','dawn'],['books','blue'],['science','day'],['residence','sunset'],['gate','blue']]){
    await page.goto(new URL('zh/#walk-'+id,root).href);
    const stage=page.locator('.stage.driving');
    await stage.waitFor();
    await wait(7);
    if(!await period.isVisible())await toggle.click();
    await period.selectOption(time);
    await closeTools();
    assert.equal(await period.getAttribute('data-period'),time);
    if(await stage.getAttribute('data-camera-view')!=='first'){
      await page.locator('#scene').focus();
      await page.keyboard.press('p');
    }
    await page.locator('.stage.driving[data-camera-view=first]').waitFor();
    await wait(24);
    const canvas=page.locator('#scene canvas').first();
    // A browser composite also works with preserveDrawingBuffer disabled.
    const frame=await canvas.screenshot({scale:'css',
      style:'body *{visibility:hidden!important}#scene canvas{visibility:visible!important}'});
    const webp=await page.evaluate(async png=>{
      const img=new Image();img.src='data:image/png;base64,'+png;
      await img.decode();
      const sheet=document.createElement('canvas');
      const width=sheet.width=img.naturalWidth,height=sheet.height=img.naturalHeight;
      const g=sheet.getContext('2d');
      g.drawImage(img,0,0);
      const data=sheet.toDataURL('image/webp',.91);
      return {width,height,data};
    },frame.toString('base64'));
    assert.ok(webp.data.startsWith('data:image/webp;base64,'));
    const bytes=Buffer.from(webp.data.split(',')[1],'base64');
    assert.ok(bytes.length>4500&&bytes.length<240000);
    const name=id+'-'+time+'.webp';
    await writeFile(join(out,name),bytes,{flag:'wx'});
    await writeFile(join(out,name+'.png'),frame,{flag:'wx'});
    console.log(name,webp.width,webp.height,bytes.length);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
