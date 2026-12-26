// Reproducible gameplay cameras, screen captures and WebGL work per drawn
// frame. Run one copy at a time for timing comparisons. No code in the bundle.
import assert from 'node:assert/strict';
import {appendFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/landscape-'+Date.now());
await mkdir(out,{recursive:true});
const shots=(process.env.VIEWS||'map,walk-gate,walk-science,walk-books,walk-residence,walk-track,follow-campus,lakeside-chimes,lake-lookout,first-lab').split(',');
// The lookout intentionally retains a visitor's first-person view. Capture
// the overview and normal walks before changing the camera for close-ups.
const order=view=>view==='map'?0:view.startsWith('eye-')?2:1;
shots.sort((a,b)=>order(a)-order(b));
const times=(process.env.PERIODS||'day,blue').split(',');
const profiles=(process.env.SIZES||'1280x800,390x844').split(',');
const samples=Number(process.env.SAMPLES||90);
const quality=process.env.QUALITY||'auto';
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});

function installCounter(){
  const gl=WebGL2RenderingContext.prototype;
  const totals=window.drawing={calls:0,triangles:0};
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const draw=gl[name];
    const count=name.startsWith('drawArrays')?2:1;
    const instanced=name.endsWith('Instanced');
    gl[name]=function(...args){
      totals.calls++;
      if(args[0]===4)totals.triangles+=(args[count]/3)*(instanced?args.at(-1):1);
      return draw.apply(this,args);
    };
  }
}
function measure(input){
  const trace=typeof input==='object';
  const count=trace?input.count:input;
  const {drawing}=window;
  const frames=[],triangles=[],calls=[];
  const display=[],samples=[],round=n=>+n.toFixed(2);
  let lastTick=0,hops=0;
  let previous=0,lastCalls=drawing.calls,lastTriangles=drawing.triangles;
  const start=performance.now();
  return new Promise((resolve,reject)=>{
    const tick=time=>{
      if(time-start>60000)return reject(Error('No rendered frames'));
      if(trace){
        if(lastTick)display.push(round(time-lastTick));
        lastTick=time;
        hops++;
      }
      if(lastCalls!==drawing.calls){
        if(previous){
          // All times are relative. No URLs, storage or player inputs.
          if(trace)samples.push([round(time-start),round(time-previous),hops,
            round(performance.now()-time),drawing.calls-lastCalls]);
          frames.push(time-previous);
          calls.push(drawing.calls-lastCalls);
          triangles.push(Math.round(drawing.triangles-lastTriangles));
        }
        hops=0;
        previous=time;
        lastCalls=drawing.calls;
        lastTriangles=drawing.triangles;
      }
      if(frames.length<count)return requestAnimationFrame(tick);
      const q=(values,f=.5)=>Number(values.sort((a,b)=>a-b)[Math.floor(f*values.length)].toFixed(1));
      const canvas=document.querySelector('#scene canvas');
      resolve({...(trace?{display,samples}:{}),frames:frames.length,buffer:[canvas.width,canvas.height],
        medianMs:q(frames),p95Ms:q(frames,.95),over50:frames.filter(n=>n>50.1).length,
        drawCalls:q(calls),triangles:q(triangles),maxCalls:Math.max(...calls)});
    };
    requestAnimationFrame(tick);
  });
}
async function run(id,period){
  const [width,height]=id.split('x').map(Number);
  const touch=width<800, locale=process.env.LOCALE||'zh';
  const base=new URL(locale==='zh'?'zh/':'./',root).href;
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:process.env.MOTION==='on'?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)});
  await context.addInitScript(installCounter);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error' && /shader|webgl/i.test(m.text()))errors.push(m.text().slice(0,600));
  });
  try{
    const start=Date.now();
    await page.goto(base,{timeout:120000});
    await page.locator('#scene[data-ready=true]').waitFor({timeout:120000});
    const readyMs=Date.now()-start;
    const time=page.locator('#campus-time'),toggle=page.locator('.tools-toggle');
    if(!await time.isVisible()) await toggle.click();
    await page.locator('#render-quality').selectOption(quality);
    await time.selectOption(period);
    if(await toggle.isVisible() && await toggle.getAttribute('aria-expanded')==='true')await toggle.click();
    const revision=await page.locator('body').getAttribute('data-asset-revision');
    for(const view of shots){
      if(view==='map'){
        assert.equal(await page.locator('.stage.driving').count(),0);
        await page.locator('#scene').scrollIntoViewIfNeeded();
      }
      else if(view==='lake-lookout'){
        if(!page.url().endsWith('#lakeside-chimes'))await page.goto(base+'#lakeside-chimes');
        await page.locator('[data-field-choice=lake-lookout]').click();
      }else{
        const eye=view.startsWith('eye-');
        await page.goto(base+'#'+(eye?view.slice(4):view));
        await page.locator('.stage.driving').waitFor();
        if(eye){
          // A hash change can leave the previous camera set until the next
          // animation frame. Let the walk-in camera take its position first.
          await page.evaluate(measure,4);
          const stage=page.locator('.stage.driving');
          if(await stage.getAttribute('data-camera-view')!=='first'){
            await page.locator('#scene').focus();
            await page.keyboard.press('p');
          }
          await page.locator('.stage.driving[data-camera-view=first]').waitFor();
        }
      }
      assert.equal(await time.getAttribute('data-period'),period);
      // Drop the first uploads, layout change and camera easing from metrics.
      await page.evaluate(measure,process.env.MOTION==='on'?96:14);
      const record=await page.evaluate(measure,process.env.TRACE==='1'?{count:samples}:samples);
      const shot=[id,period,view].join('-')+'.png';
      await page.screenshot({path:path.join(out,shot),scale:'css'});
      const camera=await page.locator('.stage').getAttribute('data-camera-view');
      if(view.startsWith('eye-'))assert.equal(camera,'first');
      const row={time:new Date().toISOString(),revision,id,locale,period,quality,view,camera,readyMs,...record};
      console.log(shot,record.medianMs,record.p95Ms,record.drawCalls,record.triangles);
      assert.deepEqual(errors,[]);
      assert.ok(record.drawCalls>5);
      assert.ok(record.triangles>1000);
      await appendFile(path.join(out,'measurements.jsonl'),JSON.stringify(row)+'\n');
    }
  }finally{await context.close();}
}
try {
  for(const id of profiles)for(const period of times)await run(id,period);
}finally{await browser.close();}
