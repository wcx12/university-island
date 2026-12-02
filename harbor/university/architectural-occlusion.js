import { Box3, Vector3 } from 'three';

// Bake short-range skylight occlusion into the static vertices once. Each plot
// has its own solid grid, so a roof removed for play never leaves a dark room.
export function architecturalOcclusion(district, cutaways) {
  district.updateWorldMatrix(true, true);
  const covers = new Set(cutaways);
  const box = new Box3(), size = new Vector3(), voxel = .36;
  const plots = new Map();
  const sector = (x, z) => (Math.floor(x / 16) + 128) * 256 + Math.floor(z / 16) + 128;
  for (const plot of district.children) {
    const solids = [], bounds = new Box3();
    function collect(node) {
      if (!node.visible || covers.has(node)) return;
      if (node.isMesh && node.geometry.type === 'BoxGeometry' && !node.material.transparent) {
        const matrix = node.matrixWorld.elements;
        // Sloped panels cannot be represented by their upright bounding box.
        const aligned = (a, b, c) => Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) > Math.hypot(a,b,c) * .997;
        if (aligned(...matrix.slice(0,3)) && aligned(...matrix.slice(4,7)) && aligned(...matrix.slice(8,11))) {
          const geom = node.geometry;
          if (!geom.boundingBox) geom.computeBoundingBox();
          box.copy(geom.boundingBox).applyMatrix4(node.matrixWorld).getSize(size);
          if (Math.min(size.x,size.y,size.z) > .16 && Math.max(size.x,size.y,size.z) > .65) {
            solids.push(box.clone()); bounds.union(box);
          }
        }
      }
      for (const child of node.children) collect(child);
    }
    collect(plot);
    if (!solids.length) continue;
    bounds.expandByScalar(1.5);
    const lo = bounds.min, hi = bounds.max;
    bounds.getSize(size);
    const nx = Math.ceil(size.x / voxel), ny = Math.ceil(size.y / voxel), nz = Math.ceil(size.z / voxel);
    const grid = new Uint8Array(nx * ny * nz);
    for (const {min, max} of solids) {
      const first = (p, origin) => Math.ceil((p-origin)/voxel-.5);
      const x0=first(min.x,lo.x), x1=first(max.x,lo.x);
      const y0=first(min.y,lo.y), y1=first(max.y,lo.y);
      for(let z=first(min.z,lo.z);z<first(max.z,lo.z);z++) for(let y=y0;y<y1;y++) {
        const row=nx*(y+ny*z);
        grid.fill(1,row+x0,row+x1);
      }
    }
    function occupied(x,y,z) {
      const i=Math.floor((x-lo.x)/voxel), j=Math.floor((y-lo.y)/voxel), k=Math.floor((z-lo.z)/voxel);
      return i>=0 && i<nx && j>=0 && j<ny && k>=0 && k<nz ? grid[i+nx*(j+ny*k)] : 0;
    }
    const entry={lo,hi,occupied};
    for(let x=Math.floor(lo.x/16); x<=Math.floor(hi.x/16); x++) {
      for(let z=Math.floor(lo.z/16); z<=Math.floor(hi.z/16); z++) {
        const key=sector(x*16,z*16);
        if(!plots.has(key)) plots.set(key,[]);
        plots.get(key).push(entry);
      }
    }
  }
  return function at(x,y,z,normal) {
    const nearby=plots.get(sector(x,z));
    if(!nearby) return 1;
    const px=x+.38*normal.x, py=y+.38*normal.y, pz=z+.38*normal.z;
    let shade=0;
    for(const {lo,hi,occupied} of nearby) {
      if(px<lo.x || px>hi.x || pz<lo.z || pz>hi.z || py>hi.y) continue;
      // Sample a sky-facing fan outside the face. Opposite samples cancel the
      // directional bias; corners and deep reveals receive the strongest shade.
      const f=.56, up=py+.46;
      shade=Math.max(shade,.085*(occupied(px+f,up,pz)+occupied(px-f,up,pz)+
        occupied(px,up,pz+f)+occupied(px,up,pz-f))+.15*occupied(px,py+.88,pz));
    }
    return 1-shade;
  };
}
