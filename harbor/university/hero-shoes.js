import * as THREE from 'three';

// X is toe-ward. The last and all its applied panels use the same cross sections.
// [x, half-width, lateral offset, sole lift, crown height above axle]
const last = [
  [-.120, .001, -.001, .006, -.045], [-.116, .030, -.001, .004, .002],
  [-.104, .056, -.002, .002, .039], [-.083, .068, -.003, 0, .054],
  [-.055, .073, -.004, 0, .057], [-.022, .070, -.005, .003, .061],
  [ .014, .068, -.001, .005, .061], [ .049, .070, .003, .003, .045],
  [ .082, .077, .006, 0, .024], [ .116, .085, .008, 0, .007],
  [ .145, .083, .009, .002, -.005], [ .170, .075, .008, .005, -.014],
  [ .191, .061, .002, .010, -.021], [ .209, .039, -.003, .015, -.026],
  [ .219, .001, -.008, .020, -.032],
];
const palette = {
  tread: '#80543c', welt: '#ac774e', rubber: '#e4e6dc', foxing: '#c9d0c7',
  upper: '#d0d6c9', saddle: '#345d5b', toe: '#a5aea5', heel: '#294b50',
  inlay: '#74958c', accent: '#cf9460', binding: '#355556',
  tongue: '#c2cabd', eyelet: '#9b8e72', lace: '#f1ede1',
};
const vector = (x, y, z) => new THREE.Vector3(x, y, z);
const colors = new Map(Object.values(palette).map(color => [color, new THREE.Color(color)]));
const shoeMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: .83, metalness: .015,
});
const shoes = new Map();

// Monotone tangents round the last without overshooting its narrow toe and heel.
const tangents = last.map((row, i) => row.slice(1).map((value, j) => {
  const previous = last[i-1], next = last[i+1];
  const before = previous && (value - previous[j+1]) / (row[0] - previous[0]);
  const after = next && (next[j+1] - value) / (next[0] - row[0]);
  if (!previous) return after;
  if (!next) return before;
  return before*after > 0 ? 2*before*after/(before+after) : 0;
}));
const stations = last.flatMap(([x], i) => i+1 === last.length ? [x] : [x, (x+last[i+1][0])/2]);
function section(x) {
  let i = 1;
  while (i < last.length - 1 && x > last[i][0]) i++;
  const a = last[i - 1], b = last[i];
  const t = THREE.MathUtils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  const dt = b[0] - a[0], s = 1-t;
  return a.slice(1).map((value, j) => s*s*(1+2*t)*value + t*t*(3-2*t)*b[j+1]
    + dt*(s*s*t*tangents[i-1][j] - t*t*s*tangents[i][j]));
}

// An angle of zero follows the lateral welt, pi/2 the tongue, pi the medial welt.
function leather(x, angle, relief = 0) {
  const [width, center, lift, crown] = section(x);
  const base = -.063 + lift;
  const rise = Math.max(0, Math.sin(angle));
  return vector(x, base + (crown - base) * Math.pow(rise, .77) + relief * rise,
    center + ((width * .968) * (1 + .025 * rise) + relief) * Math.cos(angle));
}

