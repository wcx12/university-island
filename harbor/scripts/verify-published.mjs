// Check the public Pages entry points against a clean dist from the deployed
// commit. No test API, user account, chat requests or audio playback required.
import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const dist=path.resolve(process.argv[3]||'dist');
const out=path.resolve(process.argv[4]||'output/playwright/published-'+Date.now());
await mkdir(out,{recursive:true});
const result={started:new Date().toISOString(),url:root.href,assets:{},visits:[],failures:[]};
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const digest=source=>createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex');
const log=msg=>{result.visits.push(msg);console.log(msg);};
try{
  // Verify the bytes through the same browser network path as the user.
  // A separate Node HTTP client may not inherit the system's browser proxy.
  const api=await browser.newContext({javaScriptEnabled:false});
  const probe=await api.newPage();
  await probe.route('**/*',route=>{
    const request=route.request();
    const asset=request.resourceType()==='fetch' && new URL(request.url()).origin===root.origin;
    return request.isNavigationRequest()||asset?route.continue():route.abort();
  });
  const fetchPublic=relative=>probe.goto(new URL(relative,root).href,{waitUntil:'domcontentloaded',timeout:45000});
  let revision='';
  for(const entry of ['./','zh/']){
    const res=await fetchPublic(entry);
    assert.equal(res.status(),200);
    const html=await res.text(),match=html.match(/data-asset-revision="(\?v=[a-f0-9]{12})"/);
    assert.ok(match,'No revision on '+entry);
    if(revision)assert.equal(match[1],revision);
    assert.ok(html.includes('data-lang="'+(entry==='zh/'?'zh':'en')+'"'));
    revision=match[1];log(entry+' '+revision);
  }
  result.revision=revision;
  for(const name of ['university.js','illustrated.js','campus-boot.js','campus.css']){
    const file='assets/harbor/'+name;
    // Navigating an unlabelled text/css response in Chromium may transcode
    // UTF-8 arrows to Windows-1252 before CDP reads it. Fetch explicitly as
    // UTF-8, as in the enclosing document, even on a minimal local server.
    const asset=await probe.evaluate(async url=>{
      const response=await fetch(url,{cache:'no-store'});
      return {status:response.status,source:await response.text()};
    },new URL(file+revision,root).href);
    assert.equal(asset.status,200);
    const expected=digest(await readFile(path.join(dist,file),'utf8'));
    const received=digest(asset.source);
    result.assets[name]={received,expected};
    assert.equal(received,expected,name+' must match this release');
  }
  // Portraits and graduation stills are loaded on demand. Verify that they
  // reached Pages, even though a first visit never asks for them.
  for(const print of ['friends/together','friends/wave','friends/late',
    'roll/gate-dawn','roll/books-blue','roll/science-day','roll/residence-sunset','roll/gate-blue']){
    const name=print+'.webp',file='assets/harbor/'+name;
    const expected=createHash('sha256').update(await readFile(path.join(dist,file))).digest('hex');
    const received=await probe.evaluate(async url=>{
      const response=await fetch(url,{cache:'no-store'});
      if(!response.ok)throw Error('Print HTTP '+response.status);
      const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    },new URL(file+revision,root).href);
    result.assets[name]={received,expected};
    assert.equal(received,expected,name+' must match this release');
  }
  await api.close();
  const setup=async(width,height,touch)=>{
    const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.setDefaultTimeout(35000);page.setDefaultNavigationTimeout(90000);
    page.on('pageerror',e=>result.failures.push(e.message));
    page.on('request',r=>{if(r.method()!=='GET')result.failures.push(r.method()+' '+r.resourceType());});
    await page.route(/\.(mp3|wav|m4a|ogg)(\?|$)/,route=>route.abort());
    const snap=async id=>{
      await page.evaluate(()=>new Promise(done=>{
        let frames=5;const run=()=>{if(--frames<=0)done();else requestAnimationFrame(run);};requestAnimationFrame(run);
      }));
      await page.screenshot({path:path.join(out,id+'.png'),animations:'disabled'});
    };
    const enter=async address=>{
      const response=await page.goto(new URL(address,root).href);
      if(response)assert.equal(response.status(),200);
      assert.equal(await page.locator('body').getAttribute('data-asset-revision'),revision);
      if(!address.includes('view=read'))await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
    };
    return {ctx,page,enter,snap};
  };
  {
    const {ctx,page,enter,snap}=await setup(320,568,true);
    await enter('./#lakeside-chimes');
    const tap=async el=>page.locator(el).tap();
    await page.locator('.evening-pocket:visible').waitFor();
    await snap('lake');
    await tap('.evening-pocket');await tap('[data-interest-buttons] button:nth-child(2)');
    await tap('[data-walk-stop=eleven]');await tap('.uni-route-jog');
    const stop=page.locator('.uni-mouse-stop');
    await stop.waitFor();await snap('jog');
    assert.ok(await stop.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    await stop.tap();await stop.waitFor({state:'hidden'});await tap('.uni-route-dismiss');
    assert.equal(await page.locator('.stage').getAttribute('data-route-to'),null);
    log('320 × 568 · tap lake → journal → meet friends → jog → stop → cancel');
    await enter('./?view=read#eleven');
    // The English HTML already contains a hidden placeholder. Wait for
    // the illustrated bundle to render real itinerary text before reading it.
    await page.locator('[data-eleven-itinerary]:visible').waitFor();
    assert.ok(await page.locator('[data-eleven-itinerary]').innerText());
    await snap('read-eleven');log('English · reading itinerary');
    await ctx.close();
  }
  {
    const {ctx,page,enter,snap}=await setup(1280,800,false);
    await enter('zh/#walk-science');
    const light=page.locator('#campus-time');
    for(const period of ['day','blue']){
      await light.selectOption(period);
      assert.equal(await light.getAttribute('data-period'),period);
      await snap('science-'+period);
    }
    await enter('zh/#walk-books');await snap('books');
    log('1280 × 800 · Chinese science hall, daylight and dusk, bookshop');
    await enter('zh/#eleven');
    const itinerary=page.locator('[data-eleven-itinerary]');
    await itinerary.waitFor();
    const current=page.locator('[data-eleven-travel][aria-current="location"]');
    // Switching periods while on campus can put him between two stops.
    // There is deliberately no current-place marker mid-walk.
    const walking=await current.count()===0;
    if(walking)assert.match(await itinerary.innerText(),/正往/);
    await (walking?page.locator('[data-eleven-travel="center"]'):current).click();
    await page.locator('[data-field-choice^="eleven-walk-"]:visible').first().waitFor({timeout:75000});
    await snap('join');log('In-person meeting · '+await page.locator('.field-title').innerText());
    await ctx.close();
  }
  assert.deepEqual(result.failures,[]);
  result.passed=true;
}catch(error){
  result.failures.push(error.message.slice(0,700));
  throw error;
}finally{
  result.finished=new Date().toISOString();
  await writeFile(path.join(out,'report.json'),JSON.stringify(result,null,2)+'\n');await browser.close();
}
