import {inkSurface} from './ink.js';
import * as THREE from 'three';
import { createHeroHand } from './hero-hand.js';
import { createHeroWatch } from './hero-watch.js';
import { createHeroShoe } from './hero-shoes.js';

// Each part is sewn around its local bone. +X is the front; angle PI / 2 is
// the outside of either limb, so the same pattern can be cut for both sides.
const tau = 2 * Math.PI;
const materials = new Map();
const garments = new Map();
const fabric = inkSurface(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94}),true);
const armLengths = [.334,.293], legLengths = [.469,.465];
export const heroLegReach = legLengths[0] + legLengths[1];
export const HERO_HIP_SEAT_DEPTH = .073;

function addMesh(group, geometry, color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness: .88}));
  const mesh = new THREE.Mesh(geometry, materials.get(color));
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}

function indexedSurface(vertices, indices, side) {
  if (side < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Profile rows hold height, depth and breadth radii, then offsets forward and
// outward. Local pressure ridges give elbows and knees folds in the cloth.
function cloth(group, side, color, profile, folds = [], spacing = .027, join, finish) {
  const section=x=>finish?.square ? Math.sign(x)*Math.abs(x)**finish.square : x;
  const point = (y, angle, lift = 0, tint) => {
    let i = 0;
    while (i < profile.length - 2 && y < profile[i + 1][0]) i++;
    const [a, b] = [profile[i], profile[i + 1]];
    const t = THREE.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
    const value = n => THREE.MathUtils.lerp(a[n] || 0, b[n] || 0, t);
    let relief = 0;
    for (const [height, center, width, thickness, depth, bias] of folds) {
      const offset = angle - center;
      const influence = Math.exp((Math.cos(offset) - 1) / width);
      const v = (y - height - bias * Math.sin(offset)) / thickness;
      relief += influence * depth * (Math.exp(-v * v) - .48 * Math.exp(-((v + 1.05) ** 2)));
    }
    if (join !== undefined) relief *= THREE.MathUtils.smoothstep(Math.abs(y-join),0,.034);
    // Paint the troughs of the sewn-in folds into the mesh as well as
    // moulding their ridges. This keeps them visible under soft skylight.
    if(tint) tint.multiplyScalar(1+THREE.MathUtils.clamp(relief*14,-.17,.09));
    if (finish?.ribs) relief += .00065 * Math.cos(angle * finish.ribs);
    if (finish?.relief) relief += finish.relief(y,angle);
    relief += lift;
    return new THREE.Vector3(value(3) + (value(1) + relief) * section(Math.cos(angle)), y,
      side * (value(4) + (value(2) + relief) * section(Math.sin(angle))));
  };
  const heights = [profile[0][0]];
  for (let i = 1; i < profile.length; i++) {
    const top = profile[i - 1][0], bottom = profile[i][0];
    const steps = Math.ceil((top - bottom) / spacing);
    for (let j = 1; j <= steps; j++) heights.push(THREE.MathUtils.lerp(top, bottom, j / steps));
  }
  const vertices = [], indices = [], colors = [];
  const segments = finish?.ribs ? finish.ribs * 4 : 28;
  const dye = new THREE.Color(color), worn = new THREE.Color(finish?.color), mixed = new THREE.Color();
  for (const y of heights) {
    for (let c = 0; c < segments; c++) {
      const angle = c * tau / segments;
      if (finish) {
        mixed.copy(dye);
        if (finish.amount) mixed.lerp(worn,finish.amount(y,angle));
        finish.tint?.(mixed,y,angle);
      }
      vertices.push(...point(y, angle,0,finish && mixed).toArray());
      if (finish) colors.push(mixed.r, mixed.g, mixed.b);
    }
  }
  for (let row = 0; row < heights.length - 1; row++) {
    for (let c = 0; c < segments; c++) {
      const a = row * segments + c, b = row * segments + (c + 1) % segments;
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }
  }
  const last = (heights.length - 1) * segments;
  for (let c = 1; c < segments - 1; c++) {
    if (profile[0][0] !== join) indices.push(0,c+1,c);
    if (profile.at(-1)[0] !== join) indices.push(last,last+c,last+c+1);
  }
  const geometry = indexedSurface(vertices, indices, side);
  if (finish) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  addMesh(group, geometry, color);
  return point;
}

function thread(group, color, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points);
  addMesh(group, new THREE.TubeGeometry(curve, Math.max(5, 2 * points.length), radius, 4, false), color);
}

// Paths and panels adhere to the same folded surface as the garment, including
// where the pocket opening crosses the curved silhouette of the upper thigh.
function stitch(group, surface, color, path, radius = .0018, lift = .002) {
  const points=[];
  for(let i=0;i<path.length;i++) {
    const [y,angle]=path[i];
    if(i) {
      const [prevY,prevAngle]=path[i-1];
      const count=Math.ceil(Math.abs(y-prevY)/.019);
      for(let j=1;j<count;j++) points.push(surface(THREE.MathUtils.lerp(prevY,y,j/count),
        THREE.MathUtils.lerp(prevAngle,angle,j/count),lift));
    }
    points.push(surface(y,angle,lift));
  }
  thread(group, color, points, radius);
}

// A curved sleeve cap bridges the shoulder seam. The leather gathers
// around the crook of the elbow, then tucks into a striped knitted cuff.
const leather='#f3e3c9', topstitch='#cdb18a', midnight='#20243b';
const cream=new THREE.Color('#ffefcd'), gold=new THREE.Color('#dca54d');
const suiting='#38363e', pressedEdge='#665f61';
const sleeveFinish = {
  square:.91,color:'#b49476',
  amount:(y,a)=>.46*Math.max(0,-Math.sin(a))**2+.12*Math.max(0,-Math.cos(a)),
};
function makeUpperSleeve(side) {
  const group=new THREE.Group();
  const surface=cloth(group,side,leather,[
    [.068,.031,.037,-.006,-.041],[.056,.063,.062,-.006,-.026],
    [.030,.086,.079,-.004,-.012],[.003,.097,.083,-.002,.001],
    [-.044,.103,.085,-.001,.004],[-.095,.095,.081,.001,.007],
    [-.148,.089,.078,.003,.009],[-.208,.087,.075,.005,.006],
    [-.246,.085,.073,.003,.005],[-.269,.079,.072,.001,.004],
    [-.285,.080,.073,.001,.003],
  ],[
    [-.063,.72,.39,.041,.005,-.077],
    [-.145,1.95,.48,.030,.006,-.049],
    [-.154,.41,.31,.023,.009,.065],
    [-.175,2.82,.56,.015,.006,-.056],
    [-.204,1.40,.53,.016,.011,-.041],
    [-.224,.30,.44,.014,.010,.041],
    [-.233,2.86,.52,.021,.010,.050],
    [-.255,1.18,.57,.013,.010,.037],
    [-.270,-.08,.45,.012,.009,-.033],
  ],.010,-.285,sleeveFinish);
  // Front and back arc around a set-in armhole underneath the shoulder.
  stitch(group,surface,topstitch,[
    [-.069,-.39],[-.018,-.29],[.017,.08],[.036,.43],[.043,.91],
    [.044,1.44],[.042,1.9],[.035,2.48],[.017,2.9],[-.025,3.45],[-.067,3.61],
  ],.0014,.001);
  stitch(group,surface,topstitch,[
    [.020,2.84],[-.057,2.49],[-.136,2.57],[-.206,2.78],[-.264,2.76],[-.285,2.74],
  ],.00135,.0014);
  return group;
}

function makeLowerSleeve(side) {
  const group=new THREE.Group();
  const surface=cloth(group,side,leather,[
    [0,.080,.073,.001,.003],[-.025,.083,.076,.003,.004],
    [-.065,.080,.073,.006,.005],[-.088,.076,.068,.005,.004],
    [-.102,.069,.062,.002,.001],[-.113,.067,.062,.002],
    [-.119,.062,.055,.001],[-.124,.048,.045],
  ],[
    [-.022,.62,.48,.011,.012,.026],
    [-.033,2.22,.53,.015,.010,.030],
    [-.059,.40,.55,.013,.011,-.034],
    [-.081,2.44,.57,.011,.010,.022],
    [-.092,1.07,.52,.011,.012,.022],
    [-.107,-.65,.58,.008,.010,-.025],
  ],.007,0,{
    ...sleeveFinish,
    relief:(y,a)=>.0041*Math.sin(9*a+24*y)*Math.exp(-((y+.109)**2)/.00034),
  });
  stitch(group,surface,topstitch,[[0,2.74],[-.051,2.67],[-.087,2.54],[-.121,2.40]],.0014,.0014);

  const widths=[-.120,-.122,-.129,-.1297,-.134,-.1347,-.140,-.1407,-.145,-.1457,
    -.151,-.154,-.156,-.157];
  const cuff=widths.map(y=>{
    const t=THREE.MathUtils.smoothstep(-y,.119,.155);
    return [y,.056-.008*t,.052-.009*t,.001*(1-t)];
  });
  cuff[0][1]-=.003;
  cuff.at(-2)[1]-=.002; cuff.at(-2)[2]-=.002;
  cuff.at(-1)[1]=.034; cuff.at(-1)[2]=.032;
  cloth(group,side,midnight,cuff,[],.012,undefined,{
    ribs:26,
    tint:(color,y,a)=>{
      if(y<-.129 && y>-.1347)color.copy(cream);
      if(y<-.140 && y>-.1457)color.copy(gold);
      color.multiplyScalar(.875+.125*Math.cos(a*26));
    },
  });
  // This section remains visible between the pushed-back cuff and palm.
  // The radial and ulnar sides taper independently under the watch band.
  cloth(group,side,'#f2bd98',[
    [-.146,.044,.038],[-.157,.043,.037],[-.172,.037,.032,.0006],
    [-.188,.034,.029],[-.201,.033,.027],[-.210,.031,.025],
    [-.217,.029,.024],[-.222,.027,.022],[-.228,.017,.015],[-.232,.007,.008],
  ],[],.009,undefined,{
    color:'#bf7959',
    amount:(y,a)=>.37*Math.exp(-((y+.156)**2)/.00017)+.18*Math.max(0,-Math.sin(a)),
    relief:(y,a)=>.0012*Math.exp((Math.cos(a-1.93)-1)/.07-((y+.212)**2)/.000045),
  });
  return group;
}

// A shallow pressed ridge runs down each front and back of the wool trousers.
// All cuts share the same angular section through the knee, even while flexed.
function crease(y,angle) {
  const front=Math.exp((Math.cos(angle)-1)/.027);
  const back=Math.exp((Math.cos(angle-Math.PI)-1)/.037);
  const frontDepth=.009*THREE.MathUtils.smoothstep(-y,.045,.25);
  return frontDepth*front+.006*back;
}

function trouserCloth(group,side,rows,folds,origin,join) {
  return cloth(group,side,suiting,rows,folds,.012,join,{
    square:.855,color:pressedEdge,
    relief:(y,a)=>crease(y+origin,a)+.003*Math.sin(5*a+y*6)*
      THREE.MathUtils.smoothstep(Math.abs(y-join),0,.112),
    // Pressed twill changes value across the crease. Keep it directional
    // so the long pleat reads on both the lit and shadowed trouser fronts.
    amount:(y,a)=>{
      const edge=.23*Math.exp((Math.cos(a)-1)/.039);
      const plane=.28*Math.max(0,Math.sin(2*a+.05))**1.6;
      const grain=.027*(1+Math.cos(16*a+y*5));
      const fold=.16*Math.exp((Math.cos(a-.44)-1)/.035)*Math.exp(-((y+origin+.19)**2)/.024);
      return (fold+edge+plane+grain)*THREE.MathUtils.smoothstep(-(y+origin),.025,.17);
    },
  });
}

// Waist and thighs move independently, but the fabric above the fork has one
// broad surface. Share its shading frame there, fading into each leg's folds.
function smoothTrouserRise(mesh, side) {
  const pos=mesh.geometry.attributes.position, normal=mesh.geometry.attributes.normal;
  const clothNormal=new THREE.Vector3(), hipNormal=new THREE.Vector3();
  for (let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)+side*.126;
    const blend=THREE.MathUtils.smoothstep(y,-.164,-.074);
    if (!blend) continue;
    clothNormal.fromBufferAttribute(normal,i);
    hipNormal.set((x+.012)/.015,.22,z/.054).normalize();
    clothNormal.lerp(hipNormal,blend).normalize();
    normal.setXYZ(i,clothNormal.x,clothNormal.y,clothNormal.z);
  }
}

