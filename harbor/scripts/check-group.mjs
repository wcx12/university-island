import assert from 'node:assert/strict';
import {oldKey,original,pressPost,postDialog,keyTo} from './check-bookshop.mjs';
import {sample,primeMail,previous,preserved,peek} from './check-postcard.mjs';
import {INBOX,serializeCard} from '../university/postcards/postcard.js';
import {postPrefix} from '../university/campus-post-state.js';
import {prints,replyMemory} from '../university/campus-post-data.js';
import {groupWords} from '../university/print-group.js';

const key=postPrefix+'group';
const load=async page=>JSON.parse(await peek(page,key));
const letter=serializeCard(sample);
// Old progress, a separate bookmark, an imported letter and six negatives.
// The CI smoke test exercises all the portrait-specific actions. The audit
// can include previously photographed campus views without fetching images.
export function readyRoll(shots={}){
  const old=JSON.parse(original),entries={};
  const initial={...previous,[oldKey]:original,[INBOX]:letter};
  for(const {id,letter} of prints){
    const shot=shots[id];
    const frame=shot?{source:'camera',period:'blue',shot}:{source:'sheet',period:'day'};
    const echo=replyMemory(letter.friend,old);
    initial[postPrefix+id+'.asked']=JSON.stringify({v:1});
    initial[postPrefix+id+'.frame']=JSON.stringify({v:1,...frame});
    initial[postPrefix+id+'.print']=JSON.stringify({v:1,echo});
    entries[id]={step:'printed',...frame,echo};
  }
  return {initial,entries};
}

export async function checkGroup(page,root,options={}){
  const {how='key',lang='zh',shots={},pose='wave',front='vents',snap=async()=>{},saveAs,inspect=false}=options;
  const {initial,entries}=readyRoll(shots),dialog=postDialog(page);
  const path=lang=>new URL(lang==='zh'?'zh/':'./',root).href+'?view=read';
  const hit=async button=>{
    if(how==='key'){await keyTo(page,button);await page.keyboard.press('Enter');}
    else if(how==='tap')await button.tap();else await button.click();
  };
  const action=async id=>{
    const button=pressPost(page,id);
    await page.waitForFunction(id=>{
      const button=document.querySelector('#campus-post[open] [data-post-action="'+id+'"]');
      return button&&!button.disabled;
    },id);
    await hit(button);
    if(await dialog.count()){
      const view=await dialog.evaluate(d=>({
        excess:d.scrollWidth-d.clientWidth,
        smallest:Math.min(...[...d.querySelectorAll('button:not([hidden])')].filter(b=>b.offsetWidth>0)
          .map(b=>b.getBoundingClientRect().height)),
      }));
      assert.ok(view.excess<=1&&view.smallest>=43.9,JSON.stringify({id,view}));
    }
  };
  const ready=async()=>{
    const canvas=dialog.locator('.portrait-stage[aria-busy=false] canvas');
    await canvas.waitFor();
    const meta=await canvas.evaluate(c=>{
      const g=c.getContext('2d'),count=new Set();
      for(let i=0;i<16;i++)for(let j=0;j<11;j++)count.add(g.getImageData(57+i*80,50+j*80,1,1).data.join());
      return {size:[c.width,c.height],alt:c.getAttribute('aria-label'),colors:count.size};
    });
    assert.deepEqual(meta.size,[1440,960]);assert.ok(meta.colors>34);assert.ok(meta.alt.length>18);
  };
  await primeMail(page,initial);
  await page.goto(path(lang)+'#campus-post');
  await action('finale');await snap('joint');
  await action('pose');await ready();
  await action('front-'+front);await action('pose-'+pose);
  await ready();await snap('draft');
  assert.equal(await peek(page,key),null);
  await action('shutter');await dialog.locator('[data-screen=portrait]').waitFor();await ready();
  const taken=await load(page);
  assert.equal(taken.front,front);assert.equal(taken.pose,pose);
  assert.equal(taken.pinned,false);assert.equal(taken.strip.length,3);
  assert.equal((await peek(page,key)).includes('data:'),false);
  assert.ok((await peek(page,key)).length<128);
  assert.ok((await dialog.locator('.portrait-note').textContent()).includes(groupWords(taken,entries,lang).note));
  await snap('portrait');
  if(saveAs){
    const download=page.waitForEvent('download');
    await action('download-group');await saveAs(await download);
  }
  await action('pin-group');
  const pinned=await load(page);
  assert.deepEqual(pinned,{...taken,pinned:true});
  if(inspect){
    await action('retake');await action('pose-'+(pose==='wave'?'late':'wave'));
    await action('keep-group');await ready();assert.deepEqual(await load(page),pinned);
    await action('retake');await action('pose-'+(pose==='late'?'wave':'late'));
    await action('back');await ready();assert.deepEqual(await load(page),pinned);
  }
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await preserved(page,initial);
  const other=lang==='zh'?'en':'zh';
  await page.goto(path(other)+'#evening-journal');
  await page.reload();
  await page.locator('#evening-shelf-tab').press('Enter');
  const group=page.locator('[data-post-action="review-group"]');
  await group.waitFor();await group.scrollIntoViewIfNeeded();await snap('journal');
  assert.equal(await page.locator('[data-post-action="review-lamp"]').count(),1);
  assert.equal(await page.locator('.post-stamp-preview').count(),1);
  assert.equal(await page.locator('.hy-message').count(),0);
  assert.equal(await page.locator('.farewell-strip figure').count(),3);
  const copy=groupWords(pinned,entries,other);
  assert.ok((await page.locator('.portrait-insert').textContent()).includes(copy.note));
  await hit(group);await ready();
  assert.equal(await pressPost(page,'pin-group').getAttribute('aria-pressed'),'true');
  assert.ok((await dialog.locator('.portrait-note').textContent()).includes(copy.note));
  await snap('translated');
  await action('pin-group');assert.deepEqual(await load(page),taken);
  await action('close');await dialog.waitFor({state:'hidden'});
  assert.equal(await group.count(),0);assert.equal(await page.locator('[data-post-action="review-lamp"]').count(),1);
  if(inspect){
    await page.goto(path(lang)+'#campus-post');await action('see-group');await ready();
    await action('retake');const next=pose==='wave'?'late':'wave';
    await action('pose-'+next);await action('shutter');await ready();
    assert.deepEqual(await load(page),{...taken,pose:next});
  }
  await preserved(page,initial);
  return {pose,front,how,lang,bytes:JSON.stringify(taken).length};
}
