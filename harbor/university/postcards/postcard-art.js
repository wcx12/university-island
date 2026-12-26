// A small original print of the clock, the canopy, a white boat and the hillside.
// All generated markup is illustration data. Written text is inserted separately.
export function postcardPrint(leaf=null){
  let seed=1761
  const r=(a,b)=>{seed=seed*16807%2147483647;return Math.round(a+(b-a)*seed/2147483647)}
  const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
  const dot=(x,y,s,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+s+'" fill="'+c+'"/>'
  let a='<svg class="hy-print" viewBox="0 0 620 228" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
  const sky=['#7ab6be','#87bdbe','#a2caba','#bdd7b5','#e9d9a0','#f6d38d','#ffcc84']
  sky.forEach((c,i)=>a+=rect(0,i*23,620,24,c))
  a+=dot(467,78,45,'#fff1bc')
  for(const [x,y,w] of [[44,36,108],[403,37,61],[344,74,87],[477,89,111],[148,56,60]]){
    a+='<path d="M'+x+' '+y+'q12 -4 32 -4q12 -17 26 -5l'+(w-58)+' 9Z" fill="#ffedc5" opacity=".77"/>'
  }
  a+='<path d="M0 119Q111 72 174 117T351 107Q400 92 429 106T565 90Q579 81 620 86V183H0Z" fill="#809c8f"/>'
  for(let i=0;i<34;i++){
    const x=r(290,614),y=r(83,134),w=r(8,23)
    a+=rect(x,y,w,170-y,'#668c8a')+rect(x,y,w*.26,170-y,'#aec0a2')
  }
  a+='<path d="M0 139L301 109Q443 164 551 119Q610 98 622 105V182H0Z" fill="#446d69"/>'
  a+=rect(0,150,620,78,'#498b8b')
  for(let i=0;i<68;i++){
    const x=r(277,598),y=r(152,226)
    a+=rect(x,y,r(5,42),r(1,3),Math.abs(x-472)<25?'#f7d591':i%3?'#81b3a4':'#447f83')
  }
  for(let i=0;i<12;i++)a+=rect(r(430,467),151+i*7,r(9,56),r(1,4),'#f5cd83')
  a+='<path d="M345 144H620" fill="none" stroke="#e3ceb0" stroke-width="4"/>'
  for(let i=0;i<6;i++){
    const x=368+52*i
    a+=rect(x,144,4,9,'#e1ceb6')+'<path d="M'+(x-21)+' 145q19 1 21 5q6 -5 25 -5" fill="#e1cda7"/>'
  }
  a+='<path d="M511 190h69l-12 7h-48Z" fill="#f9edcd"/><path d="M526 188v-10h34l6 10Z" fill="#fff2d3"/>'+rect(529,181,29,4,'#366269')+rect(534,173,6,5,'#aa4930')+rect(524,200,42,2,'#a4d0bc')
  a+='<path d="M0 149L264 154Q325 155 382 190Q451 220 523 229H0Z" fill="#366453"/><path d="M0 184L254 161L463 228H0Z" fill="#dea556"/>'
  a+=rect(87,88,236,79,'#eec78f')+rect(86,84,242,7,'#6a4431')+rect(90,90,233,3,'#fff2b5')
  for(let j=0;j<4;j++){
    a+=rect(108,98+j*17,213,13,'#946545')+rect(108,110+j*17,217,2,'#fff1c7')
    for(let k=0;k<11;k++){
      a+=rect(113+19*k,98+17*j,4,14,'#ffe3ab')
      a+=rect(117+19*k,101+17*j,12,7,(k+j)%5?'#43585a':'#fce5a2')
    }
  }
  a+=rect(67,70,52,104,'#784631')+rect(74,69,41,104,'#efcb9f')+rect(78,77,3,92,'#fff5c6')+rect(108,77,3,92,'#ab7a51')
  a+=rect(68,54,52,24,'#453e38')+rect(79,57,30,17,'#609297')
  for(let i=0;i<3;i++)a+=rect(86+7*i,57,2,17,'#324a4a')
  a+=rect(73,16,42,40,'#653a2d')+rect(69,13,50,6,'#402e2a')+rect(66,49,56,7,'#50362a')
  a+=dot(94,34,13,'#fff2c2')+'<path d="M94 24V34L99 42" stroke="#443f33" stroke-width="2" fill="none"/>'
  for(let i=0;i<46;i++)a+=dot(r(-5,360),r(163,179),r(3,10),i%3?'#477853':'#83a359')
  a+='<path d="M207 186C223 175 219 150 210 138Q197 123 186 119Q202 121 213 129L206 109L224 132L244 104L232 131L272 115Q222 138 232 168L240 186Z" fill="#654632"/>'
  a+=rect(187,185,74,5,'#fecc95')+rect(196,190,58,4,'#b4683b')
  for(let i=0;i<235;i++){
    const u=r(0,628)*.01,l=Math.sqrt(r(0,100)*.01)
    const x=Math.round(224+79*l*Math.cos(u)),y=Math.round(91+47*l*Math.sin(u))
    const k=Math.max(0,Math.min(4,r(1,3)+Math.round((93-y)*.037)))
    a+=dot(x,y,r(6,15),['#285948','#346e4b','#6a923c','#94ad43','#becc56'][k])
  }
  for(let i=0;i<110;i++)a+=dot(r(-9,54),r(85,237),r(8,27),i%5?'#225947':'#397552')
  for(let i=0;i<53;i++)a+=dot(r(296,378),r(164,182),r(2,5),i%2?'#dd6738':'#f7ba50')
  a+='<path d="M336 37q8 -2 15 4q3 -9 13 -11M372 51q6 -1 10 3q3 -6 10 -7M366 20q5 -1 8 2q2 -5 8 -6" fill="none" stroke="#324e49" stroke-width="2.8" stroke-linecap="round"/>'
  if(leaf)a+=pressedLeaf(leaf)
  return a+'</svg>'
}
function pressedLeaf(leaf){
  const fill=leaf==='green'?'#919f3d':leaf==='umber'?'#bc532a':'#e7a834'
  return '<g transform="translate(560 52) rotate(29) scale(.58)"><path d="M0 -57L10 -28 23 -36 21 -7 45 -28 44 -9 61 -7 29 21 35 35 0 28 -37 34 -32 18 -58 -9 -44 -10 -47 -30 -19 -8 -23 -37 -8 -26Z" fill="'+fill+'" stroke="#91451d" stroke-width="1.4"/><path d="M-6 68Q2 29 0 -46M-40 -15L0 22 42 -15M-25 23L0 25 23 23" stroke="#8d4b23" stroke-width="3" fill="none"/></g>'
}
const cap={green:['初秋','Early autumn'],gold:['深秋','Late autumn'],umber:['冬初','Early winter']}
export function letterView(card,lang='zh'){
  const EN=lang==='en'
  const el=document.createElement('article')
  el.className='hy-letter'
  el.innerHTML=postcardPrint(card.leaf)
  const top=document.createElement('div');top.className='hy-heading'
  const to=document.createElement('strong')
  to.textContent=EN?'To my future self':'给以后的我'
  const stamp=document.createElement('span')
  stamp.textContent=EN?'BASHU':'黄花园'
  top.append(to,stamp)
  const text=document.createElement('div');text.className='hy-message'
  text.dir='auto';text.textContent=card.message
  const foot=document.createElement('div');foot.className='hy-foot'
  foot.textContent=(EN?'Graduation · Chongqing':'重庆 · 毕业日')+(card.leaf?'　/　'+cap[card.leaf][EN?1:0]+(EN?' leaf':'的梧桐叶'):'')
  const body=document.createElement('div');body.className='hy-body'
  body.append(top,text)
  el.append(body,foot)
  return el
}
