// Solid edges join acquaintances. A missing edge is drawn as a dashed chalk line.
const tables = [
  'AB AD AE BD BF CE CF',
  'AB AC BC BE CF DE',
  'AC AD AE BC CD BF EF',
  'AB BC BE BD CF EF CE',
];

const seats = [
  ['A', 118, 35], ['B', 282, 35], ['C', 348, 102],
  ['D', 282, 169], ['E', 118, 169], ['F', 52, 102],
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createDiscussionTable(lang) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const section = el('section', 'six-table');
  const title = el('h3', 'six-title', t('The six-person puzzle', '黑板上的六人问题'));
  const rule = el('p', 'six-rule', t('Pick three seats that form a triangle of solid lines or dashed lines.', '点三个座位，试着让它们之间的三条线都一样。'));
  const board = el('div', 'six-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t('Six seats at the discussion table', '讨论桌的六个座位'));
  const lines = el('canvas', 'six-lines');
  lines.width = 800;
  lines.height = 408;
  lines.setAttribute('aria-hidden', 'true');
  board.append(lines);
  const chalk = lines.getContext('2d');
  chalk.scale(2, 2);

  const legend = el('div', 'six-legend');
  legend.append(el('span', 'six-know', t('Know each other', '彼此认识')), el('span', 'six-strangers', t('Strangers', '互不认识')));
  const status = el('p', 'six-status');
  status.setAttribute('role', 'status');
  const next = el('button', 'six-next', t('New seating', '换一桌'));
  next.type = 'button';
  const actions = el('div', 'six-actions');
  actions.append(status, next);
  const hint = el('details', 'six-hint');
  hint.append(el('summary', '', t('A hint from Lang Erxia', '听听狼二夏的思路')), el('p', '', t(
    '“Look at A. At least three lines from A have the same style. Say they’re solid. If any two of their far ends have a solid line between them, they form a solid triangle with A. Otherwise the three far ends form a dashed triangle. Swap the styles if you start with dashed lines.”',
    '“从 A 出发有五条线，至少三条是同一种。比方说是实线，看看它们另一头的三个人。只要其中两人认识，他们和 A 就组成实线三角形。要是两两都不认识，那三人本身就组成虚线三角形。换成虚线开头也一样。”'
  )));
  section.append(title, rule, board, legend, actions, hint);

  let round = 0;
  let known = new Set(tables[round].split(' '));
  let selected = [];
  const buttons = [];
  function know(a, b) {
    return known.has(a < b ? a + b : b + a);
  }

  function draw() {
    chalk.clearRect(0, 0, 400, 204);
    for (let i = 0; i < seats.length; i++) {
      const [a, ax, ay] = seats[i];
      for (const [b, bx, by] of seats.slice(i + 1)) {
        const solid = know(a, b);
        const active = selected.includes(a) && selected.includes(b);
        chalk.strokeStyle = active ? '#ffdc91' : solid ? '#dedec0' : '#8fb5ab';
        chalk.globalAlpha = selected.length > 1 && !active ? .55 : 1;
        chalk.lineWidth = active ? 3 : 1.6;
        chalk.lineCap = 'round';
        chalk.setLineDash(solid ? [] : [3.4, 4.6]);
        chalk.beginPath();
        chalk.moveTo(ax, ay);
        chalk.lineTo(bx, by);
        chalk.stroke();
      }
    }
    chalk.globalAlpha = 1;
  }

  function update() {
    draw();
    seats.forEach(([label], i) => buttons[i].setAttribute('aria-pressed', String(selected.includes(label))));
    delete status.dataset.result;
    const labels = selected.join(' · ');
    if (selected.length < 2) {
      status.textContent = selected.length ? t(labels + ' is in. Pick two more.', '已选 ' + labels + '，再选两个座位。') : t('Choose a seat to start.', '先选一个座位。');
      return;
    }
    const [a, b, c] = selected;
    if (selected.length === 2) {
      status.textContent = know(a, b) ? t(a + ' and ' + b + ' know each other. Pick a third.', a + ' 和 ' + b + ' 认识，再选一人。') : t(a + ' and ' + b + ' are strangers. Pick a third.', a + ' 和 ' + b + ' 不认识，再选一人。');
      return;
    }
    const count = Number(know(a, b)) + Number(know(b, c)) + Number(know(a, c));
    if (count === 0 || count === 3) {
      status.dataset.result = 'solved';
      status.textContent = labels + (count === 3 ? t(' all know one another. Three solid lines!', ' 两两认识，连成了实线三角形！') : t(' are mutual strangers. Three dashed lines!', ' 两两都不认识，连成了虚线三角形！'));
    } else {
      status.dataset.result = 'mixed';
      status.textContent = t('The lines differ. Tap a selected seat to take it out, then try another.', '这三条线有实有虚。点一下选中的座位，换个人试试。');
    }
  }

  for (const [label, x, y] of seats) {
    const button = el('button', 'six-seat', label);
    button.type = 'button';
    button.style.left = (x / 4) + '%';
    button.style.top = (y / 204 * 100) + '%';
    button.dataset.seat = label;
    button.addEventListener('click', () => {
      if (selected.includes(label)) selected = selected.filter(id => id !== label);
      else selected = [...selected.slice(0, 2), label];
      update();
    });
    buttons.push(button);
    board.append(button);
  }
  function describeSeats() {
    seats.forEach(([label], i) => {
      const friends = seats.map(([other]) => other).filter(other => know(label, other));
      buttons[i].setAttribute('aria-label', t('Seat ' + label + '. Knows ' + friends.join(', ') + '.', '座位 ' + label + '。认识 ' + friends.join('、') + '。'));
    });
  }
  next.addEventListener('click', () => {
    round = (round + 1) % tables.length;
    known = new Set(tables[round].split(' '));
    selected = [];
    describeSeats();
    update();
    buttons[0].focus({preventScroll: true});
  });
  describeSeats();
  update();
  return section;
}
