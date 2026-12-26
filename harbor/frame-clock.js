/**
 * Return seconds since the last drawn frame, or null when an idle draw is not
 * due. A zero interval follows the display's animation callbacks directly.
 */
export function createFrameClock() {
  let previous = null, interval = null, due = 0;

  function reset() {
    previous = interval = null;
  }

  function sample(time, nextInterval = 0) {
    const changed = nextInterval !== interval;
    if (previous !== null && time <= previous) return null;
    const gap = previous === null ? 0 : time - previous;
    if (!changed && nextInterval && time < due) {
      // Accept a slightly early display tick only after a nearly full
      // interval. Otherwise ordinary timestamp jitter can make a 30 fps
      // overview alternate 50 ms and 16 ms on a 60 Hz panel.
      const tolerance = Math.min(1.5, nextInterval * .05);
      if (due - time > tolerance || nextInterval - gap > tolerance) return null;
    }
    if (nextInterval) {
      if (changed || gap > 250) due = time + nextInterval;
      else due += nextInterval * (1 + Math.floor(Math.max(0, time - due) / nextInterval));
    }
    previous = time;
    interval = nextInterval;
    // The traveller substeps up to 150 ms. Never replay a tab switch or a
    // window drag as a large jump, and keep ordinary slow frames intact.
    return changed ? 0 : Math.min(gap / 1000, .15);
  }

  return { sample, reset };
}
