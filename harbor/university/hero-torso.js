import * as THREE from 'three';
import { batchStatic } from '../batch.js';

// Horizontal measurements taken at the hem, waist, chest and shoulder of the jacket.
// Each row gives height, chest depth, back depth and distance to the side seam.
const pattern = [
  [-.030,.133,.133,.183],[.035,.140,.138,.189],[.054,.147,.144,.197],
  [.083,.154,.154,.204],[.113,.162,.156,.211],[.195,.156,.149,.205],
  [.275,.159,.149,.210],[.356,.174,.156,.229],[.438,.183,.160,.251],
  [.495,.174,.151,.254],[.525,.155,.145,.252],[.548,.145,.138,.237],
  [.581,.132,.126,.204],[.609,.115,.114,.157],[.626,.105,.105,.114],
];
const color = {
  shell:0xdcc6ad, hem:0xcab498, hemEdge:0xb69f86, side:0xd2bba2,
  yoke:0xdec9b1, seam:0xb59e86, stitch:0xbdab96,
  lapel:0xddc6aa, edge:0xecd9bf, pocket:0xd5bfa6, lining:0x887665,
  jersey:0x253d35, rib:0x1e342d, skin:0xe6b29a, tape:0x987f68,
  hardware:0xb8a690, zip:0xc2af99, cord:0xf46a18, knot:0xd9530c,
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
  const gather = (.007*Math.sin(23*angle + 9*y) + .003*Math.sin(37*angle - 16*y))
    * crease(.118,.077) * THREE.MathUtils.smoothstep(y,.077,.103)
    * (1-.76*THREE.MathUtils.smoothstep(c,.35,.68));
  const lift = gather + .010 * side * crease(.094 + .051 * side + .020 * s, .019)
    - .006 * side * crease(.120 + .052 * side + .016 * s, .019)
    + .012 * frontSide * crease(.190 + .088 * s, .025)
    - .008 * frontSide * crease(.218 + .082 * s, .023)
    - .008 * frontSide * crease(.345 + .079 * side, .040)
    + .010 * Math.max(0,-c) * crease(.285 + .055 * s, .037)
    - .008 * Math.max(0,-c) * crease(.252 + .061 * s, .023)
    + .006 * side * crease(.368 - .100 * c + .025 * s, .026);
  // Drop the outer shoulder seam from the base of the neck to the sleeve cap.
  const shoulderDrop = .017 * side**2 * THREE.MathUtils.smoothstep(y,.403,.512);
  return v(Math.sign(c) * Math.abs(c) ** .88 * ((c > 0 ? depth : back) + lift + ease),
    y-shoulderDrop, Math.sign(s) * side ** .92 * (width + lift + ease));
}

