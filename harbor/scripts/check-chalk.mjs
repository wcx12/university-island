import assert from 'node:assert/strict';
import {chalkPrefix} from '../university/chalk-rubbings.js';
import {oldKey,original,keyTo} from './check-bookshop.mjs';

export async function checkChalk(page,site,options={}){
  const {world=false,lang='en',how='key',period='day',style='friends',blocked=false,snap=async()=>{}}=options;
  const zh=lang==='zh',home=new URL(zh?'zh/':'./',site).href;
  const activate=async control=>{
    if(how==='tap')return control.tap();
    if(how==='click')return control.click();
    await keyTo(page,control);await page.keyboard.press('Enter');
  };
  const read=key=>page.evaluate(k=>localStorage.getItem(k),key);
  const key=chalkPrefix+style;
  await page.addInitScript(({oldKey,original,period,prefix,blocked})=>{
    if(localStorage.getItem(oldKey)===null)localStorage.setItem(oldKey,original);
    localStorage.setItem('university-island.campus-time',period);
    if(blocked){
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith(prefix))throw new DOMException('Test quota','QuotaExceededError');
        return set.call(this,key,value);
      };
    }
  },{oldKey,original,period,prefix:chalkPrefix,blocked});
  await page.goto(home+(world?'':'?view=read')+'#chalk-circle');
  if(world){
    await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    const main=page.locator('.field-card:visible [data-field-main]');
    assert.match(await main.innerText(),zh?/拿起粉笔/:/Pick up the chalk/);
    await activate(main);
  }else{
    await page.locator('#panel[open] .six-table').waitFor();
    assert.equal(new URL(page.url()).hash,'#visit-center');
    assert.equal(await page.locator('#scene canvas').count(),0);
    await page.locator('#panel .six-title:focus').waitFor();
    await snap('landing');
  }
  const table=page.locator(world?'.field-card[data-field-ui="chalk"]':'#panel[open] .six-table');
  const seat=id=>table.locator(world?'[data-field-choice="seat-'+id+'"]':'[data-seat="'+id+'"]');
  const partner=table.locator(world?'[data-field-choice="chalk-partner"]':'.six-partner');
  const message=table.locator(world?'.field-hint':'.six-reply');
  const pick=async sequence=>{for(const id of sequence)await activate(seat(id));};
  const held=async letters=>{
    for(const id of 'ABCDEF')assert.equal(await seat(id).getAttribute('aria-pressed'),String(letters.includes(id)),id);
  };
  await table.waitFor();
  assert.match(await seat('A').getAttribute('aria-label'),/B.*D.*E/);
  await pick('ABC');await held('ABC');
  assert.equal(await seat('D').isDisabled(),true);
  await activate(partner);
  assert.match(await message.innerText(),zh?/擦掉 C/:/Rub out C/);
  await held('ABC');
  assert.equal(await read(key),null);
  await snap('hint');
  await pick('ABC');
  const [a,b]=style==='friends'?['ABD','DEF']:['DEF','ABD'];
  await pick(a);
  assert.match(await partner.innerText(),zh?/递过粉笔/:/Pass the chalk/);
  await activate(partner);await held('');
  await snap('pass');
  await pick(a);
  assert.match(await message.innerText(),zh?/这种线/:/this kind/);
  assert.equal(await read(key),null);
  await pick(a);await pick(b);
  assert.match(await partner.innerText(),zh?/拓进手记/:/Keep both/);
  assert.equal(await read(key),null);
  await activate(partner);
  assert.match(await message.innerText(),blocked?(zh?/本页/:/this page/):zh?/物件与手记/:/Keepsakes/);
  if(blocked)assert.equal(await read(key),null);
  else assert.deepEqual(JSON.parse(await read(key)),{v:1,a,b});
  assert.equal(await read(oldKey),original);
  await snap('kept');
  const change=table.locator(world?'[data-field-choice="next"]':'.six-actions .six-next');
  await activate(change);
  await held('');
  assert.match(await partner.innerText(),zh?/问问同桌/:/Ask a classmate/);
  await activate(partner);await held('');
  if(world){
    await activate(table.locator('[data-field-main]'));
    await page.locator('.stage:not(.at-sun-table)').waitFor();
  }else{
    await page.keyboard.press('Escape');await page.locator('#panel[open]').waitFor({state:'hidden'});
  }
  if(!blocked){
    await page.goto(new URL(zh?'./?view=read#evening-journal':'zh/?view=read#evening-journal',site).href);
  }else if(world){
    await page.keyboard.down('s');
    try{
      await page.waitForFunction(()=>!document.querySelector('.field-card:not([hidden]) [data-field-main]')?.textContent.match(/拿起粉笔|Pick up the chalk/));
    }finally{await page.keyboard.up('s');}
    await activate(page.locator('.evening-pocket:visible'));
    assert.equal(new URL(page.url()).hash,'#chalk-circle');
  }else await page.goto(home+'?view=read#evening-journal');
  const journal=page.locator('#evening-dialog[open]');
  await journal.waitFor();
  const tab=journal.locator('[data-evening-tab=shelf]');
  if(how==='key'){
    await keyTo(page,journal.locator('[role=tab][aria-selected=true]'));
    await page.keyboard.press('ArrowRight');
  }else await activate(tab);
  const entry=journal.locator('[data-chalk-pages] figure');
  await entry.waitFor();
  const alt=await entry.locator('canvas').getAttribute('aria-label');
  for(const group of [a,b])assert.ok(alt.includes([...group].join(' · ')));
  // Ink in the gutter means a long English heading ran into the imprint.
  const overlap=await entry.locator('canvas').evaluate(canvas=>{
    const scale=canvas.width/1320;
    const pixels=canvas.getContext('2d').getImageData(918*scale,34*scale,24*scale,103*scale).data;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]<180||pixels[i+1]<145)return true;
    return false;
  });
  assert.equal(overlap,false,'Rubbing has room between the title and place');
  if(blocked)assert.match(await entry.innerText(),/本页|Only on this page/);
  const save=entry.locator('[data-chalk-download="'+style+'"]');
  await save.scrollIntoViewIfNeeded();
  await snap('journal');
  const [file]=await Promise.all([page.waitForEvent('download'),activate(save)]);
  assert.equal(file.suggestedFilename(),'university-chalk-'+style+'.png');
  assert.equal(await file.failure(),null);
  const back=journal.locator('[href="#chalk-circle"]');
  await activate(back);
  await journal.waitFor({state:'hidden'});
  if(world&&blocked)await page.locator('.field-card:visible [data-field-main]').filter({hasText:/拿起粉笔|Pick up the chalk/}).waitFor();
  else await page.locator('#panel[open] .six-title:focus').waitFor();
  assert.equal(await read(oldKey),original);
  assert.ok(!page.url().includes('Private'));
  return file;
}
