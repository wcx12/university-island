import { Raycaster, Vector2, Vector3 } from 'three';

// Samples on the pictured faces in academics.js, neighborhood.js and world-chalk.js.
// The figures on each face stay with their stop if its plot moves.
const faces = {
  library: [-5.92, -4.50, -3.08, .18, 1.61, 3.04].flatMap(x =>
    [[x,3.36,.15], [x-.56,2.42,.15], [x+.56,2.42,.15]]),
  grill: [[-5.75,3.05,.12], [-5.73,3.67,.12], [-6.16,3.44,.12], [-5.4,3.34,.12]],
  center: [[-4.14,2.51,-3.226], [-3.24,2.92,-3.226], [-2.2,2.42,-3.226],
    [-1.50,2.10,-3.226], [-.55,2.68,-3.226]],
};

export function photoCrop(width, height) {
  const w = Math.min(width, height * 1.5), h = w / 1.5;
  return { x:(width-w)/2, y:(height-h)*.43, w, h };
}

export function visiblePhotoDetails({stop, camera, scene, traveler, width, height}) {
  const crop = photoCrop(width,height);
  const meshes = [];
  function collect(object) {
    if (!object.visible || object === traveler) return;
    if (object.isMesh && object.material?.visible !== false) meshes.push(object);
    for (const child of object.children) collect(child);
  }
  collect(scene);
  const ray = new Raycaster(), ndc = new Vector2(), points = [];
  ray.layers.mask = camera.layers.mask;
  for (const [x,y,z] of faces[stop.id]) {
    const world = new Vector3(stop.x+x,y,stop.z+z);
    const projected = world.clone().project(camera);
    if (projected.z <= -1 || projected.z >= 1) continue;
    const u = ((projected.x+1)*width/2-crop.x)/crop.w;
    const v = ((1-projected.y)*height/2-crop.y)/crop.h;
    if (u < .015 || u > .985 || v < .015 || v > .985) continue;
    ray.setFromCamera(ndc.set(projected.x,projected.y),camera);
    // All three clues are on south-facing surfaces. Only accept a front view.
    if (ray.ray.direction.z > -.05) continue;
    ray.near = camera.near;
    // Skip the clue surface itself; otherwise a roof, wall or tree blocks it.
    ray.far = world.distanceTo(ray.ray.origin)-.17;
    if (ray.intersectObjects(meshes,false).some(hit => {
      const mat = Array.isArray(hit.object.material)
        ? hit.object.material[hit.face.materialIndex] : hit.object.material;
      return mat.visible && mat.colorWrite !== false && (!mat.transparent || mat.opacity >= .65);
    })) continue;
    points.push({u,v});
  }
  // Require a recognisable patch of the landmark rather than a lone edge pixel.
  const sizeable = points.some(a => points.some(b => Math.hypot(a.u-b.u,a.v-b.v) >= .014));
  return sizeable ? points : [];
}

export function detailInCell(points, cell, size=3) {
  const col = cell % size, row = Math.floor(cell/size);
  // Shared boundaries are deliberately forgiving, especially on touch screens.
  return points.some(({u,v}) => u >= col/size-.012 && u <= (col+1)/size+.012 &&
    v >= row/size-.012 && v <= (row+1)/size+.012);
}
