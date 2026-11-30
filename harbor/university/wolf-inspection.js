// Eight views photographed from the same 3D model used on the map.
export function createWolfInspection(lang) {
  const zh = lang === 'zh';
  const label = (cn, en) => zh ? cn : en;
  const views = zh ? ['正面', '右前方', '右侧', '右后方', '背面', '左后方', '左侧', '左前方']
    : ['Front', 'Front right', 'Right', 'Back right', 'Back', 'Back left', 'Left', 'Front left'];
  const details = document.createElement('details');
  details.className = 'wolf-inspection';
  const summary = document.createElement('summary');
  summary.textContent = label('近看人物模型', 'Inspect the character');
  const stage = document.createElement('div');
  stage.className = 'wolf-inspection-stage';
  const figure = document.createElement('div');
  figure.className = 'wolf-inspection-figure';
  figure.tabIndex = 0;
  figure.setAttribute('role', 'slider');
  figure.setAttribute('aria-label', label('旋转狼二夏的模型', 'Rotate Lang Erxia'));
  figure.setAttribute('aria-valuemin', '1');
  figure.setAttribute('aria-valuemax', String(views.length));
  const caption = document.createElement('span');
  caption.className = 'wolf-inspection-caption';
  let current = 0;
  function turn(to) {
    current = ((to % views.length) + views.length) % views.length;
    figure.style.backgroundPosition = (current % 4) * 100 / 3 + '% ' + Math.floor(current / 4) * 100 + '%';
    figure.setAttribute('aria-valuenow', String(current + 1));
    figure.setAttribute('aria-valuetext', views[current]);
    caption.textContent = views[current];
  }
  function arrow(step, accessibleName) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wolf-inspection-arrow';
    button.textContent = step < 0 ? '‹' : '›';
    button.setAttribute('aria-label', accessibleName);
    button.addEventListener('click', () => turn(current + step));
    return button;
  }
  let drag;
  figure.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {x:event.clientX, index:current};
    figure.setPointerCapture(event.pointerId);
  });
  figure.addEventListener('pointermove', event => {
    if (!drag || !figure.hasPointerCapture(event.pointerId)) return;
    turn(drag.index - Math.round((event.clientX - drag.x) / 27));
  });
  figure.addEventListener('lostpointercapture', () => { drag = null; });
  figure.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Home') turn(0);
    else if (event.key === 'End') turn(views.length - 1);
    else turn(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  details.addEventListener('toggle', () => {
    if (details.open && !figure.style.backgroundImage) {
      const asset = details.closest('dialog')?.dataset.turntable || document.body.dataset.base + 'assets/harbor/wolf-turntable.webp';
      const photo = new URL(asset, document.baseURI);
      figure.style.backgroundImage = 'url("' + photo.href + '")';
    }
  });
  turn(0);
  stage.append(arrow(-1, label('向左转', 'Rotate left')), figure, arrow(1, label('向右转', 'Rotate right')), caption);
  details.append(summary, stage);
  return details;
}
