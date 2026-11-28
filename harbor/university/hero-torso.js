import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { createHeroPack } from './hero-pack.js';

// Horizontal measurements taken at the hem, waist, chest and shoulder of the jacket.
// Each row gives height, chest depth, back depth and distance to the side seam.
const pattern = [
  [-.012, .147, .143, .195], [.006, .155, .150, .202], [.046, .157, .149, .205],
  [.070, .166, .155, .218], [.102, .165, .153, .219], [.155, .160, .149, .214],
  [.230, .157, .147, .209], [.302, .163, .150, .216], [.385, .177, .155, .234],
  [.459, .180, .161, .249], [.508, .163, .153, .255], [.531, .155, .146, .255],
  [.557, .143, .135, .239], [.585, .130, .123, .205], [.608, .116, .113, .160],
  [.626, .105, .105, .114],
];
const color = {
  shell: 0x397d74, hem: 0x305f57, hemEdge: 0x568579, side: 0x317168,
  yoke: 0x448479, seam: 0x255c55, stitch: 0x73978a,
  lapel: 0x508a7e, edge: 0x62978a, pocket: 0x3d796e, lining: 0x244d47,
  jersey: 0xf2e6c8, rib: 0xe4d4ae, skin: 0xdea987, tape: 0x38544c,
  brass: 0xca9a55, zip: 0xac9774, hide: 0x89603f,
};
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const fullTurn = Math.PI * 2;
let jacketTemplate;

function measurements(y) {
  let row = 1;
  while (row < pattern.length - 1 && y > pattern[row][0]) row++;
  const before = pattern[row - 1], after = pattern[row];
  const t = clamp((y - before[0]) / (after[0] - before[0]), 0, 1);
  return before.slice(1).map((value, i) => mix(value, after[i + 1], t));
}

function bodyPoint(y, angle, ease = 0) {
  const [depth, back, width] = measurements(y);
  const c = Math.cos(angle), s = Math.sin(angle);
  const side = Math.abs(s);
  // Small compressed folds above the waistband flatten out towards the armhole.
  const crease = (height, breadth) => Math.exp(-((y - height) ** 2) / (breadth ** 2));
  const lift = .006 * side * crease(.095 + .047 * side + .008 * s, .017)
    - .004 * side * crease(.122 + .056 * side, .018)
    + .0055 * Math.max(0,c) * side * crease(.139 + .058 * s, .020)
    - .003 * Math.max(0,c) * side * crease(.156 + .058 * s, .018)
    + .004 * Math.max(0,-c) * crease(.274 + .046 * s, .034);
  return v(Math.sign(c) * Math.abs(c) ** .88 * ((c > 0 ? depth : back) + lift + ease),
    y, Math.sign(s) * side ** .92 * (width + lift + ease));
}

function opening(y) {
  const f = clamp((y - .278) / .348, 0, 1);
  return .005 + .076 * (f * f * (2.6 - 1.6 * f));
}
function edgeAngle(y) {
  return Math.asin((opening(y) / measurements(y)[2]) ** (1 / .92));
}
function front(y, z, ease = 0) {
  const width = measurements(y)[2];
  const a = Math.asin(Math.min(.998, Math.abs(z) / width) ** (1 / .92));
  return bodyPoint(y, Math.sign(z) * a, ease);
}

