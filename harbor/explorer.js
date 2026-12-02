// The renderer supplies screen axes projected to the ground. Both the mouse and
// touch gestures therefore track the same point at any camera pitch or zoom.
export function createExplorer(stage, { isDriving, getFrame, onFit, onChange, bounds, maxZoom = 6 }) {
  const surface = stage.querySelector('.scene');
  const closer = stage.querySelector('#zoom-in');
  const farther = stage.querySelector('#zoom-out');
  const touchPan = stage.querySelector('.map-touch-toggle');
  const pointers = new Map();
  const view = { x: 0, z: 0, zoom: 1 };
  const minZoom = .8;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function setView(x, z, zoom = 1) {
    view.x = clamp(x, bounds.left, bounds.right);
    view.z = clamp(z, bounds.top, bounds.bottom);
    view.zoom = clamp(zoom, minZoom, maxZoom);
    closer.disabled = view.zoom >= maxZoom;
    farther.disabled = view.zoom <= minZoom;
  }
  function shift(dx, dy, frame, factor = 1) {
    const units = factor * frame.spanX / frame.width;
    const x = view.x + units * (frame.rightX * dx + frame.downX * dy);
    const z = view.z + units * (frame.rightZ * dx + frame.downZ * dy);
    setView(x, z, view.zoom);
  }
  function scale(factor, anchor) {
    const frame = getFrame();
    if (!frame?.width || !frame.spanX || isDriving()) return;
    const oldZoom = view.zoom;
    setView(view.x, view.z, view.zoom * factor);
    if (anchor) {
      const rect = surface.getBoundingClientRect();
      shift(anchor.x - rect.left - rect.width/2, anchor.y - rect.top - rect.height/2,
        frame, 1 - oldZoom / view.zoom);
    }
    onChange?.();
  }
  const fit = () => { if (!isDriving()) onFit?.(); };
  closer.addEventListener('click', () => scale(1.43));
  farther.addEventListener('click', () => scale(1/1.43));
  stage.querySelector('#fit-world').addEventListener('click', fit);
  surface.addEventListener('wheel', e => {
    if (isDriving() || !e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? surface.clientHeight : 1;
    const factor = Math.exp(clamp(-e.deltaY * unit * .008, -.5, .5));
    scale(factor, { x: e.clientX, y: e.clientY });
  }, { passive: false });

  function touchPair() {
    const [a, b] = pointers.values();
    return b ? { x: (a.x+b.x)/2, y: (a.y+b.y)/2, gap: Math.hypot(a.x-b.x,a.y-b.y) } : a;
  }
  function resetInput() {
    for (const id of pointers.keys()) {
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    }
    pointers.clear();
    stage.classList.remove('panning');
    if (touchPan && stage.classList.contains('touch-panning')) setTouchPan(false);
  }
  function setTouchPan(active) {
    stage.classList.toggle('touch-panning', active);
    touchPan.setAttribute('aria-pressed', String(active));
    touchPan.textContent = active ? touchPan.dataset.scrollLabel : touchPan.dataset.panLabel;
  }
  touchPan?.addEventListener('click', () => {
    const activate = touchPan.getAttribute('aria-pressed') !== 'true';
    resetInput();
    setTouchPan(activate);
  });
  surface.addEventListener('pointerdown', e => {
    if (isDriving() || e.button !== 0 || pointers.size >= 2) return;
    if (e.pointerType === 'touch' && touchPan && !stage.classList.contains('touch-panning')) return;
    surface.focus({ preventScroll: true });
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    surface.setPointerCapture(e.pointerId);
    stage.classList.add('panning');
  });
  surface.addEventListener('pointermove', e => {
    if (isDriving() || !pointers.has(e.pointerId)) return;
    const frame = getFrame();
    if (!frame?.width || !frame.spanX) return;
    const before = touchPair();
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    const after = touchPair();
    shift(before.x - after.x, before.y - after.y, frame);
    if (before.gap > 1 && after.gap > 1) scale(after.gap / before.gap, after);
    else onChange?.();
  });
  function release(e) {
    pointers.delete(e.pointerId);
    stage.classList.toggle('panning', pointers.size > 0);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    surface.addEventListener(name, release);
  }
  window.addEventListener('blur', resetInput);
  const directions = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
  surface.addEventListener('keydown', e => {
    if (isDriving() || e.ctrlKey || e.altKey || e.metaKey) return;
    const move = directions[e.key];
    if (!move && !['+','=','-','Home'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const frame = getFrame();
    if (move && frame?.width && frame.spanX) {
      shift(move[0] * frame.width * .12, move[1] * frame.height * .12, frame);
      onChange?.();
    } else if (e.key === 'Home') fit();
    else if (!move) scale(e.key === '-' ? 1/1.43 : 1.43);
  });
  return { view, setView, fit, resetInput };
}
