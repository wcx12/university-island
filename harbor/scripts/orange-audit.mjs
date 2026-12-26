// Exercise a real hand-off or the reading journal, with isolated saves.
import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {mkdir,appendFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import {checkOranges} from './check-oranges.mjs';
const site=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/oranges-'+Date.now());
const profiles=[
  ['small',320,568,'zh','tap','court','whole','sunset','quota'],
  ['key',1280,800,'en','key','library','whole','day','normal'],
  ['touch',390,844,'zh','tap','library','share','blue','normal'],
  ['landscape',740,360,'en','tap','court','share','night','locked'],
  ['wide',1366,768,'zh','click','court','whole','dawn','normal'],
  ['contrast',360,768,'en','key','library','share','sunset','normal'],
];
const wanted=process.env.PROFILES?.split(',');
let failures=0;
for(const engine of (process.env.ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{
    for(const [name,width,height,lang,how,stop,way,period,identity] of profiles){
      if(wanted&&!wanted.includes(name))continue;
      const world=process.env.WORLD==='1',mode=process.env.MODE||identity;
      const touch=how==='tap',dir=path.join(out,engine+'-'+name);
      await mkdir(dir,{recursive:true});
      const ctx=await browser.newContext({viewport:{width,height},acceptDownloads:true,
        isMobile:touch&&engine!=='firefox',hasTouch:touch,reducedMotion:name==='wide'?'no-preference':'reduce',
        forcedColors:name==='contrast'?'active':'none',deviceScaleFactor:touch?2:1,locale:lang==='zh'?'zh-CN':'en-US'});
      const page=await ctx.newPage(),errors=[];
      page.setDefaultTimeout(12000);page.setDefaultNavigationTimeout(90000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{
        if(!['GET','HEAD'].includes(r.method()))errors.push('Unexpected '+r.method());
        if(/Private|See%20you|outbox/.test(r.url()))errors.push('Unexpected content in request.');
        if(!world&&r.url().includes('/university.js'))errors.push('3D loaded in reading mode.');
      });
      const snap=async label=>{
        await page.screenshot({path:path.join(dir,label+'.png'),scale:'css',animations:'disabled'});
        const over=await page.locator('#panel[open],#evening-dialog[open],.field-card:visible,[data-roll-editor]:visible,.roll-negatives:visible,.roll-actions:visible,[data-peel]:visible,[data-orange-book]:visible,.evening-walk-actions:visible').evaluateAll(nodes=>
          nodes.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth]));
        assert.deepEqual(over,[],'No horizontal clipping');
        if(world){
          const collisions=await page.evaluate(()=>{
            const b=document.querySelector('.field-card[data-field-ui="orange"]:not([hidden])')?.getBoundingClientRect();
            if(!b||document.querySelector('dialog[open]'))return [];
            return [...document.querySelectorAll('.touch button,.uni-route-card[data-arrived]')].filter(el=>{
              const r=el.getBoundingClientRect();
              return r.width>0&&r.height>0&&(el.matches('[data-arrived]')||
                r.bottom>b.top&&b.bottom>r.top&&r.left<b.right&&b.left<r.right);
            }).map(el=>el.className);
          });
          assert.deepEqual(collisions,[],'Arrival and movement controls leave room for the conversation');
        }
      };
      const info={engine,name,width,height,lang,world,mode,how,stop,way,period,jog:process.env.JOG==='1'};
      try{
        const {file,title,legs}=await checkOranges(page,site,{...info,snap});
        info.title=title;info.legs=legs;
        const print=path.join(dir,'bookmark.png');
        await file.saveAs(print);
        const png=await readFile(print);
        assert.equal(png.subarray(1,4).toString(),'PNG');
        assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),800);
        assert.deepEqual(errors,[]);
        info.bytes=png.length;info.passed=true;
      }catch(e){
        failures++;info.passed=false;info.problem=e.stack.slice(0,740);info.errors=errors;
        await page.screenshot({path:path.join(dir,'failed.png'),scale:'css'}).catch(()=>{});
      }finally{
        info.at=new Date().toISOString();console.log(JSON.stringify(info));
        await appendFile(path.join(out,'checks.jsonl'),JSON.stringify(info)+'\n');
        await ctx.close();
      }
    }
  }finally{await browser.close();}
}
if(failures)process.exitCode=1;
