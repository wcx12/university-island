import { coatedSurface } from './building-finishes.js';

const cream='#eadcc4', coping='#c9b898', iron='#335956', shadow='#514f44';
const sky=coatedSurface('#78999a','glass');

// Ground-floor uses vary by street. The service strip behind the two
// restaurants has a lower skyline than the apartment courtyard on the hill.
const shopNames={
  reading:['旧书交换','#395954'],supply:['文具店','#a14e38'],
  bakery:['面包房','#a96443'],grocery:['便利店','#29716c'],
  parcel:['快递站','#477187'],coffee:['咖啡','#643d32'],
};
const books=['#ab6749','#e6bb75','#78938a','#546f81','#d5ceac','#9a4d38'];
function shopfront(kit,front,w,role,inscription) {
  const {box,cylinder}=kit;
  const [name,paint]=shopNames[role];
  const span=w-.22, display=span-1.24, mid=-.62, door=display/2+.03;
  box(front,0,1.44,-.32,span,2.70,.10,'#433a32');
  box(front,mid,.42,-.022,display,.45,.58,paint);
  box(front,mid,2.30,-.03,display,.15,.54,cream);
  for(const x of [-span*.5,mid+display*.5,span*.5]) box(front,x,1.47,-.02,.11,2.68,.60,paint);
  box(front,door,1.27,.167,1.12,2.20,.078,iron);
  box(front,door,1.48,.212,.97,1.55,.024,sky);
  box(front,door,1.83,.239,1.02,.04,.036,iron);
  box(front,door-.33,1.14,.274,.037,.45,.058,'#dfbf86');
  box(front,door,.15,.245,1.25,.12,.30,coping);
  box(front,0,2.62,.06,w+.18,.61,.52,paint);
  box(front,0,2.62,.33,w-.06,.54,.057,'#b29261');
  inscription(front,name,'',w-.14,.47,0,2.62,.363,paint,'#fff2ce');
  box(front,0,2.325,.325,w+.16,.056,.06,'#d8b47e');
  // Actual display cases sit between the masonry and sliding window tracks.
  if (role==='parcel') {
    for (let i=0;i<4;i++) for(let j=0;j<4;j++) {
      const x=mid+display*(i-1.5)/4, y=.84+j*.39;
      box(front,x,y,.044,display/4-.022,.364,.34,(i===2||j===3)?'#739294':'#c8bfa8');
      box(front,x+.08,y,.226,.09,.047,.021,shadow);
    }
  } else if(role==='coffee') {
    box(front,mid,.82,0,display,.38,.51,'#936349');
    box(front,mid+.29,1.22,.04,.61,.41,.31,'#9f9f91');
    box(front,mid+.29,1.27,.19,.54,.19,.06,shadow);
    for(const s of [-1,1]) {
      const x=mid+s*.48;
      cylinder(front,x,2.08,-.016,.016,.016,.39,iron,6);
      cylinder(front,x,1.87,-.016,.071,.19,.18,'#c78952',8);
      cylinder(front,x,1.77,-.016,.14,.14,.05,'#ffda88',8);
    }
    for(let i=0;i<3;i++) cylinder(front,mid-.77+i*.184,1.11,.109,.083,.06,.175,cream,8);
  } else if(role==='supply') {
    // Upright rolls of drafting paper, coloured pencils and stacked pads.
    for(let j=0;j<4;j++) {
      const x=mid-display*.36+j*.19, height=.92+j*.11;
      cylinder(front,x,.65+height/2,.015,.097,.097,height,j%2?cream:'#ede1c9',8);
      cylinder(front,x,.66+height,.015,.066,.066,.016,shadow,8);
      cylinder(front,x,.97,.015,.101,.101,.08,'#bb5842',8);
    }
    for(let j=0;j<2;j++) {
      const x=mid+.14+j*.42;
      cylinder(front,x,.82,.013,.171,.147,.34,j?'#d0b072':iron,8);
      for(let k=0;k<4;k++) {
        const stick=box(front,x+(k-1.5)*.065,1.11,.04,.044,.52+(k%2)*.13,.044,books[k]);
        stick.rotation.z=(1.5-k)*.15;
      }
    }
    box(front,mid+.38,1.616,.013,.91,.065,.41,cream);
    for(let j=0;j<6;j++) box(front,mid+.38,1.678+j*.066,.01,.67-(j%3)*.027,.061,.32,books[j]);
  } else {
    for(let j=0;j<3;j++) {
      const y=.69+j*.5;
      box(front,mid,y,-.01,display,.072,.49,'#b38159');
      const bakery=role==='bakery', grocery=role==='grocery';
      const n=bakery?5:grocery?7:10;
      for(let i=0;i<n;i++) {
        const x=mid+display*((i+.5)/n-.5), h=.27+((3*i+5*j)%7)*.022;
        if(bakery) {
          cylinder(front,x,y+.093,.055,.112,.115,display*.155,i%2?'#d4914d':'#c07c3d',8).rotation.z=Math.PI/2-.09;
        } else {
          const tint=books[(i+3*j)%books.length];
          box(front,x,y+.036+h*.5,.001,display/n-.025,h,.265,tint);
          if(i%2===0) box(front,x,y+.09,.14,display/n-.039,grocery?.092:.021,.014,cream);
        }
      }
    }
  }
  if(role!=='parcel') {
    box(front,mid,.64,.272,display,.055,.035,cream);
    box(front,mid,2.17,.272,display,.048,.035,cream);
    box(front,mid+.12,1.405,.272,.037,1.56,.035,cream);
  }
  if(role==='bakery' || role==='grocery' || role==='coffee') {
    for(let i=-5;i<=5;i++) {
      const sw=(w+.14)/11,x=i*sw,tint=i%2 ? cream:paint;
      box(front,x,2.99,.56,sw,.067,.85,tint).rotation.x=.24;
      box(front,x,2.84,.974,sw,.106,.041,tint);
    }
  } else box(front,0,3.04,.44,w+.26,.139,1.02,iron);
}

