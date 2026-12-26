// Centers and crop sizes are measured on the island's own 1080 × 568 lake photograph.
const sights = [
  { id: 'ducks', en: 'Duck family', zh: '鸭群', x: .15, y: .47, zoom: 3.1 },
  { id: 'fish', en: 'Koi', zh: '游鱼', x: .44, y: .72, zoom: 3.4 },
  { id: 'alpaca', en: 'Alpaca', zh: '羊驼', x: .77, y: .70, zoom: 3.0 },
];
const storePrefix = 'wcx12.university.lake-photo.v1.';
const imagePrefix = 'wcx12.university.lake-frame.v1.';
const currentVisit = new Map();

function lakePhotoURL() {
  return document.body.dataset.base + 'assets/harbor/north-lake.webp' + (document.body.dataset.assetRevision || '');
}

export function hasLakePhoto(id) {
  if (currentVisit.has(id)) return true;
  try { return localStorage.getItem(storePrefix + id) === '1'; }
  catch { return false; }
}

export function capturedFrame(id) {
  try {
    const url = currentVisit.get(id) || localStorage.getItem(imagePrefix + id);
    return typeof url === 'string' && url.startsWith('data:image/jpeg;base64,') ? url : null;
  } catch { return currentVisit.get(id) || null; }
}

export function recordLakePhoto(id, frame) {
  if (!sights.some(sight => sight.id === id)) return;
  currentVisit.set(id, frame || capturedFrame(id));
  try {
    if (frame) localStorage.setItem(imagePrefix + id, frame);
    localStorage.setItem(storePrefix + id, '1');
  } catch { /* This outing can still use the image in memory. */ }
  window.dispatchEvent(new Event('lakephotochange'));
}

export const hasAllLakePhotos = () => sights.every(sight => hasLakePhoto(sight.id));

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function cropFor(sight) {
  const span = 1 / sight.zoom;
  const left = Math.min(1 - span, Math.max(0, sight.x - span / 2));
  const top = Math.min(1 - span, Math.max(0, sight.y - span / 2));
  return {left, top, span};
}

export function lakeFrames(lang) {
  return sights.filter(s=>hasLakePhoto(s.id)).map(s=>{
    const shot=capturedFrame(s.id);
    const {left,top,span}=cropFor(s);
    return {id:s.id,label:s[lang],shot,crop:[left,top,span,span]};
  });
}

function focusImage(img, sight) {
  if (!sight) { img.style.removeProperty('transform'); return; }
  const {left, top} = cropFor(sight);
  img.style.transform = 'scale(' + sight.zoom + ') translate(' + (-left * 100) + '%, ' + (-top * 100) + '%)';
}

// Reading-mode saves contain a subject ID. Reuse the viewfinder crop without
// writing a second copy of the source image into the visitor's storage.
export function lakeMemory(lang) {
  for(const {id} of sights){
    const frame=capturedFrame(id);
    if(frame)return {url:frame,caption:lang==='zh'?'我拍的北湖':'My lake photo'};
  }
  const subject=sights.find(s=>hasLakePhoto(s.id));
  if(subject)return {url:lakePhotoURL(),caption:lang==='zh'?'北湖 · '+subject.zh:'Lake · '+subject.en,
    frame:img=>focusImage(img,subject)};
}

