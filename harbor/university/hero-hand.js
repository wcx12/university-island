import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from 'three';

const skin = new Color('#ebba9f');
const knuckle = new Color('#dba38f');
const nail = new Color('#edbfb1');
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

const widths = [1, .99, .84, .96, .84, .71, .79, .78, .60, .16];
const depths = [1, .95, .81, .9, .81, .70, .74, .78, .62, .20];
const spans = [0, .12, .28, .39, .50, .62, .71, .83, .93, 1];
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

function relaxed(writer, curl) {
  loft(writer, [
    section(-.003,.018,0,.017,.013), section(-.004,.003,0,.030,.021),
    section(-.004,-.013,-.001,.034,.023), section(-.003,-.030,-.002,.039,.024),
    section(-.002,-.044,-.001,.040,.021), section(.001,-.053,.001,.039,.017,.12),
    section(.002,-.059,.001,.036,.011,.21), section(.003,-.064,-.001,.026,.006)
  ], acrossPalm, 36, .86, sculptPalm);
  // Index, middle, ring and pinky have progressively stronger resting flexion.
  const fingers = [
    [.031,-.052,.061,.52,.0088,.004], [.011,-.055,.067,.70,.0093,.002],
    [-.009,-.054,.063,.87,.0091,-.002], [-.027,-.049,.054,.99,.0079,-.005]
  ];
  for (const [x,y,length,flex,radius,spread] of fingers) {
    // Bend the finger along an arc so the fingertip can curl toward the
    // palm without changing the length of the finger or flipping the nail.
    const bend=flex+curl*.94, r=length/bend;
    const centers=spans.map(t=>point(x+spread*t*(1-.45*curl),
      y-r*Math.sin(bend*t), .004-r*(1-Math.cos(bend*t))));
    const angle=bend*spans[7];
    digit(writer,centers,radius,acrossPalm,point(0,-Math.sin(angle),Math.cos(angle)));
  }
  // Thenar pad and abducted thumb start within the palm to keep a soft web.
  loft(writer, [
    section(.013,-.014,-.009,.012,.009), section(.022,-.023,-.012,.015,.011),
    section(.030,-.033,-.014,.014,.011), section(.036,-.042,-.016,.010,.009)
  ], acrossPalm, 16);
  const thumb = spans.map(t => point(.027 + .031*t - (.006+.010*curl)*t*t,
    -.024 - .048*t, -.010 - .009*t - (.009+.008*curl)*t*t));
  digit(writer, thumb, .0112, acrossPalm, point(.84,0,.55));
}

const barY = -.052;
function aroundBar(theta, radius, z) {
  return point(Math.sin(theta) * radius, barY + Math.cos(theta) * radius, z);
}

function gripping(writer) {
  // The metacarpals run over the top of the tube. The four fingers spread
  // along its axis; the thumb approaches their tips from the opposite side.
  loft(writer, [
    section(-.007,.018,0,.015,.012), section(-.009,.006,0,.028,.019),
    section(-.010,-.007,0,.032,.016), section(-.003,-.014,0,.039,.015),
    section(.009,-.019,0,.040,.013), section(.018,-.024,0,.040,.011,.14),
    section(.024,-.029,0,.036,.008,.23), section(.028,-.033,0,.029,.005)
  ], acrossBar, 24, .85);
  const fingers = [
    [-.028,.0094,3.53],[-.009,.0096,3.75],[.010,.0091,3.66],[.027,.0080,3.25]
  ];
  for (const [z, radius, end] of fingers) {
    const centers = spans.map(t => {
      const theta = .63 + (end - .63) * t;
      return aroundBar(theta, .0355 - .0022*t + .0011*Math.sin(Math.PI*t),
        z - .002*t);
    });
    const nailAngle = .63 + (end - .63) * spans[7];
    digit(writer, centers, radius, acrossBar, point(Math.sin(nailAngle),Math.cos(nailAngle),0));
  }
  // The thumb runs along the near end of the grip before curling around its base.
  loft(writer, [
    section(-.007,-.008,-.015,.014,.012), section(-.014,-.015,-.025,.016,.013),
    section(-.022,-.023,-.032,.013,.012), section(-.027,-.030,-.035,.010,.009)
  ], acrossBar, 16);
  const thumb = spans.map(t => aroundBar(-.45 - 2.23*t, .038 - .003*t,
    -.027 - .012*Math.sin(Math.PI*t) + .004*t));
  const nailAngle = -.45 - 2.23 * spans[7];
  digit(writer, thumb, .0107, acrossBar, point(Math.sin(nailAngle),Math.cos(nailAngle),0));
}

export function createHeroHand(side, mode = 'walk') {
  const grip = mode === 'bike' || mode === 'drive';
  const key = (grip ? 'grip' : 'relaxed') + (side < 0 ? '-z' : '+z');
  if (!hands.has(key)) {
    const writer = surfaceWriter();
    if (grip) gripping(writer);
    else relaxed(writer,0);
    const geometry=writer.finish(side);
    if (!grip) {
      const cupped=surfaceWriter();
      relaxed(cupped,1);
      const pose=cupped.finish(side);
      geometry.morphAttributes.position=[pose.attributes.position];
      geometry.morphAttributes.normal=[pose.attributes.normal];
    }
    hands.set(key,geometry);
  }
  const hand = new Mesh(hands.get(key), material);
  // The grip is centred on the steering rim / handlebar at y = -.052.
  // Widen it across the bar without moving the point of contact.
  if (grip) hand.scale.set(1.06,1,1.12);
  else hand.scale.set(1.15,1.22,1.14);
  hand.name = 'hero-hand-' + key;
  hand.castShadow = hand.receiveShadow = true;
  return hand;
}
