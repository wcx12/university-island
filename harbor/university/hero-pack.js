import * as THREE from 'three';

const TAU = Math.PI * 2;
const signedPower = (value, power) => Math.sign(value) * Math.pow(Math.abs(value), power);
const point = (x, y, z) => new THREE.Vector3(x, y, z);
let packGeometry;
let packMaterial;

function sewPack() {
  const positions = [], colors = [], indices = [];
  const dyes = new Map();
  const shell=0x444a50, face=0x50565a, gusset=0x353b41;
  const binding=0x252b31, webbing=0x393e44, seam=0x5c6267;
  const zipper=0x777c7d, metal=0xa6a5a1, leather=0x745c48;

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

  // A small, slightly curved sling follows the shoulder blades. The ends
  // taper into the front harness so there is no rigid box behind the neck.
  const stations=[
    // across the back, centre height, half height, half depth, centre depth
    [-.181,.287,.024,.017,-.139],[-.166,.291,.057,.032,-.148],
    [-.139,.300,.079,.042,-.165],[-.090,.311,.100,.049,-.186],
    [-.025,.328,.106,.053,-.197],[.045,.341,.108,.052,-.195],
    [.102,.354,.097,.046,-.181],[.143,.362,.079,.038,-.160],
    [.171,.367,.053,.027,-.143],[.184,.369,.021,.014,-.132],
  ];
  const start=stations[0][0], end=stations.at(-1)[0];
  function shellPoint(z,angle,lift=0) {
    let i=1;
    while(i<stations.length-1 && z>stations[i][0]) i++;
    const lo=stations[i-1],hi=stations[i];
    const t=THREE.MathUtils.clamp((z-lo[0])/(hi[0]-lo[0]),0,1);
    const at=j=>THREE.MathUtils.lerp(lo[j],hi[j],t);
    return point(at(4)-(at(3)+lift)*signedPower(Math.cos(angle),.69),
      at(1)-(at(2)+lift)*signedPower(Math.sin(angle),.76),z);
  }
  panels(32,32,(i,a)=>shellPoint(THREE.MathUtils.lerp(start,end,i/32),a),(_,angle)=>{
    const c=Math.cos(angle);
    if(c<-.12) return gusset;
    return c>.63 ? face : shell;
  });
  function line(zA,zB,angle,lift,sections=20) {
    return Array.from({length:sections+1},(_,i)=>{
      const t=i/sections;
      return shellPoint(THREE.MathUtils.lerp(zA,zB,t),angle(t),lift).toArray();
    });
  }

  // The main zipper follows the crown of the bag. A second concealed welt
  // runs across the face; their profiles remain visible in three-quarter view.
  const upper=t=>-1.18+.07*Math.cos(t*TAU);
  stroke(line(-.165,.165,upper,.0018),.012,.0047,binding,[0,1,0],25);
  cord(line(-.161,.162,upper,.0040),.0033,zipper,[1,0,0],25);
  const welt=t=>.13+.32*Math.sin((t-.35)*2.5);
  stroke(line(-.147,.146,welt,.0022),.010,.0042,0x24292e,[0,1,0],22);
  cord(line(-.145,.144,t=>welt(t)-.082,.0032),.0025,seam,[1,0,0],23);
  cord(line(-.151,.153,t=>.97+.035*Math.cos(TAU*t),.0020),.003,0x353b40,[1,0,0],24);

  function pull(z,a,drop) {
    const p=shellPoint(z,a,.005);
    const at=(x,y,dz)=>[p.x+x,p.y+y,p.z+dz];
    stroke([at(.001,0,-.006),at(-.002,0,0),at(.001,-.002,.006)],
      .012,.005,metal,[0,1,0],4);
    cord([at(-.002,-.001,0),at(-.006,-.008,-.002),at(-.006,-.011,.002),at(-.003,-.006,.005)],
      .0025,zipper,[1,0,0],6);
    stroke([at(-.005,-.009,.001),at(-.006,-drop*.67,-.002),at(-.005,-drop,-.005)],
      .007,.0036,leather,[0,0,1],6);
  }
  pull(.142,upper(.93),.027);
  pull(-.126,welt(.07),.022);

  // One strap passes over the left shoulder, crosses the chest and returns
  // around the opposite flank. It sits above the jacket even at the zipper.
  const harness=[
    [-.147,.376,.143],[-.150,.461,.144],[-.126,.498,.152],[-.105,.536,.160],[-.083,.552,.166],
    [-.055,.558,.171],[-.027,.558,.174],[.001,.558,.174],[.027,.562,.166],[.060,.582,.153],[.090,.572,.147],[.118,.559,.138],
    [.159,.515,.110],[.187,.462,.075],[.190,.417,.037],[.186,.382,.002],
    [.170,.344,-.039],[.151,.305,-.087],[.124,.271,-.138],[.087,.242,-.173],
    [.022,.224,-.200],[-.033,.218,-.200],[-.089,.231,-.184],[-.134,.253,-.166],
    [-.146,.282,-.165],
  ];
  // Split the shoulder and the crossing so the cut edge follows the jacket
  // through the turn, independent of Catmull-Rom's local frame.
  const shoulder=harness.slice(0,14), crossing=harness.slice(13);
  const shoulderAxis=tangent=>point(.52*tangent.y,-.52*tangent.x,1);
  const frontAxis=tangent=>point(0,-tangent.z,tangent.y);
  stroke(shoulder,.036,.008,webbing,shoulderAxis,25);
  stroke(crossing,.036,.007,webbing,frontAxis,28);

  const chestCurve=new THREE.CatmullRomCurve3(crossing.map(p=>point(...p)));
  for(const offset of [-.0142,.0142]) {
    const edge=Array.from({length:14},(_,i)=>{
      const [p,across,normal]=frameAt(chestCurve,frontAxis,.02+.79*i/13);
      // normal points out or in depending on the curve, so pick the face
      // directed towards the chest camera.
      return p.addScaledVector(across,offset).addScaledVector(normal,normal.x>0?.0039:-.0039).toArray();
    });
    cord(edge,.0016,0x565b5f,[1,0,0],19);
  }
  // A small rectangular adjuster sits flat on the diagonal webbing.
  const [buckle,across,normal]=frameAt(chestCurve,frontAxis,.49);
  const tangent=chestCurve.getTangent(.49);
  const corner=(w,h,lift)=>buckle.clone().addScaledVector(across,w).addScaledVector(tangent,h)
    .addScaledVector(normal,normal.x>0?lift:-lift).toArray();
  const corners=[[-.022,-.010],[-.022,.009],[-.019,.012],[.019,.012],
    [.022,.009],[.022,-.009],[.019,-.012],[-.019,-.012],[-.022,-.010]];
  cord(corners.map(([w,h])=>corner(w,h,.0065)),.0042,zipper,[1,0,0],14);
  cord([corner(-.020,0,.006),corner(0,0,.006),corner(.020,0,.006)],.0037,metal,[1,0,0],4);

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
  // The seated and sleeping rigs use this stable key to put the bag away.
  mesh.name='Roll-top canvas and leather harness';
  mesh.castShadow = mesh.receiveShadow = true;
  const pack = new THREE.Group();
  pack.name='Campus daypack';
  pack.add(mesh);
  return pack;
}
