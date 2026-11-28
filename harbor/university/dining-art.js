// Restaurant vignettes share the ink, paper and limited palette of the island postcard.
const width = 416, height = 160;
const ink = '#3b4133', paper = '#fff0cf', red = '#b14e38', teal = '#426e64';

function path(ctx, outline, fill, stroke, weight = 1.5) {
  const shape = new Path2D(outline);
  if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(shape); }
}

function oval(ctx, x, y, rx, ry, fill, stroke, weight = 1.5) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(); }
}

function at(ctx, x, y, rotation, draw) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); draw(); ctx.restore();
}

function table(ctx, cool) {
  ctx.fillStyle = cool ? '#c4d2ba' : '#edce96';
  ctx.fillRect(0, 0, width, height);
  const grain = cool ? '#aebda7' : '#d6b07c';
  for (const y of [22, 65, 114, 151]) {
    path(ctx, `M-8 ${y} Q100 ${y-3} 190 ${y} T426 ${y-2}`, null, grain, .8);
  }
  for (const [x, y] of [[7,39],[309,13],[34,135],[338,142],[143,25],[294,124]]) {
    path(ctx, `M${x} ${y} q17 -2 30 0 m6 0 l7 0`, null, grain, .8);
  }
}

function cloth(ctx, x, y, rotation) {
  at(ctx, x, y, rotation, () => {
    path(ctx, 'M0 0 L68 2 71 83 0 81 Z', '#efdfba', '#aaa782', .8);
    path(ctx, 'M9 0 L10 81 M14 1 L15 81', null, '#8a9d88', 2);
    path(ctx, 'M4 74 L68 76', null, '#c9b99a', 1);
  });
}

function chopsticks(ctx, x, y, rotation) {
  at(ctx, x, y, rotation, () => {
    path(ctx, 'M0 0 L5 0 3.4 95 1.9 95 Z M10 0 L15 0 10.2 94 8.7 94 Z', '#684f3a', ink, .8);
    path(ctx, 'M1 8 L4 8 M11 8 L14 8 M1 12 L4 12 M11 12 L14 12', null, '#e0a561', 2);
  });
}

function condiment(ctx, x, y, sauce) {
  oval(ctx, x, y+3, 22, 10, '#a99a79');
  oval(ctx, x, y, 22, 10, paper, '#617565', 1.4);
  oval(ctx, x, y, 17, 6.7, sauce ? '#914a31' : '#d7ae65', '#a6865a', 1);
  for (const [dx, dy] of [[-7,-1],[6,2],[3,-2],[-2,2]]) {
    oval(ctx, x+dx, y+dy, 1.7, .65, sauce ? '#e6b57e' : '#647751');
  }
}

function steam(ctx, x, y) {
  at(ctx, x, y, -.08, () => {
    path(ctx, 'M0 0 C-8 -8 6 -11 1 -20 M9 3 C4 -2 13 -7 10 -12', null, '#fff2d6', 2);
  });
}

function ticket(ctx, waiting) {
  at(ctx, 340, 91, -.12, () => {
    path(ctx, 'M-46 -36 H41 Q41 -29 47 -29 V26 Q40 26 40 34 H-46 Q-46 27 -52 27 V-29 Q-45 -29 -46 -36 Z', '#8e6e50');
    path(ctx, 'M-47 -41 H39 Q39 -34 45 -34 V22 Q38 22 38 29 H-47 Q-47 22 -53 22 V-34 Q-46 -34 -47 -41 Z', '#fff1cc', '#695b41', 1.4);
    ctx.setLineDash([2, 3]); path(ctx, 'M22 -38 V26', null, '#ad8160', 1); ctx.setLineDash([]);
    path(ctx, 'M-44 -30 H14 M-44 18 H14', null, red, 1.4);
    path(ctx, 'M-17 10 Q-33 5 -24 -10 L-22 -4 Q-14 -13 -15 -22 Q-3 -13 -7 -7 L-2 -12 Q7 2 -6 9 Z', red);
    path(ctx, 'M-20 6 Q-17 4 -15 -4 Q-11 -1 -12 2 L-9 -1 Q-7 8 -15 8 Z', '#f4ca83');
    for (let i=0; i<3; i++) oval(ctx, 31, -19+i*14, 2.3, 2.3, i<waiting ? red : '#dac7a3');
  });
}

