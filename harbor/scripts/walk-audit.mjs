// Optional real-time walk audit. Run against an isolated build, not a dev
// server that reloads as you move. No game hooks, save injection or fast clock.
import {chromium} from 'playwright';
import {appendFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=new URL(process.argv[2] || 'http://127.0.0.1:4173/university-island/');
const jog=process.env.WALK_JOG==='1';
const pairwise=process.env.WALK_NETWORK==='1';
const out=path.resolve(process.argv[3] || 'output/playwright/walk-'+Date.now());
await mkdir(out,{recursive:true});
const log=async entry=>{
  const line=JSON.stringify({time:new Date().toISOString(),...entry});
  console.log(line);
  await appendFile(path.join(out,'legs.jsonl'),line+'\n');
};
const profiles=[
  ['zh',390,844,'night',['eleven','canteen','sun','library','north-lake','print','home']],
  ['en',740,360,'sunset',['library','center','eleven','gate','fish','home']],
  ['zh',1280,800,'day',['center','library','north-lake','gate','print','grill','home']],
  ['en',320,568,'blue',['canteen','eleven','center','sun','grill','home']],
  ['zh',1024,768,'dawn',['north-lake','library','gate','fish','canteen','home']],
];
// Cover both directions of every walk connecting the twelve outdoor
// destinations. Each profile leaves from the classroom and returns there.
// Wolf moves independently, and the upstairs case needs an open door.
if(pairwise){
  const places=['center','library','gate','print','canteen','north-lake','grill','fish','sun','eleven','home'];
  const covered=new Set();
  for(const p of profiles)p[4]=[];
  // Each nonzero step on the eleven-stop ring visits all eleven stops.
  // Route the edge step→2*step through the classroom each time. The ten
  // displaced edges themselves make a cycle, which we splice into the last walk.
  for(let step=1;step<=10;step++){
    const path=profiles[(step-1)%profiles.length][4];
    for(let k=2;k<=12;k++)path.push(places[k*step%11]);
    path.push('teaching');
  }
  const last=profiles.at(-1)[4];
  let i=last.indexOf(places[1])+1;
  for(let k=1;k<=10;k++)last.splice(i++,0,places[2**k%11]);
  last.push(places[0],'teaching');
  for(const p of profiles){
    let from='teaching';
    for(const to of p[4]){
      assert.notEqual(from,to);
      assert(!covered.has(from+'-'+to));
      covered.add(from+'-'+to);from=to;
    }
  }
  assert.equal(covered.size,132);
}else if(process.env.WALK_VISITS){
  const selected=process.env.WALK_VISITS.split(',');
  for(const p of profiles)p[4]=selected;
}
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let failures=0;

async function walk([lang,width,height,period,visits]){
  const touch=width<800;
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:width===740?'reduce':'no-preference'});
  const page=await context.newPage();
  page.setDefaultTimeout(20_000);
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  const press=async el=>touch?el.tap():el.click();
  const label=[lang,width,period].join('-');
  const capture=async suffix=>page.screenshot({path:path.join(out,label+'-'+suffix+'.jpg'),type:'jpeg',quality:84});
  try{
    await page.goto(new URL(lang==='zh'?'zh/':'./',root).href,{timeout:90_000});
    await page.locator('#scene[data-ready=true]').waitFor({timeout:90_000});
    const times=page.locator('#campus-time'),toggle=page.locator('.tools-toggle');
    if(!await times.isVisible()) await press(toggle);
    await times.selectOption(period);
    if(await toggle.isVisible() && await toggle.getAttribute('aria-expanded')==='true') await press(toggle);
    await press(page.locator('[data-evening-start]'));
    await page.locator('.field-main:visible').waitFor();
    const revision=await page.locator('body').getAttribute('data-asset-revision');
    await log({label,revision,visits,jog});
    let origin='teaching';
    for(const [index,id] of visits.entries()){
      const filename=pairwise?String(index+1).padStart(2,'0')+'-'+origin+'-to-'+id:id;
      const t=Date.now();
      try{
        await press(page.locator('.evening-pocket'));
        const dest=page.locator('[data-evening-dest="'+id+'"]');
        const group=dest.locator('xpath=ancestor::details');
        if(!await dest.isVisible()) await press(group.locator('summary'));
        await press(dest);
        const follow=page.locator(jog?'.uni-route-jog':'.uni-route-follow');
        await follow.waitFor();
        const target=await page.locator('.stage').getAttribute('data-route-to');
        const title=await page.locator('.uni-route-name').innerText();
        await press(follow);
        if(index===0 || process.env.WALK_HUD==='1'){
          await capture(filename+'-depart');
          const controls=await page.evaluate(()=>Object.fromEntries(['.uni-driving-rail','.uni-route-stack',
            '.uni-route-card','.uni-route-dismiss','.uni-mouse-stop','.hunt-tab','.field-card'].map(selector=>{
            const el=document.querySelector(selector);
            if(!el?.getClientRects().length)return [selector,null];
            const {x,y,width,height}=el.getBoundingClientRect();
            return [selector,[x,y,width,height].map(Math.round)];
          })));
          await log({label,departure:id,controls});
        }
        await page.evaluate(()=>{
          // Sample the browser's animation cadence and accessibility of the live
          // HUD during movement. This is not a GPU frame-time measurement.
          const audit=window.walkAudit={frames:0,slow:0,blocked:{},distances:[],running:true};
          let prev=0,lastRead=-Infinity;
          function tick(now){
            if(!audit.running) return;
            if(prev && now-prev>100) audit.slow++;
            prev=now;audit.frames++;
            if(now-lastRead>=750){
              lastRead=now;
              const el=document.querySelector('.uni-route-distance');
              if(el?.textContent && el.textContent!==audit.distances.at(-1))audit.distances.push(el.textContent);
              for(const node of document.querySelectorAll('.field-pin,.uni-mouse-stop,.evening-pocket,.hunt-tab,.uni-route-dismiss')){
                if(!node.getClientRects().length)continue;
                const r=node.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                if(!node.contains(top)){
                  const key=(node.dataset.station||node.className)+' ← '+(top?.className||top?.tagName||'edge');
                  audit.blocked[key]=(audit.blocked[key]||0)+1;
                }
              }
            }
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        const status=page.locator('.uni-mouse-status');
        await page.waitForFunction(()=>['arrived','blocked','invalid'].includes(document.querySelector('.uni-mouse-status')?.dataset.state),
          null,{timeout:240_000,polling:250});
        const result=await status.getAttribute('data-state');
        const audit=await page.evaluate(()=>{
          const data=window.walkAudit;
          data.running=false;
          return {...data,distance:[data.distances[0],data.distances.at(-1)],distances:undefined,running:undefined,
            nodes:document.getElementsByTagName('*').length,heapMB:Math.round(performance.memory?.usedJSHeapSize/1048576)};
        });
        if(result==='arrived') await page.locator('.field-card:visible').waitFor({timeout:5000});
        await capture(filename);
        const onSite=await page.locator('.field-title').textContent();
        const action=await page.locator('.field-main').isVisible()?await page.locator('.field-main span').textContent():null;
        const seconds=(Date.now()-t)/1000;
        await log({label,origin,id,target,title,result,onSite,action,seconds,...audit});
        assert.equal(result,'arrived');
        origin=id;
        assert.ok(onSite.includes(title) || title.includes(onSite),'The requested activity should be available on arrival');
      }catch(e){
        failures++;
        await capture(filename+'-error').catch(()=>{});
        await log({label,id,error:e.message.slice(0,350),seconds:(Date.now()-t)/1000});
        if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape');
        const stop=page.locator('.uni-mouse-stop');
        if(await stop.isVisible())await press(stop);
      }
    }
    assert.deepEqual(issues,[]);
  }catch(e){
    failures++;
    await capture('profile-error').catch(()=>{});
    await log({label,error:e.message.slice(0,450)});
  }finally{
    await context.close();
  }
}

try{
  for(const [i,profile] of profiles.entries()){
    if(process.env.WALK_PROFILES && !process.env.WALK_PROFILES.split(',').includes(String(i)))continue;
    await walk(profile);
  }
}finally{await browser.close();}
await log({failures});
process.exitCode=failures?1:0;
