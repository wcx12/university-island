import assert from 'node:assert/strict';
import {keyTo,oldKey} from './check-bookshop.mjs';
import {readyRoll} from './check-group.mjs';
import {primeMail,preserved,peek,mailButton} from './check-postcard.mjs';
import {INBOX} from '../university/postcards/postcard.js';
import {postPrefix} from '../university/campus-post-state.js';
import {chalkPrefix} from '../university/chalk-rubbings.js';
import {rollKey} from '../university/last-roll-state.js';

export async function checkRoll(page,site,options={}){
  const {how='key',lang='en',world=false,shots={},mode='normal',subject='photo-lamp',snap=async()=>{}}=options;
  const {initial}=readyRoll(shots);
  const group={v:1,front:'lamp',strip:['lamp','flame','board'],pose:'wave',pinned:true};
  initial[postPrefix+'group']=JSON.stringify(group);
  initial[chalkPrefix+'friends']=JSON.stringify({v:1,a:'ABD',b:'DEF'});
  initial[chalkPrefix+'strangers']=JSON.stringify({v:1,a:'DEF',b:'ABD'});
  initial['wcx12.university.lake-photo.v1.fish']='1';
  if(mode==='locked')initial[rollKey]='{"v":2,"otherField":1}';
  if(mode==='new'){
    delete initial[oldKey];delete initial[oldKey+'.note.graduation'];delete initial[INBOX];
    for(const key of Object.keys(initial))if(key.startsWith(postPrefix)||key.startsWith(chalkPrefix))delete initial[key];
  }
  await primeMail(page,initial);
  await page.addInitScript(({key,mode})=>{
    const set=Storage.prototype.setItem;
    window.rollBlock=mode==='quota';
    Storage.prototype.setItem=function(id,data){
      if(window.rollBlock&&id===key)throw new DOMException('No space','QuotaExceededError');
      return set.call(this,id,data);
    };
    const draw=CanvasRenderingContext2D.prototype.fillText;
    window.exported=[];
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      if(this.canvas.width===1800&&this.canvas.height===1110)window.exported.push(String(args[0]));
      return draw.apply(this,args);
    };
  },{key:rollKey,mode});
  const href=language=>new URL(language==='zh'?'zh/':'./',site).href+(world?'':'?view=read')+'#last-roll';
  const book=page.locator('#evening-dialog[open]'),host=book.locator('[data-last-roll][open]');
  const menu=host.locator('select'),keep=host.locator('.evening-ink'),save=host.locator('.roll-print');
  const active=i=>host.locator('[data-frame="'+i+'"]');
  const wait=async()=>{await host.locator('.roll-print:enabled').waitFor({timeout:20000});};
  const hit=async control=>{
    if(how==='tap')return control.tap();
    if(how==='click')return control.click();
    await keyTo(page,control);await page.keyboard.press('Enter');
  };
  const select=async(i,value)=>{
    if(how==='key'&&i>0){
      // From the select, Shift+Tab reaches the third frame. Use the
      // dedicated arrow controls, without a detour through the whole shelf.
      await page.keyboard.press('Shift+Tab');
      assert.equal(await active(2).evaluate(b=>b===document.activeElement),true);
      if(i===1)await page.keyboard.press('ArrowLeft');
      else await page.keyboard.press('Enter');
    }else await hit(active(i));
    assert.equal(await active(i).getAttribute('aria-pressed'),'true');
    if(how==='key'){
      await keyTo(page,menu);
      const targets=await menu.locator('option').evaluateAll(list=>list.map(o=>o.value));
      const delta=targets.indexOf(value)-targets.indexOf(await menu.inputValue());
      assert.ok(targets.includes(value),value);
      for(let n=0;n<Math.abs(delta);n++)await page.keyboard.press(delta>0?'ArrowDown':'ArrowUp');
    }else await menu.selectOption(value);
    assert.equal(await menu.inputValue(),value);
    await wait();
  };
  const start=async language=>{
    await page.goto(href(language));
    if(world)await page.locator('#scene[data-ready=true]').waitFor({timeout:100000});
    else assert.equal(await page.locator('#scene canvas').count(),0);
    await wait();
    assert.equal(new URL(page.url()).hash,'#last-roll');
    assert.equal(await host.locator('.roll-frame canvas').count(),3);
    assert.equal(await host.locator('summary:focus').count(),1);
  };
  await start(lang);
  const sheet=book.locator('[data-farewell] .farewell-strip'),warning=host.locator('.roll-warning');
  const read=()=>peek(page,rollKey);
  const old=initial[rollKey]||null;
  assert.equal(await read(),old);
  if(mode==='new'){
    assert.equal(await sheet.count(),0);
    await select(0,'island');await select(1,'science');await select(2,'terrace');
  }else{
    assert.equal(await sheet.locator('img').count(),3);
    assert.match(await sheet.innerText(),/D → C → A → B/);
    assert.match(await sheet.innerText(),/桌边这封手记仍在/);
    await select(0,'leaf-gold');
    await select(1,subject);
    await select(2,'group');
  }
  await snap('preview');
  assert.equal(await read(),old);
  if(mode==='conflict'){
    const other=await page.context().newPage();
    await other.goto(new URL('./?view=read',site).href);
    const next='{"v":1,"frames":["gate","science","home"]}';
    await other.evaluate(([key,next])=>localStorage.setItem(key,next),[rollKey,next]);
    await other.close();
    await warning.waitFor();
    await wait();await hit(keep);assert.equal(await read(),next);
    assert.match(await warning.innerText(),/另一页|Another tab/);
    await snap('conflict');
  }else{
    await hit(keep);
  }
  const expected=mode==='new'?['island','science','terrace']:['leaf-gold',subject,'group'];
  const record=JSON.stringify({v:1,frames:expected});
  if(mode==='quota'||mode==='locked'){
    assert.equal(await read(),old);
    assert.match(await warning.innerText(),/本机无法保存|Can’t save|其他版本|unfamiliar/);
    await snap('protected');
  }
  await wait();
  const nextDownload=page.waitForEvent('download');
  await hit(save);
  const file=await nextDownload;
  assert.equal(file.suggestedFilename(),'university-island-2022-2026.png');
  const words=await page.evaluate(()=>window.exported.join(''));
  assert.match(words,/2022/);
  assert.doesNotMatch(words,/Private|See you|桌边这封手记|那年傍晚|outbox|https?:|data:image/);
  assert.equal(page.url(),href(lang));
  await preserved(page,initial);
  if(mode==='locked')return file;
  if(mode==='conflict'){
    await hit(host.locator('.roll-reread'));
    assert.equal(await menu.inputValue(),'home');
    return file;
  }
  if(mode==='quota'){
    await page.evaluate(()=>window.rollBlock=false);
    await hit(keep);
  }
  assert.equal(await read(),record);
  await page.keyboard.press('Escape');
  await book.waitFor({state:'hidden'});
  assert.equal(new URL(page.url()).hash,'');
  await start(lang==='zh'?'en':'zh');
  if(mode!=='new'){
    await sheet.locator('.roll-on-page canvas').nth(2).waitFor();
    assert.equal(await sheet.locator('.roll-on-page canvas').count(),3);
    assert.match(await sheet.innerText(),/桌边这封手记仍在/);
    assert.equal(await menu.inputValue(),'leaf-gold');
    await sheet.evaluate(n=>n.scrollIntoView({block:'start'}));
    await snap('saved');
    if(!world&&mode==='normal'){
      const captions=await sheet.locator('figcaption').allTextContents();
      const direct=async button=>how==='key'?button.press('Enter'):hit(button);
      if(how==='key')await book.locator('#evening-shelf-tab').press('ArrowLeft');
      else await hit(book.locator('#evening-route-tab'));
      const place=book.locator('[data-evening-dest=graduation]');
      if(!await place.isVisible())await direct(book.locator('details:has([data-evening-dest=graduation]) summary'));
      await direct(place);
      const suitcase=book.locator('[data-evening-walk] .farewell-strip');
      await suitcase.locator('.roll-on-page canvas').nth(2).waitFor();
      assert.deepEqual(await suitcase.locator('figcaption').allTextContents(),captions);
      assert.match(await suitcase.innerText(),/桌边这封手记仍在/);
      await snap('case');
      if(how==='key')await book.locator('#evening-route-tab').press('ArrowRight');
      else await hit(book.locator('#evening-shelf-tab'));
      await direct(book.locator('[data-last-roll] summary'));
      await wait();
    }
  }else{
    assert.equal(await sheet.count(),0);
    assert.equal(await menu.inputValue(),'island');
  }
  if(mode==='remove'){
    await hit(host.locator('[href="#huanghuayuan"]'));
    await hit(mailButton(page,'remove'));await hit(mailButton(page,'delete'));
    assert.equal(await peek(page),null);
    assert.equal(await read(),record);
    await sheet.locator('img').nth(2).waitFor();
    await warning.waitFor();
    assert.ok(await save.isDisabled());
    await snap('missing');
    delete initial[INBOX];
  }
  await hit(host.locator('.roll-auto'));
  if(mode==='quota'){
    // The simulated quota also applies in the second language. Clearing
    // the edit should be just as safe and retryable as saving a new one.
    assert.equal(await read(),record);
    assert.equal(await host.locator('.roll-status').textContent(),'');
    await page.evaluate(()=>window.rollBlock=false);
    await hit(host.locator('.roll-auto'));
  }
  assert.equal(await read(),'{"v":1,"frames":null}');
  if(mode!=='new'){
    assert.equal(await sheet.locator('img').count(),3);
    assert.match(await sheet.innerText(),/D → C → A → B/);
  }
  await preserved(page,initial);
  return file;
}