function frontDoor(ctx, stage, waiting) {
  ctx.fillStyle = '#d8bb8b'; ctx.fillRect(0, 0, width, height);
  path(ctx, 'M0 133 L416 129 416 160 0 160 Z', '#b5b39a');
  path(ctx, 'M0 145 L416 140 M75 146 L58 160 M244 144 L237 160 M369 142 L386 160', null, '#939681', 1);
  // Warm light behind the slatted entrance, with a tiled awning.
  path(ctx, 'M36 16 H259 V131 H36 Z', '#75563c', '#524b3a', 2);
  path(ctx, 'M46 27 H251 V122 H46 Z', '#f1d39a');
  path(ctx, 'M52 32 H126 V119 H52 Z M141 32 H245 V119 H141 Z', '#c29866');
  path(ctx, 'M57 37 H121 V81 H57 Z M147 36 H240 V83 H147 Z', '#f8d99a');
  for (let x=62; x<240; x+=15) path(ctx, `M${x} 38 V80`, null, '#a47c50', 2.3);
  path(ctx, 'M47 86 H249 M132 29 V123', null, '#654f3a', 4);
  path(ctx, 'M21 7 L268 7 284 31 11 31 Z', '#a64a32', '#664a37');
  for (let x=29; x<265; x+=18) path(ctx, `M${x} 9 l-5 16`, null, '#c87b59', 2);
  path(ctx, 'M12 30 H282 L279 36 16 36 Z', '#764a33');
  // A hanging paper lantern and stools on the pavement.
  path(ctx, 'M22 24 V43', null, ink, 2);
  oval(ctx, 22, 59, 13, 17, '#bf5b3d', '#79513b');
  path(ctx, 'M18 44 Q11 58 19 74 M25 44 Q32 59 25 74 M17 76 H27 M21 77 V83', null, '#e4ac69', 2);
  for (let i=0; i<2; i++) {
    at(ctx, 80 + i*55, 118, 0, () => {
      path(ctx, 'M-13 2 L-15 21 M12 2 L15 20 M-12 12 H13', null, '#785e48', 3.4);
      path(ctx, 'M-18 -2 Q0 -7 18 -2 V2 Q-1 6 -18 2 Z', '#b7794e', '#785942');
      if (i<waiting) {
        oval(ctx, -3, -33, 6.5, 7.5, '#e5b987', '#71664f', 1);
        path(ctx, 'M-10 -35 Q-9 -45 -2 -42 Q6 -42 4 -33 Q0 -37 -10 -35 Z', '#635f4c');
        path(ctx, 'M-4 -26 Q-14 -27 -14 -8 Q-13 -1 4 0 L10 -2 9 -8 1 -10 3 -19 Q3 -24 -4 -26 Z', i ? '#ad7557' : '#627e6a', '#6d6651', 1);
        path(ctx, 'M6 -5 L11 -2 11 11 17 14', null, '#555b50', 4.5);
      }
    });
  }
  if (stage==='queue') ticket(ctx, waiting);
  else {
    // The roll of blank tickets makes the first action legible without a label.
    path(ctx, 'M294 116 L395 116 406 126 284 126 Z M292 126 H397 V152 H292 Z', '#987151', '#6d5742');
    path(ctx, 'M311 109 V75 Q311 56 333 54 Q354 52 360 72 L356 110 Z', red, '#654b39', 2);
    oval(ctx, 330, 73, 12, 12, '#e5bd82', '#865640');
    oval(ctx, 330, 73, 4, 4, '#765442');
    path(ctx, 'M329 85 L350 84 378 108 353 112 Z', paper, '#9e8358', 1);
    path(ctx, 'M347 99 l18 -3 M349 102 l18 -3', null, '#bd7955', 1.4);
  }
}

