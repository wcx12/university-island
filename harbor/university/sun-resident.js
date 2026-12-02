import { createSunChat } from './sun-chat.js';

const profileHash = '#sun123zxy';

export function createSunResident({lang, onOpen, canDrive, goPlay, getBoard}) {
  const dialog = document.querySelector('#sun-dialog');
  const closeButton = dialog.querySelector('[data-sun-close]');
  const play = dialog.querySelector('[data-sun-play]');
  const research = dialog.querySelector('[data-sun-lab]');
  const mount = dialog.querySelector('[data-sun-chat]');
  const zh = lang === 'zh';
  let chat, atTable = false;

  function open(options = {}) {
    const portrait = dialog.querySelector('[data-sun-portrait]');
    if (!portrait.hasAttribute('src')) portrait.src = portrait.dataset.src;
    if (dialog.open) return;
    onOpen();
    atTable = Boolean(options.atTable);
    play.textContent = atTable ? (zh ? '回到牌桌' : 'Back to the table') : (zh ? '去九莲牌桌' : 'Visit the table');
    play.hidden = !canDrive();
    research.hidden = !canDrive() || (atTable && Boolean(getBoard()?.lab));
    if (!chat) {
      chat = createSunChat({lang, getBoard});
      mount.append(chat.section);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    closeButton.focus({preventScroll:true});
  }

  function close() { if (dialog.open) dialog.close(); }

  play.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (atTable) {
      event.preventDefault();
      close();
    } else if (location.hash === play.hash) {
      event.preventDefault();
      close();
      goPlay();
    }
  });
  research.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (location.hash === research.hash) {
      event.preventDefault();
      close();
      goPlay('research');
    }
  });
  closeButton.addEventListener('click',close);
  dialog.addEventListener('close',() => {
    if (!dialog.open && location.hash === profileHash) {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  });
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) close();
  });

  return {open, close, isOpen:()=>dialog.open};
}
