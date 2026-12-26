// Group portraits using the archival negatives or actual test photographs
// from print-camera.mjs. A fresh browser context is used for every run.
import {chromium,firefox,webkit} from 'playwright';
import {readFile,appendFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prints} from '../university/campus-post-data.js';
import {checkGroup} from './check-group.mjs';
const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/portraits-'+Date.now());
const inputs=process.env.CAMERA_FOLDER;
const shots={};
if(inputs)for(const {id} of prints){
  const file=path.join(inputs,(process.env.CAMERA_SERIES||'390x844-blue-')+id+'.jpg');
  const jpeg=await readFile(file);assert.equal(jpeg.readUInt16BE(0),0xffd8);
  shots[id]='data:image/jpeg;base64,'+jpeg.toString('base64');
}
const profiles=[
  ['small',320,568,'en','key','wave','lamp'],
  ['phone',390,844,'zh','tap','together','books'],
  ['landscape',740,360,'en','tap','late','flame'],
  ['tablet',820,1024,'zh','tap','wave','vents'],
  ['wide',1280,800,'en','click','together','board'],
  ['contrast',360,768,'zh','key','late','table'],
];
const picks=process.env.PROFILES?.split(',').filter(Boolean);
let fail=0;
for(const engine of (process.env.ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch(
    engine==='chromium'&&process.env.ISLAND_CHROME?{channel:'chrome'}:{});
  try{
    for(const [device,width,height,lang,how,pose,front] of profiles){
      if(picks?.length&&!picks.includes(device))continue;
      const key=engine+'-'+device,dir=path.join(out,key),errors=[];
      const touch=how==='tap';
      await mkdir(dir,{recursive:true});
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,acceptDownloads:true,
        isMobile:touch&&engine!=='firefox',deviceScaleFactor:touch?2:1,
        locale:lang==='zh'?'zh-CN':'en-US',reducedMotion:device==='wide'?'no-preference':'reduce',
        forcedColors:device==='contrast'?'active':'none'});
      const page=await ctx.newPage();
      page.setDefaultTimeout(14000);page.setDefaultNavigationTimeout(90000);
      const snap=label=>page.screenshot({path:path.join(dir,label+'.png'),scale:'css',animations:'disabled'});
      const requests=new Set();
      page.on('pageerror',err=>errors.push(err.message.slice(0,160)));
      page.on('request',r=>{
        if(/^(data|blob):/.test(r.url()))return;
        if(r.method()!=='GET'||/(?:Private|See.you.at|preserve|jpeg|huanghuayuan.card)/.test(r.url()))errors.push('unexpected request');
        if(r.url().includes('/friends/'))requests.add(new URL(r.url()).pathname.split('/').pop());
      });
      const row={at:new Date().toISOString(),engine,device,how,lang,pose,front,camera:!!inputs};
      const saveAs=async file=>{
        const target=path.join(dir,'download.png');
        await file.saveAs(target);
        const png=await readFile(target);
        assert.equal(png.toString('ascii',1,4),'PNG');assert.equal(png.readUInt32BE(16),1440);
        assert.equal(png.readUInt32BE(20),960);row.png=png.length;
        assert.ok(!png.includes(Buffer.from('Private keepsake')));
        assert.equal(file.suggestedFilename(),'university-island-friends-'+pose+'.png');
      };
      try{
        const info=await checkGroup(page,root,{how,lang,shots,front,pose,snap,saveAs,inspect:true});
        assert.deepEqual(errors,[]);assert.ok(requests.has(pose+'.webp'));
        Object.assign(row,{...info,passed:true,requests:[...requests]});
      }catch(error){
        await snap('issue').catch(()=>{});
        Object.assign(row,{passed:false,error:error.stack.slice(0,640),errors});fail++;
      }finally{await ctx.close();}
      const line=JSON.stringify(row);console.log(line);
      await appendFile(path.join(out,'portraits.jsonl'),line+'\n');
    }
  }finally{await browser.close();}
}
if(fail)process.exitCode=1;
