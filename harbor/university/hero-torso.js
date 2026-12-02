import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { createHeroPack } from './hero-pack.js';

// Horizontal measurements taken at the hem, waist, chest and shoulder of the jacket.
// Each row gives height, chest depth, back depth and distance to the side seam.
const pattern = [
  [-.030,.133,.133,.183],[.035,.140,.138,.189],[.054,.147,.144,.197],
  [.083,.151,.149,.202],[.113,.156,.149,.207],[.195,.154,.148,.204],
  [.275,.159,.149,.210],[.356,.174,.156,.229],[.438,.183,.160,.251],
  [.495,.174,.151,.254],[.525,.155,.145,.252],[.548,.145,.138,.237],
  [.581,.132,.126,.204],[.609,.115,.114,.157],[.626,.105,.105,.114],
];
const color = {
  shell:0x263340, hem:0x202b36, hemEdge:0x34404b, side:0x232f3b,
  yoke:0x2a3743, seam:0x202a35, stitch:0x3a4651,
  lapel:0x303c48, edge:0x41505b, pocket:0x303c48, lining:0x18212b,
  jersey:0xf0e8d8, rib:0xe1d7c5, skin:0xe6b29a, tape:0x222a31,
  hardware:0xa39c8a, zip:0x898a87,
};
const hemBottom=.043, hemTop=.077;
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
  const frontSide = Math.max(0,c) * side;
  const lift = .010 * side * crease(.094 + .051 * side + .020 * s, .019)
    - .006 * side * crease(.120 + .052 * side + .016 * s, .019)
    + .012 * frontSide * crease(.190 + .088 * s, .025)
    - .008 * frontSide * crease(.218 + .082 * s, .023)
    - .008 * frontSide * crease(.345 + .079 * side, .040)
    + .008 * Math.max(0,-c) * crease(.285 + .055 * s, .037);
  // Drop the outer shoulder seam from the base of the neck to the sleeve cap.
  const shoulderDrop = .017 * side**2 * THREE.MathUtils.smoothstep(y,.403,.512);
  return v(Math.sign(c) * Math.abs(c) ** .88 * ((c > 0 ? depth : back) + lift + ease),
    y-shoulderDrop, Math.sign(s) * side ** .92 * (width + lift + ease));
}

