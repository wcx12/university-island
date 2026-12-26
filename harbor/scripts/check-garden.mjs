import assert from 'node:assert/strict';
import {gardenKey} from '../university/garden-page.js';
import {orangeKey} from '../university/orange-trip.js';
import {rollKey} from '../university/last-roll-state.js';
import {primeMail,previous,preserved,peek,sample} from './check-postcard.mjs';
import {INBOX} from '../university/postcards/postcard.js';
import {keyTo} from './check-bookshop.mjs';

export async function checkGarden(page,site,options={}){
  const {world=false,jog=false,how='tap',lang='zh',period='day',mode='normal',snap=async()=>{}}=options;
  const existing={...previous,[INBOX]:JSON.stringify(sample),'university-island.campus-time':period,
    [rollKey]:JSON.stringify({v:1,frames:['gate','science','return']}),
    [orangeKey]:JSON.stringify({v:1,stage:'done',stop:'library',way:'whole',light:'day',kept:{library:{way:'whole',light:'day'}}})};
  if(mode==='locked')existing[gardenKey]='{"v":5,"lines":"do not replace"}';
  await primeMail(page,existing);
  if(mode==='quota')await page.addInitScript(key=>{
    const write=Storage.prototype.setItem;
    window.noRoom=true;
    Storage.prototype.setItem=function(name,data){
      if(name===key&&window.noRoom)throw new DOMException('Full','QuotaExceededError');
      return write.call(this,name,data);
    };
  },gardenKey);
  const url=language=>new URL(language==='zh'?'zh/':'./',site).href+(world?'':'?view=read')+'#reading-garden';
  const hit=async control=>{
    if(how==='tap')return control.tap();
    if(how==='click')return control.click();
    await keyTo(page,control);await page.keyboard.press('Enter');
  };
  const desk=page.locator('[data-garden-book]:visible');
  const read=page.locator('[data-evening-walk][data-text-location="garden"]:visible');
  const card=page.locator('.field-card[data-field-ui="garden"]:visible');
  const main=card.locator('[data-field-main]');
  const action=id=>world?card.locator('[data-field-choice="garden-'+id+'"]'):read.locator('[data-text-action="garden-'+id+'"]');
  const act=id=>hit(action(id));
  const legs=[];
  const data=async()=>JSON.parse(await peek(page,gardenKey));
  const settle=async index=>{
    if(world){
      await page.locator('.field-card[data-field-ui="garden"][data-stop-id="garden-'+index+'"]:visible').waitFor({timeout:60000});
      await page.waitForFunction(()=>/^(坐下翻书|Sit and read)$/.test(document.querySelector('.field-card [data-field-main] span')?.textContent));
      if(index===0)await snap('approach');
      await hit(main);
      await action('line-0').waitFor();
      await page.waitForTimeout(795);
    }else await action('line-0').waitFor();
    await snap('seat-'+index);
  };
  const values=lang==='zh'?[1,0,1,0]:[0,1,0,1];
  await page.goto(url(lang));
  for(let i=0;i<4;i++){
    await settle(i);
    if(i===0&&world){
      await hit(main);
      await action('line-0').waitFor({state:'hidden'});
      await hit(main);await action('line-0').waitFor();
    }
    await act('line-'+values[i]);
    await action('revise').waitFor();
    if(i===0&&mode==='quota'){
      assert.equal(await data(),null);
      await page.evaluate(()=>{window.noRoom=false;});
      await act('retry');
    }
    if(mode!=='locked')assert.equal((await data()).lines,values.slice(0,i+1).join('').padEnd(4,'-'));
    if(i===0||i===3){
      if(world)await page.waitForTimeout(390);
      await snap('ink-'+i);
    }
    if(i===3)break;
    if(world&&jog){
      const start=Date.now();
      await act('jog');
      await page.locator('.uni-mouse-stop:visible').waitFor();
      await snap('route-'+i);
      await page.waitForFunction(()=>['arrived','blocked','invalid'].includes(
        document.querySelector('.uni-mouse-status')?.dataset.state),null,{timeout:200000,polling:170});
      assert.equal(await page.locator('.uni-mouse-status').getAttribute('data-state'),'arrived');
      legs.push((Date.now()-start)/1000);
      console.log('Garden leg',i+1,legs.at(-1),'seconds');
    }else if(i===1&&mode==='normal'&&!jog){
      await page.reload();
    }else await act(world?'skip':'next');
  }
  await act('revise');
  await act('line-'+(1-values[3]));values[3]=1-values[3];
  await act('proof');
  await desk.locator('canvas').waitFor();
  const title=await desk.locator('h3').innerText();
  assert.match(title,/4 \/ 4/);
  await snap('shelf');
  assert.equal((await desk.locator('blockquote').textContent()).split('\n').length,4);
  const download=page.waitForEvent('download',{timeout:20000});
  await hit(desk.locator('button').last());
  const file=await download;
  assert.equal(file.suggestedFilename(),'four-benches.png');
  if(mode!=='locked')assert.deepEqual(await data(),{v:1,lines:values.join('')});
  await preserved(page,existing);
  assert.equal(new URL(page.url()).hash,'#reading-garden');
  if(!world&&mode==='normal'){
    await page.goto(url(lang==='zh'?'en':'zh'));
    await action('proof').waitFor();await act('proof');
    await desk.locator('canvas').waitFor();
    assert.notEqual(await desk.locator('h3').innerText(),title);
    await snap('other-language');await preserved(page,existing);
  }
  return {file,title,legs};
}
