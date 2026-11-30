import * as THREE from 'three';

const TAU = Math.PI * 2;
const signedPower = (value, power) => Math.sign(value) * Math.pow(Math.abs(value), power);
const point = (x, y, z) => new THREE.Vector3(x, y, z);
let packGeometry;
let packMaterial;

function sewPack() {
  const positions = [], colors = [], indices = [];
  const dyes = new Map();
  const warmCanvas = 0xbc8036, saddle = 0x79512f, leather = 0x855337;
  const binding = 0x5d4938, webbing = 0xa77642, brass = 0xcf9e60;

  function vertex(p, dye) {
    if (!dyes.has(dye)) dyes.set(dye, new THREE.Color(dye));
    const c = dyes.get(dye);
    colors.push(c.r, c.g, c.b);
    return positions.push(p.x, p.y, p.z) / 3 - 1;
  }

  // Closed contours share their normals around the corner. End caps have a
  // separate rim, so the flat end of a strap does not round over its edge.
  function panels(count, sections, sample, dye) {
    const start = positions.length / 3;
    for (let row = 0; row <= sections; row++) {
      for (let i = 0; i < count; i++) {
        const angle = TAU * i / count;
        vertex(sample(row, angle), typeof dye === 'function' ? dye(row, angle) : dye);
      }
    }
    for (let j = 0; j < sections; j++) {
      for (let i = 0; i < count; i++) {
        const a = start + j * count + i, b = start + j * count + (i + 1) % count;
        indices.push(a, b, a + count, b, b + count, a + count);
      }
    }
    for (const end of [0, sections]) {
      const capStart = positions.length / 3, middle = point(0, 0, 0);
      for (let i = 0; i < count; i++) {
        const angle = TAU * i / count, p = sample(end, angle);
        vertex(p, typeof dye === 'function' ? dye(end, angle) : dye);
        middle.add(p);
      }
      const center = vertex(middle.multiplyScalar(1 / count), typeof dye === 'function' ? dye(end, 0) : dye);
      for (let i = 0; i < count; i++) {
        const a = capStart + i, b = capStart + (i + 1) % count;
        if (end === 0) indices.push(center, b, a);
        else indices.push(center, a, b);
      }
    }
  }

  function softShell(rows, dye, { fold = 0, count = 24, zOffset = 0 } = {}) {
    panels(count, rows.length - 1, (j, a) => {
      const [y, x, rx, rz] = rows[j];
      const c = Math.cos(a), s = Math.sin(a);
      const crease = fold * Math.sin(Math.PI * j / (rows.length - 1)) * Math.cos(3 * a + j * .41);
      return point(x - (rx + crease) * signedPower(c, .58),
        y + crease * .30, zOffset + (rz + crease * .5) * signedPower(s, .57));
    }, dye);
  }

  // A stroke is a solid strip of cut leather or rounded cord. Its width axis
  // follows the path around the shoulder, zipper or fold without twisting.
  function frameAt(curve, axis, t) {
    const tangent = curve.getTangent(t);
    const across = typeof axis === 'function' ? axis(tangent) : point(...axis);
    across.addScaledVector(tangent, -across.dot(tangent));
    if (across.lengthSq() < .015) {
      across.set(0, 1, 0);
      across.addScaledVector(tangent, -across.dot(tangent));
    }
    across.normalize();
    return [curve.getPoint(t), across, tangent.clone().cross(across).normalize()];
  }

  function stroke(points, width, thickness, dye, axis = [0, 0, 1], steps = 12, round = false) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => point(...p)));
    const frames = Array.from({length: steps + 1}, (_, i) => frameAt(curve, axis, i / steps));
    panels(round ? 6 : 8, steps, (i, a) => {
      const [p, across, normal] = frames[i];
      const exponent = round ? 1 : .44;
      return p.clone().addScaledVector(across, width / 2 * signedPower(Math.cos(a), exponent))
        .addScaledVector(normal, thickness / 2 * signedPower(Math.sin(a), exponent));
    }, dye);
  }

  function cord(points, diameter, dye, axis = [1, 0, 0], steps = 10) {
    stroke(points, diameter, diameter, dye, axis, steps, true);
  }

  // Padded back and two folded side gussets. Their darker cloth is visible in
  // profile; the reinforced leather bottom sits proud of the canvas shell.
  softShell([[.047,-.221,.066,.132],[.055,-.229,.086,.157],[.085,-.230,.104,.175],
    [.17,-.233,.108,.182],[.32,-.233,.108,.188],[.43,-.229,.101,.185],
    [.49,-.225,.091,.178],[.525,-.223,.081,.168]], (_, a) => {
    const side = Math.abs(Math.sin(a));
    if (side > .96) return 0xa36e37;
    if (side > .80) return 0xb37b3a;
    return warmCanvas;
  }, { fold: .005 });
  softShell([[.042,-.225,.063,.131],[.048,-.229,.083,.151],[.068,-.231,.104,.174],
    [.093,-.231,.112,.182],[.101,-.231,.111,.181]], saddle);

  for (const side of [-1, 1]) {
    cord([[-.293,.102,side*.171],[-.298,.197,side*.173],[-.298,.325,side*.180],
      [-.288,.413,side*.18],[-.277,.481,side*.17]], .005, 0x925f31);
    cord([[-.163,.099,side*.165],[-.163,.27,side*.181],[-.163,.40,side*.176],
      [-.165,.485,side*.161]], .0045, 0xd39a51);
  }

  // An expandable bellows pocket and a recessed curved zipper across its lid.
  softShell([[.104,-.322,.010,.093],[.11,-.332,.029,.124],[.133,-.341,.043,.144],
    [.175,-.345,.052,.150],[.235,-.344,.050,.148],[.266,-.341,.040,.143],
    [.283,-.331,.022,.127]], (j, a) => Math.abs(Math.sin(a)) > .86 ? 0xa77137 : (j < 2 ? 0xa6743d : 0xc98b3e), { fold: .003 });
  const zipper = [[-.356,.242,-.144],[-.375,.264,-.124],[-.387,.270,-.067],
    [-.389,.271,.012],[-.383,.264,.099],[-.370,.254,.127],[-.354,.240,.144]];
  stroke(zipper, .014, .009, binding, [0,1,0], 17);
  cord(zipper.map(([x,y,z]) => [x-.004,y+.001,z]), .0035, 0xc29b64, [1,0,0], 14);
  stroke([[-.378,.26,.117],[-.381,.25,.118],[-.387,.232,.123]], .010, .005, brass, [0,0,1], 5);
  stroke([[-.387,.235,.123],[-.389,.223,.126],[-.391,.211,.131]], .011, .005, leather, [0,0,1], 4);

  // Woven trail label, with a small embroidered mountain visible in rear view.
  stroke([[-.397,.168,-.055],[-.398,.183,-.055],[-.397,.201,-.055]], .055,.005,0xe0bd83);
  cord([[-.401,.177,-.075],[-.401,.191,-.063],[-.401,.183,-.055],[-.401,.193,-.049],
    [-.401,.177,-.036]], .0034, 0x426661, [1,0,0], 8);

  // The top is rolled across the width of the bag. A compressed end exposes
  // the spiral of the cloth and its diagonal fold from both side views.
  const rollRows = [[-.201,.57],[-.199,.78],[-.19,.92],[-.154,1.01],[-.108,.94],[-.054,1.04],
    [0,1.06],[.066,1.03],[.108,.93],[.158,1.02],[.192,.91],[.199,.77],[.201,.58]];
  function rollCenter(z) { return [-.242 + .006 * Math.sin(z * 13), .519 + .009 * Math.cos(z * 11)]; }
  panels(20, rollRows.length - 1, (j,a) => {
    const [z, size] = rollRows[j], [x,y] = rollCenter(z);
    return point(x + .088 * size * signedPower(Math.cos(a),.81), y + .039 * size * Math.sin(a), z);
  }, (_, a) => Math.sin(a) < -.45 ? 0xa16832 : 0xd59a4c);
  cord(rollRows.slice(1,-1).map(([z,s]) => {
    const [x,y] = rollCenter(z), a = Math.PI - (.20 + .85 * (z + .20));
    return [x+.09*s*signedPower(Math.cos(a),.81),y+.041*s*Math.sin(a),z];
  }), .0058, 0xe3ae67, [0,1,0], 17);
  for (const side of [-1, 1]) {
    const z = side*.2014, [x,y] = rollCenter(z), spiral = [];
    for (let i = 0; i <= 18; i++) {
      const t = i/18, a = t*TAU*1.22+.18, r=(1-t)*.84+.1;
      spiral.push([x+.061*r*Math.cos(a),y+.028*r*Math.sin(a),z]);
    }
    cord(spiral,.0039,0x946637,[0,0,1],20);
  }

  // Two leather closures keep the roll compressed. Each buckle has an open
  // center around the strap and a keeper below it.
  for (const side of [-1,1]) {
    const z = side*.109, [rx,ry] = rollCenter(z);
    const closure = Array.from({length:9}, (_, i) => {
      const a = i*Math.PI/8;
      return [rx+.092*signedPower(Math.cos(a),.81),ry+.042*Math.sin(a),z];
    });
    closure.push([rx-.087,.492,z],[-.329,.464,z],[-.336,.433,z],[-.341,.407,z],[-.340,.381,z]);
    stroke(closure,.027,.007,leather,[0,0,1],18);
    const buckleX=-.342, buckleY=.406;
    const frame=[[-.019,-.014],[-.019,.012],[-.016,.016],[.016,.016],[.019,.012],
      [.019,-.013],[.015,-.016],[-.015,-.016],[-.019,-.014]];
    cord(frame.map(([dz,dy])=>[buckleX,buckleY+dy,z+dz]), .0062,brass,[1,0,0],12);
    cord([[buckleX-.003,buckleY-.001,z-.016],[buckleX-.004,buckleY,z],[buckleX-.003,buckleY+.001,z+.016]],.0036,brass,[1,0,0],3);
    stroke([[-.342,.377,z],[-.343,.369,z],[-.343,.362,z]],.035,.009,binding,[0,0,1],4);
  }

  // The short carry handle rises in an arch above the roll. Each padded strap
  // emerges from the harness, curves over the shoulder, then tapers into webbing.
  stroke([[-.175,.516,-.071],[-.179,.570,-.065],[-.187,.603,-.044],[-.19,.613,0],
    [-.187,.603,.044],[-.179,.570,.065],[-.175,.516,.071]],.014,.010,binding,[1,0,0],16);
  for (const side of [-1,1]) {
    const mirrored = pts => pts.map(([x,y,z])=>[x,y,side*z]);
    const padding=mirrored([[-.17,.469,.121],[-.146,.530,.149],[-.103,.577,.169],[-.052,.600,.18],
      [.003,.607,.182],[.057,.597,.179],[.092,.574,.174],[.120,.541,.167],
      [.144,.500,.159],[.155,.460,.155],[.157,.394,.149],[.156,.334,.147]]);
    // The outer edge curves down over the shoulder and back around the ribs.
    const shoulderSlope = tangent => point(.59*side*tangent.y, -.59*side*tangent.x, 1);
    stroke(padding,.046,.015,webbing,shoulderSlope,23);
    const shoulderCurve=new THREE.CatmullRomCurve3(padding.map(p=>point(...p)));
    for(const offset of [-.016,.016]) {
      const seam=Array.from({length:15},(_,i)=>{
        const [p,across,normal]=frameAt(shoulderCurve,shoulderSlope,.07+.90*i/14);
        return p.addScaledVector(across,offset).addScaledVector(normal,-.0071).toArray();
      });
      cord(seam,.0028,0xc59965,[0,0,1],17);
    }
    stroke(mirrored([[.154,.35,.147],[.152,.309,.150],[.145,.257,.158],
      [.113,.204,.180],[.067,.158,.194],[-.010,.123,.200],[-.103,.11,.194],[-.197,.115,.17]]),
      .027,.007,0x78563d,[0,0,1],14);
    // A slide buckle has an open middle with the narrow webbing visible through it.
    const adjuster = [[-.024,.017],[.024,.017],[.025,-.014],[.021,-.018],
      [-.023,-.018],[-.026,-.013],[-.024,.017]];
    const hardware = (dz,dy)=>[.160-.43*dz,.334+dy,side*(.147+dz)];
    cord(adjuster.map(([dz,dy])=>hardware(dz,dy)),.0058,0x73573f,[1,0,0],12);
    cord([hardware(-.022,-.002),hardware(0,-.002),hardware(.022,-.002)],.0048,brass,[1,0,0],4);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Torso-local, +X forward. All travel poses share one sewn mesh. */
export function createHeroPack() {
  packGeometry ??= sewPack();
  packMaterial ??= new THREE.MeshStandardMaterial({vertexColors:true, roughness:.84});
  const mesh = new THREE.Mesh(packGeometry,packMaterial);
  mesh.name='Roll-top canvas and leather harness';
  mesh.castShadow = mesh.receiveShadow = true;
  const pack = new THREE.Group();
  pack.name='Campus daypack';
  pack.add(mesh);
  return pack;
}