async function downloadPhotos(photo, t) {
  const needsOriginal = sights.some(sight => !capturedFrame(sight.id));
  if (needsOriginal) {
    if (!photo) {
      photo = new Image();
      photo.src = lakePhotoURL();
    }
    await photo.decode();
  }
  const card = document.createElement('canvas');
  card.width = 1248; card.height = 456;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#f9f4e6'; ctx.fillRect(0, 0, card.width, card.height);
  ctx.fillStyle = '#284b3e'; ctx.font = 'bold 38px Georgia, "Microsoft YaHei", serif';
  ctx.fillText(t('North Lake field notes', '北湖观察手记'), 36, 63);
  ctx.fillStyle = '#6a796c'; ctx.font = '17px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'right'; ctx.fillText(t('University Island', '大学岛'), 1212, 60);
  ctx.textAlign = 'left';
  for (const [index, sight] of sights.entries()) {
    const x = 36 + index * 398, width = 380, height = 244;
    const live = capturedFrame(sight.id);
    const image = live ? new Image() : photo;
    if (live) { image.src = live; await image.decode(); }
    const {left, top, span} = live ? {left:0, top:0, span:1} : cropFor(sight);
    const sh = image.naturalHeight * span;
    const sw = sh * width / height;
    const sx = (left + span / 2) * image.naturalWidth - sw / 2;
    ctx.fillStyle = '#fffcf4'; ctx.fillRect(x - 5, 89, width + 10, height + 61);
    ctx.drawImage(image, sx, top * image.naturalHeight, sw, sh, x, 95, width, height);
    ctx.fillStyle = '#2e4b3d'; ctx.font = 'bold 23px Georgia, "Microsoft YaHei", serif';
    ctx.fillText(t(sight.en, sight.zh), x + 9, 375);
  }
  ctx.fillStyle = '#78836e'; ctx.font = '18px Georgia, "Microsoft YaHei", serif';
  ctx.fillText(t('From the lakeshore', '摄于北湖岸边'), 36, 427);
  const blob = await new Promise(resolve => card.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Image export failed');
  const url = URL.createObjectURL(blob);
  const link = node('a');
  link.href = url; link.download = 'north-lake-field-notes.png';
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function saveLakeStrip(lang) {
  if (!hasAllLakePhotos()) return Promise.reject(new Error('Incomplete photo strip'));
  return downloadPhotos(null, (en, zh) => lang === 'zh' ? zh : en);
}

export function lakeObservation(lang) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const section = node('section', 'lake-observation');
  const header = node('header', 'lake-observation-head');
  const title = node('h3', '', t('North Lake field notes', '北湖观察簿'));
  const count = node('span', 'lake-count');
  header.append(title, count);
  const view = node('figure', 'lake-view');
  const frame = node('div', 'lake-viewfinder');
  const photo = node('img');
  photo.src = lakePhotoURL();
  photo.alt = t('View from the south bank with ducks, koi and the alpaca by its shelter.', '从南岸望去，鸭群游在桥边，水里有鱼，羊驼站在岸边的小屋旁。');
  photo.width = 1080; photo.height = 568;
  const marks = node('div', 'lake-marks');
  const finder = node('span', 'lake-focus-frame');
  finder.setAttribute('aria-hidden', 'true');
  frame.append(photo, marks, finder);
  const help = node('figcaption', 'lake-help');
  help.setAttribute('aria-live', 'polite');
  view.append(frame, help);
  const actions = node('div', 'lake-actions');
  const back = node('button', 'lake-control', t('Wide view', '回到全景'));
  const shutter = node('button', 'lake-control lake-shutter');
  back.type = shutter.type = 'button';
  actions.append(back, shutter);
  const strip = node('ul', 'lake-contact-sheet');
  strip.setAttribute('aria-label', t('Photographs collected', '已拍到的照片'));
  const save = node('button', 'lake-control lake-download', t('Save the photo strip', '保存北湖三联照'));
  save.type = 'button';
  section.append(header, view, actions, strip, save);
  let subject = null;
  const reveal=node('button','lake-control',t('Show hints','显示取景提示'));
  reveal.type='button'; reveal.setAttribute('aria-pressed','false');
  marks.classList.add('searching');
  reveal.onclick=()=>{
    const hidden=marks.classList.toggle('searching');
    reveal.setAttribute('aria-pressed',String(!hidden));
    reveal.textContent=hidden?t('Show hints','显示取景提示'):t('Hide hints','隐藏取景提示');
  };
  frame.addEventListener('click',e=>{
    if(!subject && !e.target.closest('button')) help.textContent=t('Look by the bridge and the shelter, or show hints.','再看看桥边和小屋旁，也可以打开取景提示。');
  });
  header.append(reveal);

  function updateAlbum() {
    const total = sights.filter(s => hasLakePhoto(s.id)).length;
    count.textContent = t(total + ' / 3 photos', '已拍 ' + total + ' / 3');
    strip.hidden = total === 0;
    save.hidden = total !== sights.length;
    strip.replaceChildren(...sights.map(s => {
      const item = node('li', 'lake-print');
      const collected = hasLakePhoto(s.id);
      if (collected) {
        const thumb = node('div', 'lake-thumbnail');
        const img = node('img');
        const live = capturedFrame(s.id);
        img.src = live || lakePhotoURL(); img.alt = '';
        if (!live) focusImage(img, s);
        else { img.style.height = '100%'; img.style.objectFit = 'cover'; }
        thumb.append(img); item.append(thumb);
      }
      item.classList.toggle('is-empty', !collected);
      item.append(node('span', '', collected ? t(s.en, s.zh) : t('Unexposed', '待拍')));
      return item;
    }));
    for (const marker of marks.children) {
      marker.classList.toggle('is-collected', hasLakePhoto(marker.dataset.subject));
    }
  }

  function setView(sight, caption) {
    subject = sight;
    focusImage(photo, sight);
    marks.hidden = !!sight; reveal.hidden=!!sight;
    finder.hidden = !sight;
    actions.hidden = !sight;
    shutter.hidden = !sight || hasLakePhoto(sight.id);
    help.textContent = caption || (sight ? t(sight.en, sight.zh) :
      t('Find and tap the ducks, koi or alpaca.', '找找鸭群、游鱼或羊驼，点它们拍照。'));
    if (sight) {
      shutter.textContent = t('Photograph ' + sight.en.toLowerCase(), '拍下' + sight.zh);
      (shutter.hidden ? back : shutter).focus({preventScroll:true});
    }
  }
  for (const sight of sights) {
    const marker = node('button', 'lake-marker');
    marker.type = 'button'; marker.dataset.subject = sight.id;
    marker.style.left = (sight.x * 100) + '%'; marker.style.top = (sight.y * 100) + '%';
    marker.setAttribute('aria-label', t('Look closer at ' + sight.en.toLowerCase(), '观察' + sight.zh));
    marker.title = t(sight.en, sight.zh);
    marker.addEventListener('click', () => setView(sight));
    marks.append(marker);
  }
  back.onclick = () => {
    const id = subject.id;
    setView(null);
    marks.querySelector('[data-subject="' + id + '"]').focus({preventScroll:true});
  };
  shutter.onclick = () => {
    if (!subject || !photo.naturalWidth) return;
    const id = subject.id, label = t(subject.en, subject.zh);
    recordLakePhoto(id);
    updateAlbum();
    setView(null, t(label + ' recorded.', '拍到了' + label + '。'));
    const next = [...marks.children].find(m => !hasLakePhoto(m.dataset.subject));
    (next || save).focus({preventScroll:true});
  };
  save.onclick = async () => {
    save.disabled = true;
    try { await downloadPhotos(photo, t); }
    catch { help.textContent = t('Could not save the image. Please try again.', '照片保存失败，请再试一次。'); }
    finally { save.disabled = false; }
  };
  photo.addEventListener('load', () => { shutter.disabled = false; });
  photo.addEventListener('error', () => {
    shutter.disabled = true;
    help.textContent = t('The lake photo could not load. Reopen the stop to try again.', '湖景照片加载失败，重新打开北湖可以再试。');
  });
  shutter.disabled = !photo.naturalWidth;
  updateAlbum(); setView(null);
  return section;
}
