import {attachCampusScene} from './campus-company.js';
// The backend owns the character prompt and provider credentials.
export function wolfApiEndpoint(raw = document.body.dataset.wolfApi) {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw, location.href);
    const loopback = host => host === 'localhost' || host === '[::1]' || /^127\.\d+\.\d+\.\d+$/.test(host);
    const localPreview = url.protocol === 'http:' && loopback(url.hostname) && loopback(location.hostname);
    if (url.username || url.password || (url.protocol !== 'https:' && !localPreview)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function requestWolfReply({endpoint, lang, stopId, sharedGrill = false, turns, signal}) {
  return requestResidentReply({endpoint, payload:{lang, stopId, turns, sharedGrill}, signal});
}

export async function requestResidentReply({endpoint, payload, signal}) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, {once: true});
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; cancel(); }, 45_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
      referrerPolicy: 'no-referrer', signal: controller.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(attachCampusScene(payload)),
    });
    if (!response.ok) {
      const error = new Error('Chat request failed');
      error.status = response.status;
      throw error;
    }
    const data = await response.json();
    if (payload.resident && data.resident !== payload.resident) throw new Error('Resident unavailable');
    if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('Empty chat reply');
    return data.reply.trim().slice(0, 1000);
  } catch (error) {
    if (timedOut) throw new DOMException('Chat request timed out', 'TimeoutError');
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export function chatNotice(lang,offlineAvailable=true) {
  const notice=document.createElement('p');
  notice.className='chat-mode';
  const zh=lang==='zh';
  const mode=wolfApiEndpoint() ? (zh?'联网 AI · 消息、近期对话和现场信息会发给聊天服务及 MiniMax。':'Online AI · Your message, recent chat and scene context go to the chat service and MiniMax.'):
    offlineAvailable?(zh?'本地预写台词 · 消息不联网。':'Local scripted replies · Messages stay here.'):
      (zh?'当前未连接聊天服务，无法发送。':'Chat is offline. Sending is unavailable.');
  notice.textContent=(zh?'模拟角色 · ':'Simulated character · ')+mode+(zh?' 刷新后本页对话重开。':' This chat resets on refresh.');
  return notice;
}
