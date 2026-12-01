import { Vector3 } from 'three';

// Capture the walkable faces before the renderer merges the scenery. Moving
// across a block then needs only a 2D lookup, including under awnings and trees.
export function createCampusGround() {
  const cells = new Map(), size = 8;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const cell = coordinate => Math.floor(coordinate / size);

  function add(mesh) {
    mesh.updateWorldMatrix(true, false);
    const {position} = mesh.geometry.attributes, indices = mesh.geometry.index;
    const count = indices?.count ?? position.count;
    const vertex = (out, i) => out.fromBufferAttribute(position, indices ? indices.getX(i) : i)
      .applyMatrix4(mesh.matrixWorld);
    for (let i = 0; i < count; i += 3) {
      vertex(a, i); vertex(b, i + 1); vertex(c, i + 2);
      const ux = b.x-a.x, uz = b.z-a.z, vx = c.x-a.x, vz = c.z-a.z;
      const determinant = ux*vz - uz*vx;
      if (determinant >= -1e-10) continue; // vertical walls and downward-facing undersides
      const face = {x:a.x, z:a.z, y:a.y, ux, uz, vx, vz, uy:b.y-a.y, vy:c.y-a.y, inv:1/determinant};
      const left = cell(Math.min(a.x,b.x,c.x)), right = cell(Math.max(a.x,b.x,c.x));
      const far = cell(Math.min(a.z,b.z,c.z)), near = cell(Math.max(a.z,b.z,c.z));
      for (let x = left; x <= right; x++) {
        if (!cells.has(x)) cells.set(x, new Map());
        const column = cells.get(x);
        for (let z = far; z <= near; z++) {
          if (!column.has(z)) column.set(z, []);
          column.get(z).push(face);
        }
      }
    }
  }

  function heightAt(x, z) {
    const faces = cells.get(cell(x))?.get(cell(z));
    let top = -Infinity;
    if (faces) for (const f of faces) {
      const dx = x-f.x, dz = z-f.z;
      const u = (dx*f.vz - dz*f.vx)*f.inv, v = (f.ux*dz - f.uz*dx)*f.inv;
      if (u >= -1e-7 && v >= -1e-7 && u+v <= 1.0000001) top = Math.max(top, f.y + u*f.uy + v*f.vy);
    }
    return Number.isFinite(top) ? top : 0;
  }
  return {add, heightAt};
}
