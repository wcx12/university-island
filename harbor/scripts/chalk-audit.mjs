// Prove that the same relay works with and without WebGL. Each case uses
// an empty context, a known old save and only visible player controls.
import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {mkdir,appendFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import {checkChalk} from './check-chalk.mjs';

const site=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/chalk-'+Date.now());
const profiles=[
  ['small',320,568,'zh','tap','friends','day'],
  ['key',1280,800,'en','key','strangers','night'],
  ['touch',390,844,'zh','tap','strangers','blue'],
  ['landscape',740,360,'en','tap','friends','sunset'],
  ['wide',1366,768,'zh','click','friends','dawn'],
  ['contrast',360,768,'en','key','friends','day'],
];
const wanted=process.env.PROFILES?.split(',');
let failures=0;
for(const engine of (process.env.ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{
    for(const [name,width,height,lang,how,style,period] of profiles){
      if(wanted&&!wanted.includes(name))continue;
      const world=process.env.WORLD==='1',blocked=process.env.BLOCKED==='1';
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
        if(r.url().includes('Private'))errors.push('Unexpected content in request.');
        if(!world&&r.url().includes('/university.js'))errors.push('3D loaded in reading mode.');
      });
      const snap=async label=>{
        await page.screenshot({path:path.join(dir,label+'.png'),scale:'css',animations:'disabled'});
        const over=await page.locator('#panel[open],#evening-dialog[open],.field-card:visible').evaluateAll(nodes=>
          nodes.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth]));
        assert.deepEqual(over,[],'No horizontal clipping');
      };
      const info={engine,name,width,height,lang,world,blocked,how,style,period};
      try{
        const file=await checkChalk(page,site,{...info,snap});
        const print=path.join(dir,'rubbing.png');
        await file.saveAs(print);
        const png=await readFile(print);
        assert.equal(png.subarray(1,4).toString(),'PNG');
        assert.equal(png.readUInt32BE(16),1320);assert.equal(png.readUInt32BE(20),880);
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