function grate(ctx) {
  oval(ctx, 208, 88, 166, 65, '#a38260');
  oval(ctx, 205, 82, 166, 65, '#536155', ink, 2.5);
  oval(ctx, 205, 77, 166, 62, '#f0d5a0', ink, 2);
  oval(ctx, 205, 77, 156, 54, '#51473b', '#977e57', 2);
  ctx.save(); ctx.beginPath(); ctx.ellipse(205,77,153,52,0,0,Math.PI*2); ctx.clip();
  for (let row=0; row<4; row++) {
    for (let column=0; column<10; column++) {
      const x=52+column*34+(row%2)*12, y=39+row*25;
      const ember=(row+column)%3===0;
      path(ctx, `M${x} ${y} l12 -5 13 4 2 9 -14 5 -13 -4 Z`, ember ? '#ae5739' : '#675344', '#483d33', 1.6);
      if (ember) path(ctx, `M${x+3} ${y+2} l9 -3 8 3`, null, '#e79c56', 1.6);
    }
  }
  for (let x=-50; x<460; x+=18) {
    path(ctx, `M${x} 13 l90 129`, null, '#3d4035', 3);
    path(ctx, `M${x+1} 13 l90 129`, null, '#a99c79', 1.1);
  }
  for (let x=8; x<505; x+=22) path(ctx, `M${x} 18 l-101 121`, null, '#9a9072', 1.3);
  ctx.restore();
}

const meatShape = 'M-36 -9 C-32 -19 -18 -25 -4 -20 C7 -18 13 -22 24 -16 Q40 -10 38 3 Q37 11 26 14 Q17 17 9 19 Q-12 24 -25 16 Q-39 10 -36 -9 Z';
const meatCentres = [[104,79,-.12],[208,73,.11],[312,82,-.16]];

function beef(ctx, x, y, angle, cooked) {
  at(ctx, x, y, angle, () => {
    ctx.save(); ctx.translate(0,3); path(ctx,meatShape,'#69513c'); ctx.restore();
    path(ctx,meatShape,cooked ? '#ac6240' : '#cb7160', cooked ? '#693f2c' : '#925044', 1.7);
    if (cooked) {
      for (const dx of [-21,-4,13]) {
        path(ctx, `M${dx} -13 q-6 11 -5 23`, null, '#693f2c', 3.2);
        path(ctx, `M${dx+2} -12 q-6 10 -5 20`, null, '#d69a60', 1.2);
      }
      path(ctx, 'M-32 -9 Q-21 -18 -15 -17 M22 11 Q29 8 32 3', null, '#ecb676', 1.6);
    } else {
      path(ctx, 'M-33 -7 Q-20 -20 -8 -15 T10 -14 M-30 9 Q-17 9 -9 1 Q-2 -7 8 -5 T28 -9 M1 15 Q9 6 18 6 T32 1', null, '#f0b6a0', 2.5);
      path(ctx, 'M-9 0 Q-11 -6 -18 -8 M15 7 Q17 1 23 -2', null, '#ecc2a9', 1.3);
    }
  });
}

function barbecue(ctx, stage, flipped, bites, sharedPiece) {
  table(ctx,false);
  cloth(ctx, 375, 40, .12);
  if (stage==='seated' || stage==='grilling') {
    grate(ctx);
    if (stage==='grilling') {
      meatCentres.forEach(([x,y,a],i) => {
        if (i !== sharedPiece) beef(ctx,x,y,a,Boolean(flipped & (1<<i)));
      });
      steam(ctx,163,57); steam(ctx,276,57);
    }
    condiment(ctx,20,105,true);
    chopsticks(ctx,411,49,.19);
    return;
  }
  oval(ctx,204,89,146,49,'#b09971');
  oval(ctx,202,82,148,52,'#f2e6bb',teal,2.4);
  oval(ctx,202,82,133,43,'#faf0d5','#96a58a',1.6);
  for (let i=0; i<3; i++) {
    const [x,y,a] = meatCentres[i];
    const plateX = 202 + (x-208)*.76, plateY=82+(y-77)*1.6;
    path(ctx,`M${plateX-20} ${plateY+10} q-12 -7 -14 -2 q-4 6 5 10 q-7 3 2 6 q9 2 21 -10`, '#84966b','#72855f',1);
    if (stage!=='finished' && i>=bites && i!==sharedPiece) beef(ctx,plateX,plateY,a,true);
    else oval(ctx,plateX+4,plateY+5,2.5,1.2,'#af7953');
  }
  condiment(ctx,27,109,true); chopsticks(ctx,389,39,.12);
}

