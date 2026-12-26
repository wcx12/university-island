import { setContactLightBudget } from './contact-light.js';

const maxPixels = 3840 * 2160;
const initialPixels = 2560 * 1440;
const minimumBudget = 1600 * 900;

// Read the hardware limits once. Querying the GL context in the frame loop
// can stall the GPU, especially on phones with a shared memory bus.
export function createPixelRatioLimit(renderer) {
  const gl = renderer.getContext();
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const buffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  // The contact-light pass also allocates full-resolution color/depth textures.
  const maxSide = Math.min(buffer, renderer.capabilities.maxTextureSize);
  const maxWidth = Math.min(viewport[0], maxSide);
  const maxHeight = Math.min(viewport[1], maxSide);
  return (width, height, desired) => Math.min(desired, maxWidth / width,
    maxHeight / height, Math.sqrt(maxPixels / (width * height)));
}

export function createCampusRenderScale(renderer, deviceRatio = () => window.devicePixelRatio || 1,
    setLightBudget = setContactLightBudget) {
  const limit = createPixelRatioLimit(renderer);
  let mode = 'auto', gain = 1;
  let lastWidth = 0, lastHeight = 0, previousTime = null;
  let elapsed = 0, samples = 0, fastWindows = 0, slowFrames = 0, lastGapLong = false;
  let slowAtFloor = 0, limitedLight = false;

  function limitLight(limited) {
    if (limitedLight === limited) return;
    setLightBudget(renderer, limited);
    limitedLight = limited;
  }

  function resetSamples() {
    elapsed = samples = fastWindows = slowFrames = slowAtFloor = 0;
    previousTime = null;
    lastGapLong = false;
  }

  function update(width, height, now, playing) {
    if (width <= 0 || height <= 0) return;
    const resized = width !== lastWidth || height !== lastHeight;
    const native = deviceRatio();
    const pixels = width * height;
    const ceiling = limit(width, height, mode === 'high' ? Math.max(1.25, native) : native);
    const baseline = Math.min(ceiling, 2, Math.sqrt(initialPixels / pixels));
    const floor = Math.min(ceiling, .75, Math.sqrt(minimumBudget / pixels));
    let target = mode === 'high' ? ceiling : Math.min(ceiling, Math.max(floor, baseline * gain));

    // Home map, reading dialogs and background tabs deliberately skip frames.
    // Only uninterrupted game frames measure what the device can sustain.
    if(mode==='low') target=Math.min(ceiling,.75,Math.sqrt(960*540/pixels));
    if (!playing || resized || mode !== 'auto') resetSamples();
    if (playing && mode === 'auto') {
      const gap = previousTime === null ? 0 : now - previousTime;
      if (gap > 0 && (gap <= 250 || lastGapLong)) {
        elapsed += Math.min(gap, 120);
        samples++;
        slowFrames = gap >= 55 ? slowFrames + 1 : 0;
        if (elapsed >= 1000 || slowFrames >= 4) {
          const mean = elapsed / samples;
          fastWindows = mean <= 19 ? fastWindows + 1 : 0;
          slowAtFloor = mean > 29 && target <= floor + .01 ? slowAtFloor + 1 : 0;
          if (slowAtFloor >= 2) limitLight(true);
          if (mean > 26 || slowFrames >= 4) {
            target = Math.max(floor, target * .80);
            fastWindows = 0;
          } else if (fastWindows >= (limitedLight ? 3 : 2)) {
            // Bring contact shading back before spending the same headroom
            // on more pixels. Avoid raising both costs in one frame.
            if (limitedLight) limitLight(false);
            else target = Math.min(ceiling, target * 1.16);
            fastWindows = 0;
          }
          gain = target / baseline;
          elapsed = samples = slowFrames = 0;
        }
      } else if (gap <= 0 || gap > 250) {
        resetSamples();
      }
      lastGapLong = gap > 250;
      previousTime = now;
    }
    // Change size and pixel ratio together. Doing these separately can briefly
    // allocate a supersampled full-screen buffer while switching view sizes.
    if (resized || Math.abs(target - renderer.getPixelRatio()) > .0001) {
      renderer.setDrawingBufferSize(width, height, target);
    }
    lastWidth = width;
    lastHeight = height;
  }

  update.setMode = value => {
    const next = ['low','high'].includes(value) ? value : 'auto';
    if (next !== mode) {
      mode = next;
      limitLight(mode==='low');
      gain=1;
      resetSamples();
    }
  };
  return update;
}
