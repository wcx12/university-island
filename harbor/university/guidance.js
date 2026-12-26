// Presents the destination the visitor picked. Movement and route calculations
// stay with the driving engine so opening a story never changes the car's position.
export function createGuidanceUI({ stage, lang, onSelect, onFollow, onCancel, onMouseCancel }) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const turns = {
    depart: ['', t('Follow the arrow on the road', '沿地面箭头出发')],
    ahead: ['', t('Follow the dotted route', '沿小地图虚线前进')],
    left: ['↰', t('Left at the junction', '岔路口左转')],
    right: ['↱', t('Right at the junction', '岔路口右转')],
    straight: ['↑', t('Straight through', '岔路口直行')],
    back: ['↶', t('Turn around when clear', '安全时掉头')],
    dismount: ['', t('At the roadside. Get off and continue on foot.', '已到路边，下车后沿指引步行。')],
  };
  const mouseMessages = {
    driving: t('Heading to the selected spot', '正在前往选定位置'),
    arrived: t('Reached the selected spot', '已到达选定位置'),
    blocked: t('Path blocked. Pick another spot.', '前方受阻，请另选位置'),
    invalid: t('Pick a spot you can reach.', '请选择可以到达的位置'),
  };

  const rail = make('div', 'uni-driving-rail');
  const stack = make('div', 'uni-route-stack');
  const destination = make('section', 'uni-route-card');
  destination.setAttribute('aria-label', t('Selected destination', '所选目的地'));
  const header = make('div', 'uni-route-header');
  const flag = make('span', 'uni-route-flag');
  flag.setAttribute('aria-hidden', 'true');
  const label = make('strong', 'uni-route-name');
  const cancel = make('button', 'uni-route-dismiss', '×');
  cancel.type = 'button';
  cancel.title = t('Clear destination', '取消目的地');
  cancel.setAttribute('aria-label', cancel.title);
  cancel.onclick = () => { onCancel(); stage.querySelector('#overview')?.focus({ preventScroll: true }); };
  header.append(flag, label, cancel);
  const details = make('div', 'uni-route-details');
  const cue = make('span', 'uni-route-cue');
  const direction = make('span', 'uni-route-direction');
  direction.setAttribute('aria-hidden', 'true');
  const instruction = make('span', 'uni-route-instruction');
  const distance = make('span', 'uni-route-distance');
  cue.append(direction, instruction);
  details.append(cue, distance);
  const follow = make('button', 'uni-route-follow', t('Follow route', '沿路线前往'));
  const jog = make('button', 'uni-route-jog', t('Jog', '慢跑前往'));
  const actions = make('div', 'uni-route-actions');
  for(const button of [follow,jog]){
    button.type = 'button';
    button.addEventListener('click', () => {
      if (onFollow(button===jog) && !stopMouse.hidden) stopMouse.focus({preventScroll:true});
    });
  }
  actions.append(follow,jog);
  destination.append(header, details, actions);

  const mouse = make('div', 'uni-mouse-status');
  const mouseText = make('span', '');
  const stopMouse = make('button', 'uni-mouse-stop', t('Stop', '停下'));
  stopMouse.type = 'button';
  stopMouse.setAttribute('aria-label', t('Stop at this spot', '在这里停下'));
  stopMouse.onclick = () => { onMouseCancel(); stage.querySelector('#overview')?.focus({ preventScroll: true }); };
  mouse.append(mouseText, stopMouse);
  const live = make('span', 'sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  stack.append(destination, mouse, live);
  rail.append(stack);
  const originalTools = stage.querySelector('.scene-tools');
  const toolsToggle = originalTools.querySelector('.tools-toggle');
  function toggleTools(open) {
    toolsToggle.setAttribute('aria-expanded', String(open));
    originalTools.classList.toggle('tools-open', open);
  }
  toolsToggle.addEventListener('click', () => toggleTools(!originalTools.classList.contains('tools-open')));
  originalTools.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toolsToggle.offsetWidth && originalTools.classList.contains('tools-open')) {
      event.preventDefault();
      event.stopPropagation();
      toggleTools(false);
      toolsToggle.focus();
    }
  });
  stage.querySelector('#overview').addEventListener('click', () => toggleTools(false));
  stage.append(rail);
  if (originalTools) rail.append(originalTools);
  destination.hidden = mouse.hidden = true;

  let selected = null;
  let cueKey = '';
  let mouseState = 'idle';
  let toastTimer = 0;

  function addPanelAction(stop, body) {
    const jump = body.querySelector('#park-here');
    if (!jump) return;
    const action = make('button', 'uni-route-start');
    action.type = 'button';
    action.id = 'drive-to-stop';
    const icon = make('span', 'uni-route-flag');
    icon.setAttribute('aria-hidden', 'true');
    action.append(icon, document.createTextNode(t('Follow a route','沿路前往')));
    action.addEventListener('click', () => onSelect(stop));
    jump.before(action);
    const arrival = {home:'家门前', grill:'店前', fish:'店前', 'north-lake':'湖边'};
    jump.textContent = t('Jump to ' + stop.en.short, '直接到达 · ' + (arrival[stop.id] ?? '楼前'));
    jump.classList.add('uni-instant-park');
  }

  function setDestination(stop) {
    selected = stop || null;
    actions.hidden = !stop;
    destination.hidden = !stop;
    document.querySelectorAll('.pin[data-stop-id], .ticket[data-stop]').forEach(button => {
      const active = !!stop && (button.dataset.stopId || button.dataset.stop) === stop.id;
      button.classList.toggle('uni-selected', active);
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    cueKey = '';
    distance.textContent = '';
    cue.hidden = true;
    mouse.removeAttribute('data-following');
    if (!stop) { live.textContent = ''; return; }
    label.textContent = stop[lang].name;
    label.title = label.textContent;
    destination.removeAttribute('data-arrived');
    live.textContent = t('Destination selected: ', '已选择目的地，') + label.textContent;
  }

  function update({ remaining, turn, offRoute, arrived }) {
    if (!selected) return;
    const nextCue = arrived ? 'arrived' : offRoute ? 'offRoute' : turns[turn] ? turn : '';
    if (cueKey !== nextCue) {
      cueKey = nextCue;
      actions.hidden = Boolean(arrived) || turn === 'dismount';
      let symbol = '', text = '';
      if (arrived) { symbol = '✓'; text = t('You have arrived', '已到达'); }
      else if (offRoute) { symbol = '↝'; text = t('Head back to the road', '请回到附近道路'); }
      else if (nextCue) [symbol, text] = turns[nextCue];
      direction.textContent = symbol;
      instruction.textContent = text;
      cue.hidden = !text;
      destination.toggleAttribute('data-arrived', Boolean(arrived));
      if (text) live.textContent = arrived ? selected[lang].name + ' · ' + text : text;
    }
    // The car's speed readout uses metres per second internally. Rounding
    // keeps the small readout quiet between bends without implying survey accuracy.
    const meters = Math.max(1, Math.round(remaining / 5) * 5);
    const nextDistance = !arrived && !offRoute && Number.isFinite(remaining)
      ? t('~' + meters + ' m left', '还约 ' + meters + ' 米') : '';
    if (distance.textContent !== nextDistance) distance.textContent = nextDistance;
  }

  function setMouseState(status,label) {
    const text = label && (status==='driving'||status==='arrived')
      ? (status==='driving'?t('Going to ','正前往 · '):t('Arrived at ','已到达 · '))+label : mouseMessages[status];
    if (mouseState === status && mouseText.textContent===text && (status !== 'invalid' || !mouse.hidden)) return;
    mouseState = status;
    clearTimeout(toastTimer);
    const focused = document.activeElement===stopMouse;
    const atFlag = status==='arrived' && destination.hasAttribute('data-arrived') && label===selected?.[lang]?.name;
    mouse.toggleAttribute('data-following',status==='driving' && Boolean(selected) && label===selected?.[lang]?.name);
    mouse.hidden = !text || atFlag;
    if (focused && status!=='driving') stage.querySelector('#scene')?.focus({preventScroll:true});
    if (!text) return;
    mouseText.textContent = text;
    mouse.dataset.state = status;
    stopMouse.hidden = status !== 'driving';
    if (!atFlag) live.textContent = text;
    if (status !== 'driving') toastTimer = setTimeout(() => { mouse.hidden = true; }, 4200);
  }

  // Pixel coordinates come from the shared minimap projection.
  function drawTarget(ctx, x, y) {
    if (!selected) return;
    ctx.save();
    ctx.strokeStyle = '#fff8e9'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(x,y,5.5,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle = '#a82f19'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+4,y-3); ctx.lineTo(x+4,y-18);
    ctx.lineTo(x+16,y-17); ctx.lineTo(x+11,y-12); ctx.lineTo(x+4,y-12);
    ctx.fillStyle = '#b73d22'; ctx.fill();
    ctx.strokeStyle = '#fff7df'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  function drawMouseTarget(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = '#fff8e9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x-5,y); ctx.lineTo(x+5,y); ctx.moveTo(x,y-5); ctx.lineTo(x,y+5); ctx.stroke();
    ctx.strokeStyle = '#245d58'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  function clear() { setDestination(null); setMouseState('idle'); }
  return { addPanelAction, setDestination, update, setMouseState, drawTarget, drawMouseTarget, clear };
}
