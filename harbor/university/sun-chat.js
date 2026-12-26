import { requestResidentReply, wolfApiEndpoint, chatNotice } from './wolf-ai.js';

export function createSunChat({lang, getBoard = () => null}) {
  const t = (zh, en) => lang === 'zh' ? zh : en;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  const section = element('section', 'sun-chat wolf-conversation');
  const log = element('div', 'wolf-log');
  log.dataset.sunLog = '';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', t('与 sun123zxy 的聊天记录', 'Conversation with sun123zxy'));
  log.tabIndex = 0;
  const form = element('form', 'wolf-form');
  const input = element('input');
  input.dataset.sunInput = '';
  input.type = 'text';
  input.autocomplete = 'off';
  input.maxLength = 300;
  input.placeholder = t('跟 sun123zxy 说点什么…', 'Message sun123zxy…');
  input.setAttribute('aria-label', t('给 sun123zxy 的消息', 'Message for sun123zxy'));
  const send = element('button', 'wolf-send', t('发送', 'Send'));
  send.dataset.sunSend = '';
  send.type = 'submit';
  const status = element('p', 'wolf-status');
  status.setAttribute('role', 'status');
  form.append(input, send);
  section.append(log, chatNotice(lang,false), form, status);
  if(!wolfApiEndpoint()) input.disabled=send.disabled=true;

  const greeting = t('坐。桌上有一副万子牌。想试一张，还是先聊聊你在想的问题？',
    'Take a seat. I’ve laid out a single suit. Want to try a tile, or talk about a question you’ve been thinking about?');
  let history = [{role:'assistant', content:greeting}];
  let pending = null;
  function line(role, content) {
    const entry = element('div', 'wolf-line');
    entry.dataset.speaker = role;
    entry.append(element('small', '', role === 'user' ? t('你', 'You') : 'sun123zxy'), element('p', '', content));
    log.append(entry);
    log.scrollTop = log.scrollHeight;
    return entry;
  }
  line('assistant', greeting);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || pending) return;
    const endpoint = wolfApiEndpoint();
    if (!endpoint) {
      status.textContent = t('聊天暂时连不上，等一会儿再发吧。', 'Chat is unavailable. Try again in a moment.');
      return;
    }
    const entry = line('user', content);
    const turns = [...history, {role:'user', content}];
    const controller = new AbortController();
    const onLeave = () => controller.abort();
    pending = controller;
    window.addEventListener('pagehide', onLeave, {once:true});
    input.value = '';
    send.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = t('sun123zxy 正在想…', 'sun123zxy is thinking…');
    try {
      const board = getBoard();
      const payload = {lang, stopId:'center', resident:'sun123zxy', turns};
      if (board?.lab) {
        const {n, family, wall, draw, removedMeld} = board.lab;
        payload.board = {lab:{n, family, wall, draw:draw ?? null}};
        if (removedMeld) payload.board.lab.removedMeld = true;
      } else if (board) {
        payload.board = {roundId:board.roundId, draw:board.draw ?? null};
      }
      const reply = await requestResidentReply({endpoint, payload, signal:controller.signal});
      if (controller.signal.aborted) return;
      line('assistant', reply);
      history = [...turns, {role:'assistant', content:reply.slice(0,400)}].slice(-5);
      status.textContent = '';
    } catch {
      if (!controller.signal.aborted) {
        if (!input.value) input.value = content;
        entry.remove();
        status.textContent = t('这条消息没送达，可以重新发送。', 'Your message did not go through. You can send it again.');
      }
    } finally {
      window.removeEventListener('pagehide', onLeave);
      pending = null;
      send.disabled = false;
      form.setAttribute('aria-busy', 'false');
    }
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing && event.key === 'Enter') event.preventDefault();
  });
  return {
    section,
    focus() { log.scrollTop = log.scrollHeight; input.focus({preventScroll:true}); },
    dispose() { pending?.abort(); section.remove(); },
  };
}
