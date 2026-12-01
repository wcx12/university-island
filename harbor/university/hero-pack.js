import * as THREE from 'three';

const TAU = Math.PI * 2;
const signedPower = (value, power) => Math.sign(value) * Math.pow(Math.abs(value), power);
const point = (x, y, z) => new THREE.Vector3(x, y, z);
let packGeometry;
let packMaterial;

function sewPack() {
  const positions = [], colors = [], indices = [];
  const dyes = new Map();
  const warmCanvas = 0xb88149, saddle = 0x77553c, leather = 0x744b34;
  const binding = 0x554b3e, webbing = 0x9d754b, brass = 0xcaa567;

  function vertex(p, dye) {
    if (!dyes.has(dye)) dyes.set(dye, new THREE.Color(dye));
    const c = dyes.get(dye);
    colors.push(c.r, c.g, c.b);
    return positions.push(p.x, p.y, p.z) / 3 - 1;
  }

  // Closed contours share their normals around the corner. End caps have a
  // separate rim, so the flat end of a strap does not round over its edge.
  function panels(count, sections, sample, dye, closeTop = true) {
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
    for (const end of closeTop ? [0, sections] : [0]) {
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

  // The gusset pinches under the roll and expands around the load at the hip.
  // Sample seams from the same cut as the shell so that they stay on the cloth.
  const bodyRows=[[.046,-.216,.064,.127],[.067,-.228,.089,.154],[.114,-.235,.111,.174],
    [.190,-.238,.117,.181],[.300,-.237,.112,.185],[.399,-.229,.106,.183],
    [.458,-.225,.102,.170],[.489,-.220,.094,.156],[.529,-.215,.081,.151]];
  function shellPoint(y,a,raise=0) {
    let i=1;
    while (i<bodyRows.length-1 && y>bodyRows[i][0]) i++;
    const prev=bodyRows[i-1], next=bodyRows[i];
    const t=THREE.MathUtils.clamp((y-prev[0])/(next[0]-prev[0]),0,1);
    const lerp=(j)=>THREE.MathUtils.lerp(prev[j],next[j],t);
    const c=Math.cos(a), s=Math.sin(a);
    const pinch=.017*Math.exp(-(((y-.429-.050*c)/.024)**2))*s**4;
    const gather=.006*Math.exp(-(((y-.123+.023*c)/.019)**2))*s**2;
    return point(lerp(1)-(lerp(2)+raise)*signedPower(c,.63),y,
      (lerp(3)-pinch+gather+raise)*signedPower(s,.66));
  }
  panels(28,26,(i,a)=>shellPoint(.046+(.529-.046)*i/26,a),(_,a)=>{
    if (Math.abs(Math.sin(a))>.95) return 0x99693f;
    if (Math.abs(Math.sin(a))>.78) return 0xad7947;
    return warmCanvas;
  });
  // A saddle-leather boot wraps up the lower corners, with a bound upper edge.
  const bootTop=a=>.091+.041*Math.abs(Math.sin(a))**2+.009*Math.max(0,-Math.cos(a));
  panels(28,4,(i,a)=>shellPoint(THREE.MathUtils.lerp(.046,bootTop(a),i/4),a,.0024),saddle,false);
  const bootSeam=Array.from({length:29},(_,i)=>{
    const a=TAU*i/28;
    return shellPoint(bootTop(a),a,.0034).toArray();
  });
  cord(bootSeam,.0044,0x997047,[0,1,0],34);

  for (const side of [-1, 1]) {
    for (const a of [1.05,2.05]) {
      const seam=Array.from({length:12},(_,i)=>shellPoint(.125+.367*i/11,side*a,.0026).toArray());
      cord(seam,.0043,0x987248);
    }
  }

  // A small enamel flask fits the outside gusset. Only the shoulder and the
  // grooved cap emerge from the pocket, well behind the swinging elbow.
  const flaskX=-.322, flaskZ=-.149;
  const flaskRows=[[.147,.031],[.158,.043],[.299,.043],[.350,.042],
    [.364,.040],[.376,.031],[.382,.022],[.397,.022]];
  panels(18,flaskRows.length-1,(i,a)=>{
    const [y,r]=flaskRows[i];
    return point(flaskX-r*Math.cos(a),y,flaskZ+r*Math.sin(a));
  },0x7e9990);
  panels(24,4,(i,a)=>{
    const r=[.023,.027,.026,.027,.022][i]*(1+.032*Math.cos(12*a));
    return point(flaskX-r*Math.cos(a),.386+[0,.005,.018,.022,.024][i],flaskZ+r*Math.sin(a));
  },0x455c57);
  const sleeveTop=a=>.314+.019*Math.cos(a);
  function pocketPoint(t,a,extra=0) {
    const volume=Math.min(1,.48+t*3.4);
    return point(flaskX-.059*volume*signedPower(Math.cos(a),.75),
      THREE.MathUtils.lerp(.122,sleeveTop(a),t),
      -.131+(.064*volume+extra)*signedPower(Math.sin(a),.69));
  }
  // This sleeve is open at the top. Its padded hem crosses the outward face.
  panels(20,5,(i,a)=>pocketPoint(i/5,a),0xa77848,false);
  const sleeveHem=Array.from({length:25},(_,i)=>pocketPoint(1,TAU*i/24,.001).toArray());
  cord(sleeveHem,.009,0x796446,[0,1,0],28);

  // An expandable bellows pocket and a recessed curved zipper across its lid.
  softShell([[.104,-.322,.010,.093],[.11,-.332,.029,.124],[.133,-.341,.043,.144],
    [.175,-.345,.052,.150],[.235,-.344,.050,.148],[.266,-.341,.040,.143],
    [.283,-.331,.022,.127]], (j, a) => Math.abs(Math.sin(a)) > .86 ? 0x976740 : (j < 2 ? 0xaa7948 : 0xc18b50), { fold: .003 });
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
  }, (_, a) => Math.sin(a) < -.45 ? 0x94663f : 0xc79960);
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
    closure.push([rx-.087,.492,z],[-.326,.464,z],[-.331,.433,z],[-.338,.407,z],[-.341,.381,z]);
    stroke(closure,.033,.009,leather,[0,0,1],18);
    const buckleX=-.339, buckleY=.406;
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
    const padding=mirrored([[-.17,.469,.121],[-.138,.526,.146],[-.096,.568,.165],[-.047,.582,.174],
      [.003,.583,.174],[.050,.575,.171],[.087,.566,.170],[.120,.541,.167],
      [.151,.502,.163],[.160,.460,.158],[.155,.394,.148],[.156,.334,.147]]);
    // The outer edge curves down over the shoulder and back around the ribs.
    const shoulderSlope = tangent => point(.59*side*tangent.y, -.59*side*tangent.x, 1);
    stroke(padding,.053,.018,webbing,shoulderSlope,23);
    const shoulderCurve=new THREE.CatmullRomCurve3(padding.map(p=>point(...p)));
    for(const offset of [-.020,.020]) {
      const seam=Array.from({length:15},(_,i)=>{
        const [p,across,normal]=frameAt(shoulderCurve,shoulderSlope,.07+.90*i/14);
        return p.addScaledVector(across,offset).addScaledVector(normal,-.0088).toArray();
      });
      cord(seam,.0028,0xc59965,[0,0,1],17);
    }
    stroke(mirrored([[.154,.35,.147],[.152,.309,.150],[.145,.257,.158],
      [.113,.204,.180],[.067,.158,.194],[-.010,.123,.200],[-.103,.11,.194],[-.197,.115,.17]]),
      .031,.009,0x796148,shoulderSlope,15);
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