function entrance(kit,front,w,accent,finishes) {
  const {box}=kit;
  box(front,0,1.36,.017,1.73,2.39,.085,shadow);
  for (const s of [-1,1]) {
    box(front,s*.4,1.36,.066,.763,2.27,.06,accent);
    box(front,s*.4,1.51,.103,.63,1.87,.021,sky);
    box(front,s*.4,2.11,.12,.65,.045,.058,accent);
    box(front,s*.117,1.25,.176,.036,.43,.058,'#e5c083');
  }
  box(front,0,.166,.19,2.02,.12,.5,coping);
  box(front,0,2.78,.48,2.28,.17,1.02,accent);
  box(front,0,2.655,.35,.47,.073,.33,'#ffe3a1');
  box(front,-w*.355,1.48,.055,.637,.87,.125,coping);
  for(let j=0;j<4;j++) box(front,-w*.355,1.225+j*.176,.128,.45,.048,.033,iron);
  finishes.window(front,w*.35,1.6,.02,.48,1.24);
}

function projectingBay(kit,front,y,x,span,accent,plant) {
  const {box}=kit;
  box(front,x,y-.94,.42,span+.14,.14,.93,cream);
  box(front,x,y-.69,.84,span,.40,.11,accent);
  for(const s of [-1,1]) box(front,x+s*span*.467,y-.69,.44,.09,.39,.82,accent);
  for(let j=-2;j<=2;j++) box(front,x+j*span*.23,y-.335,.84,.037,.38,.041,iron);
  box(front,x,y-.124,.84,span,.06,.067,iron);
  if(plant) {
    box(front,x,y-.31,.63,span*.56,.30,.31,'#a7664f');
    for(let j=-1;j<=1;j++) box(front,x+.26*j,y-.065+j*.052,.63,.278,.257,.26,
      ['#6f8249','#527449','#96a056'][j+1]).rotation.z=j*.29;
  }
}

