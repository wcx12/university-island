import { MeshStandardMaterial } from 'three';
import {stoneTrim} from './cut-stone.js';

const pine='#214844', bronze='#b9945b', stone='#d4c5ae', pale='#e8ddc8', joint='#776e60';

// Use the same local axes as the road. A gatehouse is not a roadside bollard:
// the enclosing box is just the broad phase, the actual corners are rotated.
function foundation(kit,entry,occupy,u,v,w,d) {
  const c=Math.cos(entry.rotation.y),s=Math.sin(entry.rotation.y);
  const x=entry.position.x+u*c+v*s,z=entry.position.z-u*s+v*c;
  kit.obstacles.push({x,z,halfX:(Math.abs(c)*w+Math.abs(s)*d)/2,halfZ:(Math.abs(s)*w+Math.abs(c)*d)/2,
    blocksCircle(px,pz,radius) {
      const dx=px-x,dz=pz-z;
      const a=Math.max(0,Math.abs(dx*c-dz*s)-w/2),b=Math.max(0,Math.abs(dx*s+dz*c)-d/2);
      return a*a+b*b<radius*radius;
    }});
  occupy(x,z,Math.max(w,d)+.45);
}

function lodge(kit,entry,occupy,finishes,inscription) {
  const {box,group,cylinder}=kit;
  const hut=group(entry);
  hut.position.set(7.92,0,0);
  foundation(kit,entry,occupy,7.92,0,2.38,2.20);
  box(hut,0,.17,0,2.38,.34,2.20,stone);
  finishes.bricks(hut,0,.74,0,2.26,.81,2.08);
  box(hut,0,1.16,0,2.38,.14,2.19,pale);
  box(hut,0,2.92,0,2.38,.29,2.20,pine);
  for(const [y,w,h,d,tint] of [[3.10,2.79,.10,2.65,bronze],[3.22,2.94,.15,2.82,stone],[3.35,2.98,.12,2.85,pine]]) {
    box(hut,0,y,0,w,h,d,tint);
  }
  inscription(hut,'门 卫 室','',1.16,.25,0,2.915,1.107,pine,'#ffe4b8');
  // Three glazed sides, a return wall with a noticeboard, desk and monitor.
  box(hut,0,1.99,-1,2.21,1.66,.11,'#c9b795');
  box(hut,.19,2.09,-.92,1.39,.88,.08,pine);
  for(let j=0;j<3;j++) box(hut,-.23+j*.43,2.1,-.864,.33,.49,.04,j===0?'#c88354':pale);
  const pane=new MeshStandardMaterial({color:'#7aa5af',opacity:.31,roughness:.34,metalness:.08,
    transparent:true,depthWrite:false});
  for(const dir of [0,1,-1]) {
    const face=group(hut);face.rotation.y=dir*Math.PI/2;
    const hw=dir?1.00:1.09, front=dir?1.09:1.00;
    box(face,0,1.99,front,hw*2,1.56,.021,pane).castShadow=false;
    for (const i of [-1,0,1]) box(face,hw*i,1.99,front, i?.086:.047,1.57,.086,pine);
    box(face,0,2.45,front,hw*2,.056,.068,pine);
    box(face,0,1.24,front,hw*2+.09,.041,.089,bronze);
  }
  box(hut,0,1.245,.47,1.98,.064,.54,'#9f7856');
  box(hut,.28,1.63,.57,.69,.44,.09,'#304046');
  box(hut,.28,1.39,.57,.12,.26,.07,'#304046');
  box(hut,.28,1.29,.57,.32,.042,.22,'#304046');
  box(hut,.28,1.62,.619,.21,.09,.012,'#636d6a');
  cylinder(hut,-.42,1.43,.60,.081,.081,.30,'#bfd9cd');
  cylinder(hut,-.42,1.593,.60,.087,.087,.043,pine);
  box(hut,-.11,1.61,-.35,.54,.77,.14,'#65443b');
  box(hut,0,2.73,0,1.15,.074,.36,'#ffdda0');
}

