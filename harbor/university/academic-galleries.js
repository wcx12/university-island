import * as THREE from 'three';
import {brickBox} from './academic-masonry.js';
import {coatedSurface} from './building-finishes.js';

// North additions share the old buildings' coursing and stone band heights.
// All parts are fixed, allowing buildLandmarks to batch the entire elevation.
const pine='#335854', zinc='#628575', buff='#d1bc97', stone='#e6d9be';
const oak='#ba8758', copper='#8b6042', reveal='#394e49', sill='#ac987c';
const pane=['#598187','#779b9b','#91ada1','#487471'];

function elevation(g,x,z,yaw) {
  const face=new THREE.Group();
  face.position.set(x,0,z);
  face.rotation.y=yaw;
  g.add(face);
  return face;
}

function glazing({box},g,x,y,z,w,h,index=0) {
  const color=pane[index%pane.length];
  const sheet=box(g,x,y,z,w,h,.052,color);
  sheet.material=coatedSurface(color,'glass');
}

// A window band recessed behind cast-stone lintels, with varied shades drawn
// down from the transoms. Each bay is flush with its neighbour's mullion.
function strip(kit,g,x,y,width,count,seed=0) {
  const {box}=kit;
  const pitch=width/count;
  box(g,x,y,.038,width,1.51,.10,reveal);
  box(g,x,y-.81,.16,width+.16,.13,.39,buff);
  box(g,x,y+.80,.15,width+.24,.11,.42,stone);
  for(let side=0;side<2;side++) {
    box(g,x+(side-.5)*width,y,.117,.11,1.53,.20,pine);
  }
  for(let i=0;i<count;i++) {
    const u=x+(i-(count-1)*.5)*pitch, n=(seed+i*5)%11;
    glazing(kit,g,u,y,.103,pitch-.06,1.37,n%3);
    if (n===3||n===5||n===8) {
      const h=n===3?.94:.58;
      box(g,u,y+.68-h/2,.135,pitch-.135,h,.024,n===5?'#bfa888':'#dbc599');
    }
    if(i) box(g,u-pitch/2,y,.17,.061,1.47,.075,pine);
  }
  box(g,x,y+.32,.177,width,.058,.067,pine);
}

// A separate stair with landings is visible from the path behind the hall.
function northStair({box,beam},g) {
  box(g,0,3.67,-.67,3.51,7.33,.12,pine);
  box(g,0,.32,-.27,3.57,.46,.73,pine);
  box(g,0,7.10,-.28,3.56,.14,.71,pine);
  for(let i=0;i<3;i++) {
    const side=i%2?1:-1, y=.49+2.18*i;
    box(g,-side*1.48,y,-.32,.51,.13,.66,buff);
    for(let j=0;j<10;j++) {
      const x=side*(-1.14+.254*j),rise=y+.21+j*.218;
      box(g,x,rise,-.35,.273,.089,.52,stone);
      if(j%3===0) box(g,x,rise+.27,-.14,.038,.56,.04,oak);
    }
    beam(g,[-side*1.21,y+.72,-.14],[side*1.19,y+2.78,-.14],.034,oak);
    beam(g,[-side*1.28,y-.05,-.203],[side*1.20,y+2.09,-.203],.097,sill);
    box(g,0,y+.11,.032,3.52,.11,.19,zinc);
  }
  for(const x of [-1.75,-.86,0,.86,1.75]) box(g,x,3.69,.04,.071,7.38,.11,pine);
  box(g,0,7.29,.11,3.91,.21,.48,stone);
}

