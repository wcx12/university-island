import * as THREE from 'three';

const fabric = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
const jacket = 0x235d54, shirt = 0xf3e8d4, skin = 0xe7b59c;
const denim = 0x354554, canvas = 0xaa7945;

// At atlas scale the whole figure covers only a handful of pixels. Put all
// the visible colour blocks in one skin, driven by the same animated joints
// as the hands on the wheel, the shoes on the pedals and the walking figure.
function distantFigure({root,chest,head,arms,legs}, mode) {
  const vertices=[], colors=[], indices=[], bones=[], joints=[], weights=[];
  const sides=10, tint=new THREE.Color();
  function shape(joint,color,rows,edge) {
    let jointIndex=bones.indexOf(joint);
    if (jointIndex === -1) jointIndex=bones.push(joint)-1;
    const first=vertices.length/3;
    tint.setHex(color);
    for (let r=0;r<rows.length;r++) {
      const [y,cx,rx,rz]=rows[r];
      for (let j=0;j<sides;j++) {
        const a=2*Math.PI*j/sides;
        vertices.push(cx+rx*Math.cos(a),y+(r===0 && edge?edge(a):0),rz*Math.sin(a));
        colors.push(tint.r,tint.g,tint.b);
        joints.push(jointIndex,0,0,0); weights.push(1,0,0,0);
        if (r+1<rows.length) {
          const i=first+r*sides+j,k=first+r*sides+(j+1)%sides;
          indices.push(i,i+sides,k,k,i+sides,k+sides);
        }
      }
    }
    const last=first+(rows.length-1)*sides;
    for (let i=1;i<sides-1;i++) indices.push(first,first+i,first+i+1,last,last+i+1,last+i);
  }

  shape(root,denim,[[-.10,-.017,.10,.14],[.032,-.008,.131,.183]]);
  shape(chest,jacket,[[-.007,0,.14,.18],[.092,0,.15,.20],[.49,.009,.17,.257],[.58,0,.136,.22],[.62,0,.10,.11]]);
  shape(chest,shirt,[[.03,.134,.015,.033],[.38,.169,.019,.079],[.47,.172,.014,.086],[.58,.124,.013,.080],[.615,.072,.025,.06]]);
  if (mode!=='drive') shape(chest,canvas,[[.065,-.209,.087,.126],[.14,-.216,.137,.155],
    [.49,-.215,.113,.15],[.58,-.192,.085,.13]]);
  shape(chest,skin,[[.596,.001,.078,.074],[.727,.01,.084,.079]]);
  shape(head,skin,[[-.010,.067,.073,.077],[.071,.025,.135,.137],[.204,-.016,.184,.174],
    [.345,-.026,.171,.167],[.423,-.043,.098,.11]]);
  shape(head,0x322d31,[[.197,-.029,.171,.181],[.305,-.034,.199,.202],
    [.405,-.046,.180,.184],[.476,-.065,.088,.094]],
    a=>.095*Math.cos(a)-.018*Math.sin(3*a));
  for (const {shoulder,forearm,hand} of arms) {
    shape(shoulder,jacket,[[-.305,0,.073,.078],[-.10,0,.087,.090],[.013,0,.084,.09]]);
    shape(forearm,jacket,[[-.233,0,.054,.057],[-.153,0,.069,.075],[.027,0,.075,.079]]);
    shape(hand,skin,[[-.109,0,.028,.018],[-.055,0,.040,.025],[.012,0,.029,.021]]);
  }
  for (const {thigh,shin,shoe} of legs) {
    shape(thigh,denim,[[-.469,.002,.077,.076],[-.29,0,.100,.094],[.022,-.009,.114,.108]]);
    shape(shin,denim,[[-.449,0,.062,.067],[-.19,-.013,.090,.086],[.023,.004,.078,.077]]);
    shape(shoe,0xd8d5c8,[[-.088,.047,.151,.073],[-.050,.051,.163,.082],[.036,-.008,.103,.066]]);
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geom.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geom.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geom.setIndex(indices); geom.computeVertexNormals();
  const mesh=new THREE.SkinnedMesh(geom,fabric);
  mesh.name='Protagonist at map scale';
  // Positions are authored directly in joint space. Attached binding cancels
  // the model transform, leaving each source joint's live world transform.
  mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4());
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.55);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

export function createHeroDetail(rig,mode) {
  let full, small;
  // Height of the visible figure in world units, excluding the vehicle.
  const height={drive:.73, bike:1.85, walk:2.38}[mode];
  return (camera,viewportHeight)=>{
    const pixels=camera.isOrthographicCamera ? height*viewportHeight*camera.projectionMatrix.elements[5]*.5 : Infinity;
    // The gap prevents flickering between models as the observer pans/zooms.
    const distant=pixels<(small?.visible?32:24);
    if (distant===Boolean(small?.visible)) return;
    if (!small) {
      full=new THREE.Group();
      full.add(...rig.root.children.slice());
      small=distantFigure(rig,mode);
      rig.root.add(full,small);
    }
    full.visible=!distant;
    small.visible=distant;
  };
}