function makeThigh(side) {
  const group=new THREE.Group();
  const surface=trouserCloth(group,side,[
    [.065,.061,.064,-.012,-.013],[.043,.097,.098,-.012,-.010],
    [.017,.108,.111,-.010,-.009],[-.041,.120,.112,-.009,-.006],
    [-.118,.122,.111,-.006,-.001],[-.208,.113,.104,-.001],
    [-.297,.106,.096,.002],[-.354,.100,.092,.005],
    [-.402,.094,.089,.004],[-.440,.093,.087,.004],
  ],[
    [-.061,.95,.52,.028,.005,.022],
    [-.103,.28,.34,.019,.012,.038],
    [-.124,1.88,.47,.021,.006,.015],
    [-.145,.79,.45,.017,.007,-.045],
    [-.216,2.58,.35,.030,.006,.082],
    [-.302,2.94,.46,.024,.005,-.084],
    [-.362,2.88,.54,.024,.009,.042],
    [-.390,.73,.47,.019,.006,-.054],
    [-.404,2.27,.60,.020,.009,-.032],
  ],0,-.44);
  smoothTrouserRise(group.children[0],side);
  const slash=[[.024,.76],[-.009,.87],[-.044,1.02],[-.087,1.19],[-.122,1.39]];
  stitch(group,surface,'#22212a',slash,.0036,.0014);
  // A stitched-down pleat opens above the knee.
  stitch(group,surface,'#2f2c33',[[.033,.40],[-.006,.41],[-.035,.44],[-.076,.46],[-.092,.47]],.0018,.0014);
  stitch(group,surface,'#555252',slash.map(([y,a])=>[y+.001,a+.028]),.0010,.0020);
  const welt=[[-.024,2.26],[-.018,2.54],[-.017,2.82],[-.020,3.11],[-.026,3.34]];
  stitch(group,surface,'#333437',welt,.0034,.0015);
  stitch(group,surface,'#555252',welt.map(([y,a])=>[y-.004,a]),.0015,.0018);
  stitch(group,surface,'#37383a',[[.018,1.55],[-.081,1.57],[-.21,1.58],[-.336,1.57],[-.44,1.55]],.0017,.0012);
  return group;
}

