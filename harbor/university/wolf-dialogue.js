import { wolfApiEndpoint, requestWolfReply } from './wolf-ai.js';

const topics = {
  maths: {
    match: /数学|谱图|图论|社交网络|math|graph theory|social network/i,
    ask: ['你在看什么数学？', 'What maths are you reading?'],
    say: ['谱图理论。把人画成点，把关系连成线，同一张朋友网就能问出好多问题。比如，随便沿着线走，最容易走到谁那里？', 'Spectral graph theory. Draw each person as a dot and each friendship as a line. If you wander along the lines, whose dot do you keep landing on?'],
    next: ['pagerank', 'cut', 'ramsey'],
  },
  pagerank: {
    match: /page\s*rank|网页排名|随机游走|走到谁|random walk/i,
    ask: ['PageRank 怎么看这件事？', 'How does PageRank see it?'],
    say: ['想象你在网页间散步。大多数时候跟着当前页的一条链接走，偶尔随机跳去别页。走得足够久，你停在每一页的时间占比，就是它的分数。', 'Imagine a walk through web pages. Usually you follow a link on the current page. Occasionally you jump to a random page. After a long walk, the share of time you spend on a page gives its score.'],
    next: ['example', 'jump', 'cut'],
  },
  example: {
    match: /分给|分数怎么|分票|page\s*rank.*(?:例子|示例|example)|(?:例子|示例|example).*page\s*rank|split|divide the score/i,
    ask: ['举个分数怎么传的例子？', 'How does a page pass its score on?'],
    say: ['看 A 和 C。A 只连向 B，C 同时连 B 和 D。假设人现在分别站在 A、C，各走一次链接：A 上的人一定到 B，C 上的人只有一半概率到 B。算分时还得看人原来有多常走到 A 和 C。', 'A links only to B. C links to both B and D. On a link-following step, a walker at A certainly goes to B. A walker at C reaches B only half the time. The full score also depends on how often walkers reach A and C to begin with.'],
    next: ['jump', 'phase', 'dinner'],
  },
  jump: {
    match: /没[有]?出口|随机跳|跳转|困住|dead end|random jump|stuck/i,
    ask: ['为什么要偶尔跳走？', 'Why jump to a random page?'],
    say: ['要是两个网页只互相链接，一路跟链接就会一直在它俩之间打转。偶尔跳一下，别的地方也有机会被走到。', 'Suppose two pages only link to each other. A walker following links would bounce between them forever. An occasional jump gives the rest of the web a chance.'],
    next: ['cut', 'map', 'ramsey'],
  },
  cut: {
    match: /cheeger|瓶颈|割边|两团|bottleneck/i,
    ask: ['Cheeger 不等式在说什么？', 'What does the Cheeger inequality tell you?'],
    say: ['画两团朋友，各自内部熟得很，两团之间却只认识一两个人。随机走动很难从一团挪到另一团。Cheeger 不等式把这种“瓶颈”跟归一化图拉普拉斯矩阵的第二小特征值联系起来。', 'Draw two tight circles of friends with very few friendships between them. A random walker has trouble crossing over. The Cheeger inequality connects a bottleneck like that to the second-smallest eigenvalue of the normalized graph Laplacian.'],
    next: ['pagerank', 'phase', 'friday'],
  },
  phase: {
    match: /相变|随机图|phase transition|random graph/i,
    ask: ['随机图也会相变？', 'Can a random graph have a phase transition?'],
    say: ['拿很多点，每一对点独立地以相同概率连线。平均每点的邻居数从小于 1 变到大于 1 时，大图里会冒出一个装下相当一部分点的连通团。看起来只多了几条线，结果很不一样。', 'Take many dots and connect each pair independently with the same probability. In a large graph, taking the mean number of neighbours from below one to above one is enough for a giant connected component to emerge.'],
    next: ['ramsey', 'pagerank', 'home'],
  },
  ramsey: {
    match: /ramsey|拉姆[齐塞]|六个人|six people/i,
    ask: ['来道六个人的 Ramsey 题？', 'Give me a six-person Ramsey puzzle.'],
    say: ['假设每两个人要么互相认识，要么互相不认识。任意六个人里，总能挑出三个互相认识的，或三个互不认识的。你可以先任挑一个人，看他和另外五个人的关系。', 'Suppose every pair are either mutual acquaintances or strangers. Among six people there must be three mutual acquaintances or three mutual strangers. Pick one person and look at their five relationships.'],
    next: ['proof', 'friday', 'dinner'],
  },
  proof: {
    match: /证[明法]|怎么证|proof|prove it/i,
    ask: ['接下来怎么证？', 'How does the proof finish?'],
    say: ['五个人里至少有三个和他是同一种关系。假设是三个熟人：其中任意两人若相识，就和他组成三个熟人；若都不相识，那三人正好互为陌生人。三个陌生人的情形把两种关系对换就行。', 'At least three of the five have the same relationship to our person. Say they are acquaintances. If any two know each other, those two and our person make the triple. Otherwise the three are mutual strangers. Swap the two relationships for the remaining case.'],
    next: ['phase', 'maths', 'map'],
  },
  friday: {
    match: /周五|星期五|创新|讲题|friday|innovation|teach/i,
    ask: ['什么时候能听你讲题？', 'When do you talk through maths problems?'],
    say: ['周五晚上来学习与创新中心吧。我在创新部讲题，有时周中晚上也会去。想现在试一道？六个人的那题，用一张纸就能画。', 'Come by the Learning and Innovation Center on Friday evening. I go through problems with the group, sometimes on weekday evenings too. Want one now? All you need for the six-person puzzle is a scrap of paper.'],
    next: ['ramsey', 'maths', 'dinner'],
  },
  dinner: {
    match: /火炉火|烤鱼|吃|辣|晚饭|dinner|spicy|food|grill|eat/i,
    ask: ['晚饭想去哪儿？', 'Where would you go for dinner?'],
    say: ['火炉火吧。有时候我和晨旭就在小窝附近碰头，一起过去。烤鱼我也吃，辣度给我留点余地。', 'Huo Lu Huo. Sometimes Chenxu and I meet near his place and go together. Grilled fish works too. Just go easy on the chilli for me.'],
    next: ['home', 'map', 'maths'],
  },
  map: {
    match: /探图|路痴|迷路|带路|神秘|myster|explor|lost|directions/i,
    ask: ['探图的时候会迷路吗？', 'Ever get lost while exploring?'],
    say: ['……会。我喜欢自己去看看地图上那些奇怪的角落。到了才发现没记来时的路。这时候就得重新打开地图了。', '…Sometimes. I like poking around the odd corners of a map on my own. Then I realise I forgot how I got there. That’s when the map comes out again.'],
    next: ['lake', 'home', 'friday'],
  },
  lake: {
    match: /北湖|湖.*鱼|鸭|羊驼|lake|duck|alpaca/i,
    ask: ['北湖有什么值得找的？', 'What should I look for at North Lake?'],
    say: ['可以找两间小屋。一间在湖里，是鸭子的；另一间在岸边，羊驼住在那儿。带路……还是你先看地图吧。', 'Look for two little houses. The ducks have one out on the water. The alpaca has its own on the bank. Directions? Maybe you should check the map first.'],
    next: ['map', 'dinner', 'maths'],
  },
  home: {
    match: /邻居|小窝|在家|游戏|小说|爱好|关系|你是谁|neighbor|neighbour|home|games|novel|who are you/i,
    ask: ['你和晨旭是邻居？', 'You live near Chenxu?'],
    say: ['嗯，我们是朋友，住得也近。空了我爱在自己房间打游戏、看小说。要是都想出门，就约个地方碰头吃饭。', 'Yeah. We’re friends and live near each other. I like gaming or reading novels in my room. If we both feel like going out, we can meet nearby for dinner.'],
    next: ['map', 'dinner', 'friday'],
  },
};

