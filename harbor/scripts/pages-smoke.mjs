import {checkEvening,checkJournalAccess} from './check-evening.mjs';
import {checkBookshop,checkDelivery} from './check-bookshop.mjs';
import {checkPostcard} from './check-postcard.mjs';
import {checkGroup} from './check-group.mjs';
import {checkChalk} from './check-chalk.mjs';
import {checkRoll} from './check-last-roll.mjs';
import {checkOranges} from './check-oranges.mjs';
import {checkGarden} from './check-garden.mjs';
import {checkPaper} from './check-paper.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = new URL(process.argv[2] || 'http://127.0.0.1:4173/university-island/');
const campus = new URL('zh/', root).href;
// Spread the CPU-rendered journeys evenly across the Pages runners. Local
// smoke runs exercise every journey sequentially unless explicitly sharded.
const index = Number(process.env.SMOKE_INDEX ?? 0);
const total = Number(process.env.SMOKE_TOTAL ?? 1);
assert.ok(Number.isInteger(index) && Number.isInteger(total) && index >= 0 && index < total, 'Invalid smoke shard');
let journey = 0;
let browser;

async function check(name, test) {
  if (journey++ % total !== index) return;
  console.time(name);
  // A fresh context isolates site data but retains the same GPU process.
  // Retire SwiftShader's previous scenes before starting the next journey.
  browser = await chromium.launch(process.env.ISLAND_CHROME ? {channel:'chrome'} : { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  // On a CPU-only browser a reload can block on retiring a full WebGL
  // scene. Give navigation a separate deadline from a single interaction.
  page.setDefaultTimeout(60_000);
  page.setDefaultNavigationTimeout(120_000);
  const errors = [];
  context.on('weberror', event => errors.push(event.error().message));
  page.on('console', message => {
    if (message.type()==='error' && /WebGLProgram: Shader Error/.test(message.text())) errors.push(message.text());
  });
  try {
    await test(page);
    assert.deepEqual(errors, [], 'Uncaught errors in the player');
    console.timeEnd(name);
    console.log('PASS', name);
  } catch (error) {
    console.error('FAIL', name, page.url(), errors);
    throw error;
  } finally {
    await context.close();
    await browser.close();
    browser=undefined;
  }
}

const places = ['home', 'center', 'teaching', 'library', 'studio', 'grill', 'fish', 'north-lake'];
async function visitEveryPlace(page) {
  assert.equal(await page.locator('.ticket[data-stop]').count(), places.length);
  for (const id of places) {
    const card = page.locator(`.ticket[data-stop="${id}"]`);
    const name = await card.locator('b').innerText();
    await card.click();
    await page.waitForURL(url => url.hash === '#visit-' + id);
    await page.locator('#panel[open]').waitFor();
    assert.ok((await page.locator('#panel-title').innerText()).includes(name), id);
    await page.locator('#close').click();
    await page.locator('#panel').waitFor({ state: 'hidden' });
    await page.waitForURL(url => !url.hash);
  }
}

try {
  await check('High quality increases the drawing buffer and survives a reload', async page => {
    await page.setViewportSize({width:960, height:640});
    await page.goto(campus);
    const quality = page.locator('#render-quality');
    async function openQualityMenu() {
      await page.locator('#scene[data-ready=true]').waitFor();
      if (!await quality.isVisible()) await page.locator('.tools-toggle').click();
      await quality.waitFor();
      assert.equal(await quality.evaluate(el => {
        const r=el.getBoundingClientRect();
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
      }),true,'Quality menu must be reachable');
    }
    await openQualityMenu();
    assert.equal(await quality.inputValue(), 'auto');
    const clock=page.locator('#campus-time');
    assert.equal(await clock.inputValue(),'auto');
    assert.equal(await clock.getAttribute('data-period'),await clock.getAttribute('data-clock'));
    const palettes=[];
    for(const mode of ['dawn','day','sunset','blue','night']){
      await clock.selectOption(mode);
      assert.equal(await clock.getAttribute('data-period'),mode);
      palettes.push(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor));
    }
    assert.equal(new Set(palettes).size,3);
    assert.equal(palettes[0],palettes[1]);
    assert.equal(palettes[3],palettes[4]);
    await quality.selectOption('high');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#scene canvas');
      return canvas?.clientWidth > 0 && canvas.width > canvas.clientWidth && canvas.height > canvas.clientHeight;
    });
    await page.reload();
    await openQualityMenu();
    assert.equal(await quality.inputValue(), 'high');
    assert.equal(await clock.inputValue(),'night');
    assert.equal(await clock.getAttribute('data-period'),'night');
    await clock.selectOption('auto');
    assert.equal(await clock.getAttribute('data-period'),await clock.getAttribute('data-clock'));
    await quality.selectOption('low');
    await page.waitForFunction(() => {
      const canvas=document.querySelector('#scene canvas');
      return canvas?.width>0 && canvas.width<=canvas.clientWidth*.75+1 && canvas.width*canvas.height<=960*540;
    });
    await quality.selectOption('auto');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#scene canvas');
      return canvas?.width > 0 && canvas.width === canvas.clientWidth;
    });
  });

  // Keep the three-viewport graph and the eight-room tour on different
  // software-rendering workers. Both still run in full on every release.
  await check('Recover an unsaved walk and pack a reverse graph route',page=>checkEvening(page,campus));

  await check('Keyboard focus stays in play; planning a route preserves first person and walking', async page => {
    await page.goto(campus + '#walk-campus');
    await page.locator('.stage.driving').waitFor();
    const radar=page.locator('#mini-map');
    await radar.press('Enter');
    assert.equal(await radar.getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    assert.equal(await radar.getAttribute('aria-pressed'),'false');
    assert.equal(await page.locator('.stage.driving').count(),1);
    const controls = await page.locator('.stage button:visible').count();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let step = 0; step < controls + 3; step++) {
        await page.keyboard.press(key);
        assert.ok(await page.locator('.stage.driving :focus').count(), `Focus escaped while pressing ${key}`);
      }
    }
    await page.locator('[data-toggle-first-person]').click();
    await page.locator('[data-toggle-first-person][aria-pressed=true]').waitFor();
    await page.locator('#overview').press('Space');
    await page.locator('#island-destination').selectOption('grill');
    await page.locator('.stage.driving[data-route-to=grill]').waitFor();
    await page.locator('[data-toggle-first-person][aria-pressed=true]').waitFor();
    await page.locator('[data-travel-mode=walk][aria-pressed=true]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.stage:not(.driving)').waitFor();
    assert.ok(await page.locator(':focus:visible:not(body)').count(), 'Exit restores a visible entry control');
  });

  await check('Campus walks have both map guidance and a walk-in view at the named site', async page => {
    const walks = [
      ['gate','大学岛 · 校门'],['track','操场'],['residence','学生公寓'],
      ['science','理学楼'],['books','校园书店'],
    ];
    await page.goto(campus + '#follow-campus');
    for (const [id] of walks) {
      await page.locator('.stage.driving[data-camera-view=follow]').waitFor();
      await page.locator('#overview').press('Space');
      await page.locator('#island-destination').selectOption(id);
      await page.locator('.stage.driving[data-route-to="'+id+'"]').waitFor();
      await page.locator('.uni-route-distance').filter({hasText:/\d+ 米/}).waitFor({state:'attached'});
    }
    for (const [id,label] of walks) {
      await page.goto(campus + '#walk-' + id);
      await page.locator('.stage.driving[data-travel-mode=walk][data-camera-view=follow] .drive-place')
        .filter({hasText:label}).waitFor();
      assert.equal(await page.locator('.stage[data-route-to]').count(),0,'Stale guidance at '+id);
      await page.keyboard.press('Escape');
      await page.locator('.stage:not(.driving)').waitFor();
    }
  });

  await check('Studio links remember the ride and enter a controllable follow view', async page => {
    await page.goto(campus + '#protagonist-portrait');
    await page.locator('#hero-dialog[open] canvas').waitFor();
    const art=page.locator('[data-hero-art]');
    await art.click();
    await page.locator('[data-hero-sheet]:visible').waitFor();
    assert.ok(await page.locator('[data-hero-sheet]').evaluate(async img=>{
      await img.decode();
      return img.naturalWidth>1000 && img.naturalHeight>700;
    }));
    await art.click();
    for (const id of ['idle','run','wave','watch','stretch','walk']) {
      const clip=page.locator('[data-clip="'+id+'"]');
      await clip.click();
      assert.equal(await clip.getAttribute('aria-pressed'),'true');
    }
    const shot=page.locator('[data-hero-detail]');
    await shot.click();
    assert.equal(new URL(page.url()).hash,'#protagonist-portrait');
    assert.equal(await page.locator('[data-clip=idle]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-hero-turn="1"]').click();
    await page.locator('[data-hero-reset]').click();
    await shot.click();
    assert.equal(new URL(page.url()).hash,'#protagonist');
    await page.locator('[data-hero-mode=bike]').click();
    await page.locator('[data-hero-detail]').click();
    assert.equal(new URL(page.url()).hash,'#protagonist-bike-portrait');
    await page.reload();
    await page.locator('#hero-dialog[open] [data-hero-mode=bike][aria-pressed=true]').waitFor();
    await page.locator('.hero-walk-link').click();
    await page.locator('.stage.driving[data-travel-mode=bike][data-camera-view=follow] #scene canvas').waitFor();
    await page.keyboard.press('3');
    await page.locator('.stage[data-travel-mode=walk]').waitFor();
    const menu=page.locator('#student-actions');
    await menu.click();
    await page.keyboard.press('Escape');
    await page.locator('.stage.driving #student-actions[aria-expanded=false]').waitFor();
    await menu.click();
    await page.locator('[data-motion=wave]').click();
    await page.locator('.stage[data-gesture=wave]').waitFor();
    await page.keyboard.press('b');
    await page.locator('.stage[data-gesture=watch] #student-actions span')
      .filter({hasText:/[0-9]{2}:[0-9]{2}/}).waitFor({state:'attached'});
    await page.keyboard.press('x');
    await page.locator('.stage[data-gesture=stretch]').waitFor();
    await page.keyboard.press('r');
    await page.locator('.student-menu.running').waitFor();
    await page.keyboard.press('r');
    await page.locator('.student-menu:not(.running)').waitFor();
    await page.locator('#audio[aria-pressed=false]').waitFor();
    await page.keyboard.press('g');
    await page.locator('.stage[data-camera-view=third]').waitFor();
    await page.keyboard.press('g');
    await page.locator('.stage[data-camera-view=follow]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.stage:not(.driving)').waitFor();
    assert.equal(new URL(page.url()).hash,'');
  });

  await check('Back restores the directory and paper; changing destination keeps the clue', async page => {
    await page.goto(campus);
    await page.locator('#scene[data-ready=true]').waitFor();
    const teaching = page.locator('.ticket[data-stop=teaching]');
    await teaching.click();
    await page.locator('#park-here').click();
    await page.locator('.stage.driving').waitFor();
    await page.goBack();
    await page.locator('#panel[open] #panel-title').waitFor();
    assert.equal(new URL(page.url()).hash, '#visit-teaching');
    await page.goBack();
    await page.locator('.stage:not(.driving)').waitFor();
    await page.locator('#panel').waitFor({state:'hidden'});
    assert.equal(new URL(page.url()).hash, '');
    assert.equal(await teaching.evaluate(link => Boolean(link.closest('[inert]'))), false);

    await page.locator('[data-campus-work=vpr]').click();
    await page.locator('[data-room-hunt]').click();
    const photo = page.locator('#photo-hunt-dialog');
    await photo.waitFor();
    await page.goBack();
    await photo.waitFor({state:'hidden'});
    await page.locator('#panel[open] [data-room-work=vpr][aria-selected=true]').waitFor();
    assert.equal(new URL(page.url()).hash, '#work-vpr');
    await page.goForward();
    await photo.locator('.hunt-primary').click();
    const clue = page.locator('#photo-hunt-tab.has-clue');
    const original = await clue.locator('img').getAttribute('src');
    for (const destination of ['library', 'eleven-court']) {
      await page.locator('#overview').click();
      await page.locator('#island-destination').selectOption(destination);
      await page.locator(`.stage.driving[data-route-to="${destination}"]`).waitFor();
      assert.equal(await clue.locator('img').getAttribute('src'), original);
    }
    await clue.click();
    await photo.locator('.hunt-end').click();
    await page.locator('#photo-hunt-tab:not(.has-clue)').waitFor();
  });

  await check('A refused journal save keeps a draft and can be retried and reloaded', async page => {
    await page.goto(campus + '#evening-journal');
    await page.locator('[data-evening-tab=shelf]').click();
    const note = '今天在图书馆门口等到了朋友。';
    const field = page.locator('[data-evening-note]');
    await field.fill(note);
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage) {
          Storage.prototype.setItem = write;
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        return write.call(this, key, value);
      };
    });
    await page.locator('[data-evening-save]').click();
    await page.locator('[data-evening-copy]').waitFor();
    assert.match(await page.locator('[data-evening-saved]').innerText(), /失败/);
    assert.equal(await field.inputValue(), note);
    await page.locator('[data-evening-save]').click();
    await page.locator('[data-evening-saved]').filter({hasText:/^已保存$/}).waitFor();
    await page.reload();
    await page.locator('[data-evening-tab=shelf]').click();
    assert.equal(await field.inputValue(), note);
  });

  await check('Journal tabs sync clean notes and keep both versions of a conflicting edit', async page => {
    const other = await page.context().newPage();
    const address = campus + '?view=read#evening-journal';
    for (const tab of [page, other]) {
      await tab.goto(address);
      await tab.locator('[data-evening-tab=shelf]').click();
    }
    const first = page.locator('[data-evening-note]');
    const second = other.locator('[data-evening-note]');
    const firstSave = page.locator('[data-evening-save]');
    const secondSave = other.locator('[data-evening-save]');
    await page.bringToFront();
    await first.fill('开学后去了教学楼。');
    await firstSave.click();
    await other.bringToFront();
    await other.waitForFunction(value => document.querySelector('[data-evening-note]').value === value,
                                '开学后去了教学楼。');
    assert.ok(await secondSave.isDisabled(), 'An untouched tab cannot overwrite the note');

    const draft = '傍晚在北湖边散步。';
    const latest = '从教学楼的窗口看到了北湖。';
    await second.fill(draft);
    await page.bringToFront();
    await first.fill(latest);
    await firstSave.click();
    await other.bringToFront();
    await other.locator('[data-note-conflict]').waitFor();
    assert.equal(await second.inputValue(), draft);
    assert.ok((await other.locator('[data-note-other]').innerText()).includes(latest));
    assert.ok(await secondSave.isDisabled());
    await other.locator('[data-note-use-other]').click();
    await other.reload();
    await other.locator('[data-evening-tab=shelf]').click();
    assert.equal(await second.inputValue(), latest);
  });

  await check('A failed 3D download offers retry and all eight readable places', async page => {
    let interrupted = false;
    await page.route(url => url.pathname.endsWith('/assets/harbor/university.js'), route => {
      interrupted = true;
      return route.abort('failed');
    });
    await page.goto(campus);
    await page.locator('[data-campus-retry]:visible').first().waitFor();
    assert.ok(interrupted, 'The built 3D entry was actually interrupted');
    await visitEveryPlace(page);
  });

  await check('The illustrated guide opens a shared work without fetching the 3D scene', async page => {
    const worldDownloads = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname.endsWith('/assets/harbor/university.js')) worldDownloads.push(request.url());
    });
    await page.goto(campus + '?view=read#work-vpr');
    await page.locator('.stage.static-mode').waitFor();
    await page.locator('#panel[open] [data-room-work=vpr][aria-selected=true]').waitFor();
    assert.deepEqual(worldDownloads, []);
    const mapLink = new URL(await page.locator('#panel [data-exhibit-mode]').getAttribute('href'), page.url());
    assert.equal(mapLink.hash, '#work-vpr');
    assert.equal(mapLink.searchParams.has('view'), false);
    await page.locator('#panel [data-exhibit-language]').click();
    await page.locator('html[lang=en] #panel[open] [data-room-work=vpr][aria-selected=true]').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('view'), 'read');
    assert.deepEqual(worldDownloads, []);
  });

  await check('An interrupted bootstrap leaves the native place directory readable', async page => {
    let interrupted = false;
    await page.route(url => url.pathname.endsWith('/assets/harbor/campus-boot.js'), route => {
      interrupted = true;
      return route.abort('failed');
    });
    await page.goto(campus);
    const stories = page.locator('.text-stops details[data-reading-place]');
    assert.ok(interrupted, 'The built bootstrap was actually interrupted');
    assert.equal(await stories.count(), places.length);
    await stories.first().locator('summary').click();
    await stories.first().locator('p').first().waitFor();
  });
  await check('Visible graph and direct canvas picking in three viewports',page=>checkPaper(page,campus));
  await check('Eight 3D exhibits open and dismiss; sharing preserves the selected work', async page => {
    await page.goto(campus);
    await page.locator('#scene[data-ready=true]').waitFor();
    await visitEveryPlace(page);
    await page.locator('.ticket[data-stop=studio]').click();
    await page.locator('[data-room-work=vpr]').click();
    await page.waitForURL(url => url.hash === '#work-vpr');
    await page.reload();
    await page.locator('#panel[open] [data-room-work=vpr][aria-selected=true]').waitFor();
  });
  await check('Shared earphones play the concert, allow mute and return to campus',async page=>{
    const loaded=new Set();
    page.on('response',response=>{
      const match=new URL(response.url()).pathname.match(/\/rock-(live|rhythm|encore)\.webp$/);
      if(match && response.ok()) loaded.add(match[1]);
    });
    await page.goto(campus+'#play-headphones');
    const main=page.locator('[data-field-main]');
    const choice=id=>page.locator('[data-field-choice="rock-'+id+'"]');
    await main.filter({hasText:'分我一边耳机'}).click();
    await choice('mute').click();
    await choice('mute').filter({hasText:'打开耳机声音'}).waitFor();
    await main.filter({hasText:'给她进拍'}).click();
    await page.locator('.rock-performing .rock-performance-frame[aria-label]').waitFor();
    await main.filter({hasText:'跟着敲台阶'}).click();
    await choice('why').click();
    await page.locator('.field-card .rock-phone-screen').waitFor();
    assert.equal(loaded.size,3,'All three concert sheets must load');
    await choice('rhythm').click();
    await main.filter({hasText:'敲一下台阶'}).click();
    await choice('leave').click();
    await main.filter({hasText:'分我一边耳机'}).waitFor();
    assert.equal(await page.locator('.rock-performing,.field-card .rock-phone-screen').count(),0);
  });
  await check('Journal follows the selected walk and both keyboard directions',page=>checkJournalAccess(page,root.href));
  await check('Walk, jog, stop and clear a route without hiding Photo hunt',async page=>{
    await page.setViewportSize({width:320,height:568});
    await page.goto(root.href+'#after-class');
    await page.locator('#scene[data-ready=true]').waitFor();
    await page.locator('.evening-pocket').click();
    await page.locator('[data-evening-dest=library]').click();
    const jog=page.locator('.uni-route-jog'),stop=page.locator('.uni-mouse-stop');
    const cancel=page.locator('.uni-route-dismiss');
    const reachable=async el=>assert.ok(await el.evaluate(node=>{
      const r=node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'Route controls must remain reachable');
    await jog.press('Enter');
    await stop.waitFor();
    await reachable(cancel);await reachable(stop);await reachable(page.locator('.hunt-tab'));
    assert.ok(await page.locator('.uni-mouse-stop:focus').isVisible());
    await page.keyboard.press('Enter');
    await stop.waitFor({state:'hidden'});
    await page.setViewportSize({width:1280,height:800});
    await page.locator('.uni-route-follow').click();
    await stop.waitFor();
    await reachable(cancel);await reachable(stop);
    await cancel.click();
    await stop.waitFor({state:'hidden'});
    assert.equal(await page.locator('.stage').getAttribute('data-route-to'),null);
    assert.ok(await page.locator('#overview:focus').isVisible());
    // A slow renderer can deliver the journal close event after the next
    // activation. Exercise this order deterministically as well as Enter.
    await page.locator('.evening-pocket').click();
    await page.locator('[data-evening-dest=library]').evaluate(async destination=>{
      const closed=new Promise(done=>destination.closest('dialog').addEventListener('close',done,{once:true}));
      destination.click();
      const jog=document.querySelector('.uni-route-jog');
      jog.focus();jog.click();
      await closed;
    });
    assert.ok(await page.locator('.uni-mouse-stop:focus').isVisible());
    await page.keyboard.press('Enter');
    await stop.waitFor({state:'hidden'});
    await cancel.click();
  });
  await check('Bookshop negatives, replies, stamp import and graduation work by keyboard in reading mode',page=>checkBookshop(page,root.href));
  await check('Read the board, take and collect a photograph, then resume an ordinary close-up hunt',page=>checkDelivery(page,root.href));
  await check('Preview, confirm and reopen a local graduation letter without rewriting the journal',page=>checkPostcard(page,root.href));
  await check('Take a group portrait, pin it alongside a reply and open it in the other language',page=>checkGroup(page,root.href));
  await check('Pass the chalk by keyboard and download a journal rubbing in the other language',
    page=>checkChalk(page,root.href,{how:'key',lang:'en',style:'strangers'}));
  await check('Select graduation frames, download the print and restore the original page',
    page=>checkRoll(page,root.href,{how:'click',lang:'zh'}));
  await check('Carry oranges to both pairs, keep the first peel and preview a graduation frame',
    page=>checkOranges(page,root.href,{how:'key',lang:'en',way:'whole'}));
  await check('Write four garden lines, revise one and keep the illustrated page in both languages',
    page=>checkGarden(page,root.href,{how:'key',lang:'zh'}));
  assert.ok(journey > index, 'No journeys assigned to this runner');
} finally {
  await browser?.close();
}