function grid(rows, cols, point) {
  const vertices = [], indices = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const p = point(r / rows, c / cols);
      vertices.push(p.x, p.y, p.z);
      if (r < rows && c < cols) {
        const a = r * (cols + 1) + c;
        indices.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildJacket() {
  const fabric = new THREE.Group(), hardware = new THREE.Group();
  const fabrics = new Map(), metals = new Map();
  function add(shade, geometry, metal = false) {
    const palette = metal ? metals : fabrics;
    if (!palette.has(shade)) palette.set(shade, new THREE.MeshStandardMaterial({
      color: shade, roughness: metal ? .42 : .91, metalness: metal ? .48 : 0, side: THREE.DoubleSide,
    }));
    const mesh = new THREE.Mesh(geometry, palette.get(shade));
    mesh.castShadow = mesh.receiveShadow = true;
    (metal ? hardware : fabric).add(mesh);
    return mesh;
  }
  function stroke(shade, points, radius, steps = 12, metal = false) {
    const path = new THREE.CatmullRomCurve3(points);
    add(shade, new THREE.TubeGeometry(path, steps, radius, 5, false), metal);
  }
  function band(shade, rows, cols, point) {
    add(shade, grid(rows, cols, point));
  }
  function stripOnFront(shade, yBottom, yTop, centerZ, width, raise, steps = 16) {
    band(shade, steps, 2, (t,u) => {
      const y = mix(yBottom, yTop, t);
      return front(y, centerZ(t,y) + (u - .5) * width, raise + .0018 * Math.sin(Math.PI*u));
    });
  }
  function pointList(n, get) { return Array.from({length:n}, (_,i) => get(i/(n-1))); }

  // A fitted rib-knit T-shirt continues through the open zipper and below the jacket collar.
  const shirtHeight = a => .636 - .049*Math.max(0,Math.cos(a))**1.45;
  band(color.jersey, 16, 40, (t,u) => {
    const a = fullTurn*u;
    return bodyPoint(mix(-.017,shirtHeight(a)-.009,t), a, -.008);
  });
  const neckline = (t,u) => {
    const a = fullTurn*u, c = Math.cos(a);
    const outer = bodyPoint(shirtHeight(a)-.009,a,-.008);
    const neck = v(.006 + .100*c, shirtHeight(a)+.010, .105*Math.sin(a));
    return outer.lerp(neck,t);
  };
  band(color.jersey, 3, 36, neckline);
  band(color.rib, 2, 36, (t,u) => {
    const p = neckline(mix(.52,1,t),u);
    p.y += .0015 + .0023*Math.sin(Math.PI*t);
    return p;
  });

  const neckRows = [[.584,.095,.096,.005],[.620,.094,.095,.006],[.654,.087,.092,.009],
    [.687,.085,.090,.011],[.712,.091,.095,.015],[.743,.093,.097,.019]];
  band(color.skin, neckRows.length-1, 30, (t,u) => {
    const [y, rx, rz, shift] = neckRows[Math.round(t*(neckRows.length-1))], a = u * fullTurn;
    return v(shift + rx*Math.cos(a), y, rz*Math.sin(a));
  });

  band(color.shell, 33, 50, (t,u) => {
    const y = mix(-.008,.626,t), gap = edgeAngle(y);
    return bodyPoint(y, mix(gap, fullTurn - gap, u));
  });
  band(color.hem, 4, 44, (t,u) => {
    const y = mix(-.008,.047,t), gap = edgeAngle(y);
    return bodyPoint(y, mix(gap, fullTurn-gap, u), .0015 + .0011*Math.sin(Math.PI*t));
  });
  // Ribbing on the lower band and layers of topstitching read at different camera distances.
  for (const y of [-.002,.009,.037,.048]) {
    stroke(y === .048 ? color.seam : color.hemEdge,
      pointList(37,t => bodyPoint(y,mix(edgeAngle(y),fullTurn-edgeAngle(y),t),.0027)),
      y === .048 ? .0024 : .00085, 50);
  }
  for (const sign of [-1,1]) {
    // Inset gusset and curved panel lines from the armhole down to the pocket.
    const sideBoundary = (t,back) => back ? mix(2.04,1.87,t) : 1.34 - .25*t + .075*Math.sin(Math.PI*t);
    band(color.side, 20, 7, (t,u) =>
      bodyPoint(mix(.051,.51,t), sign * mix(sideBoundary(t,false),sideBoundary(t,true),u), .0015));
    stroke(color.seam, pointList(15,t => bodyPoint(mix(.052,.51,t),sign*sideBoundary(t,false),.003)), .0021, 21);

    // Angled entrance to the hand-warmer pocket. The dark slit sits inside a turned welt.
    const pocketZ = t => sign * (.119 + .060*t + .003*Math.sin(t*Math.PI));
    stripOnFront(color.lining,.122,.268,pocketZ,.024,.0034);
    stripOnFront(color.pocket,.123,.266,t => pocketZ(t) + sign*.006,.017,.0056);
    stroke(color.stitch, pointList(7,t => front(mix(.13,.259,t),pocketZ(t)+sign*.011,.0071)), .00125, 12);
    for (const t of [0,1]) {
      const y = mix(.123,.265,t), z = pocketZ(t);
      stroke(color.seam,[front(y,z-.011,.0054),front(y+.002,z,.0065),front(y+.003,z+.010,.0055)],.0018,4);
    }

    // Separate top yoke with a slight curve over the pectorals and around the scapula.
    const bottomY = a => .462 + .044*Math.abs(Math.sin(a)) + .017*Math.max(0,-Math.cos(a));
    const upper = (t,u,offset) => {
      let a = mix(.46,Math.PI,u);
      const y = mix(bottomY(a), .626, t);
      a = mix(Math.max(.46, edgeAngle(y)),Math.PI,u);
      return bodyPoint(y,sign*a,offset);
    };
    band(color.yoke,10,24,(t,u)=>upper(t,u,.002));
    stroke(color.stitch,pointList(19,u=>upper(0,u,.0038)),.00145,24);

    // Binding follows the opening all the way to the neckline.
    stripOnFront(color.tape,.008,.624,(_t,y)=>sign*(opening(y)+.001),.009,.0047,32);
    stroke(color.zip,pointList(23,t=>{
      const y = mix(.030,.616,t);
      return front(y,sign*Math.max(.0028,opening(y)-.002),.0058);
    }),.00185,31,true);
    stroke(color.stitch,pointList(19,t=>{
      const y = mix(.026,.604,t);
      return front(y,sign*(opening(y)+.012),.0046);
    }),.00108,24);
  }

  // Keep the ochre breast label from the original outfit. Its border and
  // two-tone embroidered ridge follow the curve of the left chest.
  band(0x936939,4,8,(t,u)=>{
    const span = .027 - .0025*Math.abs(2*t-1)**5;
    return front(mix(.377,.406,t),.091+(2*u-1)*span,.0034);
  });
  band(0xd8a75d,4,8,(t,u)=>{
    const span = .025 - .0020*Math.abs(2*t-1)**5;
    return front(mix(.380,.403,t),.091+(2*u-1)*span,.0045);
  });
  stroke(0x5f674b,[front(.386,.075,.006),front(.395,.084,.006),front(.388,.092,.006),
    front(.397,.099,.006),front(.390,.106,.006)],.00135,8);

  // Paired leaves of the convertible collar. The middle column rises off the stand
  // and then turns outwards over the chest, giving it a crisp, three-dimensional break.
  for (const sign of [-1,1]) {
    const mirror = (x,y,z) => v(x,y,sign*z);
    const f = (y,z,offset) => front(y,sign*z,offset);
    const collarRows = [
      [mirror(-.096,.639,0),mirror(-.119,.648,0),mirror(-.140,.594,0)],
      [mirror(-.080,.639,.062),mirror(-.100,.648,.080),mirror(-.123,.596,.104)],
      [mirror(-.040,.642,.091),mirror(-.052,.650,.110),mirror(-.076,.593,.157)],
      [mirror(.016,.638,.098),mirror(.014,.649,.115),mirror(-.007,.583,.176)],
      [mirror(.060,.627,.086),mirror(.069,.637,.109),f(.566,.160,.012)],
      [f(.594,.066,.007),f(.595,.090,.017),f(.534,.146,.012)],
      [f(.554,.056,.008),f(.548,.078,.017),f(.498,.118,.011)],
      [f(.516,.063,.008),f(.508,.079,.016),f(.482,.096,.011)],
    ];
    const edge = i => new THREE.CatmullRomCurve3(collarRows.map(row=>row[i]));
    const inner=edge(0), ridge=edge(1), outer=edge(2);
    band(color.lapel,24,8,(t,u)=>{
      const mid=ridge.getPoint(t);
      return u<=.43 ? inner.getPoint(t).lerp(mid,u/.43) : mid.lerp(outer.getPoint(t),(u-.43)/.57);
    });
    stroke(color.edge,pointList(18,t=>outer.getPoint(t)),.0026,25);
    stroke(color.stitch,pointList(15,t=>outer.getPoint(t).lerp(ridge.getPoint(t),.085)),.0011,24);
    stroke(color.edge,[inner.getPoint(1),ridge.getPoint(1),outer.getPoint(1)],.0021,5);
  }

  // The closed length of the zipper carries a single movable slider with an open pull.
  for (let i=0;i<16;i++) {
    const y = .036 + .0146*i;
    stroke(color.zip, [front(y,-.0037,.008),front(y+.002,0,.009),front(y+.003,.0037,.008)],.00125,3,true);
  }
  const slider = add(color.brass,new THREE.SphereGeometry(1,10,7),true);
  slider.scale.set(.006,.011,.009);
  slider.position.copy(front(.277,0,.009));
  const clasp = front(.270,.0006,.012);
  const pullShape = new THREE.Shape();
  pullShape.moveTo(-.004,.005); pullShape.quadraticCurveTo(-.008,.005,-.007,-.002);
  pullShape.lineTo(-.006,-.023); pullShape.quadraticCurveTo(-.006,-.027,0,-.027);
  pullShape.quadraticCurveTo(.006,-.027,.006,-.023); pullShape.lineTo(.007,-.002);
  pullShape.quadraticCurveTo(.008,.005,.004,.005); pullShape.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0,-.012,.0025,.007,0,fullTurn,false,0);
  pullShape.holes.push(hole);
  const tab = add(color.brass, new THREE.ExtrudeGeometry(pullShape,{
    depth:.0018, bevelEnabled:true, bevelThickness:.0004, bevelSize:.00035,
    bevelSegments:1,curveSegments:5,
  }),true);
  tab.rotation.set(-.09,Math.PI/2,-.12);
  tab.position.copy(clasp);

  const jacket = new THREE.Group();
  for (const group of [fabric,hardware]) {
    const pieces = group.children.map(mesh=>mesh.geometry);
    batchStatic(group);
    pieces.forEach(geo=>geo.dispose());
    jacket.add(...group.children.slice());
  }
  for (const mat of [...fabrics.values(),...metals.values()]) mat.dispose();
  jacket.name = 'Teal campus field jacket';
  return jacket;
}

export function createHeroTorso({backpack = true} = {}) {
  jacketTemplate ??= buildJacket();
  const torso = jacketTemplate.clone(true);
  if (backpack) torso.add(createHeroPack());
  return torso;
}
