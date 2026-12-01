const pitchLimit = Math.PI * 65 / 180;

export function createFirstPersonLook(mount, isActive) {
  const angles = { yaw:0, pitch:0 };
  let drag = null, suppressClick = false, changed=false;

  function turn(yawDelta, pitchDelta=0) {
    changed=true;
    const yaw = angles.yaw + yawDelta;
    angles.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    angles.pitch = Math.max(-pitchLimit, Math.min(pitchLimit, angles.pitch + pitchDelta));
  }
  function cancel() {
    const id = drag?.id;
    drag = null;
    if (id !== undefined && mount.hasPointerCapture(id)) mount.releasePointerCapture(id);
  }
  function reset() {
    cancel();
    suppressClick = changed = false;
    angles.yaw = angles.pitch = 0;
  }
  function down(e) {
    if (!isActive() || e.button !== 0 || drag) return;
    // The primary touch may already be holding the forward or steering button.
    suppressClick = false;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
  }
  function move(e) {
    if (e.pointerId !== drag?.id) return;
    if (!isActive()) { cancel(); return; }
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx,dy) < 5) return;
      drag.moved = true;
      mount.setPointerCapture(e.pointerId);
    }
    const span = Math.max(250, Math.min(mount.clientWidth,mount.clientHeight));
    const sensitivity = Math.PI / (1.18*span);
    turn(-dx*sensitivity,-dy*sensitivity);
    drag.x=e.clientX; drag.y=e.clientY;
    e.preventDefault();
  }
  function up(e) {
    if (e.pointerId !== drag?.id) return;
    if (drag.moved) {
      // A player can finish a sweep over its starting point. Keep that release
      // from becoming a pick on the 3D object under the cursor.
      suppressClick = true;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    cancel();
  }
  function click(e) {
    if (!suppressClick || e.detail === 0) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function interrupted(e) {
    if (drag?.id === e.pointerId) cancel();
  }
  function lost(e) {
    // Transferring implicit touch capture from the canvas to its parent
    // delivers a lost-capture event for the canvas as well.
    if (e.target === mount) interrupted(e);
  }
  function leave(e) {
    if (e.target === mount && !drag?.moved) interrupted(e);
  }
  const listeners = [
    ['pointerdown',down], ['pointermove',move], ['pointerup',up], ['click',click],
    ['pointercancel',interrupted], ['lostpointercapture',lost], ['pointerleave',leave],
  ];
  for (const [name,handler] of listeners) mount.addEventListener(name, handler, true);
  return { angles, turn, reset, cancel,
    consumeMovement() { const moved=changed; changed=false; return moved; },
    dispose() {
      cancel();
      for (const [name,handler] of listeners) mount.removeEventListener(name, handler, true);
    },
  };
}
