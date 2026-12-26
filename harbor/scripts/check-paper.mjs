import assert from 'node:assert/strict';

// Inspect the final composited pixels, including HUD and buildings. A working
// raycast or a visible HTML fallback alone does not establish a readable sheet.
async function readSheet(page, name) {
  const png=await page.screenshot({path:process.env.ISLAND_SHOTS ? process.env.ISLAND_SHOTS+'/'+name+'.png':undefined});
  return page.evaluate(async data=>{
    const image=new Image();
    image.src='data:image/png;base64,'+data;
    await image.decode();
    const canvas=document.createElement('canvas');
    const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,w,h).data;
    const isPaper=(r,g,b)=>r>227 && g>209 && b>175 && r-b>23 && r-b<75;
    const ink=(r,g,b)=>r<177 && g>r-4 && b>r-12;
    const at=(x,y,fn)=>{
      const i=4*(Math.round(y)*w+Math.round(x));
      return fn(pixels[i],pixels[i+1],pixels[i+2]);
    };
    // The longest continuous cream run gives a resolution-independent crop.
    let left=0,right=0,top=h,bottom=0;
    for(let y=0;y<h;y++){
      let start=0;
      for(let x=0;x<=w;x++){
        if(x<w && at(x,y,isPaper))continue;
        if(x-start>right-left){left=start;right=x;}
        start=x+1;
      }
    }
    const span=right-left;
    for(let y=0;y<h;y++){
      let count=0;
      for(let i=0;i<40;i++)if(at(left+span*(i+.5)/40,y,isPaper))count++;
      if(count>=26){top=Math.min(top,y);bottom=y;}
    }
    const point=(u,v)=>[left+span*u/640,top+(bottom-top)*v/410];
    const vertices=[[145,213],[248,110],[320,268],[505,213]];
    const rings=vertices.map(([u,v])=>{
      let hits=0;
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16;
        for(let r=20;r<=30;r+=1){
          if(at(...point(u+r*Math.cos(a),v+r*Math.sin(a)),ink)){hits++;break;}
        }
      }
      return hits;
    });
    // A solid line has much more ink than the faint dashed guide.
    let edge=0;
    for(let i=25;i<75;i++){
      const [x,y]=point(320+185*i/100,268-55*i/100);
      for(let j=-2;j<=2;j++)if(at(x,y+j,ink)){edge++;break;}
    }
    return {span,top,bottom,rings,edge,d:point(505,213)};
  },png.toString('base64'));
}
export async function checkPaper(page,campus) {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(campus+'#after-class');
  const main=page.locator('[data-field-main]');
  await main.filter({hasText:'展开图论草稿'}).click();
  for(const [width,height] of [[1366,768],[390,844],[740,360]]){
    await page.setViewportSize({width,height});
    await page.locator('.stage.at-sun-table').waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    const before=await readSheet(page,'paper-'+width);
    console.log(width,before);
    assert.ok(before.span>=130 && before.rings.every(n=>n>=19),'All four vertices must be visible');
    await page.mouse.click(...before.d);
    await main.filter({hasText:'夹好草稿'}).waitFor();
    const after=await readSheet(page,'linked-'+width);
    console.log('linked',after);
    assert.ok(after.edge>before.edge+12,'The C–D stroke was not painted');
    if(width!==740){
      // Close-up state is transient. Re-enter without filing this sheet.
      await page.reload();
      await main.filter({hasText:'展开图论草稿'}).click();
    }
  }
}
