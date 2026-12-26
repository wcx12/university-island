// Exercise the built journal with an isolated synthetic graduation card.
// CI is self-contained. postcard-journey can also supply a real download
// from the sender in a different browser context.
import assert from 'node:assert/strict';
import {INBOX,CARD_NAME,parseCard,serializeCard} from '../university/postcards/postcard.js';
import {postPrefix} from '../university/campus-post-state.js';
import {oldKey,original,pressPost} from './check-bookshop.mjs';

export const synthetic='那年傍晚，钟楼下还有一盏灯。\nSee you at the lake! 🍂';
export const sample={kind:'island.postcard',from:'huanghuayuan',version:1,leaf:'gold',message:synthetic};
export const senderKey='island.huanghuayuan.outbox.v1';
const oldNote=oldKey+'.note.graduation';
export const previous={
  [oldKey]:original,[oldNote]:'桌边这封手记仍在。',[senderKey]:'a different private outbox',
  [postPrefix+'stamp']:JSON.stringify({v:1,stamp:'tree'}),
  [postPrefix+'lamp.asked']:'{"v":1}',[postPrefix+'lamp.frame']:'{"v":1,"source":"sheet","period":"day"}',
  [postPrefix+'lamp.print']:'{"v":1,"echo":"return"}',[postPrefix+'pin']:'{"v":1,"id":"lamp"}',
};

export async function primeMail(page,saved=previous){
  await page.addInitScript(records=>{
    if(sessionStorage.getItem('university-test.seeded'))return;
    for(const [key,value] of Object.entries(records))localStorage.setItem(key,value);
    sessionStorage.setItem('university-test.seeded','1');
  },saved);
}
export const peek=(page,key=INBOX)=>page.evaluate(key=>localStorage.getItem(key),key);
export const mailButton=(page,key)=>page.locator('[data-hy-action="'+key+'"]');
export const cardFile=bytes=>({name:CARD_NAME,mimeType:'application/json',buffer:bytes});
export async function preserved(page,records=previous){
  for(const [key,raw] of Object.entries(records))assert.equal(await peek(page,key),raw,key);
}
export async function checkPostcard(page,root,opts={}){
  const {lang='zh',how='key',snap=async()=>{},full=false,from='hash',bytes=Buffer.from(serializeCard(sample))}=opts;
  const data=parseCard(bytes.toString()).card;
  const touch=how==='tap',keyboard=how==='key';
  const hit=async node=>touch?node.tap():keyboard?node.press('Enter'):node.click();
  const action=key=>hit(mailButton(page,key));
  const base=new URL(lang==='zh'?'zh/':'./',root).href+'?view=read';
  const inbox=page.locator('[data-hy-receiver]'),message=inbox.locator('.hy-message');
  const status=inbox.locator('.hy-notice');
  const choose=async (file=bytes)=>{
    const picking=page.waitForEvent('filechooser');
    await action('choose');await(await picking).setFiles(cardFile(file));
  };
  const open=async()=>{
    await mailButton(page,'choose').waitFor();
    assert.equal(await page.locator('#evening-shelf-tab').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('[data-evening-shelf] li').count(),2);
    assert.ok(await page.locator('[data-post-keepsake] .post-keepsake').isVisible());
    assert.equal(await page.locator('#scene canvas').count(),0);
  };
  const fit=async()=>{
    const size=await page.locator('#evening-dialog').evaluate(dialog=>{
      const letter=dialog.querySelector('.hy-letter'),body=dialog.querySelector('[data-hy-receiver]');
      return [dialog.clientWidth,dialog.scrollWidth,letter?.clientWidth||0,body.clientWidth];
    });
    assert.ok(size[1]<=size[0]+1 && size[2]>=size[3]*.88,JSON.stringify(size));
  };
  await primeMail(page);
  await page.goto(base+(from==='board'?'#campus-post':from==='shelf'?'#evening-journal':'#huanghuayuan'));
  if(from==='board'){
    await hit(pressPost(page,'stamp'));await hit(pressPost(page,'mailbox'));
  }else if(from==='shelf'){
    await hit(page.locator('#evening-shelf-tab'));await hit(page.locator('[data-hy-details] summary'));
  }
  await open();
  assert.equal(await peek(page),null);
  const journalUrl=page.url();
  await inbox.locator('input[type=file]').dispatchEvent('cancel',{bubbles:true});
  assert.equal(page.url(),journalUrl);
  await open();
  await choose();
  await mailButton(page,'confirm').waitFor();
  assert.equal(await message.textContent(),data.message);
  assert.equal(await peek(page),null);
  await fit();await snap('preview');
  await action('cancel');assert.equal(await peek(page),null);
  await choose();await action('confirm');await mailButton(page,'remove').waitFor();
  const first=await peek(page);assert.deepEqual(JSON.parse(first),data);
  assert.equal(page.url(),journalUrl);
  assert.equal(await message.textContent(),data.message);
  await fit();await snap('received');
  await preserved(page);
  await page.keyboard.press('Escape');
  await page.locator('#evening-dialog').waitFor({state:'hidden'});
  await page.locator('.hy-message').waitFor({state:'detached'});
  await page.goto(base+'#evening-journal');await page.reload();
  await hit(page.locator('#evening-shelf-tab'));
  assert.equal(await message.count(),0);
  await hit(page.locator('[data-hy-details] summary'));await open();
  assert.equal(await message.textContent(),data.message);await fit();await snap('reopened');
  await choose();await status.filter({hasText:/already|已经/}).waitFor();assert.equal(await peek(page),first);
  if(full){
    for(const invalid of [Buffer.from(''),Buffer.from('{"kind":"island.postcard"}'),
      Buffer.from(JSON.stringify({...data,version:2})),Buffer.from([0xc3,0x28]),Buffer.alloc(12289)]){
      await choose(invalid);
      await mailButton(page,'choose').waitFor();
      await page.waitForFunction(()=>document.querySelector('.hy-inbox input')?.files.length===0);
      assert.equal(await peek(page),first);
      assert.equal(await message.textContent(),data.message);
    }
    const other={...data,leaf:'umber',message:'<img src=x onerror=invalid()>\n'+'樹'.repeat(180)};
    await choose(Buffer.from(serializeCard(other)));await mailButton(page,'confirm').waitFor();
    assert.equal(await message.textContent(),other.message);
    assert.equal(await message.locator('*').count(),0);assert.equal(await peek(page),first);await fit();
    await snap('replace');await action('confirm');
    assert.deepEqual(JSON.parse(await peek(page)),other);
    await action('remove');await action('keep');assert.deepEqual(JSON.parse(await peek(page)),other);
    await action('remove');await action('delete');assert.equal(await peek(page),null);
  }
  await preserved(page);
  assert.ok(!page.url().includes('message')&&!page.url().includes('lake!'));
  assert.ok(!(await page.title()).includes(data.message));
}