function makeShin(side) {
  const group=new THREE.Group();
  const surface=trouserCloth(group,side,[
    [0,.093,.087,.004],[-.048,.096,.088,.001],
    [-.126,.102,.089,-.007],[-.196,.101,.088,-.011],
    [-.259,.098,.086,-.010],[-.318,.094,.087,-.005],
    [-.365,.097,.089,.001],[-.388,.093,.086,.003],
    [-.406,.090,.084,.004],[-.424,.087,.081,.004],
  ],[
    [-.033,2.60,.43,.016,.008,.036],
    [-.068,3.22,.48,.015,.008,-.032],
    [-.163,.11,.36,.039,.004,.096],
    [-.272,2.01,.52,.023,.007,.077],
    [-.304,.72,.46,.027,.007,-.077],
    [-.333,.61,.40,.016,.011,-.061],
    [-.346,2.64,.38,.017,.011,-.040],
    [-.363,.42,.45,.016,.012,.026],
    [-.383,2.35,.35,.016,.009,.029],
    [-.390,.41,.32,.012,.006,.015],
  ],-.44,0);
  stitch(group,surface,'#37383a',[[0,1.55],[-.099,1.56],[-.204,1.57],[-.322,1.56],[-.416,1.53]],.0017,.0012);
  // A blind stitched hem falls over the back of the shoe. Only the inside
  // facing and a little charcoal sock appear when the ankle flexes.
  cloth(group,side,'#312f36',[
    [-.418,.086,.081,.004],[-.423,.089,.082,.004],[-.427,.089,.082,.004],
    [-.430,.086,.079,.004],[-.4305,.077,.067,.002],
  ]);
  cloth(group,side,'#252743',[
    [-.406,.054,.050,-.004],[-.427,.052,.050,-.008],
    [-.443,.049,.047,-.010],[-.460,.043,.042,-.015],
  ]);
  return group;
}


