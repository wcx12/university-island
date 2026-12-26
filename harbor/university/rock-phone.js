import { accented, bandSteps } from './rock-music.js';

// One drawing supplies both the texture in his hand and the enlarged screen.
export function createRockPhone(lang) {
  const canvas = document.createElement('canvas');
  canvas.width = 240; canvas.height = 104; canvas.className = 'rock-phone-screen';
  canvas.setAttribute('role', 'img');
  const ctx = canvas.getContext('2d');
  const rect = (x,y,w,h,c) => { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); };
  function shape(points, color) {
    ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath(); ctx.fill();
  }
  function lettering(words,x,y,size,color) {
    ctx.fillStyle=color; ctx.font='bold '+size+'px monospace'; ctx.fillText(words,x,y);
  }
  function bocchi(beat, playing) {
    // Block-printed chibi on his phone. The fringe lifts on the second bar's accent.
    const lift=playing && beat>=11 ? 3 : 0;
    ctx.save(); ctx.translate(0, -lift);
    shape([[42,63],[42,45],[46,32],[54,27],[72,27],[83,35],[86,68],[90,77],[81,75],[78,62],[48,63],[42,76],[37,78]],'#c95b88');
    shape([[45,58],[46,39],[53,31],[69,29],[79,34],[83,48],[78,62],[75,48],[47,57]],'#ffa5bf');
    rect(50,43,25,16,'#ffdab9');
    shape([[47,41],[72,33],[79,40],[75,51],[69,44],[63,52],[63,45],[52,54],[53,49],[47,53]],'#f58fb5');
    rect(47,37,5,5,'#6fdada'); rect(43,42,5,5,'#ffd368');
    rect(56,51-lift,3,3,'#3e6283'); rect(69,50-lift,3,3,'#3e6283');
    shape([[51,59],[73,57],[82,67],[78,73],[74,70],[75,85],[48,85],[46,72],[42,72],[43,65]],'#eb84ab');
    rect(54,61,2,17,'#ffd1d8');
    // Neck, headstock, strings and the gold bridge of a black single-cut guitar.
    shape([[52,75],[58,69],[65,71],[70,65],[76,66],[75,73],[69,77],[68,83],[61,88],[52,86],[49,82]],'#20202d');
    shape([[63,74],[90,55],[93,59],[66,78]],'#d2a367');
    shape([[89,55],[96,51],[98,55],[93,60]],'#292331');
    rect(56,79,6,2,'#e4b76e');
    const pick=playing && accented(beat) ? -2 : 0;
    rect(54,72+pick,7,5,'#ffd7b5'); rect(78,63,5,4,'#ffd7b5');
    ctx.restore();
  }
  function draw(mode, beat = -1, art) {
    if (mode==='sleeve') {
      rect(0,0,240,104,'#b57c8f'); rect(5,5,230,94,'#f9deb9');
      rect(13,12,105,80,'#635164'); bocchi(0,false);
      if(art?.naturalWidth) {
        const half=Math.floor(art.naturalHeight/2)-2;
        ctx.drawImage(art,art.naturalWidth*.5-half*.66,art.naturalHeight-half,half*1.32,half,13,12,105,80);
      }
      lettering('GUITAR',133,39,15,'#654455'); lettering('HITORI',133,59,15,'#654455');
      rect(133,73,41,4,'#d3819d'); rect(178,73,12,4,'#85baba');
      canvas.setAttribute('aria-label',lang==='zh'?'透明手机壳里的波奇吉他小卡':'Bocchi guitar card inside the clear case');
      return;
    }
    const watched = ['watch','after','tap'].includes(mode);
    const active = beat>=0;
    rect(0,0,240,104,'#202235');
    rect(5,5,230,94,'#333044');
    rect(10,10,111,84,'#484054');
    for (let i=0;i<7;i++) rect(14+i*17,12,1,78,'#524759');
    rect(10,77,111,17,'#645366');
    if (watched) bocchi(beat,mode==='watch');
    const boxY=watched?84:57;
    rect(42,boxY,37,12,'#b68c70');
    shape([[39,boxY-4],[59,boxY-6],[62,boxY],[42,boxY+2]],'#e6c391');
    shape([[63,boxY],[76,boxY-7],[84,boxY-2],[79,boxY+2]],'#d5ac80');
    if (!watched) {
      shape([[59,53],[66,47],[73,48],[67,55]],'#f79cba');
      shape([[68,55],[87,42],[90,45],[73,58]],'#b6a37c');
    }
    lettering('SIDE A',133,29,11,'#faf0d8');
    lettering(watched?'LIVE TAKE':'HEADPHONES',133,44,10,'#efa6be');
    for(let i=0;i<8;i++) {
      const h=accented(i)?23:13;
      rect(134+i*12,73-h,8,h,i===beat%8 && active?'#ffe4a6':accented(i)?'#d4869e':'#817487');
    }
    rect(134,83,92,2,'#64596b');
    if (active) rect(134,83,Math.round(92*(beat+1)/(mode==='watch'?bandSteps:8)),2,'#ffe1a5');
    if (watched && art?.naturalWidth) {
      const half=Math.floor(art.naturalHeight/2)-2;
      const strings=mode==='watch' && beat<8;
      const width=half*240/104;
      const sx=(strings?.39:.55)*art.naturalWidth-width/2;
      ctx.drawImage(art,Math.max(0,Math.min(art.naturalWidth-width,sx)),strings?0:art.naturalHeight-half,width,half,0,0,240,104);
    }
    const desc = watched
      ? (lang==='zh'?'手机里的波奇和她的黑色吉他':'Bocchi and her black guitar on his phone')
      : (lang==='zh'?'手机上的芒果纸箱和一截吉他琴颈':'A mango box and a guitar neck on his phone');
    canvas.setAttribute('aria-label',desc);
  }
  draw('idle');
  return {canvas, draw};
}