function buildShoe() {
  const position = [], index = [], color = [];
  function append(point, pigment) {
    position.push(point.x, point.y, point.z);
    const tint = colors.get(pigment);
    color.push(tint.r, tint.g, tint.b);
  }
  function patch(rows, cols, sample, pigment) {
    const start = position.length / 3;
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        append(sample(i / rows, j / cols), pigment);
        if (i === rows || j === cols) continue;
        const a = start + i * (cols + 1) + j;
        index.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
      }
    }
  }
  function cord(points, radius, pigment, steps, sides = 5) {
    const curve = new THREE.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(steps, false);
    patch(steps, sides, (u, v) => {
      const row = Math.round(u * steps), theta = -v * Math.PI * 2;
      return curve.getPointAt(u)
        .addScaledVector(frames.normals[row], radius * Math.cos(theta))
        .addScaledVector(frames.binormals[row], radius * Math.sin(theta));
    }, pigment);
  }
  function cap(points, invert, pigment) {
    const start = position.length / 3;
    const center = points.reduce((sum, p) => sum.add(p), vector(0,0,0)).divideScalar(points.length);
    append(center, pigment);
    points.forEach(p => append(p, pigment));
    for (let i=0; i<points.length; i++) {
      const a = start+1+i, b = start+1+(i+1)%points.length;
      index.push(start, invert ? b : a, invert ? a : b);
    }
  }
  const xAt = u => stations[Math.round(u * (stations.length-1))];
  const soleRings = [
    [.955, -.063], [-.955, -.063], [-.992, -.065], [-1, -.067], [-1, -.075],
    [-.987, -.079], [-.983, -.083], [-.95, -.089], [.95, -.089],
    [.983, -.083], [.987, -.079], [1, -.075], [1, -.067], [.992, -.065], [.955, -.063],
  ];
  const soleColors = ['rubber','rubber','rubber','rubber','foxing','rubber','welt','tread',
    'welt','rubber','foxing','rubber','rubber','rubber'];
  for (let j = 0; j < soleRings.length - 1; j++) {
    patch(stations.length - 1, 1, (u, v) => {
      const x = xAt(u), [width, center, lift] = section(x);
      const [ratio, height] = soleRings[j + v];
      return vector(x, height + lift, center + width * ratio);
    }, palette[soleColors[j]]);
  }
  for (const x of [stations[0], stations.at(-1)]) {
    const [width, center, lift] = section(x);
    cap(soleRings.slice(0,-1).map(([widthRatio, height]) =>
      vector(x, height + lift, center + widthRatio * width)), x > 0, palette.rubber);
    cap(Array.from({length: 17}, (_, j) => leather(x,j*Math.PI/16)), x > 0, palette.upper);
  }
  // Recesses between these angled rows remain visible in the pedal cycle.
  for (const x of [-.089, -.065, -.041, .026, .052, .077, .102, .128, .153, .176]) {
    for (const wing of [-1, 1]) {
      const treadSection = [[-.006,-.087],[-.005,-.093],[-.003,-.095],[.004,-.095],[.006,-.093],[.007,-.087]];
      const treadPoint = (t, offset, height) => {
        const at = x + offset + t * .012;
        const [width, center, lift] = section(at);
        const bevel = .003 * t*t;
        return vector(at, height + lift + bevel, center + wing * width * (.08 + .80 * t));
      };
      patch(1, treadSection.length - 1, (u, v) => {
        const t = wing < 0 ? u : 1-u;
        const [offset, height] = treadSection[Math.round(v * (treadSection.length - 1))];
        return treadPoint(t, offset, height);
      }, palette.tread);
      for (const t of [0,1]) {
        cap(treadSection.map(([offset,height])=>treadPoint(t,offset,height)), wing*(t ? 1 : -1)<0, palette.tread);
      }
    }
  }
  patch(stations.length - 1, 20, (u, v) => leather(xAt(u), v * Math.PI), palette.upper);
  // The suede toe apron wraps lower at the crown and sweeps back at the sides.
  const apronStart = a => .099 + .052 * Math.sin(a);
  patch(16, 20, (u, v) => {
    const a = Math.PI * v, x = THREE.MathUtils.lerp(apronStart(a), last.at(-1)[0], 1-(1-u)*(1-u));
    return leather(x, a, .0020);
  }, palette.toe);
  cord(Array.from({length: 13}, (_, j) => {
    const a = Math.PI * j / 12;
    return leather(apronStart(a) + .003, a, .0020);
  }), .0007, palette.upper, 16);
  // The running saddle climbs from the welt towards the eyestay. An exposed
  // wedge of ivory separates it from the sculpted counter at the heel.
  function sidePanel(side, left, right, lower, upper, relief, pigment) {
    patch(10, 4, (u, v) => {
      const t = side === 1 ? v : 1-v;
      const angle = THREE.MathUtils.lerp(lower(u), upper(u), t);
      const x = THREE.MathUtils.lerp(left(t), right(t), u);
      return leather(x, side === 1 ? angle : Math.PI - angle, relief);
    }, pigment);
  }
  for (const side of [-1, 1]) {
    sidePanel(side, t => -.115 + .011*t, t => -.048 - .023*t,
      () => .010, u => .94 - .13*u, .0017, palette.heel);
    sidePanel(side, t => -.045 + .069*t*t, t => .021 + .060*t,
      u => .045 + .055*u*u, u => .85 + .12*u,
      .0028, palette.saddle);
    sidePanel(side, t => -.056 + .022*t, t => .083 + .007*t,
      u => .15 + .43*u*u, u => .23 + .48*u*u, .0036, palette.inlay);
    sidePanel(side, t => -.111 + .004*t, t => -.069 + .002*t,
      u => .61 + .04*u, u => .73 + .04*u, .0030, palette.accent);
    sidePanel(side, t => -.001 - .006*t, t => .110 - .001*t,
      () => .85, () => 1.16, .0036, palette.binding);
    // A punched arc on each side of the vamp follows the contour of the toe.
    for (let j=0; j<3; j++) {
      const x=.147+.006*j, angle=Math.PI/2+side*(.24+.16*j);
      const dots=Array.from({length:7}, (_,k) => {
        const t=Math.PI*2*k/7;
        return leather(x+.0024*Math.cos(t), angle+.023*Math.sin(t), .0027);
      });
      cap(dots,false,palette.saddle);
    }
  }
  // The padded collar sits below the sock that moves with the shin.
  patch(8, 8, (u, v) => leather(-.004 + .117*u,
    Math.PI/2 + (v-.5) * (.83 + .14*u), .0034), palette.tongue);
  const collar = [
    [.026,.070,.062], [.048,.071,.064], [.057,.068,.060],
    [.058,.060,.052], [.047,.056,.049],
  ];
  patch(collar.length - 1, 20, (u, v) => {
    const [y, depth, width] = collar[Math.round(u * (collar.length-1))];
    const a = Math.PI*2*v;
    return vector(-.033 + depth * Math.cos(a),
      y - .010 * Math.pow(Math.abs(Math.sin(a)),3), -.002 + width*Math.sin(a));
  }, palette.binding);
  // Both ends of the folded heel tab are sewn into the counter below its collar.
  const pullPath = new THREE.CatmullRomCurve3([
    vector(-.109,.019,0),vector(-.111,.043,0),vector(-.104,.061,0),
    vector(-.099,.056,0),vector(-.100,.038,0),
  ]);
  patch(10,4,(u,v)=>{
    const [depth,across]=[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]][Math.round(v*4)];
    const point=pullPath.getPointAt(u), tangent=pullPath.getTangentAt(u);
    return point.add(vector(tangent.y*.0014*depth,-tangent.x*.0014*depth,.009*across-.002));
  },palette.accent);

  const rows = [.032, .054, .076, .098];
  const eyeAngle = x => 1.0 + (x-.028)*.6;
  for (const x of rows) {
    for (const side of [-1, 1]) {
      const a = side === 1 ? eyeAngle(x) : Math.PI - eyeAngle(x);
      const ring = Array.from({length: 9}, (_, i) => {
        const t = i * Math.PI / 4;
        return leather(x + .0040*Math.cos(t), a + .047*Math.sin(t), .0042);
      });
      cord(ring, .00115, palette.eyelet, 10, 4);
    }
  }
  for (let i = 0; i < rows.length-1; i++) {
    for (const side of [-1, 1]) {
      const crosses = [];
      for (let j = 0; j < 7; j++) {
        const t = j/6, x = THREE.MathUtils.lerp(rows[i], rows[i+1], t);
        const a = THREE.MathUtils.lerp(eyeAngle(rows[i]), Math.PI-eyeAngle(rows[i+1]), t);
        crosses.push(leather(x, side === 1 ? a : Math.PI-a,
          .0048 + Math.sin(Math.PI*t) * (side === 1 ? .0069 : .0022)));
      }
      cord(crosses, .0025, palette.lace, 8);
    }
  }
  for (const side of [-1, 1]) {
    const bow = [[.032,.55,.0045],[.036,.27,.009],[.038,.015,.012],
      [.032,.26,.019],[.028,.48,.020],[.031,.55,.013],[.037,.30,.011],
      [.038,.018,.014],[.044,.19,.013],[.050,.35,.008]];
    cord(bow.map(([x, angle, lift]) => leather(x, Math.PI/2 + side*angle, lift)),
      .0026, palette.lace, 18);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createHeroShoe(side) {
  if (!shoes.size) {
    const outerRight = buildShoe(), outerLeft = outerRight.clone();
    outerLeft.scale(1, 1, -1);
    const indices = outerLeft.index.array;
    for (let i = 0; i < indices.length; i += 3) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    }
    shoes.set(1, outerRight);
    shoes.set(-1, outerLeft);
  }
  const shoe = new THREE.Mesh(shoes.get(side < 0 ? -1 : 1), shoeMaterial);
  shoe.name = '海岛步行鞋';
  shoe.castShadow = shoe.receiveShadow = true;
  return shoe;
}
