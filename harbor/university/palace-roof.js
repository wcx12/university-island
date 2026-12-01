import * as THREE from 'three';

const gold = '#edbb65', bronze = '#a76b36', vermilion = '#944b37', jade = '#225b57';
const tileLow = new THREE.Color('#266364'), tileHigh = new THREE.Color('#66ad97');
const tiers = [
  {width:5.86,depth:3.66,crownWidth:3.18,crownDepth:1.27,eave:3.68,crown:5.30,curl:.66},
  {width:4.48,depth:2.57,crownWidth:1.80,crownDepth:.055,eave:6.46,crown:8.48,curl:.78},
];

// Each face runs clockwise around the eaves. The outer corners sweep up while
// the central spans remain low; the hips share exactly the same end profile.
function surface(tier, face, u, t) {
  const width = THREE.MathUtils.lerp(tier.width, tier.crownWidth, t);
  const depth = THREE.MathUtils.lerp(tier.depth, tier.crownDepth, t);
  const x = [u * width, width, -u * width, -width][face];
  const z = [depth, -u * depth, -depth, u * depth][face];
  const upsweep = tier.curl * Math.pow(Math.abs(u), 4) * (1 - t) ** 2;
  const y = tier.eave + (tier.crown - tier.eave) * (.29 * t + .71 * t * t) + upsweep;
  return new THREE.Vector3(x, y, z);
}

function grid(columns, rows, sample, reverse = false) {
  const positions = [], colors = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const {point, color} = sample(i, j);
      positions.push(point.x, point.y, point.z);
      if (color) colors.push(color.r, color.g, color.b);
      if (i && j) {
        const d = j * (columns + 1) + i;
        const a = d - columns - 2, b = a + 1, c = d - 1;
        if (reverse) indices.push(a,c,b, b,c,d);
        else indices.push(a,b,c, b,d,c);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function tiledFace(tier, face) {
  const count = Math.round((face % 2 ? tier.depth : tier.width) * 2 / .37);
  const columns = count * 4, courses = 7;
  const tint = new THREE.Color();
  return grid(columns, courses * 2, (i, j) => {
    const u = 2 * i / columns - 1;
    // Two stations per tile course form a short projecting lip. Four across
    // each half-round barrel give the glazed rows an actual relief and edge.
    const t = (Math.floor(j / 2) + (j % 2 ? .18 : 0)) / courses;
    const point = surface(tier, face, u, t);
    const barrel = ((1 + Math.cos(i * Math.PI / 2)) / 2) ** 2;
    const lip = j % 2 ? 0 : .012;
    point.y += (.039 * barrel + lip) * (1 - .32 * t);
    const tone = .17 + .40 * barrel + .16 * t + (j % 2 ? 0 : .06);
    return { point, color: tint.lerpColors(tileLow, tileHigh, tone) };
  });
}

function tube(kit, root, points, radius, color, subdivisions = points.length * 2) {
  const path = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(path, subdivisions, radius, 7, false);
  return kit.solid(root, geometry, color, 0, 0, 0);
}

function roofTier(kit, root, tier, glaze) {
  for (let face = 0; face < 4; face++) {
    const tiles = new THREE.Mesh(tiledFace(tier,face), glaze);
    tiles.castShadow = tiles.receiveShadow = true;
    root.add(tiles);

    // The ceiling is viewed from underneath the gallery, so the underside
    // has its own inward-facing surface and the fascia closes its outer edge.
    const soffit = grid(12, 5, (i,j) => {
      const point = surface(tier,face,i / 6 - 1,j / 5);
      point.y -= .19;
      return {point};
    }, true);
    kit.solid(root, soffit, vermilion, 0, 0, 0);
    const fascia = grid(24, 1, (i,j) => {
      const point = surface(tier,face,i / 12 - 1,0);
      point.y -= j ? 0 : .19;
      return {point};
    });
    kit.solid(root, fascia, '#334f50', 0, 0, 0);

    const border = Array.from({length:13}, (_,i) => surface(tier,face,i / 6 - 1,0));
    tube(kit,root,border,.045,gold,30);
    const shadowLine = border.map(p => p.clone().add(new THREE.Vector3(0,-.15,0)));
    tube(kit,root,shadowLine,.032,bronze,30);

    const hip = Array.from({length:8}, (_,i) => surface(tier,face,1,i / 7));
    for (const p of hip) p.y += .065;
    tube(kit,root,hip,.09,jade,14);
    for (const p of hip) p.y += .075;
    tube(kit,root,hip,.041,gold,14);

    const corner = border.at(-1);
    const dx = Math.sign(corner.x), dz = Math.sign(corner.z);
    const sweep = [[-.26,-.06],[-.08,-.01],[.11,.075],[.23,.27],[.25,.45]]
      .map(([r,h]) => new THREE.Vector3(corner.x + dx * r,corner.y + h,corner.z + dz * r));
    tube(kit,root,sweep,.058,gold,10);
    const bx = corner.x - dx * .09, bz = corner.z - dz * .09;
    kit.cyl(root,bx,corner.y - .24,bz,.014,.014,.25,bronze,6);
    kit.cyl(root,bx,corner.y - .41,bz,.055,.128,.17,gold,8);
    kit.cyl(root,bx,corner.y - .50,bz,.126,.126,.027,bronze,8);
    kit.cyl(root,bx,corner.y - .56,bz,.024,.043,.095,gold,8);
  }
}

// Paired swallow-tailed ridge ornaments have a folded silhouette even in
// profile. The scroll and the pearl catch the sun separately from the enamel.
function ridgeEnd(kit, root, x, y, side, distant = false) {
  const end = new THREE.Group();
  end.position.set(x,y,0);
  end.scale.x = side;
  root.add(end);
  const shape = new THREE.Shape();
  shape.moveTo(-.27,0);
  shape.quadraticCurveTo(-.04,.10,-.13,.38);
  shape.quadraticCurveTo(.06,.33,.14,.18);
  shape.quadraticCurveTo(.42,.46,.51,.88);
  shape.quadraticCurveTo(.67,.67,.57,.37);
  shape.quadraticCurveTo(.79,.49,.86,.67);
  shape.quadraticCurveTo(.86,.26,.62,.10);
  shape.quadraticCurveTo(.48,-.07,.18,-.05);
  shape.closePath();
  kit.solid(end,new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,curveSegments:distant ? 1 : 5}),gold,0,0,-.06);
  if (distant) return;
  for (const z of [-.067,.067]) {
    const curl = [[.01,.055],[.25,.13],[.39,.28],[.49,.49]]
      .map(([px,py]) => new THREE.Vector3(px,py,z));
    tube(kit,end,curl,.020,bronze,7);
  }
}

