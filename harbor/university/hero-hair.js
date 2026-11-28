import * as THREE from 'three';

// Cross sections follow the head sculpture. The longitude starts at the forehead.
const skull = [
  [.10, .143, -.133, .150], [.12, .150, -.145, .157], [.18, .160, -.180, .178],
  [.225, .154, -.200, .184], [.270, .157, -.205, .190], [.320, .151, -.198, .187],
  [.365, .126, -.178, .167], [.403, .086, -.150, .130], [.430, .040, -.108, .076],
  [.441, -.032, -.046, .016], [.443, -.040, -.040, 0]
];

// A short temple in front of the ear, a cutout over the ear, then a low nape.
const hairline = [
  [0, .309], [.30, .296], [.64, .288], [.91, .272], [1.06, .254],
  [1.16, .231], [1.255, .195], [1.34, .231], [1.46, .254], [1.65, .261],
  [1.81, .251], [2.02, .202], [2.19, .174], [2.40, .166], [2.72, .139],
  [3.00, .149], [Math.PI, .143]
];

const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const tau = Math.PI * 2;
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

function rimHeight(angle) {
  const theta = wrap(angle);
  const a = Math.abs(theta);
  let i = 1;
  while (i < hairline.length - 1 && a > hairline[i][0]) i++;
  const [a0, y0] = hairline[i - 1], [a1, y1] = hairline[i];
  const k = (a - a0) / (a1 - a0);
  const temple = mix(y0, y1, k * k * (3 - 2 * k));
  const part = .027 * Math.exp(-Math.pow((theta + .64) / .36, 2));
  const forelock = .022 * Math.exp(-Math.pow((theta - .28) / .32, 2));
  const nape = a > 1.94 ? .004 * Math.sin(11 * theta + .8) : 0;
  return temple + part - forelock - .006 * Math.sin(3 * theta) + nape;
}

function scalp(theta, latitude) {
  const rim = rimHeight(theta);
  // Equal latitude intervals produce close-spaced rows over the rounded crown.
  const arc = Math.sin(clamp(latitude, -.12, 1) * Math.PI / 2);
  const bareY = mix(rim, .443, arc);
  let i = 1;
  while (i < skull.length - 1 && bareY > skull[i][0]) i++;
  const lower = skull[i - 1], upper = skull[i];
  const f = clamp((bareY - lower[0]) / (upper[0] - lower[0]), 0, 1);
  const front = mix(lower[1], upper[1], f), back = mix(lower[2], upper[2], f);
  const halfWidth = mix(lower[3], upper[3], f);
  const c = Math.cos(theta), s = Math.sin(theta);
  const lift = Math.max(0, latitude);
  const atCrown = Math.sin(lift * Math.PI);
  const padding = .008 * Math.cos(lift * Math.PI / 2) + .021 * atCrown;
  const part = Math.exp(-Math.pow(wrap(theta + .75 + .52 * lift) / .15, 2));
  const quiff = .025 * atCrown * Math.max(0, c * .88 + s * .38);
  const y = bareY + .046 * lift * lift + quiff - .014 * atCrown * part;
  return new THREE.Vector3(
    (front + back) / 2 + ((front - back) / 2 + padding) * c + .004 * lift,
    y,
    (halfWidth + padding) * s + .007 * lift
  );
}

function scalpNormal(theta, latitude) {
  const up = scalp(theta, latitude + .001).sub(scalp(theta, latitude - .001));
  const around = scalp(theta + .002, latitude).sub(scalp(theta - .002, latitude));
  return up.cross(around).normalize();
}

// Paths are laid by hand, from the part/cowlick to the tapered tips. Adjacent
// waves have separate crests and slightly overlap like broad locks of hair.
const locks = [
  // Long side of the part. The lowest lock breaks the front hairline.
  [.028, .006, [[-.65,.11],[-.55,.20],[-.31,.21],[-.04,.13],[.21,-.045]]],
  [.047, .013, [[-.76,.22],[-.52,.37],[-.14,.36],[.20,.19],[.43,-.081]]],
  [.021, .006, [[-.10,.37],[.18,.36],[.43,.26],[.58,.13],[.63,-.024]]],
  [.055, .014, [[-.89,.46],[-.55,.63],[-.01,.62],[.58,.39],[.84,.012]]],
  [.027, .006, [[-.66,.62],[-.35,.73],[.23,.69],[.73,.47],[1.08,.19]]],
  [.047, .011, [[-1.24,.69],[-.89,.83],[-.12,.84],[.86,.64],[1.59,.25]]],
  // Short side, swept back from the open part into the temple.
  [.034, .008, [[-.69,.09],[-.92,.23],[-1.08,.18],[-1.16,.10],[-1.255,-.038]]],
  [.021, .005, [[-.77,.25],[-.99,.34],[-1.12,.30],[-1.24,.20],[-1.37,.105]]],
  [.044, .011, [[-.96,.40],[-1.24,.54],[-1.46,.43],[-1.55,.25],[-1.59,.03]]],
  [.034, .007, [[-1.18,.59],[-1.47,.67],[-1.66,.54],[-1.80,.32],[-1.91,.21]]],
  // The crown rotates into the back. Short overlapping nape locks interrupt
  // the silhouette from both rear quarters at the university-island camera.
  [.049, .012, [[-1.43,.74],[-1.86,.71],[-2.09,.52],[-2.20,.31],[-2.09,.13]]],
  [.028, .006, [[-1.72,.74],[-2.09,.68],[-2.32,.50],[-2.37,.32],[-2.32,.26]]],
  [.044, .010, [[-2.10,.83],[-2.64,.69],[-2.79,.48],[-2.69,.20],[-2.51,-.018]]],
  [.030, .006, [[-2.38,.78],[-2.93,.63],[-3.03,.49],[-2.95,.36],[-2.79,.25]]],
  [.053, .013, [[-2.77,.83],[-3.39,.69],[-3.48,.51],[-3.35,.30],[-3.07,.104]]],
  [.024, .008, [[-3.52,.45],[-3.50,.34],[-3.40,.23],[-3.14,.13],[-2.97,-.024]]],
  [.042, .010, [[2.18,.79],[2.02,.64],[2.16,.48],[2.45,.28],[2.59,.16]]],
  [.027, .006, [[2.13,.53],[2.17,.40],[2.34,.30],[2.48,.16],[2.66,.014]]],
  [.034, .009, [[1.42,.71],[1.68,.54],[1.69,.40],[1.72,.29],[1.84,.08]]],
  [.026, .006, [[.97,.46],[1.17,.35],[1.30,.20],[1.29,.09],[1.24,-.024]]]
];

