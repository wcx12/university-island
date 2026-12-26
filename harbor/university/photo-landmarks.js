import { Raycaster, Vector2, Vector3 } from 'three';
import {ventCaps} from './roof-vents.js';
import {studySeats} from './study-circle.js';

// Samples on the pictured faces in academics.js, neighborhood.js and world-chalk.js.
// The figures on each face stay with their stop if its plot moves.
const faces = {
  library: [-5.92, -4.50, -3.08, .18, 1.61, 3.04].flatMap(x =>
    [[x,3.36,.15], [x-.56,2.42,.15], [x+.56,2.42,.15]]),
  grill: [[-5.75,3.05,.12], [-5.73,3.67,.12], [-6.16,3.44,.12], [-5.4,3.34,.12]],
  center: [[-4.14,2.51,-3.226], [-3.24,2.92,-3.226], [-2.2,2.42,-3.226],
    [-1.50,2.10,-3.226], [-.55,2.68,-3.226]],
};

// Each inner array is a required part of the composition. Looking at one
// stack of books cannot fill a request for the two sides of the window.
const shelves=x=>[-.23,.22].flatMap(dx=>[1.63,2.28].map(y=>[x+dx,y,-.34]));
const cap=({x,y,z})=>[[x-.21,y-.058,z+.31],[x,y+.07,z+.19],[x+.21,y-.058,z+.31]];
const head=(x,z)=>[[x,1.64,z+.16],[x-.08,1.77,z+.15],[x+.08,1.76,z+.15]];
const framedFaces={
  library:{
    lamp:[[[-4.43,2.03,-.29],[-4.31,2.08,-.30],[-4.23,1.99,-.32],[-4.33,1.83,-.40]]],
    books:[shelves(-5.92),shelves(-3.08)],
  },
  grill:{flame:[faces.grill],vents:ventCaps.map(cap)},
  center:{
    board:[faces.center],
    table:[...studySeats.map(({x,z})=>head(x,z)),
      [[-1.87,1.30,-.118],[-.82,1.30,-.25],[-1.25,1.22,.82]]],
  },
};

export function photoCrop(width, height) {
  const w = Math.min(width, height * 1.5), h = w / 1.5;
  return { x:(width-w)/2, y:(height-h)*.43, w, h };
}

function inspect({stop, camera, scene, traveler, width, height}) {
  const crop = photoCrop(width,height);
  const meshes = [];
  function collect(object) {
    if (!object.visible || object === traveler) return;
    if (object.isMesh && object.material?.visible !== false) meshes.push(object);
    for (const child of object.children) collect(child);
  }
  collect(scene);
  const ray = new Raycaster(), ndc = new Vector2();
  ray.layers.mask = camera.layers.mask;
  function project([x,y,z]){
    const world = new Vector3(stop.x+x,y,stop.z+z);
    const projected = world.clone().project(camera);
    if (projected.z <= -1 || projected.z >= 1) return;
    const u = ((projected.x+1)*width/2-crop.x)/crop.w;
    const v = ((1-projected.y)*height/2-crop.y)/crop.h;
    if (u < .015 || u > .985 || v < .015 || v > .985) return;
    ray.setFromCamera(ndc.set(projected.x,projected.y),camera);
    // All three clues are on south-facing surfaces. Only accept a front view.
    if (ray.ray.direction.z > -.05) return;
    ray.near = camera.near;
    // Skip the clue surface itself; otherwise a roof, wall or tree blocks it.
    ray.far = world.distanceTo(ray.ray.origin)-.17;
    if (ray.intersectObjects(meshes,false).some(hit => {
      const mat = Array.isArray(hit.object.material)
        ? hit.object.material[hit.face.materialIndex] : hit.object.material;
      return mat.visible && mat.colorWrite !== false && (!mat.transparent || mat.opacity >= .65);
    })) return;
    return {u,v};
  }
  return subject=>{
    const groups=subject ? framedFaces[stop.id]?.[subject] : [faces[stop.id]];
    if(!Array.isArray(groups))return [];
    const points=[];
    for(const group of groups){
      const visible=group.map(project).filter(Boolean);
      if(!visible.length)return [];
      points.push(...visible);
    }
    // An edge pixel alone is insufficient, including on a near-vertical crop.
    const sizeable=points.some(a=>points.some(b=>Math.hypot(a.u-b.u,a.v-b.v)>=.014));
    return sizeable?points:[];
  };
}

export function visiblePhotoDetails(view){
  return inspect(view)(view.subject);
}

// Reuse the mesh list on a normal shutter press. The extra checks only decide
// which bookshop notes can use a copy. They never affect the three rounds.
export function evaluatePhoto(view,subject){
  const test=inspect(view),points=test(subject);
  const copies=[];
  if(!subject && points.length){
    const subjects=framedFaces[view.stop.id];
    for(const [id,parts] of Object.entries(subjects)){
      if(parts[0]===faces[view.stop.id]||test(id).length)copies.push(id);
    }
  }
  return {points,copies};
}

export function detailInCell(points, cell, size=3) {
  const col = cell % size, row = Math.floor(cell/size);
  // Shared boundaries are deliberately forgiving, especially on touch screens.
  return points.some(({u,v}) => u >= col/size-.012 && u <= (col+1)/size+.012 &&
    v >= row/size-.012 && v <= (row+1)/size+.012);
}