function midrise(kit,g,shop,upperWidth,d,floors,accent,facade,finishes,number) {
  const {box,group}=kit;
  const wall=d/2, pitch=2.56, base=3.15, h=floors*pitch, top=base+h;
  if(number%2===0) finishes.bricks(g,0,base+h/2,0,upperWidth,h,d);
  else box(g,0,base+h/2,0,upperWidth,h,d,facade);
  box(g,0,base-.072,0,upperWidth+.15,.20,d+.24,cream);
  for(let j=1;j<floors;j++) box(g,0,base+j*pitch,0,upperWidth+.076,.088,d+.08,coping);
  for(const turn of [0,Math.PI]) {
    const front=group(g);front.rotation.y=turn;
    front.position.z=turn?-wall:wall;
    // A recessed vertical stair window ties the landings together.
    box(front,0,base+h*.5,.052,1.13,h,.114,accent);
    for(const s of [-1,1]) box(front,s*.56,base+h*.5,.13,.075,h,.119,cream);
    for(let j=0;j<floors;j++) {
      const y=base+pitch*(j+.51);
      box(front,0,y,.119,.88,1.99,.046,sky);
      box(front,0,y+.25,.146,.88,.074,.031,accent);
      for(const side of [-1,1]) {
        const x=side*upperWidth*.282, span=upperWidth*.274;
        box(front,x,y,.054,span+.157,1.68,.13,cream);
        finishes.window(front,x,y,.129,span,1.524);
        box(front,x,y-.834,.152,span+.28,.097,.38,coping);
        if (!turn && (!shop || (j+number+side)%2===0) && side===(number%2===0?1:-1))
          projectingBay(kit,front,y,x,span+.14,accent,(number+j)%3!==2);
      }
    }
  }
  for(const side of [-1,1]) {
    const edge=group(g);edge.position.x=side*upperWidth*.5;edge.rotation.y=side*Math.PI/2;
    box(edge,-d*.31,base+h*.5,.057,.088,h,.105,iron);
    for(let j=0;j<floors;j++) {
      const y=base+(j+.52)*pitch;
      box(edge,0,y,.039,1.41,1.63,.11,cream);
      finishes.window(edge,0,y,.105,1.23,1.46);
      box(edge,0,y-.812,.10,1.5,.082,.28,coping);
      if((number+j)%2===0) {
        box(edge,d*.32,y-.36,.135,.71,.58,.29,'#dbd3bd');
        for(let i=-2;i<=2;i++) box(edge,d*.32,y-.36+i*.079,.289,.54,.033,.028,'#7d8c84');
      }
    }
  }
  box(g,0,top+.075,0,upperWidth+.28,.15,d+.28,cream);
  box(g,0,top+.16,0,upperWidth+.09,.06,d+.12,'#7f8b81');
  for(const s of [-1,1]) {
    box(g,s*(upperWidth*.5-.075),top+.32,0,.15,.34,d,coping);
    box(g,0,top+.32,s*(wall-.093),upperWidth,.34,.15,coping);
  }
  const towerX=(number%2?-.21:.21)*upperWidth;
  box(g,towerX,top+.67,-.58,1.96,1.1,1.73,accent);
  box(g,towerX,top+1.30,-.58,2.14,.16,1.94,cream);
  for(let i=0;i<3;i++) box(g,towerX,top+.56+i*.16,.317,1.05,.071,.10,shadow);
  const solar=group(g);solar.position.set(-towerX,top+.51,.13);solar.rotation.x=.26;
  box(solar,0,0,0,1.62,.125,1.69,'#475f6c');
  for(const s of [-1,0,1]) box(solar,s*.69,.068,0,.023,.024,1.65,'#b4c3bb');
  for(const s of [-1,1]) box(g,-towerX+s*.55,top+.46,-.37,.07,.61,.07,iron);
}