// The blouson hangs open from collar to hem. A slight outward bow at the
// waist reveals the crew-neck and separates the short jacket from the trousers.
function opening(y) {
  const t=clamp((y-hemBottom)/(.626-hemBottom),0,1);
  return .080-.021*Math.sin(Math.PI*t)+.022*t;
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
  band(color.jersey, 19, 56, (t,u) => {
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
  band(color.rib, 4, 144, (t,u) => {
    const p = neckline(mix(.35,1,t),u);
    p.y += (.0035+.0013*Math.cos(48*fullTurn*u))*Math.sin(Math.PI*t);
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
  band(color.hem, 4, 180, (t,u) => {
    const y = mix(hemBottom,hemTop,t), gap = edgeAngle(y);
    const a=mix(gap,fullTurn-gap,u);
    const gather=Math.sin(74*a)*.00135*THREE.MathUtils.smoothstep(Math.abs(Math.sin(a)),.40,.70);
    return bodyPoint(y, a, .0015 + .0011*Math.sin(Math.PI*t) + gather);
  });
  // Ribbing on the lower band and layers of topstitching read at different camera distances.
  for (const y of [hemBottom+.005,hemTop-.006]) {
    stroke(color.hemEdge,
      pointList(37,t => bodyPoint(y,mix(edgeAngle(y),fullTurn-edgeAngle(y),t),.0027)),
      .0012,46);
  }
  // Cut the shell and yoke continuously across the spine. Mirroring an
  // already triangulated panel would leave opposing windings at the seam,
  // visible as a sharp light/dark split when the sun reaches the back.
  const halves=[];
  for (const sign of [-1,1]) {
    const mirror = (x,y,z) => v(x,y,sign*z);
    const f = (y,z,ease) => front(y,sign*z,ease);
    const collarRows = [
      [mirror(-.110,.619,0),mirror(-.113,.691,0)],
      [mirror(-.098,.618,.067),mirror(-.103,.688,.065)],
      [mirror(-.052,.613,.104),mirror(-.055,.684,.109)],
      [mirror(.016,.603,.118),mirror(.021,.674,.129)],
      [mirror(.067,.585,.115),mirror(.083,.661,.123)],
      [mirror(.104,.562,.102),mirror(.115,.650,.111)],
      [f(.537,opening(.537),.001),mirror(.129,.645,.101)],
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
      p.y = mix(p.y,rim.y,gather);
      p.z = mix(p.z,rim.z,gather);
      const radius = Math.hypot(p.x,p.z);
      p.x += ease*p.x/radius;
      p.z += ease*p.z/radius;
      return p;
    }
    function shell(t,u) {
      const y = mix(hemTop-.003,seamHeight(u),t);
      return bodyPoint(y,sign*panelAngle(u,y));
    }
    halves.push({shell,shoulder,collar,facing});
    // The raglan seams start inside the sleeve caps and run up to the collar.
    for (const [start,end] of [[.32,.18],[.68,.82]]) {
      stroke(color.seam,pointList(13,t => shoulder(t,mix(start,end,t),.002)),.0016,18);
    }
    stroke(color.stitch,pointList(17,t=>shoulder(0,.40+.60*t,.002)),.0014,25);
    // A turn-under at the neck closes the space behind the standing collar.
    band(color.lining,2,25,(t,u)=>{
      const p=lower.getPoint(1-u);
      const turn=t*THREE.MathUtils.smoothstep(u,0,.18);
      p.x*=1-.42*turn; p.z*=1-.42*turn; p.y-=.012*turn;
      return p;
    });
    // The two leaves stand away from the neck. Roll the top over the dark
    // facing and turn the zipper up each vertical end, leaving the throat open.
    band(color.tape,7,1,(t,u)=>facing(1,t,.005*u));
    band(color.tape,7,2,(t,u)=>facing(1-.012*u,t,-.002));
    stroke(color.edge,pointList(20,t=>collar(t,1)),.0024,29);
    stroke(color.stitch,pointList(22,t=>collar(t,.91)),.0011,26);
    stroke(color.seam,pointList(22,t=>collar(t,.012)),.0021,26);
    stroke(color.zip,pointList(9,t=>facing(1,t,-.003)),.0024,15,true);
    stroke(color.stitch,pointList(9,t=>facing(.978,t,-.001)),.0011,15);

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
    stripOnFront(color.lining,.107,.285,t=>pocketZ(t)-sign*.008,.013,.008,22);
    stripOnFront(color.pocket,.109,.283,t=>pocketZ(t)+sign*.006,.023,.011,22);
    stroke(color.stitch,pointList(17,t=>front(mix(.112,.280,t),pocketZ(t)+sign*.014,.013)),.00125,23);
    for (const t of [0,1]) {
      const y = mix(.108,.283,t), z = pocketZ(t);
      stroke(color.seam,[front(y,z-.014,.011),front(y+.002,z,.012),front(y+.003,z+.013,.011)],.002,4);
    }

    // Show the underside of the facing around the unzipped opening.
    band(color.lining,24,3,(t,u)=>{
      const y=mix(hemBottom,.537,t);
      const p=front(y,sign*(opening(y)-u*.0025),.001);
      p.x-=.016*u;
      return p;
    });
    stripOnFront(color.tape,hemBottom,.537,(_t,y)=>sign*(opening(y)+.0015),.007,.0047,28);
    stroke(color.zip,pointList(23,t=>{
      const y = mix(hemBottom,.537,t);
      return front(y,sign*(opening(y)-.0015),.0067);
    }),.0021,40,true);
    stroke(color.stitch,pointList(19,t=>{
      const y = mix(hemBottom+.006,.535,t);
      return front(y,sign*(opening(y)+.012),.0046);
    }),.00108,24);
  }

  const half=u=>halves[u<.5?1:0];
  const across=u=>1-Math.abs(2*u-1);
  band(color.shell,35,64,(t,u)=>half(u).shell(t,across(u)));
  band(color.yoke,15,64,(t,u)=>half(u).shoulder(t,across(u)));
  band(color.lapel,52,5,(t,u)=>half(t).collar(1-across(t),u));
  band(color.lining,52,5,(t,u)=>half(t).facing(1-across(t),u,.005));
  band(color.edge,52,1,(t,u)=>half(t).facing(1-across(t),1,.005*u));

  // The left chest welt and the orange double cord are visible in profile,
  // including the little gap between the fabric and the lower knot.
  const welt=(t,u,lift)=>front(.404-.008*t+.028*u,-.096-.104*t,lift);
  band(color.pocket,4,16,(u,t)=>welt(t,u,.005+.002*Math.sin(Math.PI*u)));
  band(color.lining,2,16,(u,t)=>welt(.05+.9*t,.30+.40*u,.008));
  stroke(color.stitch,pointList(13,t=>welt(t,.96,.006)),.0011,16);
  stroke(color.zip,pointList(13,t=>welt(.06+.88*t,.50,.009)),.0019,16,true);
  const pivot=welt(.14,.5,.012);
  const eye=new THREE.TorusGeometry(.006,.0022,5,12);
  eye.scale(1,1.70,1); eye.rotateY(Math.PI/2);
  add(color.hardware,eye,true).position.copy(pivot).y-=.008;
  const cord=(t,dz=0)=>pivot.clone().add(v(.004+.006*Math.sin(Math.PI*t),-.018-.070*t,dz-.009*t));
  for(const s of [-1,1]) {
    stroke(color.cord,pointList(10,t=>cord(t,s*(.0027+.0018*Math.sin(Math.PI*t)))),.0032,13);
  }
  for(const t of [.03,.94]) {
    stroke(color.knot,pointList(18,u=>{
      const a=1.7*fullTurn*u;
      return cord(t+.094*u,.0069*Math.cos(a)).add(v(.0053*Math.sin(a),0,0));
    }),.0034,22);
  }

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

  const jacket = new THREE.Group();
  for (const group of [fabric,hardware]) {
    const pieces = group.children.map(mesh=>mesh.geometry);
    // A little baked occlusion keeps the side seams and shadows beneath the
    // collar readable even on render paths which omit realtime shadows.
    batchStatic(group,0,(x,y,z)=>{
      const underarm=THREE.MathUtils.smoothstep(Math.abs(z),.133,.223)
        * (1-THREE.MathUtils.smoothstep(y,.391,.543));
      return 1-.15*underarm-.11*Math.exp(-((y-.611)**2)/.00086);
    });
    pieces.forEach(geo=>geo.dispose());
    jacket.add(...group.children.slice());
  }
  for (const mat of [...fabrics.values(),...metals.values()]) mat.dispose();
  jacket.name = 'Sand stand-collar blouson';
  jacket.children.forEach(fitSeatedHem);
  return jacket;
}

// As the thighs lift the front of the jacket rides up over the lap. Use one
// displacement field for shell, knit, seams and hardware so none can detach.
// The back stays flat against the seat and the collar is outside this field.
function fitSeatedHem(mesh) {
  const g=mesh.geometry;
  const {position}=g.attributes;
  const delta=new THREE.BufferAttribute(new Float32Array(3*position.count),3);
  let active=false;
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i);
    const front=THREE.MathUtils.smoothstep(x,-.10,.094);
    const lift=front*(1-THREE.MathUtils.smoothstep(y,.046,.299));
    if (!lift) continue;
    delta.setXYZ(i,.012*lift,.074*lift,0);
    active=true;
  }
  if (!active) return;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[delta];
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
  mesh.userData.seatedHem=true;
}

export function createHeroTorso() {
  jacketTemplate ??= buildJacket();
  return jacketTemplate.clone(true);
}
