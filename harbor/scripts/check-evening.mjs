import assert from 'node:assert/strict';

export async function checkJournalAccess(page,root){
  await page.setViewportSize({width:320,height:568});
  await page.goto(root+'?view=read#evening-journal');
  const dialog=page.locator('#evening-dialog[open]');
  const routes=dialog.locator('[data-evening-tab=route]');
  await routes.focus();
  for(const [key,expected] of [['ArrowLeft','album'],['ArrowLeft','shelf'],['ArrowRight','album'],['Home','route'],['End','album'],['ArrowRight','route']]){
    await page.keyboard.press(key);
    assert.equal(await dialog.locator('[role=tab][aria-selected=true]:focus').getAttribute('data-evening-tab'),expected);
  }
  for(const [index,id] of [[1,'eleven'],[2,'north-lake'],[0,'teaching']]){
    await dialog.locator('[data-interest-buttons] button').nth(index).click();
    const expanded=dialog.locator('.evening-group[open]');
    assert.equal(await expanded.count(),1);
    assert.ok(await expanded.locator('[data-evening-dest="'+id+'"]').isVisible());
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Narrow journal should not pan horizontally');
  }
  await dialog.locator('[data-walk-stop=teaching]').click();
  await dialog.locator('[data-text-action=draw]').click();
  await dialog.locator('[data-evening-back]').click();
  await dialog.locator('[data-walk-stop=teaching].visited').waitFor();
  assert.equal(await dialog.locator('[data-walk-stop=center].visited').count(),0);
  assert.ok(await dialog.locator('[data-evening-dest=teaching]:focus').isVisible());
}

export async function checkEvening(page,campus) {
  const key='university-island.after-class.v1';
  await page.addInitScript(key=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===key && !window.allowSave) throw new DOMException('Full','QuotaExceededError');
      return write.call(this,k,v);
    };
  },key);
  const action=async(...ids)=>{
    for(const id of ids) await page.locator('[data-text-action="'+id+'"]').click();
  };
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await page.goto(campus+'?view=read#after-class');
  await page.locator('[data-evening-back]').click();
  await page.locator('[data-evening-dest="center"]').click();
  await action('borrow','vertex-C','vertex-A','vertex-B');
  assert.equal(await page.locator('[data-text-action^="vertex-"]').count(),0);
  await action('restart','vertex-A','vertex-B','vertex-C','vertex-D','annotate');
  assert.equal(await read(),null);
  await page.evaluate(()=>window.allowSave=true);
  await page.locator('dialog [data-save-warning] button').click();
  assert.equal((await read()).draftPath,'ABCD');
  await action('go-home','unlock','lamp','sit','keep-annotated','go-graduation','pack-annotated');
  const album=page.locator('.farewell-strip:visible');
  await album.waitFor();
  assert.equal(await album.locator('figure').count(),3);
  assert.equal(await album.locator('figcaption').nth(1).textContent(),'A → B → C → D');
  await album.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  await page.reload();
  const state=await read();
  assert.equal(state.deskPath,'ABCD');
  assert.equal(state.packed,'annotated');
  assert.ok(state.shelf.includes('annotated'));
  await page.goto(campus+'?view=read#visit-north-lake');
  await page.locator('.lake-marker[data-subject=ducks]').click();
  await page.locator('.lake-shutter').click();
  await page.goto(campus+'?view=read#after-class');
  await page.locator('#evening-shelf-tab').click();
  await album.locator('.lake-crop img').evaluate(image=>image.decode());
  assert.match(await album.locator('figcaption').nth(1).textContent(),/鸭群/);
  assert.equal((await read()).deskPath,'ABCD');
}
