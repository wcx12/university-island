import {BufferGeometry, Float32BufferAttribute, MeshStandardMaterial} from 'three';

// Heel, instep, ball and toe sections, measured from the ankle joint.
const footProfile=[
  [-.101,-.038,.001,.001],[-.092,-.036,.050,.044],[-.057,-.01,.083,.055],
  [-.013,.004,.088,.059],[.034,-.020,.067,.061],[.086,-.038,.044,.068],
  [.141,-.044,.035,.063],[.172,-.044,.022,.043],[.184,-.044,.001,.001],
];
let knit,foot;
function sockGeometry() {
  const pos=[],indices=[],sides=16;
  for(const [x,y,ry,rz] of footProfile) for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides;
    pos.push(x,y+ry*Math.cos(a),rz*Math.sin(a));
  }
  for(let r=0;r<footProfile.length-1;r++) for(let i=0;i<sides;i++){
    const a=r*sides+i,b=r*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

export function createBedRest(rig,scale) {
  const shoes=rig.legs.map(({shoe})=>({mesh:shoe,geometry:shoe.geometry,material:shoe.material}));
  let inSocks=false;
  function undo() {
    if(!inSocks) return;
    for(const {mesh,geometry,material} of shoes) {
      mesh.geometry=geometry;mesh.material=material;
    }
    inSocks=false;
  }
  function pose(height,breath) {
    if(!inSocks) {
      foot??=sockGeometry();
      knit??=new MeshStandardMaterial({color:'#c6c1af',roughness:.98});
      for(const {mesh} of shoes) {mesh.geometry=foot;mesh.material=knit;}
      inSocks=true;
    }
    rig.root.position.set(0,height/scale+.146,0);
    rig.chest.position.set(0,.0025*breath,0);
    rig.chest.rotation.set(.010,.005,1.43+.003*breath);
    rig.head.rotation.set(.017,.08,-.21);
    for(let i=0;i<2;i++){
      const side=i ? 1 : -1;
      const thighPitch=i ? 2.03 : 1.99, shinPitch=i ? 1.055 : 1.115;
      const {thigh,shin,shoe}=rig.legs[i];
      thigh.rotation.set(-side*.06,-side*.22,thighPitch);
      shin.rotation.set(0,0,shinPitch-thighPitch);
      shoe.rotation.set(side*.08,-side*.08,1.09-shinPitch);
      const {shoulder,forearm,hand}=rig.arms[i];
      shoulder.rotation.set(-side*(i ? .24 : .17),side*.04,-.17);
      forearm.rotation.set(i ? .88 : -.11,-side*.09,i ? .70 : .17);
      hand.rotation.set(i ? .12 : -.04,-side*.12,-.09);
    }
  }
  return {pose,undo};
}
