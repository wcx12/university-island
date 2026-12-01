const PI = Math.PI;
const dt = 1/120;
const degrees = angle => angle*180/PI;
const principal = angle => Math.atan2(Math.sin(angle),Math.cos(angle));
const energy = (angle,momentum) => momentum*momentum/2 + 1 - Math.cos(angle);

export function makePendulum(angle,momentum) {
  const h=energy(angle,momentum);
  const kind=h<1e-12 ? 'rest' : Math.abs(h-2)<1e-10 ? 'threshold' : h<2 ? 'swing' : 'turn';
  const direction=Math.sign(momentum);
  const shift=kind==='threshold' && direction ? Math.asinh(2*Math.sin(principal(angle)*direction/2)/Math.abs(momentum)) : 0;
  return {angle,momentum,energy:h,kind,direction,shift,time:0};
}

export function advancePendulum(state,seconds) {
  if (seconds<=0) return;
  state.time+=seconds;
  if (state.kind==='threshold') {
    if (!state.direction) return;
    // Follow the exact separatrix. Rounding at the unstable upright
    // equilibrium would otherwise turn a critical launch into a rotation.
    const u=state.time+state.shift, decay=Math.exp(-Math.abs(u));
    state.angle=state.direction*Math.sign(u)*(PI-4*Math.atan(decay));
    state.momentum=state.direction*4*decay/(1+decay*decay);
    return;
  }
  const count=Math.ceil(seconds/dt), step=seconds/count;
  for (let i=0;i<count;i++) {
    const half=state.momentum-.5*step*Math.sin(state.angle);
    state.angle+=step*half;
    state.momentum=half-.5*step*Math.sin(state.angle);
  }
}

const plotX = a => 120+96*a/PI;
const plotY = p => 67-p*15;
const point = (x,y) => x.toFixed(2)+','+y.toFixed(2);
function orbitPath(h) {
  if (h<1e-12) return '';
  const limit=h<2 ? Math.acos(1-h) : PI;
  let upper='', lower='';
  for (let i=0;i<=100;i++) {
    const a=limit*(2*i/100-1), p=Math.sqrt(Math.max(0,2*(h-1+Math.cos(a))));
    const command=i?'L':'M';
    upper+=command+point(plotX(a),plotY(p));
    lower+=command+point(plotX(a),plotY(-p));
  }
  return upper+lower;
}

