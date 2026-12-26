// Local Pages builds never depend on the availability of the other island.
// Set VISIT_SENDER=1 to obtain the test input by actually writing and
// downloading a synthetic card on public High School Island in a fresh profile.
import assert from 'node:assert/strict';
import path from 'node:path';
import {appendFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,webkit,firefox} from 'playwright';
import {sample,synthetic,checkPostcard,peek,senderKey} from './check-postcard.mjs';
import {CARD_NAME,INBOX,parseCard,serializeCard} from '../university/postcards/postcard.js';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/postcard-'+Date.now());
await mkdir(out,{recursive:true});
const log=async record=>{
  const line=JSON.stringify({at:new Date().toISOString(),...record});
  console.log(line);await appendFile(path.join(out,'postcards.jsonl'),line+'\n');
};
const launch=name=>name==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{};
const profiles=[
  ['small','en',320,568,'key','hash'],['touch','zh',390,844,'tap','board'],
  ['landscape','en',740,360,'tap','shelf'],['desktop','zh',1280,800,'click','hash'],
  ['contrast','en',360,760,'key','board'],['tablet','zh',820,1024,'tap','shelf'],
];
const engines=(process.env.ENGINES||'chromium').split(',');
const picks=process.env.PROFILES?.split(',').filter(Boolean);
let failures=0,bytes=Buffer.from(serializeCard(sample)),source='test fixture';
function watch(page){
  const issues=[];
  page.on('pageerror',()=>issues.push('page error'));
  page.on('console',msg=>{
    if(/See you at the lake|onerror=invalid|钟楼下还有一盏灯/.test(msg.text()))issues.push('content in console');
  });
  page.on('request',req=>{
    if(req.url().startsWith('data:')||req.url().startsWith('blob:'))return;
    const url=decodeURI(req.url());
    if(req.method()!=='GET'||/钟楼下还有一盏灯|See you at the lake|onerror=invalid|huanghuayuan.card.json/.test(url))
      issues.push('unexpected request');
  });
  return issues;
}
async function send(){
  const browser=await chromium.launch(launch('chromium'));
  const page=await browser.newPage({acceptDownloads:true,hasTouch:true,isMobile:true,locale:'zh-CN',viewport:{width:390,height:844}});
  const issues=watch(page);
  const url='https://wcx12.github.io/highschool-island/#read';
  const tap=async name=>page.getByRole('button',{name}).tap();
  page.setDefaultTimeout(25000);
  try{
    // This journey permits only safe HTTP reads even on the sender page.
    await page.route('**/*',route=>route.request().method()==='GET'?route.continue():route.abort());
    const response=await page.goto(url,{timeout:90000});
    assert.equal(response.status(),200);
    assert.equal(await peek(page,INBOX),null);
    assert.equal(await peek(page,senderKey),null);
    const tone=process.env.SENDER_LEAF||null;
    if(tone){
      assert.ok(['green','gold','umber'].includes(tone));
      await page.locator('#paper .option:has-text("梧桐大道")').tap();
      const choice=page.locator('[data-choice="'+tone+'"]');
      await choice.tap();
      assert.equal(await choice.getAttribute('aria-pressed'),'true');
      await page.screenshot({path:path.join(out,'sender-leaf.png')});
      await tap(/回到手记/);
    }
    await page.locator('.hy-occasion').tap();
    await tap(/给以后写张明信片/);
    await page.locator('#hy-writing').fill(synthetic);
    const leaf=page.locator('.hy-add-leaf input');
    if(await leaf.isVisible())await leaf.check();
    await page.screenshot({path:path.join(out,'sender-write.png')});
    const only=page.getByRole('button',{name:/只下载/});
    const local=await only.isVisible();
    if(!local)await tap(/留在本机/);
    const event=page.waitForEvent('download');
    if(local)await only.tap();else await tap(/下载明信片/);
    const file=await event;
    assert.equal(file.suggestedFilename(),CARD_NAME);
    const input=await readFile(await file.path());
    const parsed=parseCard(input.toString('utf8'));
    assert.equal(parsed.status,'ok');assert.equal(parsed.card.message,synthetic);
    assert.equal(parsed.card.leaf,tone);
    await writeFile(path.join(out,CARD_NAME),input,{flag:'wx'});
    assert.equal(await peek(page,INBOX),null);
    if(local)assert.equal(await peek(page,senderKey),null);
    assert.deepEqual(issues,[]);
    assert.ok(!page.url().includes('message'));
    await log({source:url,download:input.length,leaf:parsed.card.leaf,onlyDownload:local,passed:true});
    source='fresh sender download';
    return input;
  }catch(err){
    await page.screenshot({path:path.join(out,'sender-issue.png')}).catch(()=>{});
    throw err;
  }finally{await browser.close();}
}
if(process.env.VISIT_SENDER==='1')bytes=await send();
if(process.env.CARD_FIXTURE){
  bytes=await readFile(path.resolve(process.env.CARD_FIXTURE));
  assert.equal(parseCard(bytes.toString()).card?.message,synthetic);
  source='saved test download';
}
for(const name of engines){
  const browser=await ({chromium,webkit,firefox})[name].launch(launch(name));
  try{
    for(const [device,lang,width,height,how,from] of profiles){
      if(picks?.length&&!picks.includes(device))continue;
      const touch=how==='tap';
      const ctx=await browser.newContext({viewport:{width,height},locale:lang==='zh'?'zh-CN':'en',
        hasTouch:touch,isMobile:touch&&name!=='firefox',reducedMotion:'reduce',
        forcedColors:device==='contrast'?'active':'none'});
      const page=await ctx.newPage(),issues=watch(page);
      const snap=key=>page.screenshot({path:path.join(out,[name,device,key].join('-')+'.png'),scale:'css'});
      page.setDefaultTimeout(13000);page.setDefaultNavigationTimeout(90000);
      try{
        await checkPostcard(page,root,{lang,how,from,snap,full:true,bytes});
        assert.deepEqual(issues,[]);
        await log({name,device,lang,how,from,source,passed:true});
      }catch(err){
        await snap('issue').catch(()=>{});
        await log({name,device,lang,how,from,issues,passed:false,error:err.message.slice(0,400)});
        failures++;
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
}
if(failures)process.exitCode=1;