function sewLimb(upper, lower, patternLengths, lengths, bendZone) {
  const vertices = [], normals = [], tints = [], indices = [], joints = [], weights = [];
  const edges = new Map();
  const length = lengths[0], normal = new THREE.Vector3();
  for (const [index,part] of [upper,lower].entries()) {
    const offset = index===0 ? 0 : -length;
    const stretch = lengths[index]/patternLengths[index];
    for (const piece of part.children) {
      const geo = piece.geometry, positions = geo.attributes.position, directions = geo.attributes.normal;
      const colors = geo.attributes.color;
      const first = vertices.length / 3, dye = piece.material.color;
      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i)*stretch + offset;
        const blend = THREE.MathUtils.smoothstep(-y,length-bendZone,length+bendZone);
        vertices.push(positions.getX(i),y,positions.getZ(i));
        normal.set(directions.getX(i),directions.getY(i)/stretch,directions.getZ(i)).normalize();
        normals.push(normal.x,normal.y,normal.z);
        if (piece === part.children[0] && Math.abs(y+length)<.000001) {
          const edgeKey = Math.round(positions.getX(i)*1e5)+'/'+Math.round(positions.getZ(i)*1e5);
          const i3 = (first+i)*3;
          if (!edges.has(edgeKey)) edges.set(edgeKey,i3);
          else {
            // Both halves of the continuous shell share their boundary normal.
            const other = edges.get(edgeKey);
            const normal = new THREE.Vector3().fromArray(normals,other)
              .add(new THREE.Vector3().fromArray(normals,i3)).normalize();
            normal.toArray(normals,other);
            normal.toArray(normals,i3);
          }
        }
        if (colors) tints.push(colors.getX(i),colors.getY(i),colors.getZ(i));
        else tints.push(dye.r,dye.g,dye.b);
        // A ring at the hinge keeps its radius even in deep pedal strokes.
        // Rings to either side hand off to the rigid upper and lower sections.
        const hinge = 1 - Math.abs(2*blend - 1);
        joints.push(0,2,1,0);
        weights.push(Math.max(0,1-2*blend),hinge,Math.max(0,2*blend-1),0);
      }
      for (let i = 0; i < geo.index.count; i++) indices.push(first+geo.index.getX(i));
      geo.dispose();
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.setIndex(indices);
  return geometry;
}

