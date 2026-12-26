import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from 'three';

const skin = new Color('#f2bd98');
const knuckle = new Color('#d89172');
const nail = new Color('#f1beb0');
const material = new MeshStandardMaterial({ vertexColors: true, roughness: .82 });
const hands = new Map();
const acrossPalm = new Vector3(1, 0, 0);
const acrossBar = new Vector3(0, 0, 1);
const point = (x, y, z) => new Vector3(x, y, z);

// All the sections share one indexed surface buffer. The radius changes on either
// side of the interphalangeal joints are small enough to read as one finger.
function surfaceWriter() {
  const positions = [], colors = [], indices = [];
  function rings(count, sides, sample) {
    const start = positions.length / 3;
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < sides; j++) {
        const [p, c] = sample(i, j * Math.PI * 2 / sides);
        positions.push(p.x, p.y, p.z);
        colors.push(c.r, c.g, c.b);
        if (i < count - 1) {
          const a = start + i * sides + j, b = start + i * sides + (j + 1) % sides;
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
    }
    const last = start + (count - 1) * sides;
    for (let j = 1; j < sides - 1; j++) {
      indices.push(start, start + j + 1, start + j, last, last + j, last + j + 1);
    }
  }
  function finish(side) {
    if (side < 0) {
      for (let i = 2; i < positions.length; i += 3) positions[i] *= -1;
      for (let i = 0; i < indices.length; i += 3) [indices[i], indices[i+1]] = [indices[i+1], indices[i]];
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  return { rings, finish };
}

function frame(tangent, widthDirection) {
  const width = widthDirection.clone().addScaledVector(tangent, -widthDirection.dot(tangent)).normalize();
  return [width, tangent.clone().cross(width)];
}

// A section has a centre, a half width, a half depth, and an optional rosy tint.
const section = (x, y, z, w, d, blush = 0) => ({ p: point(x, y, z), w, d, blush });

function loft(writer, sections, widthDirection, sides = 16, exponent = 1, sculpt) {
  const frames = sections.map((row, i) => {
    const prev = sections[Math.max(0, i - 1)].p, next = sections[Math.min(i + 1, sections.length - 1)].p;
    return frame(next.clone().sub(prev).normalize(), widthDirection);
  });
  const shape = x => Math.sign(x) * Math.pow(Math.abs(x), exponent);
  writer.rings(sections.length, sides, (i, angle) => {
    const row = sections[i], [w, d] = frames[i];
    const p = row.p.clone().addScaledVector(w, row.w * shape(Math.cos(angle)))
      .addScaledVector(d, row.d * shape(Math.sin(angle)));
    const color = skin.clone().lerp(knuckle, row.blush);
    if (sculpt) sculpt(p, color, angle);
    return [p, color];
  });
}

// The nail follows the last phalanx: its plate has a curved transverse arch
// and its ends taper underneath the skin of the fingertip.
function nailPlate(writer, center, direction, outward, width, length, thickness) {
  const along = direction.clone().normalize();
  const normal = outward.clone().addScaledVector(along, -outward.dot(along)).normalize();
  const across = along.clone().cross(normal);
  const profile = [[-1,.16],[-.85,.73],[-.55,.96],[.28,1],[.72,.90],[.94,.57],[1,.16]];
  writer.rings(profile.length, 12, (i, angle) => {
    const [offset, taper] = profile[i];
    const p = center.clone().addScaledVector(along, offset * length)
      .addScaledVector(across, width * taper * Math.cos(angle))
      .addScaledVector(normal, -thickness * taper * Math.sin(angle));
    return [p, nail];
  });
}

const widths = [1.09, 1.03, .91, .98, .86, .81, .83, .79, .64, .24];
const depths = [1.20, 1.08, .93, 1, .89, .83, .87, .85, .70, .28];
const spans = [0, .12, .29, .42, .50, .62, .72, .83, .93, 1];
const tint = [.07, .13, .09, .48, .17, .10, .3, .12, .07, .08];

function digit(writer, centers, radius, widthDirection, dorsal) {
  const sections = centers.map((p, i) => ({
    p, w: radius * widths[i], d: radius * .91 * depths[i], blush: tint[i]
  }));
  // Bury a tapered root in the metacarpal pad so its cut end never breaks
  // through the knuckle as the individual phalanges leave the common palm.
  sections.unshift({
    p: centers[0].clone().lerp(centers[1], -1.15), w: radius * .56, d: radius * .49, blush: .04
  });
  loft(writer, sections, widthDirection, 12);
  const along = centers[9].clone().sub(centers[6]).normalize();
  const normal = dorsal.clone().addScaledVector(along, -dorsal.dot(along)).normalize();
  const center = centers[7].clone().addScaledVector(normal, radius * .64);
  nailPlate(writer, center, along, normal, radius * .52, radius * .73, radius * .13);
}

function sculptPalm(p, color, angle) {
  const length = Math.max(0, Math.min(1, (.003 - p.y) / .065));
  const over = Math.sin(angle);
  if (over > 0) {
    // A broad, low rise follows each metacarpal from the wrist to the knuckle.
    const tension = Math.sin(Math.PI * length) ** 2;
    let ridge = 0;
    for (const x of [-.027,-.009,.011,.031]) {
      const offset = (p.x - x * (.62 + .38 * length)) / .0065;
      ridge += Math.exp(-offset * offset);
    }
    p.z += .0024 * tension * ridge * over;
    color.lerp(knuckle, .12 * length * ridge * over);
  } else {
    // The palm cups inward between the thenar and hypothenar eminences.
    const hollow = Math.exp(-((p.x / .022) ** 2));
    p.z += .0032 * hollow * Math.sin(Math.PI * length) * -over;
    color.lerp(knuckle, .19 * -over * length);
  }
}

// Each pose uses the same vertex order. Fingers advance along the three
// phalanges, with the two hinge angles concentrating at 42% and 72%.
// The longer middle finger closes first, followed by the opposing thumb.
function fingerArc(x,y,length,spread,flex) {
  const [base,mid,tip]=flex;
  const centers=[point(x,y,.003)];
  for (let i=1;i<spans.length;i++) {
    const t=(spans[i]+spans[i-1])/2;
    const d=spans[i]-spans[i-1];
    const a=base+(mid-base)*Math.max(0,Math.min(1,(t-.34)/.16))
      +(tip-mid)*Math.max(0,Math.min(1,(t-.65)/.14));
    const run=d*Math.sqrt(length*length-spread*spread);
    centers.push(centers.at(-1).clone().add(point(spread*d,-run*Math.cos(a),-run*Math.sin(a))));
  }
  return centers;
}
export const handPoses=['rest','curl','wave','point','fist'];

function relaxed(writer,pose) {
  loft(writer, [
    section(-.001,.025,0,.018,.014), section(-.001,.013,0,.025,.017),
    section(-.001,.005,0,.026,.018),
    section(-.002,-.011,0,.032,.021), section(-.001,-.03,-.002,.038,.022),
    section(.000,-.041,-.002,.042,.021,.06), section(.001,-.052,.001,.042,.019,.17),
    section(.0015,-.058,.001,.041,.016,.32), section(.002,-.063,.001,.037,.011,.26),
    section(.002,-.067,.001,.025,.004,.13)
  ], acrossPalm, 36, .85, sculptPalm);

  const fingers = [
    [.031,-.053,.065,.0094,.0055], [.0115,-.057,.073,.0097,.001],
    [-.008,-.055,.068,.0094,-.002], [-.026,-.048,.054,.0087,-.006]
  ];
  const waving=pose==='wave', pointing=pose==='point', fist=pose==='fist';
  for (const [i,[x,y,length,radius,splay]] of fingers.entries()) {
    const open=waving || (pointing && i===0), folded=fist || (pointing && i!==0);
    let flex=[.10+.045*i,.27+.105*i,.48+.14*i];
    if (pose==='curl') flex=[.36+.072*i,.93+.127*i,1.27+.17*i];
    if (pose===i) flex=[-.48,-.26,-.08];
    if (open) flex=[-.04+.013*i,.012+.014*i,.078+.015*i];
    if (folded) flex=[1.09+.063*i,2.75+.049*i,4.43+.048*i];
    const spread=splay*(waving ? 3.8 : folded ? -.41 : pose==='curl' ? .45 : 1);
    const centers=fingerArc(x,y,length,spread,flex);
    digit(writer,centers,radius,acrossPalm,point(0,-Math.sin(flex[2]),Math.cos(flex[2])));
  }
  const closed=pointing || fist;
  // A curved web joins the thumb to the palm. Open the root as well as the
  // thumb when waving, so the narrow web never separates from the thumb.
  loft(writer, [
    section(.010,-.012,-.007,.011,.008),section(.018,-.020,-.010,.015,.009),
    section(.023,-.028,-.013,.016,.010),section(.027,-.035,-.015,.014,.009),
    section(.029,-.040,-.014,.011,.008),section(.030,-.044,-.010,.007,.006)
  ], acrossPalm, 16);
  const thumb=spans.map(t => {
    if (closed) return point(.022+.054*t-(fist?.085:.068)*t*t,
      -.022-.048*t-.004*Math.sin(Math.PI*t),-.012-.035*t-.002*Math.sin(Math.PI*t));
    if (waving) return point(.024+.052*t-.005*t*t, -.023-.032*t, -.011-.015*t);
    const curl=pose==='curl'?1:0;
    return point(.024+.047*t-(.02+.014*curl)*t*t,
      -.022-.053*t, -.011-.035*t+.011*t*t-.010*curl*t);
  });
  digit(writer,thumb,.0114,closed?acrossBar:acrossPalm,closed?point(.6,0,-.9):point(.90,0,.37));
}

const barY = -.052;
function aroundBar(theta, radius, z) {
  return point(Math.sin(theta) * radius, barY + Math.cos(theta) * radius, z);
}

function gripping(writer,steering) {
  // The metacarpals run over the top of the tube. The four fingers spread
  // along its axis; the thumb approaches their tips from the opposite side.
  loft(writer, [
    section(.000,.026,0,.015,.016),section(.000,.014,0,.020,.023),
    section(.000,.006,0,.022,.024),section(-.001,-.003,0,.028,.024),
    section(.000,-.012,0,.036,.022),section(.005,-.020,0,.039,.019,.08),
    section(.011,-.025,0,.039,.016,.13),section(.017,-.029,0,.037,.011,.19),
    section(.020,-.034,0,.030,.006)
  ], acrossBar, 24, .85);
  const fingers = [
    [-.028,.0094,3.53],[-.009,.0096,3.75],[.010,.0091,3.66],[.027,.0080,3.25]
  ];
  for (const [z, radius, end] of fingers) {
    const centers = spans.map(t => {
      const theta = .63 + (end - .63 - (steering?.22:0))*t;
      const r=steering ? .025+.006*Math.exp(-t*t/.04) : .0355-.0022*t+.0011*Math.sin(Math.PI*t);
      return aroundBar(theta,r,z-.002*t);
    });
    const nailAngle = .63 + (end - .63 - (steering?.22:0)) * spans[7];
    digit(writer, centers, radius, acrossBar, point(Math.sin(nailAngle),Math.cos(nailAngle),0));
  }
  // On a wheel the thumb pad rests inside the rim above the spoke.
  // On the wider bar it tucks down around the grip opposite the index.
  const r=steering?.024:.036;
  loft(writer, [
    section(-.006,-.006,-.011,.015,.014),section(-.008,-.017,-.018,.018,.016),
    section(-.011,-.025,-.022,.016,.014),section(-.014,-.030,-.025,.012,.010)
  ], acrossBar, 16);
  const swing=steering?2.05:1.80;
  const thumb=spans.map(t=>aroundBar(-.48-swing*t,r+.002*(1-t),
    -.022-.011*Math.sin(Math.PI*t)-(steering?.029:.004)*t));
  const nailAngle=-.48-swing*spans[7];
  digit(writer,thumb,.0117,acrossBar,point(Math.sin(nailAngle),Math.cos(nailAngle),0));
}

export function createHeroHand(side, mode = 'walk') {
  const grip = mode === 'bike' || mode === 'drive';
  const counting=mode==='count';
  const key = (counting ? 'count' : mode==='drive' ? 'wheel' : grip ? 'grip' : 'relaxed') + (side < 0 ? '-z' : '+z');
  if (!hands.has(key)) {
    const writer = surfaceWriter();
    if (grip) gripping(writer,mode==='drive');
    else relaxed(writer,'rest');
    const geometry=writer.finish(side);
    if (!grip) {
      geometry.morphAttributes.position=[];
      geometry.morphAttributes.normal=[];
      for(const pose of counting?[0,1]:handPoses.slice(1)) {
        const target=surfaceWriter();
        relaxed(target,pose);
        const mesh=target.finish(side);
        mesh.attributes.position.name=String(pose);
        mesh.attributes.normal.name=String(pose);
        geometry.morphAttributes.position.push(mesh.attributes.position);
        geometry.morphAttributes.normal.push(mesh.attributes.normal);
      }
      geometry.computeBoundingSphere();
    }
    hands.set(key,geometry);
  }
  const hand = new Mesh(hands.get(key), material);
  // The grip is centred on the steering rim / handlebar at y = -.052.
  // Widen it across the bar without moving the point of contact.
  if (grip) hand.scale.set(1.025,1,1.12);
  else if(!counting) hand.scale.set(1.18,1.28,1.20);
  hand.name = 'hero-hand-' + key;
  hand.castShadow = hand.receiveShadow = true;
  return hand;
}

// Landscape phone grip, in handset space: thumb on the bezel, fingertips on
// the reverse. Mirroring this pose with a standing hand flattens the thumb.
export function createPhoneHand() {
  if(!hands.has('phone')) {
    const writer=surfaceWriter();
    loft(writer,[section(.110,-.117,-.045,.035,.023),section(.115,-.097,-.041,.041,.026),
      section(.114,-.072,-.039,.046,.026),section(.112,-.057,-.038,.045,.024),
      section(.109,-.043,-.037,.039,.018)],acrossPalm,24);
    for(let i=0;i<4;i++) {
      const x=.078+.021*i, length=[.079,.086,.073,.056][i];
      const path=new CatmullRomCurve3([point(x,-.070,-.039),point(x+.004,-.05,-.038),
        point(x+.008,-.048+length*.42,-.029),point(x+.006,-.05+length*.74,-.022)]);
      digit(writer,spans.map(t=>path.getPoint(t)),.0083-i*.00045,acrossPalm,point(0,0,-1));
    }
    const thumb=new CatmullRomCurve3([point(.142,-.090,-.036),point(.154,-.068,-.021),
      point(.146,-.052,.007),point(.126,-.038,.022),point(.105,-.037,.021)]);
    digit(writer,spans.map(t=>thumb.getPoint(t)),.011,point(0,1,0),point(0,0,1));
    hands.set('phone',writer.finish(1));
  }
  const hand=new Mesh(hands.get('phone'),material);hand.name='Hand holding the earbud player';
  hand.castShadow=hand.receiveShadow=true;return hand;
}
