import * as THREE from 'three';
import {coatedSurface} from './building-finishes.js';
import {stoneTrim,abutment} from './cut-stone.js';

export function addLakeBridge({ group, box:baseBox, groundBox, beam, cylinder, obstacles }) {
  const box=stoneTrim(baseBox,['#e6e1cc','#f8eed4']);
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
    const wedge=depth<.1;
    const solid=abutment(new THREE.ExtrudeGeometry(shape,wedge?
      {depth:depth-.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelOffset:-.006,bevelSegments:1}:
      {depth,bevelEnabled:false}),color);
    solid.position.z=z+(wedge?.006:0);
    bridge.add(solid);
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
  // The blocks at each abutment meet the spring of the arch. Stop the
  // courses well short of its open span, including from the bank at eye level.
  for (const z of [-halfDeck-.012,halfDeck+.012]) for (const s of [-1,1]) {
    for (let row=0;row<3;row++) {
      const y=.12+.24*row, lo=4.02-.11*row, hi=5.28-.29*row;
      box(bridge,s*(lo+hi)*.5,y,z,hi-lo,.020,.012,'#aaa993');
      const x=lo+(hi-lo)*(row%2?.34:.68);
      box(bridge,s*x,y+.11,z,.021,.21,.013,'#aea993');
    }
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
      // Small shielded lights on the inside of the parapet.
      if(i%2===0) box(bridge,x,y+.88,z+side*.11,.16,.072,.028,'#f2d9a8').material=coatedSurface('#f2d9a8','bulb');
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
  for(const x of [-1.27,1.27]) for(const z of [-1.27,1.27]){
    cylinder(pavilion,x,2.59,z,.019,.019,.33,timber,6);
    cylinder(pavilion,x,2.31,z,.124,.111,.29,'#efd5ab',10).material=coatedSurface('#efd5ab','bulb');
    for(const y of [2.16,2.46])cylinder(pavilion,x,y,z,.136,.136,.032,timber,10);
  }
  for (const [y, w, h, color] of [[.12, 3.14, .24, '#c5c1a8'], [.30, 2.97, .12, '#e2d9bd']]) {
    groundBox(pavilion, 0, y, 0, w, h, w, color);
  }
  for (const x of [-1.13, 1.13]) {
    for (const z of [-1.13, 1.13]) {
      cylinder(pavilion, x, .43, z, .16, .2, .16, '#c2b7a1', 8);
      cylinder(pavilion, x, 1.61, z, .1, .12, 2.32, timber, 8);
      box(pavilion, x, 2.66, z, .36, .18, .36, '#ad7052');
      for(const dx of [-1,1]) {
        box(pavilion,x+dx*.12,2.53,z,.20,.16,.18,'#9d6447');
        box(pavilion,x+dx*.19,2.64,z,.28,.09,.21,'#c49363');
      }
    }
    box(pavilion, x, 2.70, 0, .17, .2, 2.57, timber);
    box(pavilion, 0, 2.70, x, 2.57, .2, .17, timber);
  }
  // Built-in seats and open upper lattice frame a view across the pond.
  for(const s of [-1,1]) {
    box(pavilion,0,.78,s*1.10,2.15,.105,.32,'#996445');
    box(pavilion,0,1.13,s*1.18,2.18,.105,.095,'#b27d52');
    for(const x of [-.86,.86]) box(pavilion,x,.56,s*1.1,.12,.31,.15,timber);
    for(const x of [-.66,-.28,.28,.66]) {
      beam(pavilion,[x,2.43,s*1.13],[x+.16,2.63,s*1.13],.031,'#bc9065');
      beam(pavilion,[x+.16,2.63,s*1.13],[x+.32,2.43,s*1.13],.031,'#bc9065');
    }
    box(pavilion,0,2.42,s*1.13,2.20,.069,.082,timber);
  }
  // Mid-eaves dip between the lifted corners. Each hip rises into the finial.
  const edge = [[-1,-1], [0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0]];
  const ring = (scale, middle, corner) => edge.map(([x,z]) =>
    [x * scale, x && z ? corner : middle, z * scale]);
  const eaves = ring(1.81, 2.72, 2.98), hips = ring(.78, 3.03, 3.18);
  const peak = [0, 3.84, 0], faces = [];
  const tileFaces=[], tileColours=[];
  const darkTile=new THREE.Color('#476762'), glazed=new THREE.Color('#79938b');
  function tileEdge(a,b,c,d,t,tint) {
    const at=(u,v,n)=>u.map((q,k)=>q+(v[k]-q)*n+(k===1?.015:0));
    const p=at(a,c,t), q=at(b,d,t), r=at(a,c,t+.048), s=at(b,d,t+.048);
    tileFaces.push(...p,...r,...q,...q,...r,...s);
    for(let n=0;n<6;n++) tileColours.push(tint.r,tint.g,tint.b);
  }
  for (let i = 0; i < eaves.length; i++) {
    const j = (i + 1) % eaves.length;
    faces.push(...eaves[i], ...hips[i], ...eaves[j], ...eaves[j], ...hips[i], ...hips[j],
      ...hips[i], ...peak, ...hips[j]);
    for(const t of [.11,.32,.53,.74,.93]) tileEdge(eaves[i],eaves[j],hips[i],hips[j],t,t===.11?glazed:darkTile);
    for(const t of [.20,.47,.73]) tileEdge(hips[i],hips[j],peak,peak,t,darkTile);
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
  const tiles=new THREE.BufferGeometry();
  tiles.setAttribute('position',new THREE.Float32BufferAttribute(tileFaces,3));
  tiles.setAttribute('color',new THREE.Float32BufferAttribute(tileColours,3));
  tiles.computeVertexNormals();
  const rows=mesh(pavilion,tiles,'#ffffff');
  rows.material.vertexColors=true; rows.material.side=THREE.DoubleSide; rows.castShadow=false;
  cylinder(pavilion,0,3.87,0,.095,.15,.13,'#70867e',8);
  cylinder(pavilion, 0, 4.01, 0, .025, .12, .38, '#657a6a', 8);
  obstacles.push({ x: pavilion.position.x, z: pavilion.position.z, halfX: 1.58, halfZ: 1.58 });
}
