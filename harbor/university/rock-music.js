// Original five-bar arrangement. The edit, animation and phone share this clock.
export const eighth = .36;
export const soloSeconds = eighth * 8 + .3;
export const bandEntry = eighth * 8;
export const bandSteps = 40;
export const clipSeconds = eighth * bandSteps + .9;
export const accented = step => [0, 3, 6].includes(step % 8);
const phrase = [
  [0, 52, 2.3], [2.5, 59, .45], [3, 62, 1.7], [5, 59, .8], [6, 57, 1.6],
  [8, 52, 1.6], [10, 55, .8], [11, 64, 1.8], [13, 62, .75], [14, 59, 2.15],
  [16, 64, 2.5], [19, 67, 1.8], [21, 66, .8], [22, 64, 1.8],
  [24, 59, .8], [25.5, 62, .46], [26, 64, .95], [27, 67, 1.2],
  [28.5, 69, .48], [29, 71, .78], [30, 74, 1.45], [31.5, 71, .42],
  [32, 76, 2.7], [35, 71, 1.85], [37, 67, .9], [38, 64, 4.35],
];

// A burst of pick noise travels through a damped delay line for each string.
function guitarBuffer(context, band) {
  const rate = context.sampleRate;
  const duration=band ? clipSeconds : soloSeconds;
  const buffer = context.createBuffer(band ? 2 : 1, Math.ceil(duration * rate), rate);
  const mix = buffer.getChannelData(0);
  const side = band ? buffer.getChannelData(1) : null;
  let seed = 17;
  function pluck(step, pitch, length, level, pan=0) {
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    const string = new Float32Array(Math.round(rate / hz - .5));
    for (let i = 0; i < string.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      string[i] = seed / 2147483648 - 1;
    }
    const start = Math.round(step * eighth * rate);
    const count = Math.min(Math.ceil(length * eighth * rate), mix.length - start);
    for (let i = 0, p = 0; i < count; i++) {
      const next = (p + 1) % string.length, sample = string[p];
      const picked=sample * level * Math.min(1, i / (.002 * rate), (count-i) / (.06 * rate));
      mix[start + i] += picked;
      if (side && pan) side[start+i]+=pan*picked;
      string[p] = .4975 * (sample + string[next]);
      p = next;
    }
  }
  for (const [step, note, duration] of phrase) {
    if (!band && step>=8) break;
    pluck(step, note, duration, .92);
    if (accented(step)) pluck(step + .018, note - 12, duration, .67);
  }
  if (band) {
    // Same opening riff, then power chords, bass and a small live kit enter together.
    for (const [step,note,length] of [[8,40,2.8],[11,43,2.7],[14,45,1.75],[16,48,2.75],[19,47,2.6],[22,40,1.8],
      [24,43,1.6],[27,45,1.35],[30,47,1.65],[32,48,2.8],[35,47,2.6],[38,40,4.3]]) {
      pluck(step,note,length,1.05,-.44); pluck(step+.025,note+7,length,.9,.6);
      const start=Math.round(step*eighth*rate), end=Math.min(mix.length,start+Math.round(length*eighth*rate));
      const hz=440*2**((note-81)/12);
      for(let i=start;i<end;i++) {
        const t=(i-start)/rate;
        mix[i]+=.49*Math.sin(2*Math.PI*hz*t)*Math.exp(-2.1*t)*Math.min(1,t*95,(end-i)/(.04*rate));
      }
    }
    function kit(step,voice) {
      const start=Math.round(step*eighth*rate), kick=voice==='kick', snare=voice==='snare';
      const lengths={kick:.28,snare:.19,crash:.62,hat:.058};
      const seconds=lengths[voice];
      const count=Math.min(Math.ceil(seconds*rate),mix.length-start);
      let last=0;
      for(let i=0;i<count;i++) {
        const t=i/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        const sample=kick ? .85*Math.sin(2*Math.PI*(46*t+1.8*(1-Math.exp(-33*t))))*Math.exp(-18*t)
          : snare ? (.45*(noise-last*.38)+.23*Math.sin(2*Math.PI*179*t))*Math.exp(-24*t)
          : (noise-last)*.13*Math.exp(-(voice==='crash'?8:82)*t);
        const hit=sample*Math.min(1,i/(rate*.0015));
        mix[start+i]+=hit;
        if (voice==='hat' || voice==='crash') side[start+i]+=.38*hit;
        last=noise;
      }
    }
    for(let i=8;i<38;i++) kit(i,'hat');
    for(const i of [8,11,14,16,19,22,24,27,30,32,35,38]) kit(i,'kick');
    for(const i of [10,14,18,21.5,22,26,28,29.5,30,31,31.5,34,36.5,38]) kit(i,'snare');
    for(const i of [8,22,32,38]) kit(i,'crash');
  }
  for (let i = 0; i < mix.length; i++) {
    const center=mix[i], spread=side?.[i] ?? 0;
    mix[i]=.64*Math.tanh((center-spread)*2.8);
    if (side) side[i]=.64*Math.tanh((center+spread)*2.8);
  }
  return buffer;
}

export function createPocketAmp() {
  const takes=new Map();
  let context, source, startTime, muted = false, generation = 0;
  let output;
  function stop() {
    generation++;
    startTime = undefined;
    if (source) { source.stop(); source.disconnect(); source = null; }
  }
  return {
    async play(band=false) {
      stop();
      const token = generation;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          output.gain.value = muted ? 0 : .8;
          output.connect(context.destination);
        }
        await context.resume();
        if (token !== generation || context.state !== 'running') return false;
        if (!takes.has(band)) takes.set(band,guitarBuffer(context,band));
        source = context.createBufferSource();
        source.buffer = takes.get(band); source.connect(output);
        startTime = context.currentTime;
        source.start(startTime);
        return true;
      } catch { return false; }
    },
    get seconds() { return startTime === undefined ? undefined : context.currentTime - startTime; },
    tap(strong) {
      if (!context || context.state !== 'running' || muted) return;
      const click=context.createOscillator(), level=context.createGain(), now=context.currentTime;
      click.type='sine'; click.frequency.setValueAtTime(strong?490:680,now);
      click.frequency.exponentialRampToValueAtTime(125,now+.045);
      level.gain.setValueAtTime(strong ? .28 : .13,now);
      level.gain.exponentialRampToValueAtTime(.001,now+.06);
      click.connect(level); level.connect(output);
      click.onended=()=>{click.disconnect();level.disconnect();};
      click.start(now); click.stop(now+.065);
    },
    setMuted(value) {
      muted = value;
      if (output) output.gain.setTargetAtTime(value ? 0 : .8, context.currentTime, .012);
    },
    stop,
    dispose() { stop(); if (context) void context.close().catch(() => {}); },
  };
}