// Each shop is slightly skew to the street. Trace both corners out to the
// existing pavement so the crossing, curb and street drains stay uncovered.
function forecourt(kit,g,w,d) {
  const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);
  function endAt(x) {
    let z=d/2;
    while(z<d/2+5 && kit.roadDistance(g.position.x+c*x+s*z,g.position.z-s*x+c*z)>3.86) z+=.09;
    return z;
  }
  const half=w/2+.52, start=d/2-.25, left=endAt(-half),right=endAt(half);
  kit.groundPolygon(g,[[-half,start],[half,start],[half,right],[-half,left]],.072,'#c3b195');
  for(let i=0;i<6;i++) {
    const x=-half+2*half*i/6, next=x+half/3;
    const a=left+(right-left)*i/6, b=left+(right-left)*(i+1)/6;
    kit.polygon(g,[[x+.015,start],[next-.015,start],[next-.015,b],[x+.015,a]],.079,
      i%2?'#dbc9a9':'#d8c6aa');
  }
  for(let z=start+.78;z<Math.min(left,right);z+=.79)
    kit.box(g,0,.084,z,half*2,.008,.023,'#ad9a80').castShadow=false;
}

// Keep the ground floor within the original plots. Cantilevered upper floors
// and deep awnings leave the lanes between neighbouring buildings open.
export function addStreetBlock(kit,g,finishes,inscription,pitch,plot,w,d,variant,facade,roof) {
  const {box,group}=kit;
  const role=({7:'bakery',8:'coffee',9:'reading',10:'parcel',13:'grocery',14:'reading',15:'supply',16:'coffee',18:'bakery'})[plot];
  const accent=role?shopNames[role][1]:[iron,'#5b7268','#814c39'][plot%3];
  const front=group(g);front.position.z=d*.5;
  if (plot>6) forecourt(kit,g,w,d);
  box(g,0,.124,0,w+.23,.245,d+.24,'#a89679');
  if(role) {
    // The shop fittings are behind the lip of the window.
    box(g,0,1.68,-.19,w,2.91,d-.38,facade);
    for(const side of [-1,1]) box(g,side*(w*.5-.092),1.68,d*.50-.14,.184,2.91,.50,cream);
    shopfront(kit,front,w,role,inscription);
  } else {
    finishes.bricks(g,0,1.68,0,w,2.91,d);
    entrance(kit,front,w,accent,finishes);
  }
  for(const s of [-1,1]) {
    const flank=group(g);flank.rotation.y=s*Math.PI/2;flank.position.x=s*w*.5;
    box(flank,0,1.61,.032,1.55,1.64,.094,cream);
    finishes.window(flank,0,1.61,.096,1.40,1.5);
    box(flank,0,.797,.108,1.65,.096,.26,coping);
  }
  const rear=group(g);rear.rotation.y=Math.PI;rear.position.z=-d*.5;
  box(rear,-w*.24,1.39,.057,1,2.385,.127,accent);
  box(rear,-w*.24,2.67,.169,1.2,.12,.48,cream);
  finishes.window(rear,w*.20,1.66,.012,1.22,1.31);
  box(rear,w*.41,1.55,.047,.069,3,.09,iron);
  if(role==='bakery'||plot===9||plot===15) {
    const eave=3.18;
    box(g,0,eave-.10,0,w+.19,.193,d+.17,cream);
    pitch(g,0,eave,0,w*.5+.29,.97,d+.57,'#b69f83');
    finishes.roof(g,eave+.023,w+.58,d+.57,.97,roof);
    finishes.vent(g,eave+.30,d*.5+.294);
    box(g,0,eave+1.01,0,.16,.11,d+.64,iron);
    finishes.bricks(g,-w*.31,eave+.61,-d*.26,.38,1.18,.39);
    box(g,-w*.31,eave+1.22,-d*.26,.48,.13,.49,cream);
  } else {
    const floors=role?1+(variant===3?1:0):2+(plot===4?1:0);
    const upperWidth=w+(role?1.16:1.88);
    for(const s of [-1,1]) for(const j of [-1,1]) {
      const x=s*(w*.5-.09);
      kit.beam(g,[x,2.42,j*d*.33],[s*(upperWidth*.5-.14),3.02,j*d*.33],.089,accent);
    }
    midrise(kit,g,role,upperWidth,d,floors,accent,facade,finishes,plot);
  }
}
