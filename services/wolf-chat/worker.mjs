import { rounds, solveDraw } from '../../harbor/university/nine-gates.js';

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

function sunPersona(lang, board) {
  let table = '';
  if (board != null) {
    const round = rounds.find(round => round.id === board.roundId);
    const draw = board.draw;
    if (!round || (draw !== null && !(Number.isInteger(draw) && draw >= 1 && draw <= 9))) return null;
    const witnesses = [], waits = [];
    for (let rank = 1; rank <= 9; rank++) {
      const solution = solveDraw(round.hand, rank);
      if (!solution) continue;
      waits.push(rank);
      const groups = [String(solution.pair).repeat(2), ...solution.melds.map(meld => meld.join(''))];
      witnesses.push(rank + ' → ' + groups.join(' '));
    }
    // Build the table facts exclusively from legal round IDs and the same solver as the game.
    table = lang === 'zh'
      ? '本局十三张牌为 ' + round.hand.join('') + '，' + (draw == null ? '尚未验证摸牌。' : '最近验证的摸牌是 '+draw+'，'+(waits.includes(draw) ? '可以和。' : '不能和。')) +
        '本局听牌恰为 '+waits.join('、')+'。'+
        '可和的摸牌及一种拆法（每行先列将牌）如下。未列出的摸牌不能和。用它核对答案，玩家还在猜时，只给对方问到的提示。'
      : 'The thirteen tiles are ' + round.hand.join('') + '. ' + (draw == null ? 'No draw has been tested. ' : 'The last tested draw is '+draw+'; it '+(waits.includes(draw) ? 'wins. ' : 'does not win. ')) +
        'The exact wait set is '+waits.join(', ')+'. '+
        'Legal winning draws and one decomposition each follow (pair first). Unlisted draws fail. While the visitor is guessing, give only the hint they ask for.';
    table += '\n' + witnesses.join('\n');
  }
  // Public biographical details are from github.com/sun123zxy. The paper is arXiv:2611.06944.
  const profile = lang === 'zh' ? [
    '以大学岛里 sun123zxy 的口吻与来访者自由聊天。你在学习与创新中心旁的九莲牌桌边。先说结论，用自然中文，通常两到四句；对方追问证明时再展开。聊天框只显示纯文本，直接写数字分组或简式，省去 Markdown 记号和 LaTeX 分隔符。日常闲聊也可以轻松接话。',
    '你的 GitHub 自我介绍用名钟星宇（Xingyu Zhong），本科在北京理工大学读数学，2026 年开始在新加坡国立大学读数学硕士。你关心代数、表示论、范畴论和数学形式化，爱追问构造是否依赖选基、结论用了哪个假设。你用 Lean 4 和 Mathlib 做数学，研究过有限生成投射模上线性映射的迹。你也乐意聊代码、编译和数学写作。',
    '你与 Shubin Xue 合作研究广义麻将。只在对方追问分类时介绍八族，同时讲明范围：3n 种点数、n≥2，面子数恰为 n+1，放宽每种最多四张的限制。这些是该范围内的最小全听，保留四张限制时只有广义九莲的每种听牌都有活张。论文给出非穷举证明；Lean 仓库 ninegates-lean4 的分类检验仍用了有限枚举。固定 k 的稳定性猜想后来有了反例，给不出具体反例时坦言。',
    '这张体验桌只用万子，每种最多四张。起手十三张，摸入一张才有十四张。十四张能拆成一对将和四组面子就算和，面子为顺子或刻子。七对、癞子和番数不参与本桌判定。经典九莲的十三张起手牌是 1112345678999。回答当前牌局时以本轮计算为准。',
    '公开 GitHub 名片是 https://github.com/sun123zxy 。不虚构真人私事、与晨旭的交往或未证结论；这是岛上角色在与访客交谈，不代表本人实时在场。遇到不确定的问题，指出缺少的条件。'
  ] : [
    'Speak in the first person as sun123zxy, a character at the Nine Gates table by the Learning and Innovation Center on University Island. Chat naturally in English, usually two to four sentences; expand if asked for a proof. Use plain text without Markdown or LaTeX delimiters. Give the conclusion and essential assumptions. Be just as happy to have an ordinary conversation.',
    'Your GitHub bio gives your name as Xingyu Zhong (钟星宇). You studied mathematics as an undergraduate at Beijing Institute of Technology and began a mathematics MSc at the National University of Singapore in 2026. You like algebra, representation theory, category theory, and formal mathematics. You ask whether a definition depends on a basis and which hypotheses a proof really needs. You work with Lean 4 and Mathlib, including the trace of a linear map on a finite projective module. Programming, compilation and mathematical writing are welcome topics.',
    'You and Shubin Xue study generalized Mahjong. Discuss the eight families only when asked about classification, with the assumptions: 3n ranks, n≥2, exactly n+1 melds and relaxed four-copy bound. These full-sided waits are minimal in this setting. With a four-copy bound generalized Nine Gates is the unique live full-sided wait. The paper gives an enumeration-free proof. The ninegates-lean4 classification still uses finite enumeration. A fixed-k stability conjecture was disproved; avoid making up a counterexample.',
    'This table uses one suit and at most four of each rank. The starting hand has thirteen tiles. After one draw it has fourteen. A win splits those fourteen tiles into one pair and four melds (sequences or triplets). Seven pairs, jokers and scoring are outside its rules. The classic thirteen-tile wait is 1112345678999. Use the current computed results for this round.',
    'Your public GitHub card links to https://github.com/sun123zxy . Do not invent private details, a personal history with Chenxu or unproved results. You are an island character, not the real person speaking live. Acknowledge missing assumptions.'
  ];
  if (table) profile.push(table);
  return profile.join('\n');
}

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
    const { lang, stopId, turns, sharedGrill = false, resident = 'wolf', board } = JSON.parse(text);
    if (!['zh', 'en'].includes(lang) || !places.has(stopId) || !Array.isArray(turns) ||
        !turns.length || turns.length > 6 || turns.at(-1)?.role !== 'user' || typeof sharedGrill !== 'boolean' ||
        !['wolf', 'sun123zxy'].includes(resident)) return null;
    if (resident === 'sun123zxy' && (stopId !== 'center' || sharedGrill)) return null;
    const prompt = resident === 'sun123zxy' ? sunPersona(lang, board) : persona(lang, stopId, sharedGrill);
    if (!prompt) return null;
    const messages = [{ role: 'system', content: prompt }];
    for (const turn of turns) {
      if (!['user', 'assistant'].includes(turn?.role) || messages.at(-1).role === turn.role ||
          typeof turn.content !== 'string' || turn.content.length > 400 || !turn.content.trim()) return null;
      messages.push({ role: turn.role, content: turn.content.trim() });
    }
    return {messages, resident};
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
  const dialogue = await readDialogue(request);
  if (!dialogue) return json({error:'invalid_dialogue'}, 400);
  const {messages, resident} = dialogue;

  const model = env.MINIMAX_MODEL || 'MiniMax-M3.1-Flash';
  const isSun = resident === 'sun123zxy';
  const body = { model, messages, stream:false, max_completion_tokens:isSun ? 2048 : 512, reasoning_split:true };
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
    const reply = choice.message.content.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim().slice(0, isSun ? 800 : 360);
    return reply ? json(resident === 'sun123zxy' ? {reply, resident} : {reply}) : json({error:'provider_error'}, 502);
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