// The blouson hangs open from collar to hem. A slight outward bow at the
// waist reveals the crew-neck and separates the short jacket from the trousers.
function opening(y) {
  const t=clamp((y-hemBottom)/(.626-hemBottom),0,1);
  return .080-.019*Math.sin(Math.PI*t)+.022*t;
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
      color: shade, roughness: metal ? .34 : .90, metalness: metal ? .64 : 0, side: THREE.DoubleSide,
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
  const shirtHeight = a => .634 - .064*Math.max(0,Math.cos(a))**1.45;
  // The spare fabric tapers into the ribbed collar inside the jacket.
  function jerseyPoint(y,a) {
    const z = Math.sin(a), c = Math.cos(a);
    const gather = Math.sin(19*z-4*y+.4)*Math.exp(-((y-.31)**2)/.029);
    const p = bodyPoint(y,a,-.015+.0038*gather);
    const shoulderTuck = .053*(1-Math.max(0,c)**3);
    const taper = THREE.MathUtils.smoothstep(y,.440,shirtHeight(a)-.007-shoulderTuck);
    const tuck = .013*(1-Math.max(0,c)**2)*(1-THREE.MathUtils.smoothstep(y,.610,.625));
    p.x = mix(p.x,.009+(.101+.014*Math.max(0,c)-tuck)*c,taper);
    p.z = mix(p.z,(.113-tuck)*z,taper);
    return p;
  }
  band(color.jersey, 12, 48, (t,u) => {
    const a = fullTurn*(u-.5);
    return jerseyPoint(mix(.038,shirtHeight(a)-.007,t),a);
  });
  const tail = a => .021-.003*Math.cos(2*a)+.002*Math.sin(3*a);
  band(color.jersey, 5, 42, (t,u) => {
    const a=fullTurn*u;
    return bodyPoint(mix(tail(a),.052,t),a,-.008+.002*Math.sin(7*a));
  });
  const neckline = (t,u) => {
    const a = fullTurn*(u-.5), c = Math.cos(a);
    const outer = jerseyPoint(shirtHeight(a)-.007,a);
    const neck = v(.004+.095*c,shirtHeight(a)+.020,.097*Math.sin(a));
    return outer.lerp(neck,t);
  };
  band(color.jersey, 3, 48, (t,u) => neckline(.35*t,u));
  band(color.rib, 4, 48, (t,u) => {
    const p = neckline(mix(.35,1,t),u);
    p.y += .0035*Math.sin(Math.PI*t);
    return p;
  });

  // Continue from underneath the sloped jersey neckline up inside the skull.
  // The nape rises behind the jaw even as the head turns independently.
  const neck = add(color.skin,grid(22,48,(t,u) => {
    const a = fullTurn*(u-.5), c = Math.cos(a), s = Math.sin(a);
    const base = (1-t)**3, jaw = THREE.MathUtils.smoothstep(t,.32,.95);
    const y = mix(shirtHeight(a)+.014,.818+.023*Math.max(-c,0),t);
    const axis = .004+.004*Math.sin(t*Math.PI)-.022*jaw;
    const rx = c>0 ? .060+.035*base+.002*jaw : .065+.030*base+.007*jaw;
    const rz = .065+.032*base+.007*jaw;
    // Two soft oblique forms run from the clavicles towards the ears.
    const muscleAngle = .62+1.46*t;
    const muscle = .0032*Math.sin(Math.PI*t)*Math.exp(-((Math.acos(c)-muscleAngle)**2)/.085);
    return v(axis+(rx+muscle)*c,y,(rz+muscle)*s);
  }));
  // Skin is a closed outward-facing surface. Rendering only its back faces
  // into the shadow map avoids the fine self-shadow bands of a two-sided cloth.
  neck.material.side=THREE.FrontSide;

  const yokeSeam = a => .425 + .069*Math.abs(Math.sin(a)) + .029*Math.max(0,-Math.cos(a));
  // Each jacket front terminates at its own zipper tape.
  const panelAngle = (u,y) => mix(edgeAngle(y),Math.PI,u);
  function seamHeight(u) {
    const first = yokeSeam(panelAngle(u,.46));
    return yokeSeam(panelAngle(u,first));
  }
  band(color.hem, 4, 44, (t,u) => {
    const y = mix(hemBottom,hemTop,t), gap = edgeAngle(y);
    return bodyPoint(y, mix(gap, fullTurn-gap, u), .0015 + .0011*Math.sin(Math.PI*t));
  });
  // Ribbing on the lower band and layers of topstitching read at different camera distances.
  for (const y of [hemBottom+.005,hemTop-.006]) {
    stroke(color.hemEdge,
      pointList(37,t => bodyPoint(y,mix(edgeAngle(y),fullTurn-edgeAngle(y),t),.0027)),
      .0012,46);
  }
  for (const sign of [-1,1]) {
    const mirror = (x,y,z) => v(x,y,sign*z);
    const f = (y,z,ease) => front(y,sign*z,ease);
    const collarRows = [
      [mirror(-.110,.615,0),mirror(-.135,.654,0)],
      [mirror(-.098,.616,.067),mirror(-.123,.652,.078)],
      [mirror(-.052,.613,.104),mirror(-.066,.635,.134)],
      [mirror(.016,.602,.118),mirror(.031,.595,.160)],
      [mirror(.071,.582,.123),f(.544,.170,.010)],
      [f(.567,.101,.002),f(.499,.166,.012)],
      [f(.547,.098,.002),f(.484,.150,.014)],
      [f(.527,opening(.527),.001),f(.527,opening(.527)+.006,.009)],
    ];
    const lower = new THREE.CatmullRomCurve3(collarRows.map(row=>row[0]));
    const upper = new THREE.CatmullRomCurve3(collarRows.map(row=>row[1]));
    function collar(t,u) {
      const p=lower.getPoint(t).lerp(upper.getPoint(t),u);
      const relief=.0037*Math.sin(Math.PI*u);
      const r=Math.hypot(p.x,p.z);
      p.x+=relief*p.x/r; p.z+=relief*p.z/r;
      return p;
    }
    function facing(t,u,depth) {
      const along=collar(Math.min(1,t+.001),u).sub(collar(Math.max(0,t-.001),u));
      const across=collar(t,Math.min(1,u+.001)).sub(collar(t,Math.max(0,u-.001)));
      return collar(t,u).addScaledVector(along.cross(across).normalize(),-sign*depth);
    }
    function shoulder(t,u,ease=0) {
      const rim = lower.getPoint(1-u);
      const y = mix(seamHeight(u),rim.y,t);
      const p = bodyPoint(y,sign*panelAngle(u,y));
      // Roll over the broad shoulder, then meet the actual neckline exactly.
      const gather = t*t*t;
      p.x = mix(p.x,rim.x,gather);
      p.z = mix(p.z,rim.z,gather);
      const radius = Math.hypot(p.x,p.z);
      p.x += ease*p.x/radius;
      p.z += ease*p.z/radius;
      return p;
    }
    band(color.shell,27,21,(t,u) => {
      const y = mix(hemTop-.003,seamHeight(u),t);
      return bodyPoint(y,sign*panelAngle(u,y));
    });
    band(color.yoke,13,25,(t,u) => shoulder(t,u));
    stroke(color.stitch,pointList(25,u=>shoulder(0,u,.0018)),.00145,30);
    // A turn-under at the neck closes the space behind the standing collar.
    band(color.side,2,25,(t,u)=>{
      const p=lower.getPoint(1-u);
      const turn=t*THREE.MathUtils.smoothstep(u,.22,.50);
      p.x*=1-.42*turn; p.z*=1-.42*turn; p.y-=.012*turn;
      return p;
    });
    // A fold-over collar with a dark facing and one visible row of edge stitching.
    band(color.lapel,26,5,collar);
    band(color.side,26,5,(t,u)=>facing(t,u,.0035));
    band(color.edge,26,1,(t,u)=>facing(t,1,.0035*u));
    stroke(color.edge,pointList(20,t=>collar(t,1)),.0024,29);
    stroke(color.stitch,pointList(15,t=>collar(t,.88)),.0011,24);
    stroke(color.zip,pointList(12,t=>collar(mix(.61,1,t),1)),.00165,16,true);

    // Inset gusset and curved panel lines from the armhole down to the pocket.
    const sideBoundary = (t,back) => back ? mix(2.04,1.87,t) : 1.34 - .25*t + .075*Math.sin(Math.PI*t);
    const sideY = (t,a) => mix(hemTop+.001,yokeSeam(a)-.002,t);
    band(color.side, 20, 7, (t,u) => {
      const a=mix(sideBoundary(t,false),sideBoundary(t,true),u);
      return bodyPoint(sideY(t,a),sign*a,.0034);
    });
    stroke(color.seam, pointList(15,t => {
      const a=sideBoundary(t,false); return bodyPoint(sideY(t,a),sign*a,.0042);
    }), .0021, 21);

    // Angled entrance to the hand-warmer pocket. The dark slit sits inside a turned welt.
    const pocketZ = t => sign * (.096 + .078*t + .004*Math.sin(t*Math.PI));
    stripOnFront(color.lining,.107,.285,pocketZ,.032,.0045);
    stripOnFront(color.pocket,.110,.282,t => pocketZ(t) + sign*.008,.024,.0070);
    stroke(color.stitch, pointList(7,t => front(mix(.113,.277,t),pocketZ(t)+sign*.016,.0091)), .00125, 12);
    for (const t of [0,1]) {
      const y = mix(.108,.283,t), z = pocketZ(t);
      stroke(color.seam,[front(y,z-.014,.0074),front(y+.002,z,.0085),front(y+.003,z+.013,.0075)],.002,4);
    }

    // Show the underside of the facing around the unzipped opening.
    band(color.lining,24,3,(t,u)=>{
      const y=mix(hemBottom,.550,t);
      const p=front(y,sign*(opening(y)-u*.0045),.001);
      p.x-=.014*u;
      return p;
    });
    stripOnFront(color.tape,hemBottom,.537,(_t,y)=>sign*(opening(y)+.002),.011,.0047,28);
    stroke(color.zip,pointList(23,t=>{
      const y = mix(hemBottom,.537,t);
      return front(y,sign*Math.max(.0028,opening(y)-.002),.0058);
    }),.00185,31,true);
    stroke(color.stitch,pointList(19,t=>{
      const y = mix(hemBottom+.006,.535,t);
      return front(y,sign*(opening(y)+.012),.0046);
    }),.00108,24);
  }

  // Narrow welt breast pocket, cut along the fall of the top panel.
  // The lip projects from the shell and casts its own shadow in side light.
  const weltPoint=(t,u)=>front(.410+.012*t+.010*u,.078+.099*t,.004+.003*Math.sin(Math.PI*u));
  band(color.lining,3,14,(u,t)=>weltPoint(t,u));
  band(color.pocket,3,14,(u,t)=>weltPoint(t,u+.32));
  stroke(color.stitch,pointList(14,t=>weltPoint(t,1.2)),.00115,17);

  const sliderHeight=hemBottom+.033;
  const slider=add(color.hardware,new THREE.SphereGeometry(1,10,7),true);
  slider.scale.set(.005,.009,.006);
  slider.position.copy(front(sliderHeight,opening(sliderHeight),.010));
  const clasp=front(sliderHeight-.005,opening(sliderHeight),.012);
  const pullShape = new THREE.Shape();
  pullShape.moveTo(-.004,.005); pullShape.quadraticCurveTo(-.008,.005,-.007,-.002);
  pullShape.lineTo(-.006,-.023); pullShape.quadraticCurveTo(-.006,-.027,0,-.027);
  pullShape.quadraticCurveTo(.006,-.027,.006,-.023); pullShape.lineTo(.007,-.002);
  pullShape.quadraticCurveTo(.008,.005,.004,.005); pullShape.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0,-.012,.0025,.007,0,fullTurn,false,0);
  pullShape.holes.push(hole);
  const tab = add(color.hardware, new THREE.ExtrudeGeometry(pullShape,{
    depth:.0018, bevelEnabled:true, bevelThickness:.0004, bevelSize:.00035,
    bevelSegments:1,curveSegments:5,
  }),true);
  tab.rotation.set(-.09,Math.PI/2,-.12);
  tab.position.copy(clasp);

  // A bias-cut wool scarf crosses the jacket opening. Both hanging ends sit
  // on the jacket surface so they follow the rider's torso when leaning.
  const wool=0xb66c43, terracotta=0x935239, gold=0xe5b883;
  function wrap(t,u) {
    const a=t*fullTurn,c=Math.cos(a),s=Math.sin(a);
    const thick=Math.sin(Math.PI*u)*.013+.0025*Math.sin(4*Math.PI*u+1.1*c);
    return v(.011+(.135+thick)*c,.572+.085*u-.026*Math.max(0,c)+.014*s,
      (.141+thick)*s);
  }
  band(wool,48,9,wrap);
  for(const u of [.19,.78]) stroke(terracotta,pointList(41,t=>wrap(t,u)),.0018,48);
  function scarfEnd(t,u,side) {
    const y=(side===1?.287:.394)+t*(side===1?.299:.184);
    const z=side*(.069+.024*Math.sin(t*3))+(u-.5)*(.108-.028*t);
    const p=front(y,z,.022+.009*Math.sin(u*5.8+.4*t)+.006*Math.sin(t*3));
    p.y+=.008*(u-.5);return p;
  }
  for(const side of [-1,1]) {
    const face=(t,u)=>scarfEnd(t,u,side);
    band(side===1?wool:terracotta,24,10,face);
    for(const t of [.09,.14,.23]) {
      const pts=pointList(12,u=>{const p=face(t,u);p.x+=.0016;return p;});
      stroke(t===.14?terracotta:gold,pts,.0019,13);
    }
    for(let n=0;n<12;n++) {
      const p=face(0,n/11), q=p.clone().add(v(.002,-.019-.007*Math.sin(n*2)**2,.002*Math.sin(n)));
      stroke(n%3?wool:gold,[p,p.clone().lerp(q,.45),q],.00165,3);
    }
  }
  const jacket = new THREE.Group();
  for (const group of [fabric,hardware]) {
    const pieces = group.children.map(mesh=>mesh.geometry);
    batchStatic(group);
    pieces.forEach(geo=>geo.dispose());
    jacket.add(...group.children.slice());
  }
  for (const mat of [...fabrics.values(),...metals.values()]) mat.dispose();
  jacket.name = 'Ink twill blouson';
  return jacket;
}

export function createHeroTorso({backpack = true} = {}) {
  jacketTemplate ??= buildJacket();
  const torso = jacketTemplate.clone(true);
  if (backpack) torso.add(createHeroPack());
  return torso;
}
