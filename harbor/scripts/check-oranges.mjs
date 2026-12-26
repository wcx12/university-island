import assert from 'node:assert/strict';
import {orangeKey} from '../university/orange-trip.js';
import {rollKey} from '../university/last-roll-state.js';
import {primeMail,previous,preserved,peek,sample} from './check-postcard.mjs';
import {INBOX} from '../university/postcards/postcard.js';
import {keyTo} from './check-bookshop.mjs';

export async function checkOranges(page,site,options={}){
  const {world=false,jog=false,how='tap',lang='zh',stop='library',way='whole',period='blue',mode='normal',snap=async()=>{}}=options;
  const initial={...previous,[INBOX]:JSON.stringify(sample)};
  const roll=JSON.stringify({v:1,frames:['gate','science','return']});
  const saved={...initial,[rollKey]:roll,'university-island.campus-time':period};
  if(mode==='locked')saved[orangeKey]='{"v":4,"mine":true}';
  await primeMail(page,saved);
  if(mode==='quota')await page.addInitScript(key=>{
    const write=Storage.prototype.setItem;
    window.denyOranges=!sessionStorage.getItem('oranges.canSave');
    Storage.prototype.setItem=function(name,data){
      if(name===key&&window.denyOranges)throw new DOMException('Full','QuotaExceededError');
      return write.call(this,name,data);
    };
  },orangeKey);
  const href=language=>new URL(language==='zh'?'zh/':'./',site).href+(world?'':'?view=read')+'#orange-walk';
  const hit=async b=>{
    if(how==='tap')return b.tap();
    if(how==='click')return b.click();
    await keyTo(page,b);await page.keyboard.press('Enter');
  };
  const read=page.locator('[data-evening-walk][data-text-location="oranges"]:visible');
  const card=page.locator('.field-card[data-field-ui="orange"]:visible');
  const main=card.locator('[data-field-main]');
  const panel=world?card:read;
  const control=id=>world?(['library','share','tell','go','journal'].includes(id)?main:
    card.locator('[data-field-choice="orange-'+id+'"]')):read.locator('[data-text-action="orange-'+id+'"]');
  const act=async id=>{await hit(control(id));};
  const arrive=async id=>{
    await panel.waitFor({timeout:75000});
    if(world){
      await page.locator('.field-card[data-field-ui="orange"][data-stop-id="'+id+'"]:visible').waitFor();
      await page.waitForFunction(()=>document.querySelector('.field-card[data-field-ui="orange"] [data-field-main] span')?.textContent
        && !/^(Walk here|走到这里)$/.test(document.querySelector('.field-card [data-field-main] span').textContent));
      // Allow the normal camera ease to settle for the visual record.
      await page.waitForTimeout(720);
    }
  };
  const legs=[];
  const go=async id=>{
    await act('go');
    if(world){
      const course=page.locator('.uni-route-jog:visible');
      await course.waitFor();
      await snap(id+'-out');
      if(jog){
        const start=Date.now();
        await hit(course);
        await page.waitForFunction(()=>['arrived','blocked','invalid'].includes(
          document.querySelector('.uni-mouse-status')?.dataset.state),null,{timeout:225000,polling:200});
        assert.equal(await page.locator('.uni-mouse-status').getAttribute('data-state'),'arrived');
        legs.push((Date.now()-start)/1000);
      }else await page.reload();
    }
    await arrive(id);
  };
  await page.goto(href(lang));
  await arrive('residence');
  if(!world)assert.equal(await page.locator('#scene canvas').count(),0);
  const data=async()=>JSON.parse(await peek(page,orangeKey));
  await preserved(page,saved);await snap('offer');
  if(mode!=='locked')assert.equal(await data(),null);
  await act(stop);
  if(mode==='normal')assert.equal((await data()).stage,'carry');
  if(world)await page.waitForTimeout(735);
  await snap('carry');
  await go(stop);
  await snap(stop);
  await act(way);
  if(mode==='normal')assert.equal((await data()).way,way);
  if(world)await page.waitForTimeout(735);
  await snap('answer');
  await go('residence');
  await snap('back');
  await act('tell');
  await act('journal');
  const shelf=page.locator('[data-orange-book]:visible');
  const item=shelf.locator('[data-peel="'+stop+'"]');
  await item.waitFor();await snap('kept');
  if(mode==='quota'){
    assert.equal(await data(),null);
    await page.evaluate(()=>{window.denyOranges=false;sessionStorage.setItem('oranges.canSave','1');});
    await hit(shelf.locator(':scope > button'));
  }
  if(mode==='locked')assert.equal(await peek(page,orangeKey),saved[orangeKey]);
  else assert.deepEqual((await data()).kept,{[stop]:{way,light:period}});
  const title=await item.locator('strong').innerText();
  const download=page.waitForEvent('download',{timeout:18000});
  await hit(item.locator('button').first());
  const file=await download;
  assert.equal(file.suggestedFilename(),'orange-'+stop+'.png');
  await hit(item.locator('button').last());
  const film=page.locator('[data-last-roll][open]');
  await film.locator('.roll-print:enabled').waitFor({timeout:22000});
  assert.equal(await film.locator('select').inputValue(),'peel-'+stop);
  await snap('preview');
  await preserved(page,saved);
  if(mode==='locked'){
    assert.equal(await film.locator('.evening-ink').isDisabled(),true);
    assert.equal(await peek(page,rollKey),roll);
  }else{
    await hit(film.locator('.evening-ink'));
    assert.deepEqual(JSON.parse(await peek(page,rollKey)).frames,['gate','peel-'+stop,'return']);
  }
  await preserved(page,initial);
  if(!world&&mode!=='locked'){
    await page.goto(href(lang==='zh'?'en':'zh'));
    await arrive('residence');
    await act('again');
    const next=stop==='library'?'court':'library',other=way==='whole'?'share':'whole';
    await act(next);await page.reload();await arrive(next);
    await act(other);await go('residence');await act('tell');await act('journal');
    await shelf.locator('[data-peel="'+next+'"]').waitFor();await snap('two');
    assert.deepEqual((await data()).kept,{[stop]:{way,light:period},[next]:{way:other,light:period}});
    await preserved(page,initial);
  }
  assert.equal(new URL(page.url()).hash,'#orange-walk');
  return {file,title,legs};
}
