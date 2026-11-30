import * as THREE from 'three';

// From pavement height the horizon is visible behind the existing scenery.
// Colour the dome by elevation so the horizon stays level as the observer looks up or down.
export function createObserverSky(scene) {
  const geometry = new THREE.SphereGeometry(145, 32, 22);
  const horizon = new THREE.Color('#efe8cf');
  const zenith = new THREE.Color('#87bbd6');
  const colour = new THREE.Color();
  const vertices = geometry.getAttribute('position');
  const colours = new Float32Array(vertices.count * 3);
  for (let i = 0; i < vertices.count; i++) {
    const elevation = vertices.getY(i) / geometry.parameters.radius;
    colour.copy(horizon).lerp(zenith, THREE.MathUtils.smoothstep(elevation, -.06, .58));
    colour.toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  }));
  dome.name = 'Campus sky at eye level';
  dome.visible = false;
  dome.renderOrder = -1000;
  dome.raycast = () => {};
  scene.add(dome);
  const distanceHaze = new THREE.Fog(horizon, 48, 148);
  const atlasFog = scene.fog;
  return eye => {
    if (eye) dome.position.copy(eye);
    if (dome.visible === Boolean(eye)) return;
    dome.visible = Boolean(eye);
    scene.fog = eye ? distanceHaze : atlasFog;
  };
}