export function addPalaceRoof(kit, cover) {
  const roof = new THREE.Group();
  roof.name = 'Double-eaved glazed palace roof';
  roof.position.set(-.38,0,-1.64);
  cover.add(roof);
  const glaze = new THREE.MeshStandardMaterial({
    vertexColors:true, color:0xffffff, roughness:.40, metalness:.14
  });
  for (const tier of tiers) roofTier(kit,roof,tier,glaze);
  kit.box(roof,0,8.52,0,3.78,.17,.23,jade);
  kit.box(roof,0,8.62,0,3.86,.061,.27,gold);
  for (const side of [-1,1]) ridgeEnd(kit,roof,side * 1.74,8.61,side);
  kit.cyl(roof,0,8.73,0,.13,.23,.18,bronze,12);
  kit.cyl(roof,0,8.86,0,.12,.18,.10,gold,12);
  kit.solid(roof,new THREE.SphereGeometry(.17,14,10),'#f7d792',0,9.04,0);
  kit.cyl(roof,0,9.25,0,.01,.063,.15,gold,10);
}

// Seen from across the island the continuous gold edges and the curled
// silhouette survive; the individual tile ribs are smaller than a pixel.
export function addDistantPalaceRoof(kit, cover) {
  const roof = new THREE.Group();
  roof.name = 'Distant glazed palace roof';
  roof.position.set(-.38,0,-1.64);
  cover.add(roof);
  for (const tier of tiers) {
    for (let face = 0; face < 4; face++) {
      const tiles = grid(8,4,(i,j) => ({point:surface(tier,face,i / 4 - 1,j / 4)}));
      kit.solid(roof,tiles,'#387c70',0,0,0);
      const border = Array.from({length:9}, (_,i) => surface(tier,face,i / 4 - 1,0));
      const lip = grid(8,1,(i,j) => {
        const p = border[i].clone();
        if (j) { p.x *= .983; p.z *= .983; }
        p.y += j ? .043 : -.06;
        return {point:p};
      });
      kit.solid(roof,lip,gold,0,0,0);
      const hip = Array.from({length:5}, (_,i) => surface(tier,face,1,i / 4));
      for (const p of hip) p.y += .046;
      tube(kit,roof,hip,.067,gold,4);
      const p = border.at(-1);
      const tip = new THREE.Vector3(p.x + Math.sign(p.x) * .25,p.y + .42,p.z + Math.sign(p.z) * .25);
      kit.beam(roof,p.toArray(),tip.toArray(),.065,gold);
    }
  }
  kit.box(roof,0,8.57,0,3.86,.16,.25,gold);
  for (const side of [-1,1]) ridgeEnd(kit,roof,side * 1.74,8.61,side,true);
  kit.cyl(roof,0,8.76,0,.14,.24,.23,bronze,6);
  kit.solid(roof,new THREE.IcosahedronGeometry(.18,0),'#f7d792',0,9.03,0);
}
