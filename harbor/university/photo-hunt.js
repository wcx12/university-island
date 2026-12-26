import { detailInCell } from './photo-landmarks.js';
import { createExhibitLinks, readPhotoCheckpoint } from './exhibit-links.js';
import {findPrint,letters,textFor} from './campus-post-data.js';
import {developPhoto,printCrop} from './photo-paper.js';
import {readingPeriod} from './campus-time.js';

// The clues are views of the island's actual models. Keep each check anchored
// to the forecourt in the stop data so a later road edit moves it with the site.
const clues = [
  {
    id: 'library',
    detail: ['a pale stone arched window', '浅色石拱窗'],
    en: 'Look through the pale arches in the brick wall. The yellow shade in the old photograph is green today. The lamp still sits between two shelves.',
    zh: '沿着红砖墙找浅色石拱窗。旧照片里那盏台灯换了绿灯罩，还在两架书中间。',
  },
  {
    id: 'grill',
    detail: ['the two-tone flame sign', '双色火焰招牌'],
    en: 'Look for a two-tone flame on a post. Two short chimneys rise from the roof beside it.',
    zh: '找找柱子顶上的双色火焰。它旁边的屋顶上，竖着两根短烟囱。',
  },
  {
    id: 'center',
    detail: ['the green graph board', '画着六点图的绿黑板'],
    en: 'Six lettered points form a graph on a green chalkboard. Three people sit around the table beneath it.',
    zh: '绿黑板上，六个标了字母的点连成一幅图。板前的圆桌旁坐着三个人。',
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

export function createPhotoHunt({ stage, lang, stops, post, aimPrint, startDriving, getPosition, captureView, clearInput }) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const local=textFor(lang);
  const title = t('Photo hunt', '看图找地点');
  const assetRoot = document.body.dataset.base + 'assets/harbor/photo-hunt/';
  const rounds = clues.map(clue => ({ ...clue, stop: stops.find(stop => stop.id === clue.id) }));
  const url = clue => assetRoot + clue.id + '.webp' + (document.body.dataset.assetRevision || '');
  const description = clue => t('Island reference photograph. ', '岛上的线索照片。') + clue[lang];
  let order = rounds;
  let closeStudy=false;
  try { closeStudy=localStorage.getItem('island.hunt.next')==='close'; } catch {}
  function reference(round) {
    const figure=print(url(round),description(round),t('Reference','线索照片')+' · '+roundLabel());
    if(closeStudy) {
      const crop=node('div','hunt-crop');
      const picture=figure.querySelector('img'); picture.before(crop);crop.append(picture);
      figure.querySelector('figcaption').append(t(' · Close-up',' · 局部特写'));
    }
    return figure;
  }
  let index = 0;
  let playing = false;
  let attempt = null;
  let paper,developing;
  let hintOpen = false;
  let departing = false;
  let job=null,held=null;
  const entryURL = new URL(location.href);
  if (entryURL.hash === '#photo-hunt') {
    const token = entryURL.searchParams.get('photo') ?? history.state?.islandPhotoCheckpoint;
    const checkpoint = readPhotoCheckpoint(token);
    if (checkpoint) {
      const first = rounds.findIndex(round => round.id === checkpoint.first);
      order = rounds.slice(first).concat(rounds.slice(0,first));
      index = checkpoint.round - 1;
      playing = true;
      departing = true;
    }
    // Keep reload on this entry resumable, but do not carry a transfer token
    // into unrelated island links or the next game after this one ends.
    if (entryURL.searchParams.has('photo')) {
      entryURL.searchParams.delete('photo');
      history.replaceState({...history.state, islandPhotoCheckpoint:checkpoint ? token : null}, '', entryURL);
    }
  }
  let returnFocus = null, origin = null, leaving = false;
  const dialog = node('dialog', 'hunt-dialog');
  const exhibitLinks = createExhibitLinks(lang);
  dialog.id = 'photo-hunt-dialog';
  dialog.setAttribute('aria-labelledby', 'photo-hunt-title');
  document.body.append(dialog);

  const hud = button(title, 'hunt-tab', open);
  hud.id = 'photo-hunt-tab';
  hud.setAttribute('aria-haspopup', 'dialog');
  const matte=node('div','hunt-matte');
  matte.hidden=true;
  matte.setAttribute('aria-hidden','true');
  matte.append(node('div','hunt-frame'));
  stage.append(hud,matte);

  function distanceToStop(round) {
    const position = getPosition();
    return Math.hypot(position.x-round.stop.parkX, position.z-round.stop.parkZ);
  }

  function roundLabel() {
    if(job)return t('Frame shot','取景拍照');
    return t('Photo ', '照片 ') + (index + 1) + ' / ' + order.length;
  }

  function updateTab() {
    matte.hidden=!job;
    const label = job?roundLabel()+' · '+local(job.title):playing ? t('View clue photo', '打开线索照片') : title;
    if(job)hud.dataset.postSubject=job.id;
    else delete hud.dataset.postSubject;
    hud.setAttribute('aria-label', label);
    hud.classList.toggle('has-clue', playing);
    hud.replaceChildren();
    if (playing) {
      const thumbnail=photo(url(order[index]), '');
      if(closeStudy){
        const crop=node('div','hunt-crop');
        crop.append(thumbnail);hud.append(crop);
      } else hud.append(thumbnail);
    }
    else {
      const icon = node('span', 'hunt-camera');
      icon.setAttribute('aria-hidden', 'true');
      hud.append(icon);
    }
    hud.append(node('span', 'hunt-tab-label', playing ? roundLabel() : title));
  }

  function clearRound() {
    paper=developing=undefined;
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
    if(job){close();if(!stage.classList.contains('driving'))startDriving();return;}
    if (origin && stage.classList.contains('driving') && !document.querySelector('#panel[open]')) {
      dismiss();
    } else {
      // Setting off replaces the introduction with a playable map. Back
      // still leads to the work (or directory) that introduced the hunt.
      history.replaceState(null, '', '#drive');
      close();
    }
    updateTab();
    startDriving();
  }

  function cancel() {
    if(job){finishPrint();return;}
    playing = false;
    index = 0;
    clearRound();
    if (dialog.open) dismiss();
    updateTab();
  }

  // A bookshop assignment borrows the same camera and visibility test,
  // retaining the normal round, close-up setting and even a marked photo.
  function startPrint(id){
    const item=findPrint(id);
    if(!item || post?.save.get().entries[id]?.step!=='asked')return null;
    const round=rounds.find(entry=>entry.id===item.letter.place);
    if(!round)return null;
    close();
    held??={order,index,playing,attempt,hintOpen,departing,closeStudy};
    job=item;order=[round];index=0;playing=true;departing=false;closeStudy=false;
    clearRound();updateTab();
    return round.stop;
  }
  function finishPrint(){
    if(!job)return;
    close();
    ({order,index,playing,attempt,hintOpen,departing,closeStudy}=held);
    held=null;job=null;updateTab();
  }

  // A route change can hide the clue without ending the current round.
  function close() {
    paper=developing=undefined;
    dialog.removeAttribute('aria-busy');
    if (!dialog.open) return null;
    const from = origin;
    leaving = false;
    origin = null;
    dialog.close();
    return from;
  }

  function dismiss() {
    if (!dialog.open || leaving) return;
    if (origin && location.hash === '#photo-hunt') {
      leaving = true;
      history.back();
    } else {
      if (location.hash === '#photo-hunt') {
        history.replaceState(null, '', location.pathname + location.search);
      }
      close();
    }
  }

  function hasShutter(){
    return dialog.open && playing && !attempt && !departing && !developing && stage.classList.contains('driving');
  }
  function holdFrame(source){
    if(!hasShutter())return;
    // A failed copy falls back to a fresh render when pressing the shutter.
    try{paper=printCrop(source);}catch{paper=null;}
  }
  async function check(event) {
    if(!hasShutter())return;
    const shutter=event.currentTarget;
    developing=shutter;
    dialog.setAttribute('aria-busy','true');
    shutter.setAttribute('aria-disabled','true');
    shutter.textContent=t('Developing…','正在冲洗…');
    const round = order[index];
    const near = distanceToStop(round) <= 10;
    let result;
    try {
      const {canvas,points,copies}=captureView(near?round.stop:null,job?.id,Boolean(paper));
      const period=document.getElementById('campus-time')?.dataset.period||readingPeriod();
      const exposure=paper||printCrop(canvas);
      paper=undefined;
      // Chromium can synchronously wait for outstanding GPU work even at
      // the start of toBlob. Let the busy label paint and the click finish.
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      if(developing!==shutter || !dialog.open)return;
      const active=()=>developing===shutter && dialog.open;
      result = {near,points,copies,...await developPhoto(exposure,active),period,selected:null,correct:false};
    } catch {
      result = {near, points:[], shot:null, selected:null, correct:false};
    }
    // Escape, retake and changing assignments all invalidate the old button.
    if(developing!==shutter || !dialog.open)return;
    developing=undefined;
    dialog.removeAttribute('aria-busy');
    attempt=result;
    render();
    (dialog.querySelector('.hunt-cell') || dialog.querySelector('.hunt-feedback'))?.focus();
  }

  function markDetail(figure) {
    const frame = node('div', 'hunt-marked-photo');
    const grid = node('div', 'hunt-pick');
    const rows = t(['Top','Middle','Bottom'], ['上','中','下']);
    const cols = t(['left','centre','right'], ['左','中','右']);
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label',t('Mark a square in your photo', '在现场照片上选择一格'));
    const image = figure.querySelector('img');
    image.before(frame);
    frame.append(image,grid);
    const size=closeStudy?4:3;
    if(closeStudy) grid.style.gridTemplate='repeat(4,1fr) / repeat(4,1fr)';
    for (let cell = 0; cell < size*size; cell++) {
      const choice = button(String(cell+1), 'hunt-cell', () => {
        attempt.selected = cell;
        attempt.correct = detailInCell(attempt.points,cell,size);
        render();
        (attempt.correct ? dialog.querySelector('.hunt-feedback') : dialog.querySelector('[data-cell="'+cell+'"]'))?.focus();
      });
      choice.dataset.cell = String(cell);
      const row = Math.floor(cell/size), col = cell % size;
      choice.setAttribute('aria-label',closeStudy?t('Row '+(row+1)+', column '+(col+1),'第'+(row+1)+'排第'+(col+1)+'格'):t(rows[row]+' '+cols[col]+' square',rows[row]+'排'+cols[col]+'格'));
      if (attempt.selected === cell) choice.classList.add(attempt.correct ? 'matched' : 'missed');
      choice.disabled = attempt.correct;
      grid.append(choice);
    }
  }

  function render() {
    const round = order[index];
    const detail=job?local(job.detail):t(...round.detail);
    const won = attempt?.correct;
    const heading = node('h2', '', job?local(job.title):title);
    heading.id = 'photo-hunt-title';
    const closeButton = button('×', 'hunt-close', dismiss);
    closeButton.setAttribute('aria-label', t('Close photo', '关闭照片'));
    const head = node('header', 'hunt-dialog-head');
    head.append(heading);
    if(!job){
      exhibitLinks.update('#photo-hunt', true, playing ? {first:order[0].id, round:index+1} : null);
      head.append(exhibitLinks.nav);
    }
    head.append(closeButton);

    const sheet = node('div', 'hunt-sheet');
    const images = node('div', 'hunt-prints');
    images.append(reference(round));
    if (attempt?.shot) {
      images.classList.add('hunt-pair');
      const captured = print(attempt.shot, t('Photograph at your chosen location', '在你选的位置拍下的场景'), t('Your view at the scene', '你在现场拍的照片'));
      if (attempt.points.length) markDetail(captured);
      images.append(captured);
    }
    sheet.append(images);
    if(job)sheet.append(node('p','hunt-instruction',local(job.letter.name)+' · '+local(job.choice)));
    if (playing && departing && !stage.classList.contains('driving')) {
      sheet.append(node('p','hunt-instruction',t('Continue this clue on the map and take a fresh photo.',
        '这张线索已经保留。回到地图，重新取景即可继续。')));
    }

    const actions = node('div', 'hunt-actions');
    if (!playing) {
      sheet.append(node('p', 'hunt-instruction', t(
        'Find this building. Open the clue again when you get there.',
        '找到照片里的建筑。到了现场，再打开线索。'
      )));
      actions.append(button(t('Take the photo and set off', '带着照片出发'), 'hunt-primary', drive));
      actions.append(button(closeStudy?t('Use wide clues','改看全景'):t('Try close-up clues','挑战局部特写'),'hunt-secondary',()=>{closeStudy=!closeStudy;render();}));
    } else {
      if (attempt) {
        let result;
        if (!attempt.shot) result = t('The camera could not capture this frame. Return to the map and try again.', '这次没有拍成照片。回到地图重新拍一张。');
        else if (!attempt.near) result = t('Try another spot. Compare the building’s shape and roofline.', '这里和线索的位置还没对上。看看建筑的轮廓和屋顶，再换个地方。');
        else if (!attempt.points.length) result = t('Right place. Bring '+detail+' into view and retake the photo. In first person, drag or use I/J/K/L to look around.', '地点找对了。请让'+detail+'清楚入镜再拍。第一人称可以拖动画面或用 I/J/K/L 环顾。');
        else if (won) result = t('Matched! Both views show '+detail+' at ', '认出来了！两个视角里都有'+detail+'。这里是') + round.stop[lang].name;
        else if (attempt.selected !== null) result = t('Look again for '+detail+'. Try another square in your photo.', '再对照一下线索里的'+detail+'，在现场照片上试试另一格。');
        else result = t('Right place. Find '+detail+' in the reference, then mark a square containing it in your photo.', '地点找对了。看看线索里的'+detail+'，再到现场照片上点出它所在的一格。');
        const feedback = node('p', 'hunt-feedback' + (won || (attempt.points.length && attempt.selected === null) ? ' success' : ''), result);
        feedback.tabIndex = -1;
        feedback.id = 'hunt-feedback';
        feedback.setAttribute('role','status');
        images.querySelector('.hunt-pick')?.setAttribute('aria-describedby',feedback.id);
        sheet.append(feedback);
      }
      if(won && job){
        const take=button(t('Keep this print','把这张留给朋友'),'hunt-primary',()=>{
          const saved=post.save.get().entries[job.id];
          if(saved?.step==='asked' && !post.keep(job.id,attempt.copy,attempt.period)){
            take.textContent=t('Could not keep the photo. Retake it.','没能留下这张照片，请重拍。');return;
          }
          const id=job.id;
          finishPrint();
          post.inspect(id);
        });
        const retake=button(t('Retake photo','重新取景'),'hunt-secondary',()=>{clearRound();drive();});
        actions.append(take,retake);
      } else if (won) {
        if(index===0) sheet.append(node('p','hunt-instruction',t('TF-VPR studies place recognition across views. This challenge checks your position and the detail you marked.','TF-VPR 研究跨视角地点识别。这次匹配依据你的位置和标出的细节。')));
        if (index === order.length-1) {
          sheet.append(node('p', 'hunt-instruction', t('You found all three places from a different angle.', '三张照片都认出来了。你从不同视角找回了同一地点。')));
          actions.append(button(t('Finish', '完成挑战'), 'hunt-primary', ()=>{
            closeStudy=!closeStudy;
            try {localStorage.setItem('island.hunt.next',closeStudy?'close':'wide');} catch {}
            cancel();
          }));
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
        if(post?.canKeep(round.id,attempt.copies) && attempt.copy){
          const letter=letters.find(l=>l.place===round.id);
          actions.append(button(t('Keep a copy for ','留一张给')+local(letter.name),'hunt-secondary hunt-offer',
            ()=>post.offer(round.id,attempt.copy,attempt.period,attempt.copies)));
        }
      } else {
        if(closeStudy && !won) sheet.append(node('p','hunt-instruction',t('Close-up challenge · pinpoint the detail on a 4 × 4 grid.','特写挑战 · 在 4 × 4 格中找出细节。')));
        if(!attempt) sheet.append(node('p','hunt-instruction',t('Frame '+detail+', take a photo and mark a matching square.', '让'+detail+'入镜，拍照后点出对应的一格。')));
        const details = node('details', 'hunt-hint');
        details.open = hintOpen;
        details.append(node('summary', '', t('Look for a detail', '看看画面线索')), node('p', '', round[lang]));
        details.ontoggle = () => { if (details.isConnected) hintOpen = details.open; };
        sheet.append(details);
        const searching = stage.classList.contains('driving');
        if(job && searching && distanceToStop(round)<=10 && (!attempt||!attempt.points.length)){
          const aim=button(t('Aim at the detail','对准细节'),'hunt-secondary hunt-aim',()=>{
            clearRound();close();aimPrint?.(round.stop,job.id);
          });
          actions.append(aim);
        }
        if (attempt || !searching || departing) {
          actions.append(button(attempt?.near ? t('Retake photo','重新取景') : t('Continue the search', '继续寻找'), 'hunt-primary', () => {
            clearRound(); drive();
          }));
        } else {
          actions.append(button(t('Take a photo here', '在这里拍照对照'), 'hunt-primary', check));
          actions.append(button(t('Back to exploring', '回到地图'), 'hunt-secondary', dismiss));
        }
      }
      if (job || !(won && index === order.length-1)) {
        actions.append(button(job?t('Put the note away','先收起便条'):t('End hunt', '结束挑战'), 'hunt-end', cancel));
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
    if (!job && location.hash !== '#photo-hunt') {
      history.pushState({islandPhotoFrom:location.href}, '', '#photo-hunt');
    }
    origin = job?null:history.state?.islandPhotoFrom ?? null;
    leaving = false;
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
        event.clientX > bounds.right || event.clientY > bounds.bottom) dismiss();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (!stage.classList.contains('driving') && returnFocus?.isConnected && returnFocus !== hud) {
      returnFocus.focus({ preventScroll: true });
    }
    returnFocus = null;
  });
  updateTab();
  return { addHomeShortcut, open, close, cancel, startPrint, finishPrint, hasModal: () => dialog.open,
    holdFrame,get awaitingFrame(){return paper===undefined && hasShutter();},
    get printSubject(){return job?.id;} };
}
