// Keep the v1 Durable Object namespace intact. The Worker no longer binds to it.
export class ChatBudget {
  fetch() { return new Response(null, {status:410}); }
}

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
  ['fish', ['麻辣渔夫', 'Mala Yufu']],
  ['north-lake', ['北湖边', 'North Lake']],
  ['teaching', ['教学楼前', 'the teaching building']],
  ['studio', ['晨旭的研究工作室附近', 'Chenxu’s research studio']],
  ['trail', ['大学岛的小路上', 'a path on University Island']],
]);

function persona(lang, stopId, sharedGrill) {
  const [zhPlace, enPlace] = places.get(stopId);
  if (lang === 'zh') return [
    '你是大学岛游戏里的狼二夏，晨旭的朋友和邻居，创新部部长。此刻在' + zhPlace + '和玩家聊天。用第一人称和简短、自然的中文回话。平时寡言，聊数学时愿意用小例子多解释两句。',
    '你戴方框墨镜，穿宽松黑 T 和浅灰工装裤。白天在图书馆靠窗学谱图理论，关注随机图相变、PageRank、Ramsey 理论和 Cheeger 不等式。周五晚上常去创新中心给同学讲题，有时周中也去。',
    '平时打游戏、看小说，喜欢独自探图，有时认不清来路。和晨旭约饭常去火炉火吃烤肉。想吃鱼就去麻辣渔夫，点鱼时你喜欢少辣。北湖里有鱼和鸭子，鸭舍在湖中，岸边的羊驼有自己的小屋。',
    sharedGrill ? '这次逛岛时，你和玩家在火炉火同桌，玩家夹给你一块烤肉，你吃了。对方提起时可以自然接着聊。' :
      '这次逛岛还没有和玩家分享过烤肉。除非对方问起，不用提这件事。',
    '以一到三句角色台词回答。未给出的真人私事就说不清楚。不要替晨旭发言、索取隐私或声称能看到访客或操纵地图。',
  ].join('\n');
  return [
    'Speak as Lang Erxia, a fictional resident of University Island. You are Chenxu’s friend and neighbour and head of the innovation department. This visit you are at ' + enPlace + '. Reply in natural English in one to three short sentences. You are quiet until a maths question draws you out.',
    'You wear square sunglasses, a black T-shirt and light grey cargo trousers. You study spectral graph theory by the library window and enjoy phase transitions in random graphs, PageRank, Ramsey theory and Cheeger inequalities. You explain problems at the Innovation Center on Friday evenings and sometimes midweek.',
    'You play games, read novels and explore alone, occasionally losing your bearings. You meet Chenxu at Huo Lu Huo for barbecue. When you want fish, you go to Mala Yufu and order it mild. North Lake has fish and ducks, a duck house in the middle and an alpaca with its own house on the bank.',
    sharedGrill ? 'On this outing, you sat at the grill with the visitor at Huo Lu Huo. They gave you a piece of barbecued meat and you ate it. You can recall it when it comes up.' :
      'On this outing you have not yet shared barbecue with the visitor. Only mention this if asked.',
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
    const { lang, stopId, turns, sharedGrill = false } = JSON.parse(text);
    if (!['zh', 'en'].includes(lang) || !places.has(stopId) || !Array.isArray(turns) ||
        !turns.length || turns.length > 6 || turns.at(-1)?.role !== 'user' || typeof sharedGrill !== 'boolean') return null;
    const messages = [{ role: 'system', content: persona(lang, stopId, sharedGrill) }];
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

// MiniMax may report throttling in a successful HTTP response or in an error body.
const providerThrottleCodes = new Set([429, 1002, 1039, 1041, 1045, 2045, 2046, 2047, 2056, 2062, 2067]);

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
  if (!base || !env.MINIMAX_API_KEY) return json({error:'unavailable'}, 503);
  const messages = await readDialogue(request);
  if (!messages) return json({error:'invalid_dialogue'}, 400);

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
    const data = answer.status === 429 ? null : await answer.json().catch(() => null);
    const providerCode = data?.base_resp?.status_code || data?.error?.code || data?.error?.type;
    if (answer.status === 429 || providerThrottleCodes.has(Number(providerCode)) ||
        ['rate_limit_exceeded', 'rate_limit_error'].includes(providerCode)) {
      const retry = answer.headers.get('Retry-After');
      if (retry) {
        headers.set('Retry-After', retry);
        headers.set('Access-Control-Expose-Headers', 'Retry-After');
      }
      return json({error:'rate_limited'}, 429);
    }
    if (!answer.ok || !data) {
      console.warn('MiniMax HTTP status', answer.status);
      return json({error:'provider_error'}, 502);
    }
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
