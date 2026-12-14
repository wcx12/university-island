import * as THREE from 'three';

const fabric = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
const jacket=0x20243b, shirt=0xfff8ec, skin=0xefb391;
const trousers=0x38363e, sleeve=0xf3e3c9, leather=0x98532a;

// At atlas scale the whole figure covers only a handful of pixels. Put all
// the visible colour blocks in one skin, driven by the same animated joints
// as the hands on the wheel, the shoes on the pedals and the walking figure.
function distantFigure({root,chest,head,arms,legs},mode) {
  const vertices=[], colors=[], indices=[], bones=[], joints=[], weights=[];
  const sides=10, tint=new THREE.Color();
  function shape(joint,color,rows,edge) {
    let jointIndex=bones.indexOf(joint);
    if (jointIndex === -1) jointIndex=bones.push(joint)-1;
    const first=vertices.length/3;
    for (let r=0;r<rows.length;r++) {
      const [y,cx,rx,rz,cz=0]=rows[r];
      for (let j=0;j<sides;j++) {
        const a=2*Math.PI*j/sides;
        tint.setHex(typeof color==='function'?color(r,a):color);
        vertices.push(cx+rx*Math.cos(a),y+(r===0 && edge?edge(a):0),cz+rz*Math.sin(a));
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

  shape(root,trousers,[[-.073,-.017,.078,.11],[.055,-.008,.126,.17]]);
  shape(chest,jacket,[[.043,0,.145,.195],[.10,0,.153,.205],[.485,.009,.165,.252],[.57,0,.136,.200],[.62,0,.10,.11]]);
  shape(chest,shirt,[[.022,.122,.024,.132],[.078,.150,.013,.081],[.38,.177,.015,.079],[.47,.178,.015,.082],[.58,.124,.013,.080],[.615,.072,.025,.06]]);
  shape(chest,jacket,[[.585,-.013,.113,.124],[.655,-.014,.111,.133]]);
  shape(chest,0xffefcd,[[.364,.159,.024,.055,-.118],[.468,.157,.024,.052,-.115]]);
  if (mode!=='drive') {
    // The caramel satchel and shoulder strap stay legible when zoomed out.
    shape(chest,leather,[[-.01,-.163,.045,.106,.092],[.185,-.173,.049,.108,.092]]);
    for(const sign of [-1,1]) shape(chest,leather,[
      [.134,sign*.166,.025,.029,.126],[.42,sign*.175,.025,.025,-.039],
      [.58,sign*.116,.026,.025,-.153]]);
  }
  shape(chest,skin,[[.596,.001,.078,.074],[.727,.01,.084,.079]]);
  shape(head,skin,[[-.010,.067,.073,.077],[.071,.025,.135,.137],[.204,-.016,.184,.174],
    [.345,-.026,.171,.167],[.423,-.043,.098,.11]]);
  // The exposed forehead, lifted front and side part are large enough to
  // keep their silhouette and a broad value change at atlas scale.
  shape(head,(row,angle)=>row===0 ? 0x1b1924 :
    (Math.cos(angle+.75)>.40 && row>1 ? 0x353447 : 0x20202b),
    [[.202,-.029,.171,.181],[.322,-.031,.195,.197],[.412,-.036,.171,.176,.006],
      [.469,-.048,.094,.095,-.015],[.481,-.050,.041,.042,-.019]],
    a=>.108*Math.cos(a)-.013*Math.sin(3*a)+.010*Math.cos(2*a+.6));
  for (const {shoulder,forearm,hand} of arms) {
    shape(shoulder,sleeve,[[-.314,0,.079,.071],[-.10,0,.094,.085],[.035,0,.086,.084]]);
    shape(forearm,row=>row===0 ? jacket:sleeve,[[-.257,0,.055,.05],[-.153,0,.074,.069],[.020,0,.079,.071]]);
    shape(hand,skin,[[-.109,0,.028,.018],[-.055,0,.040,.025],[.012,0,.029,.021]]);
  }
  for (const {thigh,shin,shoe} of legs) {
    shape(thigh,trousers,[[-.469,.002,.077,.076],[-.29,0,.100,.094],[.022,-.009,.114,.108]]);
    shape(shin,trousers,[[-.449,0,.070,.069],[-.19,-.013,.090,.084],[.023,.004,.082,.078]]);
    shape(shoe,row=>row<2?0xcc9c65:0xf8eed8,[[-.088,.047,.151,.068],
      [-.069,.050,.162,.076],[-.054,.051,.163,.076],[.036,-.008,.103,.062]]);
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