export function dressSchoolGate(kit,entry,occupy,finishes,inscription) {
  kit={...kit,box:stoneTrim(kit.box,[stone,pale,'#91816e'])};
  const {box,group,beam,cylinder}=kit;
  entry.name='Campus gateway · twin pedestrian bays';
  for(const s of [-1,1]) {
    // Stone thresholds join the gatehouse, the piers and the two sidewalks.
    const end=s<0?9.23:9.45;
    kit.groundBox(entry,s*(3.74+end)*.5,.045,0,end-3.74,.078,3.31,stone);
    for(const z of [-1.43,1.43])
      box(entry,s*(3.74+end)*.5,.09,z,end-3.74,.01,.089,'#ae9876').castShadow=false;
    const x=s*6;
    foundation(kit,entry,occupy,x,0,1.79,2.11);
    box(entry,x,.235,0,1.79,.47,2.11,'#91816e');
    box(entry,x,.55,0,1.69,.17,2.03,pale);
    finishes.bricks(entry,x,3.23,0,1.48,5.28,1.82);
    // Wrap the masonry corners with projecting stone quoins.
    for(const u of [-.725,.725]) for(const z of [-.89,.89])
      box(entry,x+u,3.19,z,.139,5.20,.14,stone);
    for (const y of [.78,3.88,4.06,5.49,5.78]) box(entry,x,y,0,1.64,.099,2.01,stone);
    box(entry,x,5.945,0,1.98,.29,2.26,pale);
    box(entry,x,6.13,0,2.06,.13,2.34,pine);
  }
  // A shaded soffit spans the full carriageway and both footpaths. The
  // overhead signs never reduce pedestrian headroom or intrude on traffic.
  box(entry,0,5.03,0,12,1.65,1.77,pine);
  box(entry,0,4.17,0,11.17,.16,2.06,stone);
  box(entry,0,5.90,0,14.96,.19,2.63,bronze);
  box(entry,0,6.09,0,15.25,.22,2.83,pine);
  box(entry,0,6.27,0,15.43,.15,2.94,'#385e57');
  box(entry,0,6.39,0,14.96,.10,2.59,'#57776b');
  for(let i=-12;i<=12;i++) box(entry,i*.416,4.06,0,.107,.10,2.05,'#987753');
  for(const side of [-1,1]) {
    const face=group(entry); face.rotation.y=side===1?0:Math.PI;
    box(face,0,5.03,.91,8.27,1.60,.10,bronze);
    box(face,0,5.03,.972,8.14,1.49,.061,pine);
    inscription(face,'北 京 理 工 大 学','BEIJING INSTITUTE OF TECHNOLOGY',7.95,1.47,0,5.04,1.008,pine,'#f9e7bd');
    // Recessed flutes on the end panels, brass-capped pier lights and an
    // open, signed pedestrian lane at each side of the road.
    for(const s of [-1,1]) {
      for(let j=0;j<6;j++) box(face,s*(4.25+j*.163),5.04,.91,.079,1.43,.086,'#517269');
      const x=s*6;
      box(face,x,2.38,.93,.46,2.74,.101,joint);
      box(face,x,2.48,1.00,.35,2.19,.078,pine);
      box(face,x,2.52,1.07,.21,1.84,.095,'#ffda92');
      for(const y of [1.56,1.84,3.21,3.48]) box(face,x,y,1.08,.32,.074,.13,bronze);
      const px=s*3.93;
      for(const edge of [-.43,.43]) box(face,px+edge,3.93,.74,.049,.38,.055,pine);
      box(face,px,3.63,.74,1.26,.46,.13,bronze);
      box(face,px,3.63,.815,1.22,.42,.04,pine);
      const mark=group(face);mark.position.set(px-.295,3.63,.843);
      cylinder(mark,0,.113,0,.038,.038,.02,pale,10).rotation.x=Math.PI/2;
      for (const [a,b] of [[[0,.061,0],[0,-.023,0]],[[0,.047,0],[-.082,-.03,0]],
        [[0,.048,0],[.077,-.01,0]],[[0,-.02,0],[-.058,-.139,0]],[[0,-.02,0],[.078,-.128,0]]])
        beam(mark,a,b,.021,pale);
      inscription(face,'步行','',.57,.285,px+.16,3.629,.843,pine,'#f7e6bf');
    }
  }
  lodge(kit,entry,occupy,finishes,inscription);
  // A short return wall carries the iron grille. Its width keeps the
  // existing print kiosk and the angled path to the crossing accessible.
  foundation(kit,entry,occupy,-7.85,0,2.18,1.07);
  finishes.bricks(entry,-7.85,.48,0,2.18,.96,1.07);
  box(entry,-7.85,1.005,0,2.27,.11,1.17,stone);
  for(let i=0;i<11;i++) box(entry,-6.89-i*.19,1.87,0,.054,1.61,.074,pine);
  for(const y of [1.25,2.47,2.69]) box(entry,-7.85,y,0,2.13,.048,.10,pine);
  box(entry,-8.85,1.39,0,.34,2.84,.58,stone);
  box(entry,-8.85,2.86,0,.44,.16,.69,pine);
}
