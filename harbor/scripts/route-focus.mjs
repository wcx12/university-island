// Compare a real Enter key with the fastest possible second activation.
// Native dialog close is queued, so both event orders must give Stop focus.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=new URL('#after-class',process.argv[2]||'http://127.0.0.1:4173/university-island/');
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:320,height:568}});
page.setDefaultTimeout(70000);
await page.addInitScript(()=>{
  const describe=el=>el.id||el.className||el.tagName;
  window.trace=[];
  for(const event of ['close','focusin','keydown','click'])document.addEventListener(event,e=>{
    window.trace.push([event,describe(e.target),describe(document.activeElement),Math.round(performance.now())]);
  },true);
});
const failures=[];
try{
  await page.goto(url.href,{timeout:120000});await page.locator('#scene[data-ready=true]').waitFor();
  for(const [i,how] of ['keyboard','immediate','keyboard','immediate','keyboard','immediate'].entries()){
    await page.evaluate(()=>{trace.length=0;});
    await page.locator('.evening-pocket').click();
    const destination=page.locator('[data-evening-dest=library]');
    const jog=page.locator('.uni-route-jog'),stop=page.locator('.uni-mouse-stop');
    if(how==='immediate'){
      await destination.evaluate(el=>{
        el.focus();el.click();
        const jog=document.querySelector('.uni-route-jog');
        jog.focus();jog.click();
      });
    }else{await destination.click();await jog.press('Enter');}
    await stop.waitFor();
    const check=await page.evaluate(async()=>{
      for(let n=0;n<3;n++)await new Promise(requestAnimationFrame);
      return {ok:document.activeElement.matches('.uni-mouse-stop'),trace};
    });
    console.log(JSON.stringify({i,how,...check}));
    if(!check.ok)failures.push(i);
    await stop.click();await page.locator('.uni-route-dismiss').click();
  }
  assert.deepEqual(failures,[]);
}finally{await browser.close();}
