const body = document.body;
const zh = body.dataset.lang === 'zh';
const drive = document.getElementById('drive');
const retry = document.querySelector('[data-campus-retry]');
const notice = document.querySelector('[data-boot-message]');
const base = new URL(body.dataset.base + 'assets/harbor/', location.href);
const edition = body.dataset.assetRevision;
const href = new URL(location.href);
const readingOnly = href.searchParams.get('view') === 'read';
href.searchParams.delete('view');
retry.href = href.href;
retry.onclick = null;
if (readingOnly) {
  const language = document.querySelector('.lang');
  const translated = new URL(language.href);
  translated.searchParams.set('view','read');
  language.href = translated.href;
}
retry.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const next = new URL(location.href);
  next.searchParams.delete('view');
  if (next.href === location.href) location.reload();
  else location.assign(next);
});

function moduleURL(name) {
  return new URL(name + '.js' + edition, base).href;
}

function gameCanvas() {
  // Use the same canvas for the capability check and the world renderer.
  const canvas = document.createElement('canvas');
  try {
    return canvas.getContext('webgl2', {
      alpha:true, antialias:true, depth:true, powerPreference:'high-performance',
    }) ? canvas : null;
  } catch { return null; }
}

async function boot() {
  body.dataset.campusState = 'loading';
  let queuedDrive = false;
  let chosenStory = null;
  const waitForGame = () => {
    queuedDrive = true;
    notice.textContent = zh ? '地图正在准备，随后从小窝出发。' : 'Preparing the map. You’ll set off from home when it’s ready.';
  };
  drive.addEventListener('click',waitForGame);
  const storyChoice = event => {
    const story = event.target.closest('summary')?.parentElement;
    if (story && !story.open) { chosenStory = story; queuedDrive = false; }
  };
  const stories = document.querySelector('.text-stops');
  stories.addEventListener('click',storyChoice);
  let engine, canvas = readingOnly ? null : gameCanvas();
  try {
    if (canvas) {
      try { engine = await import(moduleURL('university')); }
      catch {
        canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
        canvas = null;
        body.dataset.campusRecovery = 'failed';
      }
    }
    if (!engine) engine = await import(moduleURL('illustrated'));
    if (chosenStory?.open && !queuedDrive) {
      history.replaceState(history.state,'','#visit-' + chosenStory.dataset.readingPlace);
    }
    // The game focuses or scrolls controls when opening a deep link.
    // Make those controls available during its synchronous initialization.
    body.dataset.campusState = 'starting';
    engine.start(canvas);
    const playing = document.getElementById('scene').dataset.ready === 'true';
    body.dataset.campusState = playing ? 'map' : 'read';
    if (canvas && !playing) body.dataset.campusRecovery = 'failed';
    if (readingOnly) retry.textContent = zh ? '打开 3D 地图' : 'Open the 3D map';
    drive.removeEventListener('click',waitForGame);
    if (queuedDrive) drive.click();
  } catch (error) {
    body.dataset.campusState = 'failed';
    body.dataset.campusRecovery = 'failed';
    console.warn('The illustrated directory is available while the island loads.', error);
  } finally {
    drive.removeEventListener('click',waitForGame);
    stories.removeEventListener('click',storyChoice);
  }
}
boot();
