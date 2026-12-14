import { heroShot } from './hero-links.js';
import { startAtlas } from '../atlas.js';
import { campusTour } from './tour.js';

function createPortrait({onOpen}) {
  const dialog = document.querySelector('#hero-dialog');
  const still = dialog.querySelector('[data-hero-still]');
  dialog.querySelector('[data-hero-controls]').hidden = true;
  dialog.querySelector('[data-hero-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (!dialog.open && heroShot(location.hash)) {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  });
  return {
    open(portrait) {
      still.src = portrait ? still.dataset.portraitSrc : still.dataset.src;
      still.hidden = false;
      if (!dialog.open) { onOpen(); dialog.showModal(); }
    },
    close:() => dialog.close(),
    isOpen:() => dialog.open,
  };
}

export function start() {
  startAtlas({...campusTour(), createHeroView:createPortrait});
}
