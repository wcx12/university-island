// The campus playfield covers the page while travelling. Native dialogs can
// still open above it; the directory and other background controls cannot.
export function createTripFocus(stage, defaultOpener) {
  let opener = null;
  const background = new Set();
  const canFocus = node => node instanceof HTMLElement && node.tabIndex >= 0 &&
    node.isConnected && !node.closest('[hidden],[inert]') && !node.matches(':disabled') &&
    node.getClientRects().length > 0 && getComputedStyle(node).visibility === 'visible';

  function enter() {
    opener = canFocus(document.activeElement) ? document.activeElement : defaultOpener;
    for (let branch = stage; branch !== document.body; branch = branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling === branch || sibling.inert || sibling.matches('dialog,script,style')) continue;
        sibling.inert = true;
        background.add(sibling);
      }
    }
  }

  function leave(preferred) {
    for (const node of background) node.inert = false;
    background.clear();
    const target = [preferred, opener, defaultOpener].find(canFocus);
    target?.focus({preventScroll:true});
    opener = null;
  }

  function wrapTab(event) {
    const elements = [...stage.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex]')].filter(canFocus);
    const index = elements.indexOf(document.activeElement);
    const last = elements.length - 1;
    if (index >= 0 && (event.shiftKey ? index > 0 : index < last)) return;
    event.preventDefault();
    elements[event.shiftKey ? last : 0]?.focus({preventScroll:true});
  }
  return {enter, leave, wrapTab};
}