const unbent = new THREE.Quaternion();
class GarmentHinge extends THREE.Bone {
  constructor(joint) {
    super();
    this.joint = joint;
    this.position.copy(joint.position);
  }

  updateMatrix() {
    this.quaternion.slerpQuaternions(unbent, this.joint.quaternion, .5);
    super.updateMatrix();
  }
}

function articulatedCloth(upperCut, lowerCut, side, patternLengths, lengths, bendZone) {
  const key = `${upperCut.name}/${side}`;
  if (!garments.has(key)) garments.set(key,sewLimb(upperCut(side),lowerCut(side),patternLengths,lengths,bendZone));
  const upper = new THREE.Bone(), lower = new THREE.Bone();
  lower.position.y = -lengths[0];
  const hinge = new GarmentHinge(lower);
  upper.add(lower,hinge);
  upper.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(garments.get(key),fabric);
  mesh.castShadow = mesh.receiveShadow = true;
  // The player is always alongside the active camera; a bind-pose bounding
  // sphere could otherwise cull a reaching or pedaling limb.
  mesh.frustumCulled = false;
  upper.add(mesh);
  mesh.bind(new THREE.Skeleton([upper,lower,hinge]),new THREE.Matrix4());
  return [upper, lower];
}

export function createHeroArm(side, mode = 'walk') {
  const [shoulder,forearm] = articulatedCloth(makeUpperSleeve,makeLowerSleeve,side,[.285,.225],armLengths,.088);
  const hand = createHeroHand(side, mode);
  shoulder.position.set(-.003,.507,side * .214);
  hand.position.y = -armLengths[1];
  forearm.add(hand);
  if(side<0) {
    const watch=createHeroWatch();
    // On the bicycle the palm pronates, turning the watch toward the rider.
    if(mode==='bike') watch.rotation.y=Math.PI*.593;
    forearm.add(watch);
  }
  return {shoulder, forearm, hand};
}

