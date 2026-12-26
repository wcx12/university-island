// Real board → photo hunt → physical print → graduation. A regular clue
// remains open in the background and is resumed after each assignment.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import {appendFile,mkdir} from 'node:fs/promises';
import {oldKey,original,postDialog,pressPost} from './check-bookshop.mjs';
import {postPrefix} from '../university/campus-post-state.js';
import {findPrint,textFor} from '../university/campus-post-data.js';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/delivery-'+Date.now());
await mkdir(out,{recursive:true});
const log=async data=>{
  const row=JSON.stringify({time:new Date().toISOString(),...data});console.log(row);
  await appendFile(path.join(out,'delivery.jsonl'),row+'\n');
};
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const sizes=(process.env.SIZES||'1280x800,390x844,320x568,740x360,1024x768').split(',');
const times=(process.env.PERIODS||'day,blue,sunset,night,dawn').split(',');
let failures=0;
for(const [i,size] of sizes.entries()){
  const [width,height]=size.split('x').map(Number),touch=width<800;
  const lang=process.env.LANG_ISLAND||(width===320||width===740?'en':'zh'),t=textFor(lang);
  const period=times[i%times.length],ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:width===320?'reduce':'no-preference'});
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{if(r.method()!=='GET'||r.url().includes('Private'))requests.push(r.method());});
  page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(90000);
  const dialog=postDialog(page),field=page.locator('.field-card:visible'),main=field.locator('[data-field-main]'),clue=page.locator('#photo-hunt-tab');
  const hunt=page.locator('#photo-hunt-dialog[open]');
  let step='entry',shots=0;
  const hit=async el=>touch?el.tap():el.click();
  const post=async id=>{step='post-'+id;await hit(pressPost(page,id));};
  const snap=async name=>page.screenshot({path:path.join(out,size+'-'+period+'-'+name+'.png'),scale:'css'});
  const get=key=>page.evaluate(key=>localStorage.getItem(key),key);
  const ready=async()=>page.evaluate(()=>new Promise(resolve=>{
    let start=null;const tick=now=>{
      start??=now;
      if(now-start>950)resolve();else requestAnimationFrame(tick);
    };requestAnimationFrame(tick);
  }));
  const assertCurrent=async()=>{
    assert.equal(await get(oldKey),original,'The camera and printer should never rewrite the ongoing evening');
    assert.equal(await get('island.hunt.next'),'close');
    assert.ok(!page.url().includes('Private'));
    assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  };
  await page.addInitScript(({oldKey,original,period})=>{
    if(localStorage.getItem(oldKey)===null)localStorage.setItem(oldKey,original);
    localStorage.setItem('university-island.campus-time',period);
    localStorage.setItem('island.hunt.next','close');
  },{oldKey,original,period});
  try{
    await page.goto(new URL(lang==='zh'?'zh/#campus-post':'./#campus-post',root).href);
    await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    await post('bookshop');step='read-board';
    await page.locator('.field-card[data-stop-id=books]:visible').waitFor();
    await ready();await snap('board');await hit(main);await dialog.waitFor();
    await post('close');await assertCurrent();
    step='regular-hunt';await hit(clue);await hit(hunt.locator('.hunt-primary'));await hunt.waitFor({state:'hidden'});
    await page.locator('#photo-hunt-tab.has-clue').waitFor();
    const reference=await clue.locator('img').getAttribute('src');
    assert.ok(await clue.locator('.hunt-crop').count());
    for(const id of (process.env.SUBJECTS||'lamp,vents,table').split(',')){
      const item=findPrint(id);
      step='enter-post';await hit(page.locator('.evening-pocket'));
      await hit(page.locator('#evening-dialog[open] [data-post-open]'));
      await post(item.letter.friend);await post(id);await post('camera');
      step='frame-'+id;await page.locator('.stage[data-camera-view=first]').waitFor();
      await ready();await hit(clue);await hit(hunt.locator('.hunt-primary'));
      await hunt.locator('.hunt-cell').first().waitFor();
      for(const cell of [4,1,3,5,7,0,2,6,8]){
        await hit(hunt.locator('[data-cell="'+cell+'"]'));if(await hunt.locator('.matched').count())break;
      }
      await hunt.locator('.matched').waitFor();await hit(hunt.locator('.hunt-primary'));
      await dialog.locator('[data-step=ready]').waitFor();
      assert.equal(await clue.locator('img').getAttribute('src'),reference);
      assert.ok(await clue.locator('.hunt-crop').count());
      await post('kiosk');step='counter-'+id;
      await page.locator('.field-card[data-stop-id=evening-print]:visible').waitFor();
      await ready();
      if(!shots)await snap('kiosk');
      assert.ok((await main.innerText()).includes(t(item.title)));
      await hit(main);
      step='feed-'+id;
      await page.waitForFunction(()=>/取片，|Turn the print/.test(document.querySelector('.field-main')?.textContent));
      await ready();
      await snap('print-'+id);
      assert.equal(await get(postPrefix+id+'.print'),null);
      await hit(main);
      step='collect-'+id;await dialog.locator('[data-step=printed]').waitFor();
      await post('pin');await snap('letter-'+id);
      assert.equal(JSON.parse(await get(postPrefix+'pin')).id,id);
      await post('close');await assertCurrent();
      await log({size,lang,period,printed:id,source:JSON.parse(await get(postPrefix+id+'.frame')).source});
      shots++;
    }
    if(process.env.GROUP_POSE){
      await hit(page.locator('.evening-pocket'));
      await hit(page.locator('#evening-dialog[open] [data-post-open]'));
      await post('finale');await post('pose');
      await post('pose-'+process.env.GROUP_POSE);
      await dialog.locator('.portrait-stage[aria-busy=false] canvas').waitFor();await snap('group-draft');
      await post('shutter');await post('pin-group');
      await dialog.locator('.portrait-stage[aria-busy=false] canvas').waitFor();
      await ready();await snap('group-saved');
      const group=JSON.parse(await get(postPrefix+'group'));
      assert.equal(group.pose,process.env.GROUP_POSE);assert.equal(group.pinned,true);
      for(const id of group.strip)assert.equal(JSON.parse(await get(postPrefix+id+'.frame')).source,'camera');
      await post('close');
      if(await page.locator('#evening-dialog[open]').count())await page.keyboard.press('Escape');
      await assertCurrent();
      await log({size,lang,period,group});
    }
    step='return-to-clue';
    await hit(clue);await hunt.waitFor();
    assert.equal(await hunt.locator('.hunt-crop img').getAttribute('src'),reference);
    assert.match(await hunt.locator('figcaption').innerText(),/1 \/ 3/);
    await hit(hunt.locator('.hunt-end'));await hunt.waitFor({state:'hidden'});
    await hit(page.locator('.evening-pocket'));await hit(page.locator('#evening-shelf-tab'));
    await page.locator('.post-keepsake:visible').first().waitFor();
    assert.equal(await page.locator('.post-keepsake:visible').count(),process.env.GROUP_POSE?2:1);
    await page.locator('.post-keepsake').first().scrollIntoViewIfNeeded();await snap('graduation');
    await hit(page.locator('#evening-route-tab'));await hit(page.locator('#evening-dialog[open] [data-post-open]'));
    await post('bookshop');await page.locator('.field-card[data-stop-id=books]:visible').waitFor();
    await ready();await snap('board-after');await assertCurrent();
    await log({size,lang,period,shots,ok:true});
  }catch(e){
    failures++;
    await snap('problem').catch(()=>{});
    await log({size,lang,period,shots,ok:false,step,error:e.message.slice(0,525),errors});
  }finally{await ctx.close();}
}
await browser.close();
if(failures)process.exitCode=1;
