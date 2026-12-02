// Only an explicit edition switch carries a round. Fresh hunts still choose
// their first clue from the player's starting position.
export function readPhotoCheckpoint(value) {
  const match = /^(library|grill|center)\.([1-3])$/.exec(value || '');
  return match ? {first:match[1], round:Number(match[2])} : null;
}

// These are ordinary links so copying a destination or opening it in another
// tab keeps the same place, work, or activity on the other edition.
export function createExhibitLinks(lang) {
  const zh = lang === 'zh';
  const nav = document.createElement('nav');
  nav.className = 'exhibit-links';
  nav.setAttribute('aria-label', zh ? '查看方式与语言' : 'View and language');
  const mode = document.createElement('a');
  mode.dataset.exhibitMode = '';
  const language = document.createElement('a');
  language.dataset.exhibitLanguage = '';
  language.hreflang = zh ? 'en' : 'zh-CN';
  language.lang = language.hreflang;
  language.textContent = zh ? 'English' : '中文';
  nav.append(mode, language);

  function update(hash, in3D, checkpoint) {
    const target = new URL(location.href);
    target.hash = hash;
    if (checkpoint === undefined && hash === '#photo-hunt') {
      checkpoint = readPhotoCheckpoint(target.searchParams.get('photo'));
    }
    if (hash === '#photo-hunt' && checkpoint) target.searchParams.set('photo', checkpoint.first + '.' + checkpoint.round);
    else target.searchParams.delete('photo');
    const translated = new URL(document.querySelector('.toplinks .lang').href);
    translated.search = target.search;
    translated.hash = hash;
    if (!in3D) translated.searchParams.set('view','read');
    language.href = translated.href;

    const explicitRead = target.searchParams.get('view') === 'read';
    const retry = !in3D && !explicitRead && document.body.dataset.campusRecovery === 'failed';
    if (in3D) target.searchParams.set('view','read');
    else target.searchParams.delete('view');
    mode.href = target.href;
    mode.hidden = !in3D && !explicitRead && !retry;
    if (in3D) mode.textContent = zh ? '图文导览' : 'Illustrated tour';
    else if (retry) mode.textContent = zh ? '重试 3D' : 'Retry 3D';
    else if (hash === '#photo-hunt') mode.textContent = zh ? '进入 3D 看图挑战' : 'Play in 3D';
    else mode.textContent = zh ? '在 3D 地图中查看' : 'View in 3D';
    mode.onclick = retry ? event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (target.search !== location.search) return;
      event.preventDefault();
      history.replaceState(history.state, '', target.href);
      location.reload();
    } : null;
  }
  return {nav, update};
}
