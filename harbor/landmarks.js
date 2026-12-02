import * as THREE from 'three';
import { batchStatic } from './batch.js';
import { addWest } from './west.js';
import { addEast } from './east.js';
import { stops } from './content.js';

export function addLandmarks(scene) {
  return buildLandmarks(scene, stops, [addWest, addEast]);
}

export function buildLandmarks(scene, stops, builders, cellSize = 0, ground, bakeOcclusion) {
  const district = new THREE.Group();
  scene.add(district);
  const obstacles = [];
  const cutaways = [];
  const materials = new Map();
  const cube = new THREE.BoxGeometry();
  const cylinders = new Map();
  const up = new THREE.Vector3(0, 1, 0);

  function solid(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .92, flatShading: true }));
    }
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function cyl(parent, x, y, z, top, bottom, height, color, sides = 12) {
    const radius = Math.max(top, bottom, .001);
    const key = [top / radius, bottom / radius, sides].join('/');
    if (!cylinders.has(key)) cylinders.set(key, new THREE.CylinderGeometry(top / radius, bottom / radius, 1, sides));
    const mesh = solid(parent, cylinders.get(key), color, x, y, z);
    mesh.scale.set(radius, height, radius);
    return mesh;
  }
  function sign(parent, text, x, y, z, width, height, fg, bg) {
    const label = document.createElement('canvas');
    label.width = 512;
    label.height = Math.max(48, Math.round(512 * height / width));
    const ctx = label.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, label.width, label.height);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.floor(label.height * .65) + 'px Arial, sans-serif';
    ctx.fillText(text, label.width / 2, label.height * .52, label.width * .94);
    const texture = new THREE.CanvasTexture(label);
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  }
  function box(parent, x, y, z, w, h, d, color) {
    const mesh = solid(parent, cube, color, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  const kit = {
    solid, cyl, sign, box,
    cutaway(parent,name) {
      const cover=new THREE.Group();
      cover.name=name;
      parent.add(cover);
      cutaways.push(cover);
      return cover;
    },
    plot(id) {
      const {x, z} = stops.find(stop => stop.id === id);
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      district.add(group);
      return group;
    },
    groundBox(...args) {
      const mesh = box(...args);
      ground?.add(mesh);
      return mesh;
    },
    groundSurface(mesh) {
      ground?.add(mesh);
      return mesh;
    },
    beam(parent, a, b, radius, color) {
      const direction = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
      const mesh = cyl(parent, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, radius, radius, direction.length(), color, 8);
      mesh.quaternion.setFromUnitVectors(up, direction.normalize());
      return mesh;
    },
    block(plot, localX, localZ, halfX, halfZ) {
      const obstacle={x: plot.position.x + localX, z: plot.position.z + localZ, halfX, halfZ};
      obstacles.push(obstacle);
      return obstacle;
    },
  };
  builders.forEach(build => build(kit));
  for (const cover of cutaways) {
    batchStatic(cover);
    cover.visible=false;
  }
  const ambientAt=bakeOcclusion?.(district,cutaways);
  batchStatic(district,cellSize,ambientAt);
  for (const cover of cutaways) cover.visible=true;
  return {obstacles, animate() {}};
}
