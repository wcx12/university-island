import {Quaternion, Vector3} from 'three';

const up=new Vector3(0,1,0);

// An occupant may live under a rotated restaurant plot or stand directly in
// the scene. Physics speaks world coordinates; only this adapter moves the rig.
export function createBumpActor(root,{id,radius=.30,returnToSpot=true,available,
  begin,pose,finish,canLand,groundAt,pivotHeight=.72}) {
  const point=new Vector3(), worldPosition=new Vector3(), origin=new Vector3(), pivot=new Vector3(), axis=new Vector3();
  const facing=new Quaternion(), tilt=new Quaternion(), turn=new Quaternion(), parentRotation=new Quaternion();
  const baseRotation=new Quaternion();
  let active=false;

  function place(x,y,z) {
    point.set(x,y,z);
    if (root.parent) root.parent.worldToLocal(point);
    root.position.copy(point);
  }
  return {
    id, radius, returnToSpot, canLand,
    get position() { return root.getWorldPosition(worldPosition); },
    get active() { return active; },
    available:()=>!active && root.visible && (!available || available()),
    begin() {
      active=true;
      root.getWorldPosition(origin);
      root.getWorldQuaternion(facing);
      baseRotation.copy(root.quaternion);
      begin?.();
    },
    pose(frame) {
      const {x,z,lift,dirX,dirZ}=frame;
      root.userData.bumpPhase=frame.phase;
      axis.set(dirZ,0,-dirX);
      tilt.setFromAxisAngle(axis,frame.tilt);
      turn.setFromAxisAngle(up,frame.turn);
      root.quaternion.copy(tilt).multiply(turn).multiply(facing);
      if (root.parent) root.quaternion.premultiply(root.parent.getWorldQuaternion(parentRotation).invert());
      // Turn around the centre of the figure in midair. Lower the pivot back
      // onto its feet as it touches the ground and straightens.
      const height=Math.min(pivotHeight,Math.max(0,lift));
      pivot.set(0,height,0).applyQuaternion(tilt);
      place(x-pivot.x,(groundAt?.(x,z) ?? origin.y)+lift+height-pivot.y,z-pivot.z);
      pose?.(frame);
    },
    finish(location) {
      if (!active) return;
      active=false;
      delete root.userData.bumpPhase;
      root.quaternion.copy(baseRotation);
      place(location.x,groundAt?.(location.x,location.z) ?? origin.y,location.z);
      finish?.(location);
    },
  };
}
