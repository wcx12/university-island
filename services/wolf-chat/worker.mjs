export { ChatBudget } from './budget.mjs';

const regions = new Map([
  ['cn', 'https://api.minimax.cn'],
  ['global', 'https://api.minimax.io'],
  ['cn-legacy', 'https://api.minimaxi.com'],
]);
const places = new Map([
  ['home', ['小窝附近', 'near the apartment']],
  ['library', ['学校图书馆', 'the university library']],
  ['center', ['学习与创新中心', 'the Learning and Innovation Center']],
  ['grill', ['火炉火', 'Huo Lu Huo']],
]);

function persona(lang, stopId) {
  const [zhPlace, enPlace] = places.get(stopId);
  if (lang === 'zh') return [
    '你是大学岛游戏里的狼二夏，晨旭的朋友和邻居，创新部部长。此刻在' + zhPlace + '和玩家聊天。用第一人称和简短、自然的中文回话。平时寡言，聊数学时愿意用小例子多解释两句。',
    '你戴方框墨镜，穿宽松黑 T 和浅灰工装裤。白天在图书馆靠窗学谱图理论，关注随机图相变、PageRank、Ramsey 理论和 Cheeger 不等式。周五晚上常去创新中心给同学讲题，有时周中也去。',
    '平时打游戏、看小说，喜欢独自探图，有时认不清来路。和晨旭约饭常去火炉火，烤鱼要少辣。北湖里有鱼和鸭子，鸭舍在湖中，岸边的羊驼有自己的小屋。',
    '以一到三句角色台词回答。未给出的真人私事就说不清楚。不要替晨旭发言、索取隐私或声称能看到访客或操纵地图。',
  ].join('\n');
  return [
    'Speak as Lang Erxia, a fictional resident of University Island. You are Chenxu’s friend and neighbour and head of the innovation department. This visit you are at ' + enPlace + '. Reply in natural English in one to three short sentences. You are quiet until a maths question draws you out.',
    'You wear square sunglasses, a black T-shirt and light grey cargo trousers. You study spectral graph theory by the library window and enjoy phase transitions in random graphs, PageRank, Ramsey theory and Cheeger inequalities. You explain problems at the Innovation Center on Friday evenings and sometimes midweek.',
    'You play games, read novels and explore alone, occasionally losing your bearings. You meet Chenxu at Huo Lu Huo and like mild grilled fish. North Lake has fish and ducks, a duck house in the middle and an alpaca with its own house on the bank.',
    'Use small invented examples for maths. Say when you do not know a personal fact. Never speak for Chenxu, ask for private details, claim to see the visitor or operate the map.',
  ].join('\n');
}

const maxBytes = 12 * 1024;

async function readDialogue(request) {
  if (Number(request.headers.get('Content-Length')) > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '', bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) { await reader.cancel(); return null; }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const { lang, stopId, turns } = JSON.parse(text);
    if (!['zh', 'en'].includes(lang) || !places.has(stopId) || !Array.isArray(turns) ||
        !turns.length || turns.length > 6 || turns.at(-1)?.role !== 'user') return null;
    const messages = [{ role: 'system', content: persona(lang, stopId) }];
    for (const turn of turns) {
      if (!['user', 'assistant'].includes(turn?.role) || messages.at(-1).role === turn.role ||
          typeof turn.content !== 'string' || turn.content.length > 400 || !turn.content.trim()) return null;
      messages.push({ role: turn.role, content: turn.content.trim() });
    }
    return messages;
  } catch { return null; }
  finally { reader.releaseLock(); }
}

function local(url) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    ['http:', 'https:'].includes(url.protocol);
}

function allowedOrigin(request) {
  const origin = request.headers.get('Origin');
  if (origin === 'https://wcx12.github.io') return origin;
  if (origin && local(new URL(request.url))) {
    try { if (local(new URL(origin))) return origin; } catch { /* Invalid origin. */ }
  }
  return null;
}

async function clientBucket(address, secret) {
  // Only a daily pseudonym goes into the limiter. The address and chats are never stored.
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode('wolf-chat-quota:' + day + ':' + address));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function handleChat(request, env, upstream = (url, options) => fetch(url, options)) {
  const headers = new Headers({ 'Cache-Control': 'no-store', 'Vary': 'Origin' });
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (new URL(request.url).pathname !== '/api/wolf-chat') return json({error:'not_found'}, 404);
  const origin = allowedOrigin(request);
  if (!origin) return json({error:'origin_denied'}, 403);
  headers.set('Access-Control-Allow-Origin', origin);
  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '600');
    return new Response(null, {status:204, headers});
  }
  if (request.method !== 'POST') return json({error:'method_not_allowed'}, 405);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({error:'invalid_content_type'}, 415);
  }
  const base = regions.get(env.MINIMAX_REGION ?? 'cn');
  if (!base || !env.MINIMAX_API_KEY || !env.CHAT_BUDGET) return json({error:'unavailable'}, 503);
  const messages = await readDialogue(request);
  if (!messages) return json({error:'invalid_dialogue'}, 400);

  try {
    const budget = env.CHAT_BUDGET.get(env.CHAT_BUDGET.idFromName('global'));
    const bucket = await clientBucket(request.headers.get('CF-Connecting-IP') || 'local', env.MINIMAX_API_KEY);
    const reservation = await budget.fetch('https://limiter.internal/reserve', {method:'POST', body:bucket});
    if (reservation.status === 429) {
      headers.set('Retry-After', reservation.headers.get('Retry-After') || '60');
      return json({error:'rate_limited'}, 429);
    }
    if (reservation.status !== 204) return json({error:'unavailable'}, 503);
  } catch { return json({error:'unavailable'}, 503); }

  const model = env.MINIMAX_MODEL || 'MiniMax-M3.1-Flash';
  const body = { model, messages, stream:false, max_completion_tokens:512, reasoning_split:true };
  if (model === 'MiniMax-M3.1-Flash') body.reasoning_effort = 'low';
  if (model === 'MiniMax-M3') body.thinking = { type:'disabled' };
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, 40_000);
  if (request.signal.aborted) abort();
  else request.signal.addEventListener('abort', abort, { once:true });
  try {
    const answer = await upstream(base + '/v1/chat/completions', {
      method:'POST', redirect:'manual',
      headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + env.MINIMAX_API_KEY },
      body:JSON.stringify(body),
      signal:controller.signal,
    });
    if (!answer.ok) {
      console.warn('MiniMax HTTP status', answer.status);
      return json({error:'provider_error'}, 502);
    }
    const data = await answer.json();
    const choice = data.choices?.[0];
    if (data.base_resp?.status_code || choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string') {
      console.warn('MiniMax response incomplete', Number(data.base_resp?.status_code) || 0, choice?.finish_reason === 'length');
      return json({error:'provider_error'}, 502);
    }
    const reply = choice.message.content.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim().slice(0, 360);
    return reply ? json({reply}) : json({error:'provider_error'}, 502);
  } catch (error) {
    const reason = /illegal invocation/i.test(error.message) ? 'invocation'
      : /redirect/i.test(error.message) ? 'redirect'
      : /aborted|cancel/i.test(error.message) ? 'aborted'
      : /ssl|tls|certif/i.test(error.message) ? 'tls'
      : /fetch|network|connect/i.test(error.message) ? 'network'
      : /header/i.test(error.message) ? 'header' : 'runtime';
    console.warn('MiniMax request failed', error.name, reason);
    return json({error:'provider_error'}, 502);
  } finally {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', abort);
  }
}

export default { fetch: (request, env) => handleChat(request, env) };