export function createElevenPendulum(host,zh) {
  const t=(cn,en)=>zh?cn:en;
  const presets=[[65,0],[0,2],[0,2.6]];
  const presetNames=[t('往复摆动','Swing'),t('临界一推','Critical push'),t('整圈转动','Rotate')];
  const remarks={
    swing:t('摆锤每次折返，右图里的动量 p 都恰好回到零。','At each turning point the bob reverses and its momentum p is zero.'),
    threshold:t('这一推刚好够接近最高点。越靠近正上方，摆锤就越慢。','This push puts the bob on the boundary. It slows as it approaches the top.'),
    turn:t('摆锤越过了最高点。角度绕回另一边时，右图从另一侧继续画。','The bob goes over the top. When the angle wraps around, the trace continues at the opposite edge.'),
    rest:t('摆锤停在最低点。试着给它一点初始动量。','The bob is at rest at the bottom. Try giving it a little momentum.')
  };
  host.innerHTML=`<section class="eleven-pendulum" aria-label="${t('十一号的单摆实验','Eleven’s pendulum experiment')}">
    <div class="ep-presets" role="group" aria-label="${t('初始状态','Initial conditions')}">${presetNames.map((label,i)=>`<button type="button" data-preset="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}</div>
    <div class="ep-board">
      <figure><figcaption>${t('单摆','Pendulum')}</figcaption><svg viewBox="0 0 146 132" aria-hidden="true">
        <circle class="ep-guide" cx="73" cy="65" r="48"/><path class="ep-guide" d="M73 11v108"/>
        <path class="ep-support" d="M59 58h28m-23-1 4-6m4 6 4-6m4 6 4-6"/><path class="ep-line" d="M73 58v7"/>
        <line class="ep-line" data-rod x1="73" y1="65" x2="73" y2="113"/><circle class="ep-pivot" cx="73" cy="65" r="3"/><circle class="ep-bob" data-bob cx="73" cy="113" r="6.6"/>
      </svg></figure>
      <figure><figcaption>${t('摆角与动量','Angle and momentum')}</figcaption><svg viewBox="0 0 236 132" aria-hidden="true">
        <path class="ep-guide" d="M24 16v98m192-98v98M24 37h192M24 97h192"/>
        <path class="ep-axis" d="M24 67h197m-4-3 4 3-4 3M120 118V12m-3 4 3-4 3 4"/>
        <g class="ep-ticks"><text x="24" y="128" text-anchor="middle">−π</text><text x="120" y="128" text-anchor="middle">0</text><text x="216" y="128" text-anchor="middle">π</text><text x="18" y="41" text-anchor="end">2</text><text x="18" y="101" text-anchor="end">−2</text><text x="224" y="62">θ</text><text x="126" y="16">p</text></g>
        <path class="ep-orbit" data-orbit/><path class="ep-trail" data-trail/><circle class="ep-marker" data-marker r="4"/>
      </svg></figure>
    </div>
    <p class="ep-reading" aria-live="off"><span>θ <b data-angle></b></span><span>p <b data-momentum></b></span><span>H <b data-energy></b></span></p>
    <div class="ep-actions"><button type="button" data-play>${t('开始','Play')}</button><button type="button" data-step>${t('走一步','Step')}</button><button type="button" data-reset>${t('重置','Reset')}</button></div>
    <details class="ep-settings"><summary>${t('调整摆角和推力','Adjust the angle and push')}</summary>
      <label><span>${t('初始摆角 θ','Starting angle θ')} <b data-in-angle></b></span><input type="range" data-set="angle" min="-150" max="150" step="5" value="65"></label>
      <label><span>${t('初始动量 p','Starting momentum p')} <b data-in-momentum></b></span><input type="range" data-set="momentum" min="-2.8" max="2.8" step="0.05" value="0"></label>
      <p>${t('单位取 m = ℓ = g = 1，总能量 H = p²/2 + 1 − cos θ。','With m = ℓ = g = 1, the total energy is H = p²/2 + 1 − cos θ.')}</p>
    </details>
    <p class="ep-note" data-note></p>
  </section>`;
  const q=s=>host.querySelector(s), buttons=[...host.querySelectorAll('[data-preset]')];
  const angleInput=q('[data-set="angle"]'), momentumInput=q('[data-set="momentum"]');
  const rod=q('[data-rod]'), bob=q('[data-bob]'), marker=q('[data-marker]'), trail=q('[data-trail]'), orbit=q('[data-orbit]');
  const angleOut=q('[data-angle]'), momentumOut=q('[data-momentum]'), energyOut=q('[data-energy]'), note=q('[data-note]');
  const play=q('[data-play]'), stepButton=q('[data-step]');
  const signals=new AbortController(), events={signal:signals.signal};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let state, samples=[], active=false, playing=false, inView=true, frame=0, previous=null, sampleTime=0;
  let lastAngle=0, lastMomentum=0;

  function sample() {
    const a=principal(state.angle), p=state.momentum;
    if (!samples.length || Math.abs(lastAngle-a)+Math.abs(lastMomentum-p)>.0001) {
      samples.push({a,x:plotX(a),y:plotY(p)});
      if (samples.length>420) samples.shift();
      lastAngle=a; lastMomentum=p;
    }
  }
  function draw() {
    const a=principal(state.angle), x=73+48*Math.sin(a), y=65+48*Math.cos(a);
    rod.setAttribute('x2',x); rod.setAttribute('y2',y);
    bob.setAttribute('cx',x); bob.setAttribute('cy',y);
    marker.setAttribute('cx',plotX(a)); marker.setAttribute('cy',plotY(state.momentum));
    let path='';
    for (const [i,s] of samples.entries()) {
      path+=(i && Math.abs(s.a-samples[i-1].a)<PI ? 'L' : 'M')+point(s.x,s.y);
    }
    trail.setAttribute('d',path);
    angleOut.textContent=Math.round(degrees(a))+'°';
    momentumOut.textContent=(Math.abs(state.momentum)<.005 ? 0 : state.momentum).toFixed(2);
  }
  function advance(seconds) {
    // Sample the trace at a stable interval even with a slow screen or a
    // manual step. Discontinuities at ±π start a new stroke.
    while (seconds>1e-8) {
      const chunk=Math.min(seconds,1/30-sampleTime);
      advancePendulum(state,chunk); seconds-=chunk; sampleTime+=chunk;
      if (sampleTime>=1/30-1e-9) {sample(); sampleTime=0;}
    }
    draw();
  }
  function tick(now) {
    frame=0;
    if (previous!==null) advance(Math.min((now-previous)/1000,.12));
    previous=now;
    sync();
  }
  function sync() {
    if (active && playing && inView && !document.hidden) {
      if (!frame) frame=requestAnimationFrame(tick);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame=0; previous=null;
    }
  }
  function setPlaying(value) {
    playing=value;
    play.textContent=value?t('暂停','Pause'):t('开始','Play');
    stepButton.disabled=value;
    sync();
  }
  function reset() {
    const a=Number(angleInput.value), p=Number(momentumInput.value);
    setPlaying(false);
    state=makePendulum(a*PI/180,p);
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(a===presets[i][0] && p===presets[i][1])));
    q('[data-in-angle]').textContent=a+'°'; q('[data-in-momentum]').textContent=p.toFixed(2);
    energyOut.textContent=state.energy.toFixed(2); note.textContent=remarks[state.kind];
    orbit.setAttribute('d',orbitPath(state.energy));
    samples=[]; sampleTime=0; sample(); draw();
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    [angleInput.value,momentumInput.value]=presets[i]; reset();
  },events));
  angleInput.addEventListener('input',reset,events); momentumInput.addEventListener('input',reset,events);
  q('[data-reset]').addEventListener('click',reset,events);
  play.addEventListener('click',()=>setPlaying(!playing),events);
  stepButton.addEventListener('click',()=>advance(.25),events);
  document.addEventListener('visibilitychange',sync,events);
  motion.addEventListener('change',()=>{if (motion.matches) setPlaying(false);},events);
  const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting; sync();});
  observer.observe(host);
  reset();
  return {
    start() {active=true; sync();},
    stop() {active=false; sync();},
    destroy() {active=false; sync(); observer.disconnect(); signals.abort(); host.replaceChildren();}
  };
}
