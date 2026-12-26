import assert from 'node:assert/strict';
import {postPrefix} from '../university/campus-post-state.js';

export const oldKey='university-island.after-class.v1';
export const original=JSON.stringify({active:true,mealEaten:true,meal:'dumplings',friends:['wolf','eleven','sun'],
  shelf:['leaf','annotated'],packed:'annotated',deskPath:'DCAB',notes:{graduation:'Private keepsake'},unknown:'preserve me'});
export const postcard={format:'wcx12.island-postcard',version:1,from:'high-school',stamp:'tree'};
export const pressPost=(page,id)=>page.locator('#campus-post[open] [data-post-action="'+id+'"]');
export const postDialog=page=>page.locator('#campus-post[open]');

export async function keyTo(page,target){
  await target.waitFor({state:'visible'});
  for(let n=0;n<28;n++){
    if(await target.evaluate(el=>el===document.activeElement))return;
    await page.keyboard.press('Tab');
  }
  throw new Error('Cannot tab to '+await target.textContent());
}

export async function checkBookshop(page,root){
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(({oldKey,original})=>{
    if(localStorage.getItem(oldKey)===null)localStorage.setItem(oldKey,original);
  },{oldKey,original});
  const writes=[];
  page.on('request',req=>{if(req.method()!=='GET')writes.push(req.method());});
  await page.goto(root+'?view=read#photo-hunt');
  const start=page.locator('.static-destination-note [data-post-open]'),dialog=postDialog(page);
  await start.click();
  assert.equal(new URL(page.url()).hash,'#photo-hunt');
  const hit=async id=>{
    const target=pressPost(page,id);
    await keyTo(page,target);await page.keyboard.press('Enter');
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'Print dialog must fit 320 CSS pixels');
  };
  for(const id of ['wolf','lamp','negatives','negative-center'])await hit(id);
  assert.ok(await dialog.locator('[role=status].post-feedback').innerText());
  for(const id of ['negative-library','answer-0','answer-1','paper-kiosk','collect','pin'])await hit(id);
  assert.equal(await pressPost(page,'pin').getAttribute('aria-pressed'),'true');
  assert.match(await dialog.locator('.post-reply').innerText(),/seat tomorrow/);
  await page.keyboard.press('Escape');
  assert.ok(await start.evaluate(el=>document.activeElement===el));
  assert.ok(await page.locator('#panel[open]').isVisible());
  await page.goto(root+'?view=read#evening-journal');
  await page.locator('#evening-shelf-tab').click();
  const shelf=page.locator('#evening-shelf-page');
  assert.equal(await shelf.locator('.farewell-strip figure').count(),3);
  assert.match(await shelf.locator('.farewell-echo').innerText(),/D → C → A → B/);
  await shelf.locator('[data-post-action="review-lamp"]').click();
  await hit('board');await hit('stamp');
  const upload=async card=>dialog.locator('input[type=file]').setInputFiles({
    name:'souvenir.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(card)),
  });
  await upload({...postcard,note:'Private keepsake'});
  await dialog.locator('.post-feedback:not(:empty)').waitFor();
  assert.equal(await pressPost(page,'import').isVisible(),false);
  await upload(postcard);
  const stamp=pressPost(page,'import');
  await stamp.waitFor();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),postPrefix+'stamp'),null);
  await stamp.click();
  await page.keyboard.press('Escape');
  await shelf.locator('.post-stamp-preview').waitFor();
  assert.match(await shelf.locator('.post-stamp-preview').innerText(),/Tree shade/);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),original);
  assert.deepEqual(writes,[]);
  assert.ok(!page.url().includes('Private'));
}
