// Use only player controls for the six real camera positions. Try the
// centre square first, then the rest. No internal scene or puzzle state.
import assert from 'node:assert/strict';
import {mkdir,appendFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {postPrefix,maxPhotoChars} from '../university/campus-post-state.js';
import {findPrint} from '../university/campus-post-data.js';
import {oldKey,original,pressPost} from './check-bookshop.mjs';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/camera-'+Date.now());
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const profiles=(process.env.SIZES||'1280x800,390x844,740x360,320x568,1024x768').split(',');
const subjects=(process.env.SUBJECTS||'lamp,books,flame,vents,board,table').split(',');
const periods=(process.env.PERIODS||'day,blue,night,sunset,dawn').split(',');
const onFoot=process.env.PRINT_ROUTE;
const retry=process.env.TRY_REFRAME==='1';
let failed=0;
const log=async entry=>{
  const line=JSON.stringify({date:new Date().toISOString(),...entry});
  console.log(line);await appendFile(path.join(out,'camera.jsonl'),line+'\n');
};
for(const [index,size] of profiles.entries()){
  const [width,height]=size.split('x').map(Number);
  const period=periods[index%periods.length],lang=process.env.LANG_ISLAND||(width===320||width===740?'en':'zh');
  const mobile=width<800;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:width===740?'reduce':'no-preference'});
  const page=await ctx.newPage(),failures=[],posted=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('request',r=>{if(r.method()!=='GET')posted.push(r.method());});
  page.setDefaultTimeout(14_000);page.setDefaultNavigationTimeout(90000);
  const hit=async locator=>mobile?locator.tap():locator.click();
  const post=id=>hit(pressPost(page,id));
  const snap=async name=>page.screenshot({path:path.join(out,size+'-'+period+'-'+name+'.png'),scale:'css'});
  await page.addInitScript(({oldKey,original,period})=>{
    localStorage.setItem(oldKey,original);
    localStorage.setItem('university-island.campus-time',period);
  },{oldKey,original,period});
  const entry=new URL((lang==='zh'?'zh/':'./')+'#campus-post',root).href;
  const settle=async()=>page.evaluate(()=>new Promise(done=>{
    let i=0;function tick(){if(++i>=12)done();else requestAnimationFrame(tick);}
    requestAnimationFrame(tick);
  }));
  const panel=page.locator('#photo-hunt-dialog[open]');
  try{
    await page.goto(entry);await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    if(onFoot){
      await post('bookshop');
      await hit(page.locator('.field-card[data-stop-id=books]:visible [data-field-main]'));
      await page.locator('#campus-post[open]').waitFor();
    }
    for(const id of subjects){
      const item=findPrint(id);
      try{
        await post(item.letter.friend);await post(id);
        const hud=page.locator('#photo-hunt-tab[data-post-subject="'+id+'"]');
        let seconds;
        if(onFoot){
          await post('walk');
          const action=page.locator(onFoot==='walk'?'.uni-route-follow':'.uni-route-jog');
          await action.waitFor();await snap(id+'-depart');
          const start=Date.now();
          await hit(action);
          await page.waitForFunction(()=>['arrived','blocked','invalid'].includes(
            document.querySelector('.uni-mouse-status')?.dataset.state),null,{timeout:240000,polling:250});
          seconds=(Date.now()-start)/1000;
          assert.equal(await page.locator('.uni-mouse-status').getAttribute('data-state'),'arrived');
          await snap(id+'-arrive');await hit(hud);await hit(panel.locator('.hunt-aim'));
        }else await post('camera');
        await page.locator('.stage[data-camera-view=first]').waitFor();
        await settle();await snap(id+'-view');
        const frame=await page.locator('.hunt-frame').boundingBox();
        assert.ok(frame && Math.abs(frame.width-1.5*frame.height)<.1,'3:2 aperture');
        if(retry){
          await page.locator('#scene').focus();
          await page.keyboard.down('j');
          await page.waitForTimeout(1050);await page.keyboard.up('j');
          await settle();await hit(hud);await hit(panel.locator('.hunt-primary'));
          await panel.locator('.hunt-feedback').waitFor();
          assert.equal(await panel.locator('.hunt-cell').count(),0,'An off-target photo must fail');
          assert.equal(await page.evaluate(key=>localStorage.getItem(key),postPrefix+id+'.frame'),null);
          await snap(id+'-off-target');await hit(panel.locator('.hunt-aim'));await settle();
        }
        await hit(hud);await hit(panel.locator('.hunt-primary'));
        await panel.locator('.hunt-feedback').waitFor();
        await snap(id+'-capture');
        const feedback=await panel.locator('.hunt-feedback').innerText();
        assert.equal(await panel.locator('.hunt-cell').count(),9,feedback);
        let square=-1;
        for(const cell of [4,1,3,5,7,0,2,6,8]){
          await hit(panel.locator('[data-cell="'+cell+'"]'));
          if(await panel.locator('.matched').count()){square=cell;break;}
        }
        assert.notEqual(square,-1);
        await hit(panel.locator('.hunt-primary'));
        await page.locator('#campus-post[open] [data-step=ready]').waitFor();
        await snap(id+'-accepted');
        const raw=await page.evaluate(key=>localStorage.getItem(key),postPrefix+id+'.frame');
        const record=JSON.parse(raw);
        assert.equal(record.source,'camera');assert.equal(record.period,period);
        assert.ok(record.shot.startsWith('data:image/jpeg;base64,/9j/') && record.shot.length<=maxPhotoChars);
        await writeFile(path.join(out,size+'-'+period+'-'+id+'.jpg'),Buffer.from(record.shot.split(',')[1],'base64'));
        assert.equal(await page.locator('.hunt-matte').isVisible(),false);
        assert.ok(!page.url().includes(id));
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),original);
        await log({size,lang,period,id,pass:true,square,chars:record.shot.length,seconds,onFoot,retry});
        await post('back');await post('back');
      }catch(error){
        failed++;await snap(id+'-issue').catch(()=>{});
        await log({size,period,id,pass:false,error:error.message.slice(0,430),failures});
        await page.goto(entry);await page.reload();
        await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
      }
    }
    assert.deepEqual(failures,[]);assert.deepEqual(posted,[]);
  }catch(error){failed++;await log({size,period,error:error.message.slice(0,420),failures,posted});}
  finally{await ctx.close();}
}
await browser.close();
if(failed)process.exitCode=1;
