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

export async function requestWolfReply({endpoint, lang, stopId, sharedGrill = false, turns, signal}) {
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
      body: JSON.stringify({lang, stopId, turns, sharedGrill}),
    });
    if (!response.ok) {
      const error = new Error('Chat request failed');
      error.status = response.status;
      throw error;
    }
    const data = await response.json();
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