function chilli(ctx, x, y, angle, scale=1) {
  at(ctx,x,y,angle,() => {
    ctx.scale(scale,scale);
    path(ctx, 'M-9 -3 Q-2 3 10 -3 Q7 1 1 3 Q-7 5 -12 0 Q-14 -3 -9 -3 Z', '#ae4936','#8d493c',.9);
    path(ctx, 'M-11 -2 q-3 -2 -3 -5', null, '#65714b', 1.4);
  });
}

function spiceBowls(ctx, spice) {
  table(ctx,true);
  cloth(ctx, 10,-20,-.32);
  const levels=['mild','medium','hot'];
  levels.forEach((level,i) => {
    const x=87+i*120, selected=spice===level;
    oval(ctx,x,107,47,16,'#aab496');
    path(ctx,`M${x-49} 74 Q${x-46} 110 ${x} 112 Q${x+43} 110 ${x+49} 74 Z`,selected ? '#548378' : '#90a591',teal,1.5);
    oval(ctx,x,72,49,25,paper,teal,selected ? 2.4 : 1.5);
    oval(ctx,x,73,40,18,['#d9af6c','#c5824d','#a6533c'][i], '#b49567',1);
    for (let j=0; j<=i; j++) chilli(ctx,x+(j-i/2)*16,72+(j%2)*4,-.3+j*.45,.85);
    for (const [dx,dy] of [[-22,5],[16,-7],[12,10]]) oval(ctx,x+dx,72+dy,2,.9,'#f0c781');
    if (selected) {
      oval(ctx,x,133,9,9,teal);
      path(ctx,`M${x-4} 133 l3 3 5 -6`,null,paper,1.8);
    }
  });
}

const body = 'M126 80 C151 42 208 39 252 57 Q275 66 291 74 L298 75 L295 88 Q273 88 253 99 C209 123 160 120 126 96 Z';

function fish(ctx, bites) {
  // The spine underneath is exposed in three sections as flesh is served.
  path(ctx,'M281 80 Q306 68 324 54 Q319 71 313 81 Q318 91 322 105 Q305 94 282 86 Z', '#8d7151', '#655e46',1.6);
  path(ctx,'M290 81 Q305 75 317 63 M291 84 Q304 87 316 98',null,'#c6a56a',1.1);
  path(ctx,'M127 87 Q192 72 286 83',null,'#765c40',4.5);
  path(ctx,'M127 86 Q192 71 287 82',null,'#efe1ad',2.5);
  for (let i=0; i<10; i++) {
    const x=144+i*14, y=80+Math.pow((x-213)/62,2)*3;
    const size=14+7*Math.sin(i/9*Math.PI);
    path(ctx,`M${x} ${y} q8 -4 12 -${size} M${x} ${y+1} q8 5 13 ${size}`,null,'#eddeaf',2.5);
  }
  ctx.save();
  const end=[306,243,187,128][Math.min(3,Math.max(0,bites))];
  ctx.beginPath(); ctx.rect(120,37,end-120,90); ctx.clip();
  path(ctx,'M157 60 Q171 45 200 39 L198 49 207 44 204 52 217 49 214 57 Z M178 111 L196 124 210 122 202 112 Z','#837653','#635f46',1.3);
  path(ctx,body,'#bd985e','#6b634a',2);
  ctx.save(); ctx.clip(new Path2D(body));
  path(ctx,'M124 85 C167 59 223 44 274 73 Q227 41 178 47 T124 70 Z', '#8d7950');
  path(ctx,'M130 96 Q180 116 230 98 T290 85 Q241 110 197 123 T132 102 Z','#e6bd75');
  for (const dx of [159,185,211,237,263]) {
    path(ctx,`M${dx+12} 52 q7 14 -12 45`, null,'#796548',4.2);
    path(ctx,`M${dx+15} 53 q7 15 -11 43`, null,'#e6c486',2);
  }
  for (const [x,y] of [[152,76],[179,64],[211,90],[215,69],[238,82],[175,101]]) {
    path(ctx,`M${x} ${y} q3 4 7 0`,null,'#d8b67c',1.1);
  }
  ctx.restore(); ctx.restore();
  path(ctx,'M134 68 Q125 59 112 64 Q93 69 80 85 L86 89 81 92 Q103 109 129 102 Q144 86 134 68 Z','#98a07b','#62674d',1.8);
  path(ctx,'M126 68 Q135 86 123 97 M87 90 Q97 92 104 88',null,'#5d664e',1.6);
  oval(ctx,106,79,4.9,5.3,paper,'#53624c',1);
  oval(ctx,105,79,2.4,2.8,ink);
}