let sharedGeometry;
const material = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: .72, metalness: .025
});
material.name = 'Hero · chestnut-black hair';

function sculptHair() {
  const positions = [], colors = [], indices = [];
  const shadow = new THREE.Color(0x171b23), middle = new THREE.Color(0x2d3039);
  const ridge = new THREE.Color(0x59514d);
  const color = new THREE.Color();
  function vertex(p, c) {
    const index = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    colors.push(c.r, c.g, c.b);
    return index;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }

  const sides = 72, rings = 14;
  for (let j = -1; j < rings; j++) {
    const t = Math.max(0, j / rings);
    for (let i = 0; i < sides; i++) {
      const angle = tau * i / sides;
      const point = scalp(angle, t);
      if (j < 0) {
        point.x -= .012 * Math.cos(angle);
        point.z -= .012 * Math.sin(angle);
        point.y += .0005;
      }
      const warmth = .23 + t * .54 + .08 * Math.cos(angle - .7);
      const v = vertex(point, color.copy(shadow).lerp(middle, warmth));
      if (j > -1) {
        const next = i === sides - 1 ? v + 1 - sides : v + 1;
        quad(v - sides, v, next, next - sides);
      }
    }
  }
  const top = vertex(scalp(0, 1), middle);
  for (let i = 0; i < sides; i++) {
    indices.push(top - sides + i, top, top - sides + (i + 1) % sides);
  }

  const rows = 13;
  for (const [lockIndex, [width, relief, points]] of locks.entries()) {
    const path = new THREE.CatmullRomCurve3(points.map(([a, t]) => new THREE.Vector3(a, t, 0)));
    const variation = .18 + .16 * Math.sin(lockIndex * 2.4);
    const broad = width >= .038;
    const cols = broad ? 10 : 5;
    for (let j = 0; j <= rows; j++) {
      const f = j / rows;
      const {x: theta, y: t} = path.getPoint(f);
      const before = path.getPoint(Math.max(0, f - .002));
      const after = path.getPoint(Math.min(1, f + .002));
      const tangent = scalp(after.x, after.y).sub(scalp(before.x, before.y)).normalize();
      const normal = scalpNormal(theta, t);
      const lateral = new THREE.Vector3().crossVectors(normal, tangent).normalize();
      // Carry the width around the head itself. A planar strip would lift off
      // the scalp along the tight curvature of the whorl and the forehead.
      const du = scalp(theta + .001, t).sub(scalp(theta - .001, t)).multiplyScalar(500);
      const dv = scalp(theta, t + .001).sub(scalp(theta, t - .001)).multiplyScalar(500);
      const uu = du.lengthSq(), vv = dv.lengthSq(), uv = du.dot(dv);
      const determinant = Math.max(uu * vv - uv * uv, 1e-8);
      const sideU = (vv * lateral.dot(du) - uv * lateral.dot(dv)) / determinant;
      const sideV = (uu * lateral.dot(dv) - uv * lateral.dot(du)) / determinant;
      // One edge is heavier. The roots settle into the part and the tip has a
      // little free length, so the quiff reads in profile as well as in front.
      const envelope = Math.pow(Math.sin(Math.PI * Math.pow(f, .84)), .84);
      const halfWidth = width * (.009 + .991 * envelope);
      const depth = relief * (.02 + .98 * envelope);
      for (let i = 0; i <= cols; i++) {
        const u = i * 2 / cols - 1;
        const localTheta = theta + clamp(u * halfWidth * sideU, -.65, .65);
        const localT = clamp(t + clamp(u * halfWidth * sideV, -.22, .22), -.115, .978);
        const crest = Math.pow(Math.max(0, 1 - u * u), 1.32) * (1 - u * .25);
        const crease = broad ? Math.exp(-75 * Math.pow(u - .22 - .10 * Math.sin(f * 4 + lockIndex), 2)) : 0;
        const lift = depth * (crest - .17 * crease) - .0017;
        const q = scalp(localTheta, localT).addScaledVector(scalpNormal(localTheta, localT), lift);
        const glint = Math.exp(-15 * Math.pow(u + .22 + .15 * f, 2));
        const smallerGlint = broad ? .12 * Math.exp(-65 * Math.pow(u - .42, 2)) * envelope : 0;
        color.copy(shadow).lerp(middle, .32 + .36 * t - .19 * crease)
          .lerp(ridge, (variation + .18 * t) * glint + smallerGlint);
        const v = vertex(q, color);
        if (j && i) quad(v - cols - 2, v - 1, v, v - cols - 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function addHeroHair(group) {
  sharedGeometry ??= sculptHair();
  const hair = new THREE.Mesh(sharedGeometry, material);
  hair.name = 'Hero · side-parted waves';
  hair.castShadow = hair.receiveShadow = true;
  group.add(hair);
}
