import { createSixPuzzle, drawSixLines, seats } from './six-puzzle.js';
import {createChalkRelay} from './chalk-relay.js';
import {keepChalk} from './chalk-rubbings.js';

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
  const group=el('div','six-group');
  const partner=el('button','six-next six-partner');
  partner.type='button';
  const answer=el('p','six-reply');
  answer.setAttribute('role','status');
  answer.setAttribute('aria-atomic','true');
  group.append(partner,answer);
  const hint = el('details', 'six-hint');
  hint.append(el('summary', '', t('A hint from Lang Erxia', '听听狼二夏的思路')), el('p', '', t(
    '“Look at A. At least three lines from A have the same style. Say they’re solid. If any two of their far ends have a solid line between them, they form a solid triangle with A. Otherwise the three far ends form a dashed triangle. Swap the styles if you start with dashed lines.”',
    '“从 A 出发有五条线，至少三条是同一种。比方说是实线，看看它们另一头的三个人。只要其中两人认识，他们和 A 就组成实线三角形。要是两两都不认识，那三人本身就组成虚线三角形。换成虚线开头也一样。”'
  )));
  section.append(title, rule, board, legend, actions, group, hint);

  const puzzle = createSixPuzzle();
  const relay=createChalkRelay(puzzle,lang);
  const buttons = [];

  function update() {
    chalk.clearRect(0, 0, 400, 204);
    drawSixLines(chalk, puzzle);
    const selected = puzzle.selected;
    seats.forEach(([label], i) => {
      const button=buttons[i],chosen=selected.includes(label);
      button.setAttribute('aria-pressed',String(chosen));
      button.disabled=selected.length===3&&!chosen;
      button.classList.toggle('six-point',label===relay.marker?.label);
    });
    partner.textContent=relay.label;
    partner.dataset.chalkAction=relay.action;
    rule.textContent=relay.summary||t('Pick three seats that form a triangle of solid lines or dashed lines.',
      '点三个座位，试着让它们之间的三条线都一样。');
    answer.textContent=relay.prompt||t('Three classmates are sharing a sketch. Ask them about your next line.',
      '三个同学正传看一张草稿。卡住了，可以问问他们。');
    delete status.dataset.result;
    const labels = selected.join(' · ');
    if (selected.length < 2) {
      status.textContent = selected.length ? t(labels + ' is in. Pick two more.', '已选 ' + labels + '，再选两个座位。') : t('Choose a seat to start.', '先选一个座位。');
      return;
    }
    const [a, b] = selected;
    if (selected.length === 2) {
      status.textContent = puzzle.know(a, b) ? t(a + ' and ' + b + ' know each other. Pick a third.', a + ' 和 ' + b + ' 认识，再选一人。') : t(a + ' and ' + b + ' are strangers. Pick a third.', a + ' 和 ' + b + ' 不认识，再选一人。');
      return;
    }
    if (relay.first && puzzle.result===relay.first.kind) {
      status.dataset.result='mixed';
      status.textContent=labels+t(' has the same line style as before.',' 和刚才的线一样。');
    } else if (puzzle.result !== 'mixed') {
      status.dataset.result = 'solved';
      status.textContent = labels + (puzzle.result === 'friends' ? t(' all know one another. Three solid lines!', ' 两两认识，连成了实线三角形！') : t(' are mutual strangers. Three dashed lines!', ' 两两都不认识，连成了虚线三角形！'));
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
      relay.pick(label);
      update();
    });
    buttons.push(button);
    board.append(button);
  }
  function describeSeats() {
    seats.forEach(([label], i) => {
      const friends = puzzle.friendsOf(label);
      buttons[i].setAttribute('aria-label', t('Seat ' + label + '. Knows ' + friends.join(', ') + '.', '座位 ' + label + '。认识 ' + friends.join('、') + '。'));
    });
  }
  partner.addEventListener('click',()=>{
    const pair=relay.act();
    if(pair)relay.respond(keepChalk(pair,lang));
    update();
  });
  next.addEventListener('click', () => {
    relay.next();
    describeSeats();
    update();
    buttons[0].focus({preventScroll: true});
  });
  describeSeats();
  update();
  return section;
}
