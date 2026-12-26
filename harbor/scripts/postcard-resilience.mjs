// Offline, reproducible stress cases. Use fresh, isolated contexts and
// only artificial cards. No reading from or writing to a personal profile.
import assert from 'node:assert/strict';
import path from 'node:path';
import {appendFile,mkdir} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
import {previous,sample,preserved,cardFile,mailButton} from './check-postcard.mjs';
import {INBOX,serializeCard} from '../university/postcards/postcard.js';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/mail-recovery-'+Date.now());
await mkdir(out,{recursive:true});
const run=async row=>{
  const line=JSON.stringify({at:new Date().toISOString(),...row});
  console.log(line);await appendFile(path.join(out,'checks.jsonl'),line+'\n');
};
const original=serializeCard(sample);
const later=serializeCard({...sample,message:'第 2 张。\nSecond page.',leaf:'green'});
const unknown=JSON.stringify({...sample,version:2});
const msg=page=>page.locator('.hy-message');
const action=(page,key)=>mailButton(page,key).press('Enter');
const choose=async(page,raw=original)=>{
  const picker=page.waitForEvent('filechooser');
  await action(page,'choose');await(await picker).setFiles(cardFile(Buffer.from(raw)));
};
const summary=page=>page.locator('[data-hy-details] summary');
const flip=async page=>{
  await summary(page).press('Enter');
  await msg(page).waitFor({state:'detached'});
  await summary(page).press('Enter');
  await mailButton(page,'choose').waitFor();
};
const expectCard=async(page,raw)=>{
  const actual=await page.evaluate(key=>window.readTestCopy?window.readTestCopy():localStorage.getItem(key),INBOX);
  assert.equal(actual,raw);await preserved(page);
};
const screen=async(page,name)=>page.screenshot({path:path.join(out,name+'.png'),scale:'css'});
const cases={
  async tabs({open,tag}){
    const main=await open(),other=await open();
    await choose(main,later);await mailButton(main,'confirm').waitFor();
    await choose(other);await action(other,'confirm');await expectCard(other,original);
    await action(main,'confirm');await mailButton(main,'reload').waitFor();
    await screen(main,tag);await expectCard(main,original);
    await action(main,'reload');assert.equal(await msg(main).textContent(),sample.message);
    await action(main,'remove');await choose(other,later);await action(other,'confirm');
    await expectCard(other,later);await action(main,'delete');
    await mailButton(main,'reload').waitFor();await expectCard(main,later);
    await action(main,'reload');assert.equal(await msg(main).textContent(),JSON.parse(later).message);
  },
  async unknown({open,tag}){
    const page=await open(unknown);
    await page.locator('.hy-inbox p').filter({hasText:/原样|untouched/}).waitFor();
    assert.equal(await mailButton(page,'choose').count(),0);
    assert.equal(await msg(page).count(),0);
    await screen(page,tag);await expectCard(page,unknown);
  },
  async denied({open,tag}){
    const page=await open(null,'deny');
    await choose(page);await action(page,'confirm');await mailButton(page,'remove').waitFor();
    await flip(page);assert.equal(await msg(page).textContent(),sample.message);
    await screen(page,tag);await expectCard(page,null);
    await action(page,'remove');await action(page,'delete');await expectCard(page,null);
    await choose(page,later);await action(page,'confirm');await page.reload();
    await mailButton(page,'choose').waitFor();
    assert.equal(await msg(page).count(),0);await expectCard(page,null);
  },
  async full({open,tag}){
    const page=await open(original,'quota');
    await choose(page,later);await action(page,'confirm');await flip(page);
    assert.equal(await msg(page).textContent(),JSON.parse(later).message);
    await expectCard(page,original);await screen(page,tag);
    await action(page,'retry');await expectCard(page,original);
    await action(page,'remove');await action(page,'delete');
    assert.equal(await msg(page).textContent(),sample.message);await expectCard(page,original);
    await choose(page,later);await action(page,'confirm');
    await page.evaluate(()=>window.releaseQuotaForTest());
    await action(page,'retry');await expectCard(page,later);
    await page.reload();await msg(page).waitFor();
    assert.equal(await msg(page).textContent(),JSON.parse(later).message);await expectCard(page,later);
  },
  async conflictingRetry({open,tag}){
    const page=await open(null,'quota');
    await choose(page,later);await action(page,'confirm');
    const other=await open();
    await choose(other);await action(other,'confirm');await expectCard(other,original);
    await page.evaluate(()=>window.releaseQuotaForTest());
    await action(page,'retry');
    await page.locator('.hy-notice').filter({hasText:/different|没有覆盖/}).waitFor();
    await screen(page,tag);await expectCard(page,original);
    await action(page,'remove');await action(page,'delete');
    assert.equal(await msg(page).textContent(),sample.message);await expectCard(page,original);
  },
  async cancel({open,tag}){
    const page=await open(original,'delay');
    await choose(page,later);await page.waitForFunction(()=>typeof window.resumeTestCard==='function');
    await page.locator('#evening-route-tab').press('Enter');
    await msg(page).waitFor({state:'detached'});
    await page.evaluate(()=>window.resumeTestCard());
    await page.locator('#evening-shelf-tab').press('Enter');
    await summary(page).press('Enter');
    await mailButton(page,'choose').waitFor();
    assert.equal(await msg(page).textContent(),sample.message);
    await choose(page,later);await mailButton(page,'confirm').waitFor();await flip(page);
    assert.equal(await msg(page).textContent(),sample.message);
    assert.equal(await mailButton(page,'confirm').count(),0);
    await expectCard(page,original);await screen(page,tag);
  },
};
let failures=0;
for(const engine of (process.env.ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch(
    engine==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{
    for(const [name,trial] of Object.entries(cases)){
      const tag=engine+'-'+name;
      const lang=['tabs','cancel','full'].includes(name)?'zh':'en';
      const ctx=await browser.newContext({viewport:{width:360,height:720},reducedMotion:'reduce'});
      const errors=[];
      const open=async(initial=null,fault='')=>{
        const page=await ctx.newPage();
        page.on('pageerror',e=>errors.push(e.name));
        page.setDefaultTimeout(11000);
        page.setDefaultNavigationTimeout(90000);
        await page.addInitScript(({key,fault,records})=>{
          if(!sessionStorage.getItem('postcard-test.ready')){
            for(const [k,v] of Object.entries(records))localStorage.setItem(k,v);
            sessionStorage.setItem('postcard-test.ready','1');
          }
          if(fault==='delay'){
            const read=File.prototype.arrayBuffer;
            File.prototype.arrayBuffer=async function(){
              if(!window.resumeTestCard)await new Promise(resolve=>{window.resumeTestCard=resolve;});
              return read.call(this);
            };
          }else if(fault){
            const write=Storage.prototype.setItem,read=Storage.prototype.getItem;
            window.releaseQuotaForTest=()=>{Storage.prototype.setItem=write;};
            Storage.prototype.setItem=function(k,v){
              if(k===key)throw new DOMException('For test','QuotaExceededError');
              return write.call(this,k,v);
            };
            if(fault==='deny'){
              Storage.prototype.getItem=function(k){
                if(k===key)throw new DOMException('For test','SecurityError');
                return read.call(this,k);
              };
              window.readTestCopy=()=>read.call(localStorage,key);
            }
          }
        },{key:INBOX,fault,records:initial?{...previous,[INBOX]:initial}:previous});
        await page.goto(new URL((lang==='zh'?'zh/':'./')+'?view=read#huanghuayuan',root).href);
        await page.locator('.hy-inbox').waitFor();
        return page;
      };
      try{
        await trial({open,tag});
        assert.deepEqual(errors,[]);await run({engine,name,lang,passed:true});
      }catch(error){
        failures++;if(ctx.pages().length)await screen(ctx.pages()[0],tag+'-error').catch(()=>{});
        await run({engine,name,lang,passed:false,errors,error:error.message.slice(0,360)});
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
}
if(failures)process.exitCode=1;
