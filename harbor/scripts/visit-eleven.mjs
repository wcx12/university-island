// Follow Eleven from one activity to the next with the public controls.
// This is deliberately a real-time test of the two walking paths.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {periods} from '../university/campus-time.js';
import {nextVisit} from '../university/campus-rounds.js';

const root=new URL(process.argv[2]||'http://127.0.0.1:4173/university-island/');
const out=path.resolve(process.argv[3]||'output/playwright/eleven-'+Date.now());
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const failures=[];
const sizes=[[1280,800],[390,844],[740,360],[320,568],[1024,768]];
try {
  for (const [index,[period]] of periods.entries()){
    if(process.env.VISIT && !process.env.VISIT.split(',').includes(period))continue;
    const [width,height]=sizes[index], touch=width<800, lang=index%2?'en':'zh';
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:index===2?'reduce':'no-preference'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base=new URL(lang==='zh'?'zh/':'./',root).href;
    const press=async el=>touch?el.tap():el.click();
    const snap=async id=>page.screenshot({path:path.join(out,period+'-'+id+'.jpg'),type:'jpeg',quality:88});
    const first=nextVisit(period);
    try{
      await page.goto(base);
      await page.locator('#scene[data-ready=true]').waitFor({timeout:90000});
      const time=page.locator('#campus-time');
      if(!await time.isVisible()) await press(page.locator('.tools-toggle'));
      await time.selectOption(period);
      await page.goto(base+'?view=read#eleven');
      assert.ok((await page.locator('[data-eleven-itinerary]').innerText()).includes(periods[index][lang==='zh'?2:3]));
      await page.goto(base+'#eleven');
      const choice=page.locator('[data-eleven-travel="'+first+'"]');
      await choice.waitFor({timeout:90_000});
      assert.equal(await choice.getAttribute('aria-current'),'location');
      await snap('card');
      await press(choice);
      let current=first;
      const visited=[];
      for(let i=0;i<4;i++){
        const next=nextVisit(period,current);
        const join=page.locator('[data-field-choice="eleven-walk-'+next+'"]:visible');
        await join.waitFor({timeout:70000});
        const title=await page.locator('.field-title').innerText();
        const status=await page.locator('.field-meta').innerText();
        const label=await join.innerText();
        assert.ok(title.includes(lang==='zh'?'十一号':'Eleven'));
        assert.ok(status && label);
        await snap(current);
        visited.push(current);
        console.log(new Date().toISOString(),period,width,current,title,status,label);
        if(i<3) await press(join);
        current=next;
      }
      assert.equal(new Set(visited).size,4);
      await press(page.locator('[data-field-choice="eleven-chat"]'));
      await page.locator('#eleven-dialog[open]').waitFor();
      assert.equal(await page.locator('[data-eleven-travel][aria-current=location]').getAttribute('data-eleven-travel'),visited.at(-1));
      await page.keyboard.press('Escape');
      assert.deepEqual(errors,[]);
      console.log('PASS',period,visited.join(' → '));
    }catch(e){
      await snap('error').catch(()=>{});
      failures.push({period,errors,error:e.message.slice(0,430)});
      console.error('FAIL',failures.at(-1));
    }finally{await context.close();}
  }
}finally{await browser.close();}
assert.deepEqual(failures,[]);
