import * as THREE from 'three';
import { createHeroHand } from './hero-hand.js';
import { createHeroShoe } from './hero-shoes.js';

// Each part is sewn around its local bone. +X is the front; angle PI / 2 is
// the outside of either limb, so the same pattern can be cut for both sides.
const tau = 2 * Math.PI;
const materials = new Map();
const garments = new Map();
const fabric = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .88});
const armLengths = [.315,.258], legLengths = [.469,.465];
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
  const point = (y, angle, lift = 0) => {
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
    if (finish?.ribs) relief += .0014 * Math.cos(angle * finish.ribs);
    if (finish?.relief) relief += finish.relief(y,angle);
    relief += lift;
    return new THREE.Vector3(value(3) + (value(1) + relief) * Math.cos(angle), y,
      side * (value(4) + (value(2) + relief) * Math.sin(angle)));
  };
  const heights = [profile[0][0]];
  for (let i = 1; i < profile.length; i++) {
    const top = profile[i - 1][0], bottom = profile[i][0];
    const steps = Math.ceil((top - bottom) / spacing);
    for (let j = 1; j <= steps; j++) heights.push(THREE.MathUtils.lerp(top, bottom, j / steps));
  }
  const vertices = [], indices = [], colors = [];
  const segments = finish?.ribs ? finish.ribs * 4 : 24;
  const dye = new THREE.Color(color), worn = new THREE.Color(finish?.color), mixed = new THREE.Color();
  for (const y of heights) {
    for (let c = 0; c < segments; c++) {
      const angle = c * tau / segments;
      vertices.push(...point(y, angle).toArray());
      if (finish) {
        mixed.lerpColors(dye, worn, finish.amount(y, angle));
        colors.push(mixed.r, mixed.g, mixed.b);
      }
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

function panel(group, side, clothPoint, color, rows, lift = .003) {
  const vertices = [], indices = [], cols = 8;
  rows.forEach(([y, lo, hi], row) => {
    for (let c = 0; c <= cols; c++) {
      vertices.push(...clothPoint(y, THREE.MathUtils.lerp(lo, hi, c / cols), lift).toArray());
      if (row < rows.length - 1 && c < cols) {
        const a = row * (cols + 1) + c;
        indices.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    }
  });
  addMesh(group, indexedSurface(vertices, indices, side), color);
}

// Both halves of the raglan sleeve use the same eased pattern at the hinge.
// The little gathers sit on either side of the crease, away from that ring.
const jacket = '#dcc6ad';
const topstitch = '#bea88e';
const suiting = '#38373c';
const pressedEdge = '#524f51';
const sleeveFinish = {
  color:'#bda487',
  amount:(_y,a)=>.47*Math.max(0,-Math.sin(a))**2,
};
function makeUpperSleeve(side) {
  const group=new THREE.Group();
  const surface=cloth(group,side,jacket,[
    [.063,.024,.027,-.009,-.040], [.048,.061,.058,-.009,-.025],
    [.027,.083,.076,-.007,-.015], [.004,.094,.084,-.004,-.006],
    [-.045,.099,.090,-.002,.001],
    [-.109,.094,.083,.001,.003], [-.168,.088,.078,.002,.005],
    [-.231,.085,.075,.002,.005], [-.285,.079,.071,.002,.002],
  ],[
    [-.113,1.10,.24,.029,.004,-.068],
    [-.172,2.42,.46,.022,.006,-.027],
    [-.209,.24,.33,.019,.009,.038],
    [-.238,2.83,.44,.016,.011,.032],
    [-.254,.57,.36,.015,.009,-.031],
  ],.012,-.285,sleeveFinish);
  stitch(group,surface,topstitch,[
    [-.084,-.77],[-.043,-.22],[-.016,.45],[-.009,1.02],
    [-.006,1.56],[-.013,2.07],[-.023,2.69],[-.053,3.18],[-.083,3.56],
  ],.00145,.001);
  // The back seam bows around the triceps toward the elbow. Its continuation
  // on the under-sleeve gives the side view a long unbroken plane.
  stitch(group,surface,topstitch,[
    [-.047,2.53],[-.108,2.64],[-.180,2.79],[-.248,2.84],[-.285,2.79],
  ],.00145,.0015);
  return group;
}

function makeLowerSleeve(side) {
  const group=new THREE.Group();
  const surface=cloth(group,side,jacket,[
    [0,.079,.071,.002,.002],[-.031,.082,.074,.004,.003],
    [-.075,.080,.072,.006,.002],[-.121,.074,.068,.005,.002],
    [-.153,.068,.062,.002],[-.167,.065,.059],[-.183,.052,.047],
  ],[
    [-.026,.24,.42,.014,.012,.017],
    [-.052,2.11,.32,.016,.009,.037],
    [-.077,.57,.53,.018,.009,-.029],
    [-.139,.53,.48,.013,.008,.026],
    [-.158,2.33,.59,.014,.011,-.018],
  ],.009,0,{
    ...sleeveFinish,
    relief:(y,a)=>.0037*Math.sin(12*a+25*y)*Math.exp(-((y+.157)**2)/.00039),
  });
  stitch(group,surface,topstitch,[[0,2.79],[-.055,2.72],[-.119,2.64],[-.18,2.57]],.00145,.0015);
  const cuff=cloth(group,side,'#ceb79b',[
    [-.177,.054,.049,.001],[-.182,.055,.049,.001],
    [-.203,.050,.044],[-.212,.048,.042],[-.214,.045,.039],[-.215,.036,.031],
  ],[],.018,undefined,{
    ribs:26,color:'#a58b71',amount:(y,a)=>y<-.214 ? .68 : .16*(1-Math.cos(26*a)),
  });
  // A short, tapered wrist stays anchored in the cuff while the hand curls
  // around a bar or rotates to reach for a door. Round off the hidden join.
  cloth(group,side,'#e6b29a',[
    [-.202,.032,.028],[-.214,.034,.028],[-.226,.033,.026],
    [-.235,.028,.023],[-.242,.019,.015],[-.245,.008,.006],
  ]);
  panel(group,side,cuff,'#d7bea2',[
    [-.183,1.93,3.06],[-.189,1.79,3.08],[-.203,1.83,3.08],[-.207,1.96,3.03],
  ],.0016);
  const snap=cuff(-.195,2.02,.0034);
  const button=new THREE.SphereGeometry(1,8,5);
  button.scale(.0048,.0048,.0023);
  button.translate(snap.x,snap.y,snap.z);
  addMesh(group,button,'#937965');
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
  return cloth(group,side,suiting,rows,folds,.014,join,{
    color:pressedEdge,
    relief:(y,a)=>crease(y+origin,a),
    // Pressed twill changes value across the crease. Keep it directional
    // so the long pleat reads on both the lit and shadowed trouser fronts.
    amount:(y,a)=>{
      const edge=.28*Math.exp((Math.cos(a)-1)/.041);
      const plane=.25*Math.max(0,Math.sin(2*a+.05))**1.6;
      const grain=.027*(1+Math.cos(16*a+y*5));
      return (edge+plane+grain)*THREE.MathUtils.smoothstep(-(y+origin),.025,.17);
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
    [.065,.063,.064,-.012,-.013],[.043,.098,.097,-.012,-.009],
    [.017,.111,.111,-.011,-.007],[-.041,.122,.111,-.009,-.004],
    [-.116,.118,.106,-.006],[-.201,.111,.102,-.001],
    [-.294,.102,.096,.003],[-.354,.094,.089,.005,.001],
    [-.400,.087,.083,.005,.001],[-.440,.083,.079,.006],
  ],[
    [-.102,.23,.41,.025,.005,.023],
    [-.141,.86,.46,.022,.006,-.038],
    [-.235,2.58,.35,.023,.004,.044],
    [-.357,2.88,.49,.021,.006,.031],
    [-.395,2.03,.34,.018,.005,-.025],
  ],0,-.44);
  smoothTrouserRise(group.children[0],side);
  const slash=[[.024,.76],[-.009,.87],[-.044,1.02],[-.087,1.19],[-.122,1.39]];
  stitch(group,surface,'#303134',slash,.0032,.0014);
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
    [0,.083,.079,.006],[-.043,.084,.080,.003],
    [-.116,.093,.085,-.006],[-.190,.092,.085,-.013],
    [-.262,.087,.081,-.010],[-.338,.080,.077,-.004],
    [-.384,.079,.076,.001],[-.402,.078,.074,.004],
    [-.412,.077,.073,.005],[-.418,.075,.072,.006],
  ],[
    [-.052,2.84,.46,.018,.007,.029],
    [-.301,2.16,.42,.018,.005,.036],
    [-.338,.34,.40,.019,.010,-.043],
    [-.367,.58,.41,.017,.008,.025],
    [-.382,2.40,.58,.018,.008,.031],
  ],-.44,0);
  stitch(group,surface,'#37383a',[[0,1.55],[-.099,1.56],[-.204,1.57],[-.322,1.56],[-.416,1.53]],.0017,.0012);
  // A blind stitched hem falls over the back of the shoe. Only the inside
  // facing and a little charcoal sock appear when the ankle flexes.
  cloth(group,side,'#343539',[
    [-.409,.076,.072,.005],[-.417,.076,.073,.006],[-.420,.074,.071,.006],
  ]);
  cloth(group,side,'#393a3c',[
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
  return {shoulder, forearm, hand};
}

export function createHeroLeg(side) {
  const [thigh,shin] = articulatedCloth(makeThigh,makeShin,side,[.44,.44],legLengths,.115);
  const shoe = createHeroShoe(side);
  thigh.position.z = side * .126;
  shoe.position.y = -legLengths[1];
  shin.add(shoe);
  return {thigh, shin, shoe};
}

let waistband;
export function createHeroHips() {
  if (!waistband) {
    waistband = new THREE.Group();
    // The fly falls vertically between the thighs. Let the centre back turn
    // underneath first so the visible front does not become a downward-facing cone.
    const surface=cloth(waistband,1,suiting,[
      [.064,.120,.168,-.012],[.036,.128,.179,-.013],[-.007,.127,.182,-.012],
      [-.028,.119,.157,-.005],[-.045,.096,.121,.017],[-.058,.073,.076,.035],
      [-.067,.045,.042,.047],[-HERO_HIP_SEAT_DEPTH,.027,.019,.046]
    ]);
    smoothTrouserRise(waistband.children[0],0);
    stitch(waistband,surface,'#424145',[[.050,.11],[.022,.13],[-.011,.15],[-.027,.12],[-.039,.02]],.0014,.001);
  }
  return waistband.clone(true);
}
