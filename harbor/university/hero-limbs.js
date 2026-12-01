import * as THREE from 'three';
import { createHeroHand } from './hero-hand.js';
import { createHeroShoe } from './hero-shoes.js';

// Each part is sewn around its local bone. +X is the front; angle PI / 2 is
// the outside of either limb, so the same pattern can be cut for both sides.
const tau = 2 * Math.PI;
const materials = new Map();
const garments = new Map();
const fabric = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .88});
const armLengths = [.303,.248], legLengths = [.469,.465];
export const heroLegReach = legLengths[0] + legLengths[1];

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
  thread(group, color, path.map(([y, angle]) => surface(y, angle, lift)), radius);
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

function makeUpperSleeve(side) {
  const group = new THREE.Group();
  const surface = cloth(group, side, '#235d54', [
    [.074,.025,.025,-.010], [.065,.058,.050,-.008], [.044,.086,.078,-.007],
    [.009,.102,.096,-.006], [-.035,.107,.099,-.004,.002],
    [-.092,.099,.093,-.002,.005], [-.155,.093,.085,-.003,.008],
    [-.211,.086,.077,-.005,.009], [-.255,.081,.075,-.002,.004],
    [-.285,.079,.072,.001,.002],
  ], [
    [-.18, 2.20,.8,.018,.009,-.031], [-.233,2.65,.66,.013,.011,.023],
    [-.263,.5,.44,.013,.007,-.019],
  ], .019,-.285, {
    color: '#477e70',
    amount: (y, angle) => THREE.MathUtils.smoothstep(y + .041 - .058 * Math.sin(angle), -.017, .014)
  });
  // Set-in sleeve, from the underarm over the shoulder and back around it.
  stitch(group, surface, '#578778', [[-.074,-.73],[-.043,-.15],[-.011,.42],
    [.010,.94],[.018,1.55],[.013,2.06],[-.015,2.68],[-.051,3.20],[-.085,3.66]], .0022);
  stitch(group, surface, '#336b60', [[-.047,2.22],[-.10,2.26],[-.161,2.28],
    [-.218,2.33],[-.263,2.41],[-.285,2.46]], .0019);
  // A tapering woven insert follows the arm from shoulder to bicep.
  const sleeveLine = new THREE.SplineCurve([
    [-.46,.028],[-.14,.038],[.26,.044],[.65,.048],[1.02,.044],[1.35,.027],
    [1.46,-.012],[1.47,-.075],[1.45,-.137],[1.44,-.187]
  ].map(([angle,height])=>new THREE.Vector2(angle*.085,height)));
  const ribbon = (color,lo,hi) => {
    const vertices=[],indices=[],steps=26;
    for (let i=0;i<=steps;i++) {
      const t=i/steps, p=sleeveLine.getPoint(t), tangent=sleeveLine.getTangent(t);
      const taper=1-.69*THREE.MathUtils.smoothstep(t,.72,1);
      for(const bound of [lo,hi]) {
        const across=bound*taper;
        vertices.push(...surface(p.y+tangent.x*across,(p.x-tangent.y*across)/.085,.004).toArray());
      }
      if (i<steps) {
        const a=i*2;
        indices.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
    addMesh(group,indexedSurface(vertices,indices,side),color);
  };
  ribbon('#e8ddc2',-.009,.009);
  return group;
}

function makeLowerSleeve(side) {
  const group = new THREE.Group();
  const surface = cloth(group, side, '#235d54', [
    [0,.079,.072,.001,.002], [-.030,.080,.073,.001,.002], [-.075,.077,.072,.005,.002],
    [-.119,.072,.067,.005,.001], [-.150,.068,.064,.005],
    [-.169,.067,.062,.004], [-.185,.062,.058,.003], [-.196,.054,.052,.002],
  ], [
    [.01,2.55,.7,.014,.006,-.018], [-.074,.48,.57,.013,.008,.024],
    [-.126,1.94,.79,.013,.010,-.016],[-.162,2.20,.74,.010,.009,.014],
  ], .012,0);
  stitch(group, surface, '#336b60', [[0,2.46],[-.035,2.43],[-.091,2.40],
    [-.153,2.34],[-.183,2.30]], .0019);
  // Alternating knit ridges are part of the cuff itself, including its lip
  // over the wrist. Their highlights follow the cloth as the hand turns.
  cloth(group, side, '#254a42', [
    [-.184,.059,.057,.003],[-.188,.062,.059,.002],
    [-.196,.059,.056,.002],[-.218,.052,.050],[-.226,.050,.048],[-.229,.046,.043],
  ], [], .027, undefined, {
    color: '#477366',
    ribs: 16,
    amount: (y, angle) => .32 + .30 * Math.cos(16 * angle)
  });
  return group;
}

// The faded warp follows the front of the thigh and patella. Both cuts are
// sampled in one pattern space, so their colour stays continuous when seated.
function denimFade(y, angle) {
  const wear = (height, span, bearing, width) =>
    Math.exp(-(((y - height) / span) ** 2) + (Math.cos(angle - bearing) - 1) / width);
  return .51 * wear(-.21, .18, .20, .78) + .63 * wear(-.45, .083, .07, .91)
    + .29 * wear(-.61, .134, 2.70, .77);
}

function makeThigh(side) {
  const group = new THREE.Group();
  const surface = cloth(group, side, '#2e4051', [
    [.066,.064,.064,-.014], [.052,.103,.099,-.011], [.023,.121,.115,-.011],
    [-.017,.131,.120,-.009], [-.084,.135,.119,-.008,.001],
    [-.151,.129,.115,-.002,.002], [-.217,.117,.107,.004,.003],
    [-.277,.109,.100,.008,.003], [-.334,.104,.095,.009,.002],
    [-.378,.097,.091,.011,.001],[-.414,.093,.088,.010],[-.440,.091,.085,.008],
  ].map(([y,rx,rz,x,z])=>[y,rx*.95,rz*.94,x,z]), [
    [-.107,.53,.63,.016,.006,-.029],[-.249,1.78,.48,.018,.005,.033],
    [-.355,.5,.45,.016,.008,-.035],[-.385,2.77,.55,.012,.010,.024],
    [-.418,3.06,.60,.011,.009,-.018],
  ], .018,-.44, {color:'#586b77', amount:denimFade});
  // A curved slash pocket toward the fly, with two short copper bar tacks.
  const pocket = [[.012,.56],[-.026,.70],[-.064,.88],[-.096,1.10],[-.117,1.36],[-.119,1.46]];
  stitch(group, surface, '#344756', pocket, .0051,.001);
  stitch(group, surface, '#80909a', pocket.map(([y,a])=>[y-.005,a-.026]),.0016,.005);
  stitch(group, surface, '#a77f53', [[-.110,1.34],[-.118,1.37],[-.123,1.41]],.0023,.006);
  // Rear patch pocket and its pentagonal bottom are especially visible when cycling.
  const pocketRows = [[.008,2.16,3.52],[-.036,2.12,3.57],[-.094,2.12,3.55],
    [-.122,2.16,3.48],[-.137,2.46,3.24],[-.151,2.81,2.91]];
  panel(group, side, surface, '#3a4e5e', pocketRows);
  stitch(group, surface, '#7c888e', [[.001,2.18],[.001,2.51],[.001,2.86],[.001,3.17],
    [.001,3.50]],.0017,.005);
  stitch(group, surface, '#617481', [[-.005,2.19],[-.055,2.16],[-.112,2.20],
    [-.127,2.41],[-.145,2.85],[-.128,3.20],[-.113,3.46],[-.050,3.51],[-.005,3.49]], .0015,.005);
  const outside = [[-.022,1.53],[-.12,1.56],[-.20,1.64],[-.28,1.64],[-.37,1.60],[-.44,1.52]];
  stitch(group, surface, '#384d5f', outside, .0027);
  stitch(group, surface, '#697b85', outside.map(([y,a])=>[y,a+.056]),.0014,.0022);
  return group;
}

function makeShin(side) {
  const group = new THREE.Group();
  const surface = cloth(group, side, '#2e4051', [
    [0,.091,.085,.008],[-.041,.090,.086,.005],
    [-.108,.097,.092,-.005],[-.168,.100,.091,-.015],[-.225,.092,.087,-.016],
    [-.296,.081,.080,-.008],[-.342,.079,.078,-.004],[-.377,.075,.075,-.002],
    [-.395,.069,.069],
  ].map(([y,rx,rz,x,z])=>[y,rx*.95,rz*.94,x,z]), [
    [-.043,3.12,.54,.014,.011,-.014],[-.086,2.61,.64,.014,.008,.029],
    [-.244,1.84,.46,.019,.005,-.033],[-.323,.69,.85,.012,.008,.020],
    [-.354,2.20,.88,.013,.009,-.019],
  ], .018,0, {color:'#586b77', amount:(y, angle) => denimFade(y-.44, angle)});
  const outside = [[0,1.52],[-.047,1.54],[-.14,1.56],[-.235,1.57],[-.32,1.52],[-.381,1.47]];
  stitch(group, surface, '#384d5f', outside,.0027);
  stitch(group, surface, '#697b85',outside.map(([y,a])=>[y,a+.056]),.0014,.002);
  // Jeans turned up above the sneaker, including the exposed side-seam selvage.
  const turnup = cloth(group, side, '#4d6471', [
    [-.372,.072,.072,-.002],[-.375,.077,.077,-.002],
    [-.385,.077,.077,-.002],[-.409,.072,.072],[-.420,.072,.071],[-.424,.068,.068],
  ].map(([y,rx,rz,x,z])=>[y,rx*.95,rz*.94,x,z]));
  panel(group, side, turnup, '#839094', [[-.378,1.41,1.50],[-.419,1.40,1.49]], .0015);
  panel(group, side, turnup, '#a57053', [[-.379,1.48,1.505],[-.419,1.47,1.495]], .002);
  // The sock emerges from the trouser leg and enters the shoe. It follows the
  // shin when the planted foot holds its angle through a pedal stroke.
  cloth(group, side, '#bcc5b5', [
    [-.403,.052,.050,-.004],[-.425,.052,.049,-.008],
    [-.430,.051,.049,-.009],[-.435,.050,.048,-.010],
    [-.439,.050,.048,-.011],[-.451,.047,.045,-.013],[-.460,.043,.042,-.015],
  ], [], .027, undefined, {
    color: '#648477',
    amount: y => Math.exp(-(((y + .435) / .0038) ** 2)) * .80
  });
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
  shoulder.position.set(-.003,.523,side * .217);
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
    cloth(waistband,1,'#2e4051',[
      [.055,.116,.157,-.012],[.027,.126,.174,-.012],[-.008,.126,.181,-.016],
      [-.035,.115,.165,-.021],[-.058,.095,.127,-.028],[-.077,.074,.078,-.029],
      [-.09,.051,.031,-.026],[-.094,.024,.012,-.024]
    ]);
  }
  return waistband.clone(true);
}
