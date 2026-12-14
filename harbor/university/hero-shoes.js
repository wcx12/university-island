import * as THREE from 'three';

// X is toe-ward. The last and all its applied panels use the same cross sections.
// [x, half-width, lateral offset, sole lift, crown height above axle]
const last = [
  [-.120, .001, -.001, .006, -.045], [-.116, .030, -.001, .004, .002],
  [-.104, .056, -.002, .002, .039], [-.083, .068, -.003, 0, .054],
  [-.055, .073, -.004, 0, .057], [-.022, .070, -.005, .003, .061],
  [ .014, .068, -.001, .005, .061], [ .049, .070, .003, .003, .045],
  [ .082, .075, .005, 0, .026], [ .116, .080, .007, 0, .012],
  [ .145, .080, .007, .002, .004], [ .170, .073, .006, .005, -.001],
  [ .191, .060, .002, .010, -.007], [ .209, .037, -.002, .015, -.014],
  [ .219, .001, -.008, .020, -.032],
];
const palette = {
  tread: '#9f7544', welt: '#cb9958', rubber: '#fff1d9', foxing: '#e2d0b3',
  upper: '#fbf3df', quarter: '#eee1c9', heel: '#222b45', lining: '#484c5a',
  tongue: '#ccbb9b', eyelet: '#baa670', lace: '#fffaf0', stitch: '#bca98c',
  laceShadow:'#b3a28e', accent:'#db9e41', suede:'#e5d1b3',
  loop:'#252d44', binding:'#e4b661',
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
  // Two shell halves join at the toe and heel. The elliptical break around the
  // ankle is a real opening with a padded, turned-in leather edge.
  const throatCenter = -.037, throatLength = .067, throatWidth = .049;
  function rimAngle(x) {
    const u = (x - throatCenter) / throatLength;
    const width = section(x)[0];
    const opening = throatWidth * Math.sqrt(Math.max(0, 1-u*u));
    return Math.acos(Math.min(.98,opening/width));
  }
  const half = (side,angle) => side === 1 ? angle : Math.PI-angle;
  for (const side of [-1,1]) {
    patch(stations.length-1,14,(u,v)=>{
      const x = xAt(u);
      return leather(x,half(side,rimAngle(x)*(side === 1 ? v : 1-v)));
    },palette.upper);
    // Each quarter is a single cut of nappa. The leading edge moves forward
    // at the welt and returns towards the first lace, giving the vamp a clean toe.
    const quarterEdge = t => .101 - .049*t + .012*Math.sin(Math.PI*t);
    patch(17,7,(u,v)=>{
      const t = side === 1 ? v : 1-v;
      const x = THREE.MathUtils.lerp(-.113,quarterEdge(t),u);
      const top = Math.min(rimAngle(x),1.00);
      return leather(x,half(side,THREE.MathUtils.lerp(.025,top,t)),.0016);
    },palette.quarter);
    const topstitch=Array.from({length:11},(_,j)=>{
      const t=j/10, x=quarterEdge(t)-.0023;
      return leather(x,half(side,.025+.975*t),.0024);
    });
    cord(topstitch,.00065,palette.stitch,14);
    // The heel tab is suede, with a narrow, turned-under lower edge.
    patch(9,6,(u,v)=>{
      const t=side === 1 ? v : 1-v;
      const x=THREE.MathUtils.lerp(-.118,-.065-.012*t,u);
      const low=.38+.20*u;
      return leather(x,half(side,THREE.MathUtils.lerp(low,rimAngle(x),t)),.0023);
    },palette.heel);
    const bound=Array.from({length:25},(_,j)=>{
      const x=throatCenter-throatLength*Math.cos(Math.PI*j/24);
      return leather(x,half(side,rimAngle(x)),.0022);
    });
    cord(bound,.0029,palette.lining,28,6);
  }

  // A turned suede mudguard cups the toe. Its edge sits slightly above
  // the upper and mirrors the panel seam without flattening the forefoot.
  patch(12,24,(u,v)=>{
    const a=v*Math.PI;
    const x=THREE.MathUtils.lerp(.157-.025*Math.sin(a),.218,u);
    return leather(x,a,.0022*(1-u*u));
  },palette.suede);
  for (const side of [-1,1]) {
    // The side inset forks at the instep. Its two tapered bands follow
    // the changing width of the last instead of floating beside the shoe.
    function inset(u,t,upper,layer) {
      const x=THREE.MathUtils.lerp(upper?-.078:-.058,.083+.013*t,u);
      const curve=upper ? .37+.26*u-.16*Math.sin(4*u) : .09+.10*u;
      const width=upper ? .06+.13*Math.sin(u*2.7) : .05+.10*u;
      return leather(x,half(side,curve+t*width),layer);
    }
    for(const upper of [true,false]) {
      patch(15,3,(u,v)=>inset(u,side>0?v:1-v,upper,.0035),upper?palette.accent:palette.heel);
    }
    // Double reinforcement around the back and a narrow gold tab.
    const line=Array.from({length:13},(_,j)=>{
      const t=j/12,x=-.118+.050*t;
      return leather(x,half(side,.40+.19*t),.0031);
    });
    cord(line,.00085,palette.welt,14);
  }
  // A wraparound toe seam follows the crown instead of cutting straight
  // across it. A recessed line and a turned edge catch light separately.
  const toeStart=a=>.153-.025*Math.sin(a);
  for(const [offset,shade] of [[0,palette.stitch],[.005,palette.lace]]) {
    cord(Array.from({length:19},(_,i)=>{
      const a=i*Math.PI/18;
      return leather(toeStart(a)+offset,a,.002);
    }),.0009,shade,22);
  }

  // Folded webbing rises behind the ankle. It is joined to the heel at both
  // ends, with a clear opening even when the shoe rotates on the pedal.
  const loop=new THREE.CatmullRomCurve3([
    vector(-.114,.001,-.002), vector(-.12,.027,-.002),
    vector(-.124,.042,-.002), vector(-.120,.053,-.002),
    vector(-.111,.047,-.002), vector(-.102,.032,-.002),
  ]);
  function webbing(t,across,depth) {
    const p=loop.getPoint(t), tangent=loop.getTangent(t);
    p.x-=depth*tangent.y; p.y+=depth*tangent.x; p.z+=.012*across;
    return p;
  }
  for (const side of [-1,1]) {
    patch(16,1,(t,u)=>webbing(t,side*(1-2*u),.002*side),palette.loop);
    patch(16,1,(t,u)=>webbing(t,side,.002*side*(2*u-1)),palette.binding);
  }

  // A rounded tongue extends beneath the open front of the collar and a pair
  // of narrow eyestays. Each crossing rides over the previous lace.
  patch(15,8,(u,v)=>{
    const across=2*v-1;
    const x=THREE.MathUtils.lerp(.008+.009*across*across,.114,u);
    return leather(x,Math.PI/2+across*(.51-.16*u),.0028+.0034*(1-u));
  },palette.tongue);
  const eyeAngle = x => .98 + 1.55*(x-.023);
  for(const side of [-1,1]) {
    patch(12,4,(u,v)=>{
      const t=side===1?v:1-v;
      const x=THREE.MathUtils.lerp(.016+.005*t,.106-.007*t,u);
      return leather(x,half(side,eyeAngle(x)+.145*(t-.5)*2),.0039);
    },palette.quarter);
  }
  for(const x of [.026,.044,.062,.080,.098]) {
    const eye=eyeAngle(x);
    for(const side of [-1,1]) {
      const ring=Array.from({length:9},(_,j)=>{
        const t=j*Math.PI/4;
        return leather(x+.0040*Math.cos(t),half(side,eye+.053*Math.sin(t)),.0048);
      });
      cord(ring,.0011,palette.eyelet,10,4);
    }
    if (x<.098) for (const side of [-1,1]) {
      patch(12,4,(u,v)=>{
        const t=side>0?u:1-u;
        const at=x+.018*t, a=THREE.MathUtils.lerp(eye,Math.PI-eyeAngle(x+.018),t);
        const across=1-2*v, lift=.0055+(.006+.002*side)*Math.sin(Math.PI*u);
        return leather(at+across*.0033,half(side,a),lift+.001*(1-across*across));
      },palette.lace);
    }
  }
  for(const sign of [-1,1]) {
    // The loops tie down at the innermost eyelets, clear of the trouser cuff.
    const bow=[[.03,0],[.04,.17],[.055,.29],[.051,.39],[.037,.32],[.03,.1],[.029,0]];
    cord(bow.map(([x,a],i)=>leather(x,Math.PI/2+sign*a,.009+.004*Math.sin(Math.PI*i/6))),
      .0028,palette.lace,17);
    cord([[.030,0],[.042,.3],[.047,.58],[.063,.72]].map(([x,a])=>leather(x,Math.PI/2+sign*a,.009)),
      .0022,palette.lace,9);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.scale(1,1,.935);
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
