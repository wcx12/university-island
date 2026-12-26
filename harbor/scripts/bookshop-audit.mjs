// Run e.g. ISLAND_CHROME=1 node harbor/scripts/bookshop-audit.mjs <base> <output-dir>.
// ENGINES=chromium,firefox,webkit uses the installed Playwright browser set.
import assert from 'node:assert/strict';
import {appendFile,mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium,firefox,webkit} from 'playwright';
import {prints,replyText,replyMemory} from '../university/campus-post-data.js';
import {postPrefix} from '../university/campus-post-state.js';
import {oldKey,original,postcard,pressPost,postDialog,keyTo} from './check-bookshop.mjs';

const base=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/bookshop-'+Date.now());
await mkdir(out,{recursive:true});
const log=async row=>{
  const line=JSON.stringify({at:new Date().toISOString(),...row});
  await appendFile(path.join(out,'bookshop.jsonl'),line+'\n');console.log(line);
};
const profiles=[
  ['small',320,568,'en','key'], ['phone',390,844,'zh','tap'], ['landscape',740,360,'en','tap'],
  ['tablet',820,1040,'zh','click'], ['wide',1280,800,'en','click'],
  ['high-contrast',360,768,'zh','key'],
];
const engines=(process.env.ENGINES||'chromium').split(',');
const picks=(process.env.PROFILES||profiles.map(p=>p[0]).join(',')).split(',');
const languages=lang=>new URL(lang==='zh'?'zh/':'./',base).href+'?view=read';
const record=JSON.parse(original);
let failures=0;
async function journey(browser,name,[device,width,height,lang,how]){
  const label=name+'-'+device,dir=path.join(out,label);
  await mkdir(dir,{recursive:true});
  const context=await browser.newContext({
    viewport:{width,height},locale:lang==='en'?'en-US':'zh-CN',reducedMotion:device==='wide'?'no-preference':'reduce',
    forcedColors:device==='high-contrast'?'active':'none',hasTouch:how==='tap',
    deviceScaleFactor:how==='tap'?2:1,acceptDownloads:true,
  });
  const page=await context.newPage(),errors=[],requests=[];
  page.setDefaultTimeout(12000);page.setDefaultNavigationTimeout(45000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',request=>{
    if(request.method()!=='GET'||request.url().includes('Private')||request.url().includes('preserve'))
      requests.push({type:request.resourceType(),method:request.method()});
  });
  const scope=postDialog(page),get=k=>page.evaluate(key=>localStorage.getItem(key),k);
  const click=async el=>{
    if(how==='key'){await keyTo(page,el);await page.keyboard.press('Enter');}
    else if(how==='tap')await el.tap();
    else await el.click();
  };
  let step='start',actions=0,worst=0,shortest=Infinity;
  const hit=async id=>{
    step=id;const target=pressPost(page,id);
    await click(target);actions++;
    if(await scope.count()){
      const view=await scope.evaluate(d=>{
        const buttons=[...d.querySelectorAll('button:not([hidden])')].map(b=>b.getBoundingClientRect()).filter(r=>r.width && r.height);
        return {excess:d.scrollWidth-d.clientWidth,short:Math.min(...buttons.map(r=>r.height)),urls:location.href};
      });
      assert.ok(view.excess<=1,'Prints must fit. Overflow '+view.excess);
      assert.ok(!/(lamp|books|vents|board=|flame|stamp|Private|secret|jpg|jpeg|data:)/.test(view.urls));
      worst=Math.max(worst,view.excess);
      shortest=Math.min(shortest,view.short);
    }
  };
  const snap=async id=>{
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('dialog[open] img')].map(i=>i.decode()));
    });
    await page.screenshot({path:path.join(dir,id+'.png'),scale:'css',animations:'disabled'});
  };
  try{
    await page.goto(languages(lang));
    await page.evaluate(({oldKey,original})=>{
      localStorage.setItem(oldKey,original);localStorage.setItem('island.hunt.next','close');
    },{oldKey,original});
    await page.reload();
    await page.locator('body[data-campus-state="read"]').waitFor();
    const home=page.locator('.post-directory');
    await home.click();await scope.waitFor();
    assert.equal(new URL(page.url()).hash,'#campus-post');
    await snap('board');
    await page.goBack();await scope.waitFor({state:'hidden'});
    await page.goForward();await scope.waitFor();
    await hit('stamp');
    const file=scope.locator('input[type=file]');
    const upload=async content=>file.setInputFiles({name:'stamp.json',mimeType:'application/json',buffer:Buffer.from(content)});
    for(const text of ['not a postcard',JSON.stringify({...postcard,text:'Private'}),'x'.repeat(1025)]){
      await upload(text);
      await scope.locator('.post-feedback:not(:empty)').waitFor();
      assert.equal(await pressPost(page,'import').isVisible(),false);
      assert.equal(await get(postPrefix+'stamp'),null);
    }
    await upload(JSON.stringify(postcard));await pressPost(page,'import').waitFor();
    await snap('preview');await hit('import');
    for(const [index,item] of prints.entries()){
      const {friend,place}=item.letter;
      await hit(friend);
      if(!index)await snap('letter');
      await hit(item.id);
      await hit('negatives');
      if(!index)await snap('negatives');
      await hit('negative-'+(place==='center'?'library':'center'));
      assert.ok(await scope.locator('.post-feedback').textContent());
      await hit('negative-'+place);
      await hit('answer-'+((item.answer+1)%3));
      assert.ok(await scope.locator('.post-feedback').textContent());
      if(!index)await snap('detail');
      await hit('answer-'+item.answer);
      assert.equal(await get(postPrefix+item.id+'.print'),null);
      assert.equal(JSON.parse(await get(postPrefix+item.id+'.frame')).source,'sheet');
      if(index===0){
        await page.reload();await scope.waitFor();
        await hit(friend);await hit(item.id);
      }
      await hit('paper-kiosk');await hit('collect');
      const reply=replyText(item,replyMemory(friend,record),lang);
      assert.equal(await scope.locator('.post-reply').textContent(),reply);
      if(index%2===0)await snap('reply-'+item.id);
      await hit('pin');
      assert.equal(await pressPost(page,'pin').getAttribute('aria-pressed'),'true');
      if(device==='wide'||device==='phone'||index===0){
        const [download]=await Promise.all([page.waitForEvent('download'),hit('download')]);
        const dest=path.join(dir,'print-'+item.id+'.png');
        await download.saveAs(dest);
        const png=await readFile(dest);
        assert.equal(png.toString('ascii',1,4),'PNG');
        assert.equal(png.readUInt32BE(16),1440);
        assert.equal(png.readUInt32BE(20),960);
      }
      assert.equal(await get(oldKey),original);
      assert.equal(await get('island.hunt.next'),'close');
      await hit('board');
      assert.equal(await pressPost(page,'finale').count(),index>=4?1:0);
    }
    await hit('finale');await snap('joint-letter');
    await hit('close');await scope.waitFor({state:'hidden'});
    const other=languages(lang==='en'?'zh':'en');
    await page.goto(other+'#evening-journal');
    await page.locator('#evening-shelf-tab').click();
    await page.locator('[data-post-action=review-table]').waitFor();
    assert.equal(await page.locator('.farewell-strip figure').count(),3);
    assert.ok(await page.locator('.farewell-echo').innerText().then(s=>s.includes('D → C → A → B')));
    await snap('graduation');await page.locator('[data-post-action=review-table]').click();
    assert.equal(await scope.locator('.post-reply').textContent(),replyText(prints.at(-1),'path',lang==='en'?'zh':'en'));
    await hit('close');
    assert.equal(await get(oldKey),original);
    assert.ok(shortest>=43,'Touch control too small '+shortest);
    assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
    await log({label,how,pass:true,actions,worst,shortest,replies:6,errors,requests});
  }catch(error){
    failures++;
    await page.screenshot({path:path.join(dir,'issue.png'),scale:'css'}).catch(()=>{});
    await log({label,how,pass:false,actions,step,error:error.message.slice(0,470),errors,requests});
  }finally{await context.close();}
}
for(const name of engines){
  const runner={chromium,firefox,webkit}[name];
  const browser=await runner.launch(name==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{for(const profile of profiles)if(picks.includes(profile[0]))await journey(browser,name,profile);}
  finally{await browser.close();}
}
if(failures)process.exitCode=1;