function fishPan(ctx, spice, bites) {
  table(ctx,true); cloth(ctx, 357, 17, -.13);
  path(ctx,'M66 57 C23 35 14 56 28 76 L58 88 M347 72 L379 59 Q405 53 392 83 L358 103',null,ink,8);
  path(ctx,'M66 57 C23 35 14 56 28 76 L58 88 M347 72 L379 59 Q405 53 392 83 L358 103',null,'#96a69a',3);
  path(ctx,'M50 49 Q56 32 84 29 L310 26 Q346 25 354 45 L365 98 Q371 127 337 133 L91 140 Q61 139 57 119 Z','#52776d',ink,2);
  path(ctx,'M48 43 Q52 27 82 23 L311 20 Q345 19 353 39 L363 91 Q370 119 336 125 L87 132 Q56 130 53 113 Z','#679084',ink,2);
  path(ctx,'M60 46 Q64 35 83 33 L310 30 Q337 29 342 43 L352 91 Q357 111 332 115 L89 122 Q69 122 66 108 Z',['#d4a165','#bc7951','#ad6348'][['mild','medium','hot'].indexOf(spice)] || '#c58e5d','#e8dab0',2);
  for (const [x,y,r] of [[87,53,-.2],[112,114,-.1],[232,47,.1],[295,103,-.4],[333,76,-.15],[170,113,-.2]]) {
    at(ctx,x,y,r,() => {
      oval(ctx,0,0,6,2.5,'#819256','#6c8054',1);
      oval(ctx,4,-2,2.4,1.5,'#d8d59a'); oval(ctx,-6,4,1.7,.8,'#ebc287');
    });
  }
  const chillies=[[105,50,.2],[265,111,-.3],[310,49,.2],[140,110,.1],[75,78,-1],[218,43,-.25]];
  const n=spice==='hot' ? 6 : spice==='medium' ? 3 : 1;
  chillies.slice(0,n).forEach(([x,y,r]) => chilli(ctx,x,y,r));
  fish(ctx,bites);
  chopsticks(ctx,390,31,.16);
  if (bites<3) steam(ctx,173,49);
}

export function drawDining(canvas, venue, {stage, flipped=0, sharedPiece=-1, spice='mild', bites=0, waiting=0}) {
  if (canvas.width!==width*2 || canvas.height!==height*2) {
    canvas.width=width*2; canvas.height=height*2;
  }
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.save(); ctx.setTransform(2,0,0,2,0,0); ctx.lineJoin='round'; ctx.lineCap='round';
  if (venue==='grill') {
    if (stage==='door' || stage==='queue') frontDoor(ctx,stage,stage==='door' ? 2 : waiting);
    else barbecue(ctx,stage,flipped,bites,sharedPiece);
  } else if (stage==='order') spiceBowls(ctx,spice);
  else fishPan(ctx,spice,stage==='finished' ? 3 : bites);
  ctx.restore();
}