export function lectureGalleries(kit,hall) {
  const {box,block}=kit;
  // A covered open-air study gallery occupies the third storey between the
  // clock bay and both ends of the hall. Real posts cast a fringe of shade.
  brickBox(hall,0,6.26,-2.72,13.06,2.18,3.45);
  box(hall,0,5.24,-2.13,13.46,.20,4.92,stone);
  box(hall,0,5.35,.23,13.49,.083,.28,pine);
  for(const x of [-4.10,4.10]) {
    strip(kit,elevation(hall,0,-1,0),x,6.25,4.34,5,x>0?0:4);
    box(hall,x,5.66,.08,4.48,.43,.20,'#cfac84');
    box(hall,x,5.91,.08,4.60,.082,.27,stone);
    box(hall,x,6.19,.08,4.52,.067,.081,pine);
    for(const dx of [-1.65,-1.12,-.57,.57,1.12,1.65]) box(hall,x+dx,6.05,.08,.04,.29,.047,pine);
    for(const dx of [-2.26,0,2.26]) {
      box(hall,x+dx,6.34,.08,.19,2.03,.24,stone);
      box(hall,x+dx,7.19,.08,.32,.21,.36,buff);
    }
  }
  // The tower rises from a continuous masonry core, not a detached roof cap.
  brickBox(hall,0,6.38,-.22,3.54,1.89,1.69);
  for(const x of [-.91,0,.91]) {
    box(hall,x,6.51,.659,.64,1.37,.11,pine);
    glazing(kit,hall,x,6.51,.719,.50,1.22,1);
    box(hall,x,6.71,.76,.54,.059,.051,pine);
  }
  box(hall,0,7.29,.12,4.08,.18,1.71,stone);
  box(hall,0,7.43,.12,4.23,.11,1.81,pine);

  // Rear lecture rooms stop short of the ginkgos north of the plot.
  // The east end steps back where the path bends north toward the lake.
  // A full-width third storey here would place a window sill over the paving.
  const east=5.82, west=-7.16, span=east-west, mid=(east+west)/2;
  brickBox(hall,mid,3.61,-5.08,span,7.20,1.36);
  block(hall,mid,-5.39,span/2+.016,1.00);
  box(hall,mid,.151,-5.38,span+.18,.313,2.20,sill);
  const back=elevation(hall,0,-5.76,Math.PI);
  for (const side of [-1,1]) {
    const edge=side>0?east:west;
    const width=Math.abs(edge)-1.79,x=-side*(1.79+width/2);
    brickBox(back,x,3.66,.29,width,7.26,.65,true);
    const windows=elevation(back,0,.62,0);
    for(let floor=0;floor<3;floor++) {
      strip(kit,windows,x,1.54+2.18*floor,width-.73,side===1?4:5,floor+Number(side>0)*4);
    }
    const end=elevation(hall,edge,-5.39,side*Math.PI/2);
    for(let i=0;i<3;i++) strip(kit,end,0,1.54+2.18*i,1.34,2,i+1);
    const sideWall=elevation(hall,side*6.53,-2.41,side*Math.PI/2);
    for(const [i,y] of [1.82,4.04,6.26].entries()) strip(kit,sideWall,0,y,3.09,4,i+2);
    for(const y of [2.94,5.18,7.25]) box(sideWall,0,y,.058,4.04,.15,.24,stone);
    for(const z of [-.46,-4.22]) {
      box(hall,side*6.56,3.69,z,.23,7.20,.28,buff);
      box(hall,side*6.70,3.76,z,.075,7.11,.085,pine);
    }
  }
  northStair(kit,elevation(hall,0,-6.39,Math.PI));
  box(hall,mid,7.38,-5.34,span+.27,.18,2.61,stone);
  box(hall,mid,7.53,-5.34,span+.38,.14,2.68,zinc);
  // A row of shallow clerestories catches north light over the lecture rooms.
  for(const dx of [-4.18,0,4.18]) {
    const x=mid+dx;
    box(hall,x,7.76,-5.42,3.73,.31,1.16,pine);
    box(hall,x,7.95,-5.50,3.90,.09,1.43,'#84a8a4').rotation.x=-.14;
    for(let j=-2;j<=2;j++) box(hall,x+j*.91,8.018,-5.50,.065,.06,1.47,pine).rotation.x=-.14;
  }
}

// East reading bay. A projecting lantern folds around the corner, giving
// the upper floor a different profile when approaching from the crossroads.
function readingBay(kit,g) {
  const {box,beam}=kit;
  const cx=5.37,cz=-3.15,r=1.82;
  const corner=(i,y,out=0)=>[cx+(r+out)*Math.sin(i*Math.PI/10),y,cz+(r+out)*Math.cos(i*Math.PI/10)];
  box(g,5.83,3.31,-5.07,2.69,6.08,3.86,reveal);
  box(g,6.25,.14,-4.78,1.91,.28,4.53,sill);
  box(g,6.04,.14,-1.972,1.23,.28,1.15,sill);
  box(g,6.31,3.19,-3.33,1.157,5.96,1.03,reveal);
  for(let i=0;i<5;i++) {
    const [x,,z]=corner(i+.5,0,-.022);
    const wing=elevation(g,x,z,(i+.5)*Math.PI/10);
    for(let row=0;row<2;row++) {
      glazing(kit,wing,0,1.95+2.88*row,0,.586,2.84,row*2+(i%2));
      box(wing,0,2.65+2.88*row,.046,.59,.056,.077,pine);
    }
    for(const y of [.42,3.30,6.22]) box(wing,0,y,.04,.634,.23,.34,stone);
    box(wing,0,6.41,.04,.682,.131,.41,zinc);
  }
  for(let i=0;i<=5;i++) beam(g,corner(i,.49,.044),corner(i,6.31,.044),.052,pine);
  // Radial zinc coping closes the seam between the bay and the reading wing.
  const sector=new THREE.Shape();
  sector.moveTo(0,0);sector.absarc(0,0,r+.03,0,Math.PI/2,false);sector.lineTo(0,0);
  const slab=kit.solid(g,new THREE.ExtrudeGeometry(sector,{depth:.14,curveSegments:5,bevelEnabled:false}),zinc,cx,6.49,cz);
  slab.rotation.x=Math.PI/2;
  const flank=elevation(g,7.18,-5.11,Math.PI/2);
  for(let f=0;f<2;f++) {
    strip(kit,flank,0,1.92+f*2.87,3.51,4,f+2);
  }
  // Match the curve with two short tangent collision rectangles so the
  // flower bed and the way past the book trolley remain accessible.
  kit.block(g,6.28,-4.61,.915,2.39);
  kit.block(g,6.09,-1.84,.66,.52);
}

