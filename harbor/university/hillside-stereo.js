// An eight-bar Rhodes trio written for the house. Times are in quarter notes.
const beat = 60 / 76;
const bars = [
  {bass:38, chord:[54,57,61,64], melody:[[.5,69,1.12],[2.25,66,.55],[3,64,.7]]},
  {bass:42, chord:[52,57,61,66], melody:[[.25,61,.9],[1.5,64,.45],[2.25,66,1.25]]},
  {bass:47, chord:[54,57,61,62], melody:[[.75,69,.65],[1.75,71,.58],[3,66,.83]]},
  {bass:40, chord:[55,59,62,66], melody:[[.25,67,1.2],[2,66,.52],[2.75,62,1]]},
  {bass:43, chord:[54,59,62,69], melody:[[.5,66,.63],[1.5,69,.68],[2.5,71,1.13]]},
  {bass:42, chord:[52,57,61,64], melody:[[.25,73,1.35],[2.5,69,.56],[3.25,66,.45]]},
  {bass:40, chord:[55,59,62,66], melody:[[.75,67,.75],[1.75,64,.78],[3,62,.73]]},
  {bass:45, chord:[55,59,61,66], melody:[[.25,64,1.15],[2,61,.52],[2.75,59,.65]]},
];
const length = bars.length * 4 * beat;
const notes = [];
for (const [index, bar] of bars.entries()) {
  const write = (time, pitch, duration, voice, volume) =>
    notes.push({time:(index * 4 + time) * beat, pitch, duration:duration * beat, voice, volume});
  write(0, bar.bass, 1.35, 'bass', .105);
  write(2.48, bar.bass + 7, .86, 'bass', .074);
  for (const [n, pitch] of bar.chord.entries()) {
    const voice = n % 2 ? 'right' : 'left';
    write(.065 + n * .018, pitch, 1.27, voice, .037);
    write(2.72 + n * .012, pitch, .74, voice, .026);
  }
  for (const [time, pitch, duration] of bar.melody) write(time, pitch, duration, 'lead', .066);
}
notes.sort((a, b) => a.time - b.time);

function instruments(context) {
  const master = context.createGain();
  master.gain.value = .70;
  master.connect(context.destination);
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 3500;
  filter.Q.value = .58;
  filter.connect(master);
  const channels = {bass:filter};
  for (const [name, pan] of [['left', -.48], ['right', .37], ['lead', .17]]) {
    const channel = context.createStereoPanner?.();
    if (channel) { channel.pan.value = pan; channel.connect(filter); }
    channels[name] = channel || filter;
  }
  const harmonics = Float32Array.of(0, 1, .28, .14, .042, .023, .014);
  return {channels, master, wave:context.createPeriodicWave(new Float32Array(harmonics.length), harmonics)};
}

function schedule(session) {
  const {context, channels, wave} = session;
  const now = context.currentTime;
  for (;;) {
    const note = notes[session.index];
    const at = session.start + session.loop * length + note.time;
    if (at > now + .20) break;
    if (at >= now - .015) {
      const start = Math.max(now, at);
      const envelope = context.createGain();
      const oscillator = context.createOscillator();
      if (note.voice === 'bass') oscillator.type = 'triangle';
      else oscillator.setPeriodicWave(wave);
      oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
      const end = start + note.duration + .12;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(note.volume, start + .014);
      envelope.gain.exponentialRampToValueAtTime(note.volume * .37, start + note.duration * .54);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.connect(envelope);
      envelope.connect(channels[note.voice]);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(start);
      oscillator.stop(end + .01);
    }
    if (++session.index === notes.length) { session.index = 0; session.loop++; }
  }
}

export function createHillsideStereo(host = globalThis) {
  const Audio = host.AudioContext || host.webkitAudioContext;
  let state = Audio ? 'off' : 'unavailable', position = 0, session = null, disposed = false;
  function release(next) {
    const old = session;
    session = null;
    if (old) {
      const {context} = old;
      if (state === 'playing') position = Math.max(0, context.currentTime - old.start) % length;
      clearInterval(old.timer);
      clearTimeout(old.timeout);
      context.onstatechange = null;
      host.document.removeEventListener('visibilitychange', visibility);
      host.removeEventListener('pagehide', pause);
      const close = () => { if (context.state !== 'closed') context.close().catch(() => {}); };
      if (old.master && context.state === 'running') {
        old.master.gain.setTargetAtTime(0, context.currentTime, .003);
        setTimeout(close, 20);
      } else close();
    }
    state = next;
  }
  function pause() {
    if (session) release('paused');
  }
  function visibility() {
    if (host.document.hidden) pause();
  }
  async function play() {
    let pending;
    try {
      const context = new Audio();
      pending = {context};
      session = pending;
      state = 'starting';
      host.document.addEventListener('visibilitychange', visibility);
      host.addEventListener('pagehide', pause);
      context.onstatechange = () => {
        if (session === pending && state === 'playing' && context.state !== 'running') pause();
      };
      pending.timeout = setTimeout(() => { if (session === pending) release('error'); }, 3500);
      if (context.state !== 'running') await context.resume();
      if (session !== pending) return;
      if (context.state !== 'running') { release('error'); return; }
      clearTimeout(pending.timeout);
      Object.assign(pending, instruments(context));
      pending.start = context.currentTime + .03 - position;
      pending.index = notes.findIndex(note => note.time >= position);
      pending.loop = pending.index < 0 ? 1 : 0;
      if (pending.index < 0) pending.index = 0;
      state = 'playing';
      schedule(pending);
      pending.timer = setInterval(() => {
        if (session === pending && context.state === 'running') schedule(pending);
      }, 65);
    } catch {
      if (session === (pending ?? null)) release('error');
    }
  }
  return {
    get state() { return state; },
    toggle() {
      if (disposed || !Audio) return;
      if (session) pause();
      else void play();
    },
    pause,
    dispose() { disposed = true; pause(); },
  };
}
