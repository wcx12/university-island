import * as THREE from 'three';

// The road navigator supplies junctions and arc lengths on its sampled road curves.
// Sample the outgoing branch so left/right still points the right way from any camera.
function pointAt(route, along) {
  const { cumulative, points } = route;
  let lo = 0, hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (cumulative[mid] <= along) lo = mid;
    else hi = mid;
  }
  const fraction = THREE.MathUtils.clamp((along - cumulative[lo]) / (cumulative[hi] - cumulative[lo]), 0, 1);
  return [
    THREE.MathUtils.lerp(points[lo][0], points[hi][0], fraction),
    THREE.MathUtils.lerp(points[lo][1], points[hi][1], fraction),
  ];
}

export function createRouteArrow(scene) {
  const paint = new THREE.Shape();
  paint.moveTo(0, 1.36);
  paint.lineTo(.91, .18);
  paint.lineTo(.36, .18);
  paint.lineTo(.36, -.99);
  paint.lineTo(-.36, -.99);
  paint.lineTo(-.36, .18);
  paint.lineTo(-.91, .18);
  paint.closePath();
  const geometry = new THREE.ShapeGeometry(paint).rotateX(-Math.PI / 2);
  const sign = new THREE.Group();
  sign.name = 'Route arrow';
  // A pale border keeps the arrow readable against both asphalt and dirt paths.
  const rim = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color:0xfff0bd}));
  rim.scale.set(1.24,1,1.17);
  const center = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color:0xa74229}));
  center.position.y = .018;
  sign.add(rim,center);
  scene.add(sign);
  function hide() { sign.visible = false; }
  hide();

  function update(route, progress, here) {
    if (!route || !progress || progress.offset > 5 || route.points.length < 2 || progress.remaining < 4) {
      hide(); return;
    }
    const fork = route.turns.find(turn => turn.at >= progress.along - .65 && turn.at <= progress.along + 14);
    let at;
    if (progress.along < 4.5 && route.length > 7 && (!fork || fork.at > 9)) at = 4.2;
    else if (fork) at = fork.at;
    else { hide(); return; }

    const base = pointAt(route,at);
    const ahead = pointAt(route,Math.min(at+2.8,route.length));
    if (Math.hypot(base[0]-here[0],base[1]-here[1]) > 16) { hide(); return; }
    const dx = ahead[0]-base[0], dz = ahead[1]-base[1];
    sign.position.set(base[0],.127,base[1]);
    sign.rotation.y = Math.atan2(-dx,-dz);
    sign.visible = true;
  }
  return {update,hide,dispose() {
    sign.removeFromParent();
    geometry.dispose(); rim.material.dispose(); center.material.dispose();
  }};
}