const openings = {
  library: { text: ['这边靠窗。刚好看到一个问题：只知道人和人之间的联系，能不能看出谁更容易被找到？', 'There’s a seat by the window. I was thinking: if all you know is who connects to whom, can you tell who is easier to find?'], next: ['maths', 'pagerank', 'friday'] },
  center: { text: ['来得正好。纸上画六个点，就能讲今天这道题了。你想先猜，还是我先说？', 'Just in time. Six dots on a piece of paper are all we need for this problem. Want to guess first?'], next: ['ramsey', 'friday', 'dinner'] },
  home: { text: ['哦，你也出门了。想约晨旭去火炉火，还是先去探探图？', 'Oh, you’re heading out too. Shall we meet Chenxu for dinner, or explore a bit first?'], next: ['dinner', 'home', 'map'] },
  grill: { text: ['到了。烤鱼可以，辣度你先问问我。今天想聊点什么？', 'Here we are. Grilled fish sounds good. Check with me before picking the chilli level, though.'], next: ['dinner', 'map', 'maths'] },
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createWolfDialogue(lang, appearance = {}) {
  const zh = lang === 'zh';
  const t = (cn, en) => zh ? cn : en;
  const localize = pair => pair[zh ? 0 : 1];
  const name = t('狼二夏', 'Lang Erxia');
  const opening = openings[appearance.stopId] || openings.library;
  const location = {home: t('小窝附近', 'Near home'), center: t('学习与创新中心', 'Learning and Innovation Center'), library: t('学校图书馆', 'University library'), grill: t('火炉火', 'Huo Lu Huo')}[appearance.stopId];
  const section = element('section', 'wolf-conversation');
  section.dataset.wolfDialogue = '';
  const header = element('header', 'wolf-profile');
  const portrait = element('div', 'wolf-portrait');
  const img = element('img');
  img.src = document.body.dataset.base + 'assets/harbor/lang-er-xia.jpg';
  img.alt = t('黑发、方框墨镜的狼二夏', 'Lang Erxia with black hair and square sunglasses');
  portrait.append(img);
  const identity = element('div', 'wolf-identity');
  const heading = element('h2', '', name);
  heading.id = 'wolf-dialogue-title';
  identity.append(heading, element('p', '', t('创新部部长，也是晨旭的邻居。', 'Head of the innovation department and Chenxu’s neighbour.')));
  if (location) identity.append(element('small', 'wolf-location', location));
  header.append(portrait, identity);

  const log = element('div', 'wolf-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', t('对话记录', 'Conversation'));
  log.tabIndex = 0;
  const choices = element('div', 'wolf-topics');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', t('接着聊', 'Conversation topics'));
  const form = element('form', 'wolf-form');
  const input = element('input');
  input.type = 'text'; input.maxLength = 300; input.autocomplete = 'off';
  input.placeholder = t('跟狼二夏说点什么…', 'Your message…');
  input.setAttribute('aria-label', t('给狼二夏的消息', 'Message to Lang Erxia'));
  input.dataset.wolfInput = '';
  const send = element('button', 'wolf-send', t('发送', 'Send'));
  send.type = 'submit'; send.dataset.wolfSend = '';
  form.append(input, send);

  const controls = element('div', 'wolf-ai-controls');
  const stateLabel = element('span', 'wolf-mode', t('预写对话', 'Scripted dialogue'));
  const action = element('button', 'wolf-ai-action');
  action.type = 'button'; action.dataset.wolfAiEnable = '';
  const secondary = element('button', 'wolf-ai-action', t('取消', 'Cancel'));
  secondary.type = 'button'; secondary.hidden = true;
  const status = element('p', 'wolf-ai-status');
  status.setAttribute('role', 'status');
  controls.append(stateLabel, action, secondary, status);
  section.append(header, log, choices, form, controls);
  const endpoint = wolfApiEndpoint();
  let aiTurns = [];
  let lastTopic = '';
  let suggested = opening.next;
  let phase = 'scripted', pending = null, watching = null;

  function line(role, content, generated = false) {
    const entry = element('div', 'wolf-line');
    entry.dataset.speaker = role;
    const speaker = role === 'user' ? t('你', 'You') : generated ? name + ' · ' + t('MiniMax 即兴', 'MiniMax') : name;
    entry.append(element('small', '', speaker), element('p', '', content));
    log.append(entry);
    if (log.childElementCount > 24) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function setTopics(ids) {
    suggested = ids;
    choices.replaceChildren(...ids.map(id => {
      const b = element('button', 'wolf-topic', localize(topics[id].ask));
      b.type = 'button'; b.dataset.wolfTopic = id;
      b.addEventListener('click', () => submit(localize(topics[id].ask), id));
      return b;
    }));
  }
  function scriptedReply(text, explicitTopic) {
    // Match named concepts and locations before broad words like “maths” or “eat”.
    const priority = ['proof', 'jump', 'example', 'pagerank', 'cut', 'phase', 'ramsey', 'lake', 'friday', 'map', 'home', 'dinner', 'maths'];
    let id = explicitTopic || priority.find(key => topics[key].match.test(text));
    if (!id && /然后|讲下去|继续|为什么|举个例|比如|how so|why|example|tell me more|go on/i.test(text)) {
      id = lastTopic ? topics[lastTopic].next[0] : suggested[0];
    }
    if (id) {
      lastTopic = id;
      line('assistant', localize(topics[id].say));
      setTopics(topics[id].next);
    } else {
      const greeting = /^(你好[呀啊]?|嗨|哈[喽啰]|hi|hey|hello)[!！.。\s]*$/i.test(text.trim());
      line('assistant', greeting ? localize(opening.text) :
        t('嗯，这个我还没想好。要不聊我熟一点的？比如图上的随机游走，或者晚饭去哪儿。', 'Hmm. I don’t have much on that one. Shall we try something I know, like a random walk on a graph, or where to go for dinner?'));
      setTopics(greeting ? opening.next : ['pagerank', 'dinner', 'map']);
    }
  }
  function displayMode(note = '') {
    const live = phase === 'live' || phase === 'answering';
    stateLabel.textContent = live ? t('MiniMax 即兴对话', 'MiniMax dialogue') : t('预写对话', 'Scripted dialogue');
    action.hidden = !endpoint;
    action.textContent = {
      scripted: t('试用 MiniMax 聊天', 'Try MiniMax chat'),
      consent: t('同意并开启', 'Agree and enable'),
      live: t('回到预写对话', 'Switch to scripted dialogue'),
      answering: t('停止生成', 'Stop generating'),
    }[phase];
    secondary.hidden = phase !== 'consent';
    status.textContent = note;
    send.disabled = phase === 'answering';
    for (const b of choices.children) b.disabled = send.disabled;
    form.setAttribute('aria-busy', String(send.disabled));
  }
  function stopAI(note = '') {
    pending?.abort(); pending = null;
    aiTurns = [];
    watching?.(); watching = null;
    phase = 'scripted'; displayMode(note);
  }
  function lifecycle() {
    if (watching) return;
    const modal = section.closest('dialog');
    const leave = () => stopAI();
    const observer = new MutationObserver(() => { if (!section.isConnected) leave(); });
    observer.observe(document.body, { childList: true, subtree: true });
    modal?.addEventListener('close', leave);
    window.addEventListener('pagehide', leave);
    watching = () => {
      observer.disconnect();
      modal?.removeEventListener('close', leave);
      window.removeEventListener('pagehide', leave);
    };
  }
  async function submit(raw, topic) {
    const message = raw.trim().slice(0,300);
    if (!message || phase === 'answering') return;
    line('user', message);
    if (phase !== 'live') { scriptedReply(message, topic); return; }
    const request = pending = new AbortController();
    const history = [...aiTurns, {role: 'user', content: message}];
    phase = 'answering'; displayMode(t('狼二夏在想…', 'Lang Erxia is thinking…'));
    try {
      const response = await requestWolfReply({endpoint, lang, stopId: appearance.stopId, turns: history, signal: request.signal});
      if (request.signal.aborted) return;
      line('assistant', response, true);
      aiTurns = [...history, {role: 'assistant', content: response.slice(0,300)}].slice(-4);
      if (topic) setTopics(topics[topic].next);
      pending = null; phase = 'live'; displayMode();
    } catch (error) {
      if (request.signal.aborted) return;
      let note = t('暂时连不上 MiniMax，已切回预写对话。', 'MiniMax is unavailable. Scripted dialogue is ready.');
      if (error.status === 429) note = t('这会儿聊天额度已用完。可以稍后再试，或先继续预写对话。', 'The chat limit has been reached. Try again later or continue with scripted dialogue.');
      if (error.name === 'TimeoutError' || error.status === 504) note = t('MiniMax 回复超时，已切回预写对话。', 'MiniMax took too long to respond. Scripted dialogue is ready.');
      stopAI(note);
      scriptedReply(message, topic);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!input.value.trim() || phase === 'answering') return;
    const value = input.value; input.value = '';
    submit(value);
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.isComposing) event.preventDefault();
  });
  action.addEventListener('click', () => {
    if (phase === 'scripted' && endpoint) {
      phase = 'consent';
      displayMode(t('开启后，每次会把本次 AI 对话中最近最多 5 条消息经大学岛服务发送给 MiniMax。先前的预写对话只留在这里。', 'If you enable chat, the island service sends up to five recent messages from this AI conversation to MiniMax per reply. Earlier scripted messages stay here.'));
    } else if (phase === 'consent') {
      lifecycle();
      phase = 'live'; displayMode(t('可以自由提问。MiniMax 会以游戏角色的口吻回答。', 'Ask a question. MiniMax will improvise in character.'));
    } else {
      stopAI();
    }
  });
  secondary.addEventListener('click', () => stopAI());
  line('assistant', localize(opening.text));
  setTopics(opening.next);
  displayMode();
  return section;
}