// When the thigh swings forward on a chair, the former back of the
// trouser leg faces down. Compress that panel against the same plane as
// the pelvis and ease the cloth free again before the edge of the seat.
// The three patterns cover low, level and raised seats. They are shared
// between the walking, riding and driving meshes, never regenerated per frame.
const seatSlope=.32;
function pressSeat(geometry) {
  const {position,normal}=geometry.attributes;
  geometry.morphAttributes.position=[];
  geometry.morphAttributes.normal=[];
  const n=new THREE.Vector3(), under=new THREE.Vector3();
  for(const slope of [-seatSlope,0,seatSlope]) {
    const points=position.clone(), normals=normal.clone();
    under.set(-1,-slope,0).normalize();
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i);
      const contact=THREE.MathUtils.smoothstep(y,-.467,-.208);
      if(contact===0) continue;
      const bottom=-HERO_HIP_SEAT_DEPTH+.005-slope*Math.max(y,-.235);
      // Round off the edge that would otherwise be a hard clipping line.
      const band=Math.max(.034-Math.abs(x-bottom),0);
      const surface=Math.max(x,bottom)+band*band/.136;
      points.setX(i,THREE.MathUtils.lerp(x,surface,contact));
      n.fromBufferAttribute(normal,i).lerp(under,contact*THREE.MathUtils.smoothstep(bottom-x,-.034,.034)).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
    }
    geometry.morphAttributes.position.push(points);
    geometry.morphAttributes.normal.push(normals);
  }
}

export function createHeroLeg(side) {
  const [thigh,shin] = articulatedCloth(makeThigh,makeShin,side,[.44,.44],legLengths,.115);
  const legMesh=thigh.children.find(mesh=>mesh.isSkinnedMesh);
  if(!legMesh.geometry.morphAttributes.position) {
    pressSeat(legMesh.geometry);
    legMesh.updateMorphTargets();
  }
  function fitSeat(height) {
    const weights=legMesh.morphTargetInfluences;
    weights.fill(0);
    if(!height) return;
    const {x,y,z,w}=thigh.quaternion;
    const slope=(1-2*(x*x+z*z))/Math.max(.1,2*(w*z+x*y));
    const t=THREE.MathUtils.clamp(slope/seatSlope,-1,1);
    weights[1]=1-Math.abs(t);
    weights[t<0 ? 0 : 2]=Math.abs(t);
  }
  const shoe = createHeroShoe(side);
  thigh.position.z = side * .126;
  shoe.position.y = -legLengths[1];
  shin.add(shoe);
  return {thigh, shin, shoe, fitSeat};
}

let waistband;
export function createHeroHips() {
  if (!waistband) {
    waistband = new THREE.Group();
    // The fly falls vertically between the thighs. Let the centre back turn
    // underneath first so the visible front does not become a downward-facing cone.
    const surface=cloth(waistband,1,suiting,[
      [.064,.122,.170,-.012],[.036,.129,.184,-.013],[-.007,.128,.183,-.012],
      [-.028,.119,.168,-.006],[-.045,.112,.152,.000],[-.058,.101,.129,.006],
      [-.067,.083,.095,.012],[-HERO_HIP_SEAT_DEPTH,.068,.06,.014]
    ]);
    smoothTrouserRise(waistband.children[0],0);
    stitch(waistband,surface,'#424145',[[.050,.11],[.022,.13],[-.011,.15],[-.027,.12],[-.039,.02]],.0014,.001);
  }
  return waistband.clone(true);
}
