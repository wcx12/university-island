// The clues are views of the island's actual models. Keep each check anchored
// to the forecourt in the stop data so a later road edit moves it with the site.
const clues = [
  {
    id: 'library',
    en: 'Look for a red-brick porch beside a row of green-framed arched windows.',
    zh: '留意红砖门廊，以及一排镶着青绿窗框的拱窗。',
  },
  {
    id: 'grill',
    en: 'Look for a flame-shaped sign against dark red eaves.',
    zh: '找找橙红色的火焰招牌，以及它后面的红色屋檐。',
  },
  {
    id: 'center',
    en: 'Look for a graph on a blackboard and three figures around a table.',
    zh: '看看哪里有画着点和连线的黑板，以及围桌而坐的三个人。',
  },
];

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text) item.textContent = text;
  return item;
}

function button(label, className, action) {
  const item = node('button', className, label);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function photo(src, description) {
  const image = document.createElement('img');
  image.src = src;
  image.alt = description;
  image.draggable = false;
  return image;
}

function print(src, alt, caption) {
  const figure = node('figure', 'hunt-print');
  figure.append(photo(src, alt), node('figcaption', '', caption));
  return figure;
}

// Make a print from this driver's current view. Rendering immediately before
// drawImage also works with WebGL's default preserveDrawingBuffer=false.
function snapshot(captureView) {
  const source = captureView();
  const aspect = 1.5;
  const width = Math.min(source.width, source.height * aspect);
  const height = width / aspect;
  const x = (source.width - width) / 2;
  const y = Math.max(0, (source.height - height) * .43);
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 480;
  canvas.getContext('2d').drawImage(source, x, y, width, height, 0, 0, 720, 480);
  return canvas.toDataURL('image/jpeg', .88);
}

export function createPhotoHunt({ stage, lang, stops, startDriving, getPosition, captureView, clearInput }) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const title = t('Photo hunt', '看图找地点');
  const assetRoot = document.body.dataset.base + 'assets/harbor/photo-hunt/';
  const rounds = clues.map(clue => ({ ...clue, stop: stops.find(stop => stop.id === clue.id) }));
  const url = clue => assetRoot + clue.id + '.webp';
  const description = clue => t('Island reference photograph. ', '岛上的线索照片。') + clue[lang];
  let order = rounds;
  let index = 0;
  let playing = false;
  let attempt = null;
  let hintOpen = false;
  let departing = false;
  let returnFocus = null;
  const dialog = node('dialog', 'hunt-dialog');
  dialog.id = 'photo-hunt-dialog';
  dialog.setAttribute('aria-labelledby', 'photo-hunt-title');
  document.body.append(dialog);

  const hud = button(title, 'hunt-tab', open);
  hud.id = 'photo-hunt-tab';
  hud.setAttribute('aria-haspopup', 'dialog');
  stage.append(hud);

  function distanceToStop(round) {
    const position = getPosition();
    return Math.hypot(position.x-round.stop.parkX, position.z-round.stop.parkZ);
  }

  function roundLabel() {
    return t('Photo ', '照片 ') + (index + 1) + ' / ' + order.length;
  }

  function updateTab() {
    const label = playing ? t('View clue photo', '打开线索照片') : title;
    hud.setAttribute('aria-label', label);
    hud.classList.toggle('has-clue', playing);
    hud.replaceChildren();
    if (playing) hud.append(photo(url(order[index]), ''));
    else {
      const icon = node('span', 'hunt-camera');
      icon.setAttribute('aria-hidden', 'true');
      hud.append(icon);
    }
    hud.append(node('span', 'hunt-tab-label', playing ? roundLabel() : title));
  }

  function clearRound() {
    attempt = null;
    hintOpen = false;
  }

  function prepare() {
    // An introduction opened at one of the targets should still send the
    // player somewhere. Keep each photo unique within the same three rounds.
    const first = rounds.findIndex(round => distanceToStop(round) > 18);
    order = rounds.slice(first).concat(rounds.slice(0, first));
    index = 0;
    departing = false;
    clearRound();
  }

  function drive() {
    playing = true;
    departing = false;
    dialog.close();
    updateTab();
    startDriving();
  }

  function cancel() {
    playing = false;
    index = 0;
    clearRound();
    if (dialog.open) dialog.close();
    updateTab();
  }

  function check() {
    const correct = distanceToStop(order[index]) <= 10;
    let shot;
    try { shot = snapshot(captureView); } catch { shot = null; }
    attempt = { correct, shot };
    render();
    dialog.querySelector('.hunt-feedback')?.focus();
  }

  function render() {
    const round = order[index];
    const won = attempt?.correct;
    const heading = node('h2', '', title);
    heading.id = 'photo-hunt-title';
    const close = button('×', 'hunt-close', () => dialog.close());
    close.setAttribute('aria-label', t('Close photo', '关闭照片'));
    const head = node('header', 'hunt-dialog-head');
    head.append(heading, close);

    const sheet = node('div', 'hunt-sheet');
    const images = node('div', 'hunt-prints');
    images.append(print(url(round), description(round), t('Reference', '线索照片') + ' · ' + roundLabel()));
    if (attempt?.shot) {
      images.classList.add('hunt-pair');
      images.append(print(attempt.shot, t('Photograph from the car at your chosen location', '在你选的位置从小车拍下的场景'), t('Your view from the car', '你在现场拍的照片')));
    }
    sheet.append(images);

    const actions = node('div', 'hunt-actions');
    if (!playing) {
      sheet.append(node('p', 'hunt-instruction', t(
        'Three views from the island. Find the building in each photo, park on the road in front, then open the photo and take a matching shot. The angle will be different.',
        '三张照片，三个岛上的地点。认出照片里的建筑，把车开到门前的路上，再打开线索拍照对照。拍摄角度会不一样。'
      )));
      actions.append(button(t('Take the photo and drive', '带着照片出发'), 'hunt-primary', drive));
    } else {
      if (attempt) {
        const result = won
          ? t('Found it! ', '找到了！') + round.stop[lang].name
          : t('Try another spot. Compare the building’s shape and roofline.', '这里和线索的位置还没对上。看看建筑的轮廓和屋顶，再换个地方。');
        const feedback = node('p', 'hunt-feedback' + (won ? ' success' : ''), result);
        feedback.tabIndex = -1;
        sheet.append(feedback);
      }
      if (won) {
        if (index === order.length-1) {
          sheet.append(node('p', 'hunt-instruction', t('You found all three places from a different angle.', '三张照片都认出来了。你从不同视角找回了同一地点。')));
          actions.append(button(t('Finish', '完成挑战'), 'hunt-primary', cancel));
        } else {
          actions.append(button(t('Next photo', '拿下一张照片'), 'hunt-primary', () => {
            index++;
            clearRound();
            departing = true;
            updateTab();
            render();
            dialog.querySelector('.hunt-primary')?.focus();
          }));
        }
      } else {
        const details = node('details', 'hunt-hint');
        details.open = hintOpen;
        details.append(node('summary', '', t('Look for a detail', '看看画面线索')), node('p', '', round[lang]));
        details.ontoggle = () => { if (details.isConnected) hintOpen = details.open; };
        sheet.append(details);
        const searching = stage.classList.contains('driving');
        if (attempt || !searching || departing) {
          actions.append(button(t('Continue the search', '继续开车寻找'), 'hunt-primary', () => {
            clearRound(); drive();
          }));
        } else {
          actions.append(button(t('Take a photo here', '在这里拍照对照'), 'hunt-primary', check));
          actions.append(button(t('Back to driving', '回到驾驶'), 'hunt-secondary', () => dialog.close()));
        }
      }
      if (!(won && index === order.length-1)) {
        actions.append(button(t('End hunt', '结束挑战'), 'hunt-end', cancel));
      }
    }
    sheet.append(actions);
    dialog.replaceChildren(head, sheet);
    dialog.scrollTop = 0;
  }

  function open() {
    if (dialog.open) return;
    // Keep the room underneath the clue until the driver actually sets off.
    // Dismissing a photo returns to the same work and its selected tab.
    returnFocus = document.activeElement;
    clearInput();
    if (!playing) prepare();
    render();
    dialog.showModal();
    dialog.querySelector('.hunt-primary')?.focus({preventScroll: true});
  }

  function addHomeShortcut(body) {
    const launch = button(playing ? t('Return to photo hunt', '回到看图挑战') : title, 'hunt-launch', open);
    launch.setAttribute('aria-haspopup', 'dialog');
    body.append(launch);
  }

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientY < bounds.top ||
        event.clientX > bounds.right || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (!stage.classList.contains('driving') && returnFocus?.isConnected && returnFocus !== hud) {
      returnFocus.focus({ preventScroll: true });
    }
    returnFocus = null;
  });
  updateTab();
  return { addHomeShortcut, open, cancel, hasModal: () => dialog.open };
}