export function libraryGalleries(kit,g) {
  const {box,beam,block}=kit;
  const roof=6.49;
  brickBox(g,-.8,5.37,-2.55,12.63,2.19,3.79,true);
  box(g,-.81,4.34,-2.30,12.93,.122,4.79,stone);
  // Timber stacks at the back and tall angled fins at the window line.
  // The original stone arches below continue to serve as the photo clue.
  for (const [x,width] of [[-5.01,3.98],[2.70,5.18]]) {
    const count=x<0?6:8, pitch=width/count;
    box(g,x,5.32,-.642,width,2.13,.08,reveal);
    for(let n=0;n<count;n++) {
      const center=x+(n-(count-1)*.5)*pitch;
      if(n%3===0) {
        for(let row=0;row<3;row++) {
          const bottom=4.46+row*.45;
          box(g,center,bottom,-.403,pitch,.055,.31,oak);
          for(let j=0;j<4;j++) {
            const height=.25+.031*((row+n+j)%5);
            const color=[copper,zinc,'#ae5441','#dea656','#797d65'][(2*row+j+n)%5];
            box(g,center+(j-1.5)*pitch*.19,bottom+.029+height/2,-.433,.092,height,.114,color);
          }
        }
      } else {
        glazing(kit,g,center,5.16,-.386,pitch-.026,1.45,n%3);
        box(g,center,4.96,-.333,pitch,.063,.067,pine);
      }
      glazing(kit,g,center,6.14,-.306,pitch,.477,1);
    }
    for (let i=0;i<=count;i++) {
      const u=x-width*.5+i*pitch;
      box(g,u,5.38,-.254,.076,2.01,.09,pine);
      box(g,u,5.38,-.092,.069,2.01,.317,i%2?oak:buff).rotation.y=.285;
    }
    box(g,x,5.91,-.17,width,.077,.38,pine);
    box(g,x,6.39,-.02,width+.21,.169,.48,stone);
  }
  for(const x of [-7.03,-3.02,.035,5.35]) {
    brickBox(g,x,5.34,-.22,.26,2.08,.93,true);
    box(g,x,6.23,.172,.35,.22,.27,stone);
  }

  const west=elevation(g,-7.11,-2.1,-Math.PI/2);
  for(const y of [2.18,5.25]) strip(kit,west,0,y,3.37,4,0);
  box(west,0,4.21,.066,4.4,.17,.23,stone);
  box(west,0,6.39,.066,4.4,.15,.32,stone);

  // Two-storey stack hall beneath a long, ribbed glass roof.
  brickBox(g,-.18,3.17,-5.67,14.66,6.30,2.52,true);
  block(g,-1.04,-5.67,6.48,1.335);
  box(g,-.15,.16,-5.71,14.93,.333,2.80,sill);
  const westStacks=elevation(g,-7.52,-5.65,-Math.PI/2);
  for(const y of [1.84,4.79]) strip(kit,westStacks,0,y,1.89,3,y>3?3:5);
  const back=elevation(g,0,-6.94,Math.PI);
  for(const x of [-4.74,0,4.74]) for(let level=0;level<2;level++) {
    strip(kit,back,x,1.84+level*2.95,3.98,6,level?4:0);
    for(const d of [-1.52,1.52]) box(back,x+d,1.84+level*2.95,.242,.096,1.66,.24,buff);
  }
  for(const y of [.27,3.34,6.24]) box(back,0,y,.12,14.84,.22,.31,stone);
  for(const x of [-7.14,-2.37,2.37,7.14]) brickBox(back,x,3.28,.119,.26,5.86,.38,true);
  box(g,-.14,6.42,-5.60,14.99,.18,3.13,zinc);
  const width=13.92, depth=2.20, apex=7.03;
  for(const side of [-1,1]) {
    const pitch=side*Math.atan2(apex-roof,depth*.50);
    const sheet=box(g,-.13,(apex+roof)*.50,-5.61+side*depth*.25,width,.115,Math.hypot(apex-roof,depth*.5),'#799b9c');
    sheet.material=coatedSurface('#799b9c','glass');
    sheet.rotation.x=pitch;
    for(let i=0;i<=12;i++) {
      const x=-.13+width*(i/12-.5);
      beam(g,[x,apex+.06,-5.61],[x,roof+.06,-5.61+side*depth*.50],.039,pine);
    }
  }
  for (const side of [-1,1]) {
    const end=elevation(g,-.13+side*width*.5,-5.61,side*Math.PI/2);
    const profile=new THREE.Shape();
    profile.moveTo(-1.1,roof);profile.lineTo(0,apex);profile.lineTo(1.1,roof);profile.closePath();
    kit.solid(end,new THREE.ExtrudeGeometry(profile,{depth:.028,bevelEnabled:false}),zinc,0,0,.006);
  }
  box(g,-.13,apex+.05,-5.61,width+.15,.116,.154,pine);
  readingBay(kit,g);
}
