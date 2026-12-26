// Rehearse the graduation editor against independent browser profiles.
// Only the optional CAMERA_FOLDER supplies photographs, from print-camera.
import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {mkdir,appendFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import {checkRoll} from './check-last-roll.mjs';
import {prints} from '../university/campus-post-data.js';
const site=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/roll-'+Date.now());
const inputs=process.env.CAMERA_FOLDER;
const shots={};
if(inputs)for(const {id} of prints){
  const file=path.join(inputs,(process.env.CAMERA_SERIES||'390x844-blue-')+id+'.jpg');
  const jpeg=await readFile(file);assert.equal(jpeg.readUInt16BE(0),0xffd8);
  shots[id]='data:image/jpeg;base64,'+jpeg.toString('base64');
}
const profiles=[
  ['small',320,568,'zh','tap','photo-lamp','quota'],
  ['key',1280,800,'en','key','chalk-friends','normal'],
  ['touch',390,844,'zh','tap','photo-board','remove'],
  ['landscape',740,360,'en','tap','north-fish','locked'],
  ['wide',1366,768,'zh','click','chalk-strangers','conflict'],
  ['contrast',360,768,'en','key','path','new'],
];
const wanted=process.env.PROFILES?.split(',');
let failures=0;
for(const engine of (process.env.ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{
    for(const [name,width,height,lang,how,subject,identity] of profiles){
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
        const over=await page.locator('#panel[open],#evening-dialog[open],.field-card:visible,[data-roll-editor]:visible,.roll-negatives:visible,.roll-actions:visible').evaluateAll(nodes=>
          nodes.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth]));
        assert.deepEqual(over,[],'No horizontal clipping');
      };
      const info={engine,name,width,height,lang,world,mode,how,subject};
      try{
        const file=await checkRoll(page,site,{...info,snap,shots});
        const print=path.join(dir,'graduation.png');
        await file.saveAs(print);
        const png=await readFile(print);
        assert.equal(png.subarray(1,4).toString(),'PNG');
        assert.equal(png.readUInt32BE(16),1800);assert.equal(png.readUInt32BE(20),1110);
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
