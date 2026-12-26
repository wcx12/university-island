// Visit the archive, take its postcard path to the writing desk, and
// check that the lamp-gated letter action does not pack or end the evening.
import assert from 'node:assert/strict';
import {appendFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {sample,primeMail,peek,previous,preserved} from './check-postcard.mjs';
import {oldKey} from './check-bookshop.mjs';
import {INBOX,serializeCard} from '../university/postcards/postcard.js';

const base=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/desk-'+Date.now());
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let failed=0;
for(const size of (process.env.SIZES||'1280x800,390x844,320x568,740x360').split(',')){
  const [width,height]=size.split('x').map(Number),touch=width<800;
  const lang=width===390||width===1280?'zh':'en';
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const page=await ctx.newPage(),issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(r.method()!=='GET'||r.url().includes('See%20you'))issues.push(r.method());});
  page.setDefaultTimeout(19000);
  const snap=key=>page.screenshot({path:path.join(out,size+'-'+key+'.png'),scale:'css'});
  const hit=node=>touch?node.tap():node.click();
  const option=key=>page.locator('[data-field-choice="'+key+'"]:visible');
  const main=page.locator('.field-card:visible [data-field-main]');
  const entry=new URL(lang==='zh'?'zh/#campus-archive':'./#campus-archive',base).href;
  let step='entry';
  try{
    const state={...JSON.parse(previous[oldKey]),door:true,lamp:false};
    await primeMail(page,{...previous,[oldKey]:JSON.stringify(state),[INBOX]:serializeCard(sample)});
    await page.goto(entry,{timeout:90000});
    await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    step='archive';await hit(main);await hit(option('home-postcard'));await snap('archive');
    step='walk';await hit(option('home-to-lamp'));
    await main.filter({hasText:/打开台灯|Switch on/}).waitFor({timeout:45000});
    await snap('lamp-off');assert.equal(await option('desk-postcard').count(),0);
    step='light';await hit(main);await option('desk-postcard').waitFor();await snap('lamp-on');
    const lit=await peek(page,oldKey);
    step='read';await hit(option('desk-postcard'));
    await page.locator('[data-hy-details][open] .hy-message').waitFor();
    assert.equal(await page.locator('.hy-message').textContent(),sample.message);
    await snap('letter');await page.keyboard.press('Escape');
    await page.locator('#evening-dialog').waitFor({state:'hidden'});
    assert.equal(await peek(page,oldKey),lit);
    assert.ok(JSON.parse(lit).lamp);
    const other={...previous};delete other[oldKey];await preserved(page,other);
    step='after';await hit(option('desk-light'));
    await main.filter({hasText:/打开台灯|Switch on/}).waitFor();
    assert.equal(await option('desk-postcard').count(),0);
    assert.equal(await peek(page,INBOX),serializeCard(sample));
    assert.deepEqual(issues,[]);
    const line=JSON.stringify({at:new Date().toISOString(),size,lang,passed:true});
    console.log(line);await appendFile(path.join(out,'desk.jsonl'),line+'\n');
  }catch(e){
    failed++;await snap('issue').catch(()=>{});
    const line=JSON.stringify({at:new Date().toISOString(),size,lang,step,passed:false,error:e.message.slice(0,420),issues});
    console.log(line);await appendFile(path.join(out,'desk.jsonl'),line+'\n');
  }finally{await ctx.close();}
}
await browser.close();
if(failed)process.exitCode=1;
