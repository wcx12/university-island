import * as THREE from 'three';

const tyre=new THREE.TorusGeometry(.31,.043,8,24);
tyre.computeBoundingBox();
const wheelHeight=.33, contact=wheelHeight+tyre.boundingBox.min.y;
const ink='#294d50';

// The bike and its level parking slab share plot-local coordinates. Both
// tires and the feet of the center stand rest on the slab's upper face.
export function parkBicycle(kit,slab,x,z,angle,frameColor) {
  const {solid,beam,box,block}=kit, plot=slab.parent;
  if(!slab.geometry.boundingBox) slab.geometry.computeBoundingBox();
  const pavement=slab.position.y+slab.scale.y*slab.geometry.boundingBox.max.y;
  const bike=new THREE.Group();
  bike.position.set(x,pavement-contact,z);
  bike.rotation.y=angle;
  plot.add(bike);
  for(const px of [-.48,.48]) {
    solid(bike,tyre,ink,px,wheelHeight,0);
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/4, dx=.29*Math.cos(a),dy=.29*Math.sin(a);
      beam(bike,[px-dx,wheelHeight-dy,0],[px+dx,wheelHeight+dy,0],.011,'#aaa998');
    }
  }
  const rear=[-.48,wheelHeight,0], crank=[-.04,.32,0], seat=[-.21,.74,0], front=[.27,.66,0];
  for(const [a,b] of [[rear,crank],[crank,seat],[seat,rear],[seat,front],[crank,front],[front,[.48,wheelHeight,0]]]) {
    beam(bike,a,b,.043,frameColor);
  }
  beam(bike,front,[.22,.86,0],.031,ink);
  beam(bike,[.22,.86,-.12],[.22,.86,.12],.034,ink);
  box(bike,-.23,.81,0,.28,.074,.13,'#815e49');
  box(bike,-.48,.70,0,.50,.045,.16,'#75918a');
  beam(bike,[-.63,.68,0],rear,.025,'#799188');
  box(bike,-.04,.32,0,.065,.23,.066,'#8c9a8f').rotation.z=-.41;
  box(bike,-.076,.221,.069,.10,.041,.15,ink);
  for(const side of [-1,1]) {
    beam(bike,[-.13,.29,side*.032],[-.22,contact+.024,side*.115],.017,'#748579');
    box(bike,-.22,contact+.012,side*.115,.074,.024,.045,ink);
  }
  block(plot,x,z,.58,.195);
}
