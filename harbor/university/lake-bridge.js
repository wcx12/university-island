import * as THREE from 'three';

export function addLakeBridge({ group, box, groundBox, beam, cylinder, obstacles }) {
  const bridge = group();
  bridge.position.set(33.9, 0, -71);
  const span = 5.5, halfDeck = 1.08;
  const deck = x => .22 + 1.94 * (1 - (x / span) ** 2);
  const materials = new Map();
  function mesh(parent, geometry, color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .94, flatShading: true }));
    }
    const item = new THREE.Mesh(geometry, materials.get(color));
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function profile(points, depth, z, color) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const solid = mesh(bridge, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), color);
    solid.position.z = z;
  }

  // Both elevations and the underside are open under the arch.
  const arch = (angle, rx, ry) => [rx * Math.cos(angle), -.18 + ry * Math.sin(angle)];
  const outline = [[-span, -.35]];
  for (let i = 0; i <= 20; i++) {
    const x = -span + 2 * span * i / 20;
    outline.push([x, deck(x)]);
  }
  outline.push([span, -.35], [3.65, -.35]);
  for (let i = 0; i <= 17; i++) outline.push(arch(i * Math.PI / 17, 3.65, 1.7));
  outline.push([-3.65, -.35]);
  profile(outline, 2 * halfDeck, -halfDeck, '#cbc7af');

  const stones = ['#efead7', '#dddcc8', '#e5e0cd'];
  for (let i = 0; i < 17; i++) {
    const a = (i + .024) * Math.PI / 17, b = (i + .976) * Math.PI / 17;
    const wedge = [arch(a, 3.65, 1.7), arch(a, 3.98, 2.05), arch(b, 3.98, 2.05), arch(b, 3.65, 1.7)];
    for (const z of [-halfDeck - .05, halfDeck]) profile(wedge, .05, z, stones[i % 3]);
  }
  for (let i = 0; i < 25; i++) {
    const x = -span + 2 * span * (i + .5) / 25;
    groundBox(bridge, x, deck(x) + .03, 0, 2 * span / 25, .13, 2.27, stones[i % 3]);
  }
  for (const side of [-1, 1]) {
    const z = side * .99;
    for (let i = 0; i <= 8; i++) {
      const x = -span + 2 * span * i / 8, y = deck(x);
      box(bridge, x, y + .49, z, .21, .97, .21, '#e6e1cc');
      box(bridge, x, y + .97, z, .27, .095, .27, '#f8eed4');
      cylinder(bridge, x, y + 1.06, z, .048, .105, .13, '#e3dbc7', 8);
      if (i === 8) continue;
      const next = x + 2 * span / 8;
      for (const [h, r] of [[.78, .076], [.33, .053]]) {
        beam(bridge, [x, y + h, z], [next, deck(next) + h, z], r, '#ebe5d1');
      }
    }
  }
  obstacles.push({ x: bridge.position.x, z: bridge.position.z, halfX: span, halfZ: 1.15 });

  const pavilion = group();
  pavilion.position.set(41.8, 0, -72.2);
  const timber = '#975943', roof = '#506c68';
  for (const [y, w, h, color] of [[.12, 3.14, .24, '#c5c1a8'], [.30, 2.97, .12, '#e2d9bd']]) {
    groundBox(pavilion, 0, y, 0, w, h, w, color);
  }
  for (const x of [-1.13, 1.13]) {
    for (const z of [-1.13, 1.13]) {
      cylinder(pavilion, x, .43, z, .16, .2, .16, '#c2b7a1', 8);
      cylinder(pavilion, x, 1.61, z, .1, .12, 2.32, timber, 8);
      box(pavilion, x, 2.66, z, .36, .18, .36, '#ad7052');
    }
    box(pavilion, x, 2.70, 0, .17, .2, 2.57, timber);
    box(pavilion, 0, 2.70, x, 2.57, .2, .17, timber);
  }
  // Mid-eaves dip between the lifted corners. Each hip rises into the finial.
  const edge = [[-1,-1], [0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0]];
  const ring = (scale, middle, corner) => edge.map(([x,z]) =>
    [x * scale, x && z ? corner : middle, z * scale]);
  const eaves = ring(1.81, 2.72, 2.98), hips = ring(.78, 3.03, 3.18);
  const peak = [0, 3.84, 0], faces = [];
  for (let i = 0; i < eaves.length; i++) {
    const j = (i + 1) % eaves.length;
    faces.push(...eaves[i], ...hips[i], ...eaves[j], ...eaves[j], ...hips[i], ...hips[j],
      ...hips[i], ...peak, ...hips[j]);
    beam(pavilion, eaves[i], eaves[j], .056, '#67837e');
    if (i % 2 === 0) {
      beam(pavilion, eaves[i], hips[i], .066, '#70837a');
      beam(pavilion, hips[i], peak, .055, '#70837a');
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  geometry.computeVertexNormals();
  mesh(pavilion, geometry, roof).material.side = THREE.DoubleSide;
  cylinder(pavilion, 0, 4.01, 0, .025, .12, .38, '#657a6a', 8);
  obstacles.push({ x: pavilion.position.x, z: pavilion.position.z, halfX: 1.58, halfZ: 1.58 });
}
