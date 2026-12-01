import {hillsideHome, insideHome} from './hillside-layout.js';
import {mainEnvelopeWalls,upperEnvelopeWalls,mainEnvelopePiers,planPoint} from './hillside-envelope.js';
import {socialSolids} from './hillside-social.js';
import {upperSolids} from './hillside-private.js';
import {lowerSolids} from './hillside-entertainment.js';
import {addHillsideTerraceObstacles} from './hillside-terrace.js';
import {addArrivalSolids} from './hillside-arrival.js';

function leafTest(x,z,radius,cos,sin) {
  const along=x*cos-z*sin, perpendicular=x*sin+z*cos;
  return Math.hypot(Math.max(-along,along-hillsideHome.leafWidth,0),Math.max(Math.abs(perpendicular)-.09,0))<radius;
}

export function addHillsideObstacles(kit,plot) {
  const {x:ox,z:oz}=plot.position;
  function rect(level,x1,x2,z1,z2) {
    const shape=kit.block(plot,(x1+x2)/2,(z1+z2)/2,(x2-x1)/2,(z2-z1)/2);
    shape.homeStorey=level; shape.enabled=level==='main';
    return shape;
  }
  function wall(level,a,b,thickness=.12) {
    const [x1,z1]=a, [x2,z2]=b;
    const dx=x2-x1,dz=z2-z1;
    const shape=rect(level,Math.min(x1,x2)-thickness,Math.max(x1,x2)+thickness,Math.min(z1,z2)-thickness,Math.max(z1,z2)+thickness);
    if(dx && dz) {
      const distance2=dx*dx+dz*dz;
      shape.blocksCircle=(x,z,r)=>{
        const ax=x-ox-x1,az=z-oz-z1;
        const t=Math.max(0,Math.min(1,(ax*dx+az*dz)/distance2));
        return Math.hypot(ax-t*dx,az-t*dz)<thickness+r;
      };
    }
  }
  for(const edge of mainEnvelopeWalls) wall('main',edge.a,edge.b);
  addArrivalSolids(rect);
  for(const edge of upperEnvelopeWalls) wall('upper',edge.a,edge.b);
  for(const [x,z] of mainEnvelopePiers) rect('main',x-.15,x+.15,z-.15,z+.15);
  for(const level of ['main','upper']) {
    const {x,z}=hillsideHome.lift;
    rect(level,x-1.04,x+1.04,z-1.38,z-1.26);
    for(const side of [-.99,.99]) rect(level,x+side-.057,x+side+.057,z-1.36,z-.26);
  }
  const [treeX,treeZ]=planPoint(424.4,228.5);
  const tree=rect('main',treeX-.36,treeX+.36,treeZ-.36,treeZ+.36);
  tree.blocksCircle=(x,z,r)=>Math.hypot(x-ox-treeX,z-oz-treeZ)<r+.36;
  for(const box of socialSolids) rect('main',...box);
  for(const box of upperSolids) rect('upper',...box);
  for(const box of lowerSolids) rect('lower',...box);
  for(const obstacle of addHillsideTerraceObstacles(kit,plot)) obstacle.homeStorey='main';

  // The cantilevered upper floor includes uncovered balconies. A low glass
  // balustrade follows the edge of the slab and prevents leaving it in mid-air.
  const balcony=[[180,135],[500,135],[537,181],[628,181],[666,265],[557,265],
    [557,410],[448,410],[448,279],[408,279],[408,314],[180,314]].map(p=>planPoint(...p));
  for(let i=0;i<balcony.length;i++) wall('upper',balcony[i],balcony[(i+1)%balcony.length],.048);
  const office=[
    [-4.51,-3.49,-3.12,-.48],[-5.75,-4.61,-3.63,-3.17],
    [-6.20,-5.82,-3.66,.89],[-3.33,-2.75,-2.93,-2.27],[-3.33,-2.75,-1.68,-1.02],
  ];
  for(const box of office) rect('main',...box);
  const chair=rect('main',-5.66,-4.74,-2.19,-1.40);
  chair.name='Home · study chair';
  const {hinge,hingeZ,leafWidth,openAngle}=hillsideHome;
  const door=rect('main',hinge-leafWidth-.15,hinge+leafWidth+.15,hingeZ-leafWidth-.15,hingeZ+.15);
  door.name='Home · doorway';
  let cos=1,sin=0;
  door.setAngle=angle=>{cos=Math.cos(angle);sin=Math.sin(angle);};
  door.blocksCircle=(x,z,r)=>leafTest(x-ox-hinge,z-oz-hingeZ,r,cos,sin);
  door.inSwing=(x,z,r,from=0,to=openAngle)=>{
    const dx=x-ox-hinge,dz=z-oz-hingeZ;
    if(leafTest(dx,dz,r,Math.cos(from),Math.sin(from)) || leafTest(dx,dz,r,Math.cos(to),Math.sin(to))) return true;
    const angle=Math.atan2(-dz,dx);
    return angle>=Math.min(from,to) && angle<=Math.max(from,to) && Math.hypot(dx,dz)<leafWidth+r+.09;
  };
  // The motor court remains accessible. The indoor floor admits pedestrians.
  const pedestrian=rect('main',-23,27,-34,1.4);
  pedestrian.openToPedestrians=true;
  pedestrian.blocksCircle=(x,z)=>insideHome(x-ox,z-oz);
}
