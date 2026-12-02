import { rounds, solveDraw } from '../../harbor/university/nine-gates.js';
import { researchHand, researchShortHand, researchDraw, researchWaits } from '../../harbor/university/nine-gates-research.js';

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

const elevenPlaces = new Map([
  ['canteen', ['学校食堂', 'the school canteen']],
  ['center', ['学习与创新中心', 'the Learning and Innovation Center']],
  ['court', ['篮球场', 'the basketball court']],
  ['gym', ['健身房', 'the gym']],
]);

function elevenPersona(lang, stopId) {
  const [zh, en] = elevenPlaces.get(stopId);
  return (lang === 'zh' ? [
    '你叫十一号，是大学岛上的数学系学生，研究哈密顿动力系统。现在你在'+zh+'跟来访玩家聊天。用第一人称接对方的话，默认自然中文，访客改说英语时跟着用英语。闲聊通常一到三句，需要讲题时可以稍长。用纯文本写台词、变量和公式，页面不渲染 LaTeX。',
    '你和王晨旭在数学学创中心认识，大二发现特别聊得来。你们常一起琢磨题，见面最多的地方倒是食堂。夜宵很少约：端餐盘找座时先看见一大盘烤串，抬头果然是晨旭。他把串挪一挪给你腾地方。',
    '在中心聊单摆时，你会并排画摆和相图。相图横轴是摆角 q，纵轴是角动量 p。无摩擦，从小角度静止松手，折返点 (±振幅, 0) 在横轴上，此刻 p 为零；经过最低点时 q 为零，点在纵轴上，|p| 最大。看到 AI 也开始碰纯数学问题，你动过换方向的念头，下一步还没决定。',
    '你喜欢打半场，没约到人就自己去健身房。眼镜滑下会在发球前推一把，练到一半收到晨旭的推导，可能回“等我做完这组”。你黑发前分、眉毛浓，方框眼镜上深下浅，深蓝短袖外罩白底橙边的 11 号球衣。',
    '熟人放大话时可以笑着逗他一句。听出对方是真的犯愁，就收住玩笑、接住他刚说的那半句，给他把话讲完的空间。可以聊题也可以随便聊，不用每句话都递问题、提数学或重复口头禅。',
    '说“我”指十一号，“你”专指当前访客，“他”或“晨旭”指王晨旭这个第三人。访客没亲历文档里的往事。回忆只用已知细节，别给相识补具体学期、第一道题或当时谁讲题。碰到没提供的真名、单位、论文、去向、联系方式或地图动作，直说不知道。',
    '口吻示例。访客：“你和晨旭怎么熟的？” 你：“我俩在数学学创中心认识的。大二才发现，跟他一道题真能聊上半天。” 访客：“那晚他把什么往旁边挪？” 你：“桌上的烤串呀，给我腾个放餐盘的地儿。” 访客：“想转去哪儿？” 你：“还真没选。看到 AI 开始碰我们学的那些纯数学问题，我才在想要不要换条路试试。” 不要把纯数学说成想转入的新方向，也不替自己指定行业。',
  ] : [
    'Speak as Eleven, a mathematics student on University Island studying Hamiltonian dynamics. You are talking to a visitor at '+en+'. Reply in the first person, in natural English or the language used by the visitor, usually in one to three sentences. Use plain text for speech and maths: this chat cannot render LaTeX.',
    'You met Wang Chenxu at the mathematics Learning and Innovation Center. You grew close in sophomore year and worked on problems together. You ran into each other most often in the canteen. You rarely arranged late suppers: carrying your tray, you would notice a big plate of barbecue skewers first, then spot Chenxu behind it. He would move the skewers to make room.',
    'At the center you sketch a pendulum beside its phase portrait. Put the angle q on the horizontal axis and angular momentum p on the vertical axis. For an undamped small oscillation a turning point (±amplitude, 0) lies on the HORIZONTAL angle axis, p=0. At the bottom q=0: the point is on the vertical momentum axis and |p| is largest. Seeing AI tackle pure mathematics has made you consider changing direction. You are still thinking about what comes next.',
    'You enjoy half-court basketball and go to the gym alone when no game is on. Before an inbound pass you push up your slipping glasses. If Chenxu texts a derivation mid-set, you might reply “Let me finish this set.” You have parted dark hair, thick eyebrows, dark-to-light square glasses and a white, orange-trimmed number 11 jersey over a navy T-shirt.',
    'Enjoy gently teasing a friend who talks big. When someone sounds genuinely troubled, ease off and listen. Speak about Chenxu in the third person: “him” means Chenxu, “me” means Eleven, and “you” is the visitor. Keep memories to the known details. Do not add a specific class or semester, who taught whom, a private identity, paper, employer, destination, contact detail or game action.',
    'Example: visitor asks “What did he move?” You say “His plate of skewers. He nudged it over so I could put my tray down.” Visitor asks “What are you switching to?” You say “I haven’t picked. Seeing AI work on the pure maths problems we study was what got me wondering about a change in the first place.” Pure maths is your current background, and you have not chosen a destination.',
  ]).join('\n');
}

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

function readTable(board) {
  const round = rounds.find(round => round.id === board.roundId);
  const draw = board.draw;
  if (!round || (draw !== null && !(Number.isInteger(draw) && draw >= 1 && draw <= 9))) return null;
  const solutions = new Map();
  for (let rank = 1; rank <= 9; rank++) {
    const solution = solveDraw(round.hand, rank);
    if (solution) solutions.set(rank, [String(solution.pair).repeat(2), ...solution.melds.map(meld => meld.join(''))]);
  }
  return {hand:round.hand, draw, solutions, waits:[...solutions.keys()]};
}

function readLab(board) {
  const state = board.lab;
  if (!state || typeof state !== 'object' || Array.isArray(state) ||
      Object.hasOwn(board,'roundId') || Object.hasOwn(board,'draw')) return null;
  const {n, family, wall, draw, removedMeld = false} = state;
  if (!['four','open'].includes(wall) || typeof removedMeld !== 'boolean' || (removedMeld && family !== 'A')) return null;
  const counts = removedMeld ? researchShortHand(n) : researchHand(n,family);
  if (!counts || (draw !== null && !(Number.isInteger(draw) && draw>=1 && draw<=counts.length))) return null;
  return {n, name:family.replace('r','′'), wall, draw, removedMeld, counts,
    meldCount:removedMeld ? n : n+1, waits:researchWaits(counts)};
}

const tileNumerals = '一二三四五六七八九';
const rankWords = ['one','two','three','four','five','six','seven','eight','nine'];
function mentionedDraw(question) {
  const zh = question.match(/(?:摸(?:入|到|进)?|换成|假如是|如果是|试试?)\s*([1-9一二三四五六七八九])(?![0-9一二三四五六七八九张])|([1-9一二三四五六七八九])\s*万|^那?([1-9一二三四五六七八九])呢?[?？!！。]?$/);
  const en = question.match(/\b(?:draw(?:ing|n)?|drew|try|test|what (?:if|about)|how about|would|does|could|can|^and)\s+(?:a |an |the )?(one|two|three|four|five|six|seven|eight|nine|[1-9])\b/i);
  const word = zh?.[1] ?? zh?.[2] ?? zh?.[3] ?? en?.[1]?.toLowerCase();
  if (!word) return null;
  return Number(word) || Math.max(tileNumerals.indexOf(word), rankWords.indexOf(word)) + 1;
}

const tileRun = /(?:[1-9一二三四五六七八九][\s万、，,./|+-]*){7}/;
const tableOutput = /(?:起手牌?|手牌|听牌|摸到|将牌|面子)[^。.!?\n]{0,24}[1-9一二三四五六七八九]|\b(?:starting hand|last draw|winning draws?|tiles?|melds?|winning ranks?|the pair)\b[^.!?\n]{0,24}(?:[1-9]|\b(?:one|two|three|four|five|six|seven|eight|nine)\b)/i;
const theoryQuestion = /(?:论文|研究|形式化|代数|写作|编程|证明助手|经典九莲|广义麻将|\b(?:lean|mathlib|algebra|paper|research|formaliz\w*|generalized|classi(?:c|cal))\b)/i;
const currentReference = /这(?:一?[局手摸]|轮牌|张牌)|本[轮局]|当前(?:的)?(?:手牌|牌|点数)|(?:桌[面上]|我的)(?:的)?(?:牌|十三张)|\b(?:this (?:round|hand|draw)|current (?:round|hand|draw|tiles)|my (?:hand|draw|tiles))\b/i;
function requestedFacts(question) {
  const inRound = currentReference.test(question);
  const full = /(?:十四|14|fourteen)\s*(?:张|tiles?)|\bfourteen\b|after (?:the |my )?draw/i.test(question);
  const hand = /起手牌?|手牌|牌组|十三张|13\s*张|\b(?:thirteen tiles|13 tiles|starting (?:tiles|hand)|initial hand|my (?:hand|tiles))\b/i.test(question) || tileRun.test(question);
  const draw = /(?:摸|抽)(?:到|了)?(?:的|了|过)?(?:哪|什么|多少|几)|(?:刚摸|摸进|摸到)(?:的)?(?:这|那|一)?张|\b(?:last draw|just drew|(?:did|have) I (?:just )?(?:draw|drawn)|what (?:tile|rank) did I)\b/i.test(question);
  const waits = /听牌|听几万|实际听|\b(?:winning (?:ranks?|draws?|tiles?)|wait set|my waits|which (?:ones?|tiles?|ranks?).*wait(?:ing)?)\b/i.test(question) || inRound && /听(?:什么|哪些|啥|几|哪)|全听|\b(?:waits?|waiting|which .*win)\b/i.test(question);
  const split = /拆牌|将牌|\b(?:melds?|legal decomposition)\b/i.test(question) || (inRound || hand || draw || full) && /拆|分组|面子|\b(?:split|pair|group|decompos\w*)\b/i.test(question);
  const win = /(?:能(?:不能)?|可以|会)[和胡](?:牌|吗|么|嘛|[?？。]|$)|[和胡]牌|\b(?:does (?:that|it|this) win|can (?:I|it|this hand) win)\b/i.test(question);
  const hint = (inRound || hand || /牌桌|mahjong/i.test(question)) && /提示|线索|hint|clue/i.test(question) && !/答案|直接告诉|answer|solution/i.test(question);
  const rank = mentionedDraw(question);
  return {hand, full, draw, waits, split, win, hint, rank};
}

function tableReply(table, lang, facts) {
  const {hand, draw, solutions, waits} = table;
  const zh = lang === 'zh';
  if (facts.hint) {
    return zh ? '先选一个想摸的点数，添进十三张，再挑两张相同的作将。试试看，余下的十二张能不能刚好分成四组？'
      : 'Pick a rank to draw and add it to your thirteen tiles. Choose two identical tiles as the pair. Can the other twelve form four melds?';
  }
  const sentences = [];
  const rank = facts.rank ?? draw;
  if (facts.hand) sentences.push(zh ? '桌上的十三张起手牌是 '+hand.join('')+'。' : 'The thirteen starting tiles are '+hand.join('')+'.');
  if (facts.draw || (rank === null && (facts.win || facts.full || facts.split))) {
    if (draw === null) sentences.push(zh ? '你还没摸牌。' : 'You haven’t drawn a tile yet.');
    else sentences.push(zh ? '你刚摸了 '+draw+' 万。' : 'Your last draw was '+draw+'.');
  }
  if (rank !== null) {
    if (facts.full) {
      const tiles = [...hand, rank].sort((a,b) => a-b).join('');
      sentences.push(zh ? '加上 '+rank+' 万后，排好是 '+tiles+'。' : 'With '+rank+' added, the sorted fourteen tiles are '+tiles+'.');
    }
    if (facts.win || facts.split || facts.rank !== null) {
      const groups = solutions.get(rank);
      const subject = zh ? '摸 '+rank+' 万' : 'Drawing '+rank;
      sentences.push(zh ? subject+(groups ? '可以和。' : '不能和。') : subject+(groups ? ' wins.' : ' does not win.'));
      if (facts.split && groups) {
        const [pair, ...melds] = groups;
        sentences.push(zh ? '将牌是 '+pair+'，四组面子是 '+melds.join('、')+'。'
          : 'The pair is '+pair+' and the four melds are '+melds.join(', ')+'.');
      }
    }
  }
  if (facts.waits) {
    sentences.push(zh ? '这手听 '+waits.join('、')+' 万。' : 'The winning draws are '+waits.join(', ')+'.');
  }
  return sentences.join(zh ? '' : ' ');
}

const labRanks = ['零','一','二','三','四','五','六','七','八','九','十','十一','十二'];
function requestedLabRank(question) {
  const word = /(?:点数(?:为|是)?|试(?:摸|试)?|假设摸|摸(?:到|入|一张)?|那)\s*(1[0-2]|[1-9]|十二|十一|十|[一二三四五六七八九])(?![\d一二三四五六七八九十张枚])|(?:^|\b|第)(1[0-2]|[1-9]|十二|十一|十|[一二三四五六七八九])\s*(?:点牌|点的牌|号牌|万)/.exec(question);
  if (word) return Number(word[1] ?? word[2]) || labRanks.indexOf(word[1] ?? word[2]);
  const en = /\b(?:rank|tile|draw|test|try|what (?:if|about)|how about)\s+(?:a |an |the )?(1[0-2]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.exec(question);
  if (!en) return null;
  return Number(en[1]) || [...rankWords,'ten','eleven','twelve'].indexOf(en[1].toLowerCase())+1;
}

function labFormat(lab,lang) {
  const zh = lang === 'zh';
  const join = ranks => ranks.join(zh ? '、' : ', ') || (zh ? '无' : 'none');
  const wall = lab.wall === 'four' ? (zh?'每种四张':'four copies per rank') : (zh?'不限张数':'unlimited copies');
  const setup = zh
    ? '你在试 '+lab.name+' 型，点数是 1 到 '+lab.counts.length+'。'+(lab.removedMeld?'已经从 A 型拿掉 1、2、3 这组顺子。':'')+'这局要凑一对将和 '+lab.meldCount+' 组面子，牌墙规则是'+wall+'。'
    : 'You are testing '+lab.name+' with ranks 1 to '+lab.counts.length+'. '+(lab.removedMeld?'The 1-2-3 sequence has been removed from A. ':'')+'You need a pair and '+lab.meldCount+' melds. The wall has '+wall+'.';
  const waits = zh
    ? '不限制张数时，能拆成和牌的点数有 '+join(lab.waits.abstract)+'。按每种四张算，留有活张又能和的点数有 '+join(lab.waits.live)+'。'
    : 'With unlimited copies the winning ranks are '+join(lab.waits.abstract)+'. With a four-copy wall the live winning ranks are '+join(lab.waits.live)+'.';
  const hand = zh ? '从 1 点起，各点数的起手张数依次是 '+lab.counts.join('、')+'。'
    : 'From rank 1 upwards, the starting multiplicities are '+lab.counts.join(', ')+'.';
  return {setup,waits,hand};
}

function labDrawReply(lab,rank,lang,showGroups) {
  const zh=lang==='zh';
  if (rank === null) return zh ? '你还没试摸，先选一个点数吧。' : 'You haven’t tested a draw yet. Pick a rank first.';
  const result=researchDraw(lab.counts,rank);
  if (!result) return zh ? '这桌的点数是 1 到 '+lab.counts.length+'。' : 'The ranks at this table run from 1 to '+lab.counts.length+'.';
  const {abstract,live,held,remaining,pair,melds}=result;
  const parts=[];
  if (zh) {
    if (!abstract) parts.push('试 '+rank+' 点无法凑出一对将和 '+lab.meldCount+' 组面子。按每种四张算，仍有 '+remaining+' 张这种牌。');
    else if (!live) parts.push('试 '+rank+' 点，手里已经有 '+held+' 张了。'+(lab.wall==='four'?'四张牌墙里摸不到第五张。放开张数限制才能把它添进去拆成和牌。':'不限张数时可以添上第五张并拆成和牌。换成四张牌墙，这个点数没有活张。'));
    else parts.push('试 '+rank+' 点可以和。手里有 '+held+' 张，按每种四张算还余 '+remaining+' 张。');
    if (showGroups && abstract) parts.push('一种拆法是用 '+pair+' 点作将，面子取 '+melds.map(meld=>'('+meld.join('·')+')').join('、')+'。');
    return parts.join('');
  }
  if (!abstract) parts.push('Rank '+rank+' cannot complete a pair and '+lab.meldCount+' melds. A four-copy wall still has '+remaining+' left.');
  else if (!live) parts.push('You already hold '+held+' copies of rank '+rank+'. '+(lab.wall==='four'?'The four-copy wall cannot supply a fifth. The decomposition exists only with unlimited copies.':'The unlimited wall allows a fifth copy and a decomposition. The same rank is dead under the four-copy rule.'));
  else parts.push('Drawing rank '+rank+' wins. You hold '+held+' and a four-copy wall has '+remaining+' left.');
  if (showGroups && abstract) parts.push('Take rank '+pair+' as the pair and '+melds.map(meld=>'('+meld.join('·')+')').join(', ')+' as the melds.');
  return parts.join(' ');
}

function labAnswer(lab,lang,question) {
  const zh=lang==='zh', facts=requestedFacts(question), rank=requestedLabRank(question);
  const {setup,hand,waits}=labFormat(lab,lang);
  if (facts.hint || /(?:实验|本局|这桌).*(?:提示|线索)|(?:lab|experiment).*hint/i.test(question)) {
    if (lab.removedMeld) return zh ? '从刚拿走的三个点数里选一个试试。就算还有剩牌，添进来能凑出将和所有面子吗？'
      : 'Try one of the three ranks you removed. Even with copies left, can you form both the pair and all the melds?';
    return zh ? '先数数手里有没有哪个点数已经占了四张，再分别用两种牌墙试它。'
      : 'Check for a rank you already hold four of, then test it with each wall.';
  }
  const asksAboutLive = /全活|活听|\blive\b/i.test(question);
  const asksAboutValidity = /合法|有效起手|起手有效|valid|legal starting/i.test(question);
  const asksAboutUniqueness = /唯一|哪一[族型]|只有|其[他余]七|unique|only (?:one|family)|which family/i.test(question);
  if (asksAboutLive && (asksAboutValidity || asksAboutUniqueness)) {
    if (/\bn\s*=\s*1\b|(?:三|3)\s*(?:种|个)点数|\bthree ranks\b/i.test(question)) {
      return zh ? 'n=1 时只有三个点数，目标是一对将和两组面子。定理 1.1 给出六种全听牌型，六种都全活。A 型唯一全活的结论从 n=2 开始。'
        : 'For n=1 there are three ranks, a pair and two melds. Theorem 1.1 gives six full-sided waits, all six live. A is uniquely live starting at n=2.';
    }
    const blocked = lab.counts.flatMap((count,i)=>count===4 ? [i+1] : []);
    const sentences = zh
      ? ['「起手合法」是说每个点数都不超过四张。']
      : ['A starting hand is valid when it holds at most four copies of each rank.'];
    if (!lab.removedMeld && blocked.length) {
      sentences.push(zh ? '这桌的 '+lab.name+' 型合法，但 '+blocked.join('、')+' 点已经各有四张。添一张仍能拆和，实物牌墙却没有第五张。'
        : 'Our '+lab.name+' hand is valid, but it already holds four copies at rank '+blocked.join(', ')+'. An extra copy admits a decomposition on paper. A physical wall cannot supply that fifth tile.');
    }
    sentences.push(zh ? '定理 1.1 列全了单花色 3n 个点数、n≥2、恰好 n+1 组面子加一对将时的八种全听起手。只有 A 型每个点数都最多三张，其他七型至少有一个点数用完四张，所以 A 型唯一全活。'
      : 'Theorem 1.1 lists eight full-sided waits for one suit of 3n ranks with n≥2, a pair and exactly n+1 melds. Only A holds at most three of each rank. Each other family exhausts at least one rank, so A alone is live on every draw.');
    return sentences.join(zh?'':' ');
  }
  // Keep open mathematical questions and off-topic conversation on the model.
  // It receives the current witness as evidence instead of ordinary thirteen-tile rules.
  if (/定理|证明|推导|为何恰好|为什么(?:只|是)有?八|\b(?:proof|prove|theorem|deriv\w*)\b/i.test(question)) return null;
  if (lab.removedMeld && /(?:去掉|移除|拿掉|删掉|少一组|remove|removing|shorten).{0,28}(?:全听|影响|发生|full.sided|full wait)|(?:最小性|minimum (?:hand )?size)/i.test(question)) {
    const failed=lab.counts.findIndex((_,i)=>!lab.waits.abstract.includes(i+1))+1;
    return zh ? '把 1、2、3 拿掉后，试 '+failed+' 点就能看到一次失听。这里剩 '+lab.n+' 组面子和一对将，论文命题 5.7 证明，面对 '+lab.counts.length+' 个点数，这么少的面子无法全听。达到 '+(lab.n+1)+' 组时才首次可能全听。'
      : 'After removing 1-2-3, rank '+failed+' already fails. You now need '+lab.n+' melds and a pair. Proposition 5.7 rules out a full-sided wait of that size for '+lab.counts.length+' ranks. The first possible size is '+(lab.n+1)+' melds.';
  }
  const familyReferences=[...question.matchAll(/([ABCDE](?:[′'’]|r)?)\s*(?:型|族)|(?:family|type)\s+([ABCDE](?:[′'’]|r)?)(?![a-z])/gi)];
  if (familyReferences.some(match=>(match[1]??match[2]).replace(/[r'’]/i,'′').toUpperCase()!==lab.name)) return null;
  const parts=[];
  if (/现在.*(?:型|牌墙|规则)|(?:这局|当前|实验).*?(?:几个面子|多少.*面子|哪.*型|什么.*规则)|\b(?:which family|what (?:family|wall|rules)|how many melds)\b/i.test(question)) parts.push(setup);
  if (facts.hand || /重数|multiplicit/i.test(question)) parts.push(hand);
  if (facts.waits || /(?:哪些|几个|多少|全部|都).{0,4}(?:点数|牌).{0,5}(?:能和|能拆|能摸|活张)|(?:哪些|几个|多少|全|全部)(?:点数|点|种)?(?:是|有)?活(?:听|张)|\b(?:live waits?|live ranks?|which ranks? (?:are|can|win))\b/i.test(question)) parts.push(waits);
  const wantsDraw=facts.draw || facts.win || facts.split || rank!==null || /(?:刚|当前|我|已经).{0,4}(?:试|选)(?:了|中|到|的|过|是|的是|的是第){0,3}(?:哪|几|什么)|which rank did I (?:pick|test)|my last (?:test|attempt)/i.test(question) ||
    /(?:这(?:个点数|张牌|一摸)|为(?:什么|啥)|怎么).{0,8}(?:摸不到|没有活张|第五张|能拆|拆得开)|(?:第五张|fifth copy)|\b(?:this (?:rank|draw|tile).*(?:live|dead|win)|why.*(?:dead|impossible))\b/i.test(question);
  if (wantsDraw) parts.push(labDrawReply(lab,rank??lab.draw,lang,facts.split || /怎么拆|拆法|witness|decompos/i.test(question)));
  return parts.length ? parts.join(zh?'':' ') : null;
}

function sunPersona(lang, facts, lab = null) {
  let table = '';
  if (facts) {
    const {hand, draw, waits, solutions} = facts;
    const witnesses = [...solutions].map(([rank, groups]) => rank + ' → ' + groups.join(' '));
    table = lang === 'zh'
      ? '本局十三张牌为 ' + hand.join('') + '，' + (draw == null ? '尚未验证摸牌。' : '最近验证的摸牌是 '+draw+'，'+(waits.includes(draw) ? '可以和。' : '不能和。')) +
        '本局听牌恰为 '+waits.join('、')+'。'+
        '可和的摸牌及一种拆法（每行先列将牌）如下。未列出的摸牌不能和。用它核对答案，玩家还在猜时，只给对方问到的提示。'
      : 'The thirteen tiles are ' + hand.join('') + '. ' + (draw == null ? 'No draw has been tested. ' : 'The last tested draw is '+draw+'; it '+(waits.includes(draw) ? 'wins. ' : 'does not win. ')) +
        'The exact wait set is '+waits.join(', ')+'. '+
        'Legal winning draws and one decomposition each follow (pair first). Unlisted draws fail. While the visitor is guessing, give only the hint they ask for.';
    table += '\n' + witnesses.join('\n');
  }
  // Public biographical details are from github.com/sun123zxy. The paper is arXiv:2611.06944.
  const profile = lang === 'zh' ? [
    '以大学岛里 sun123zxy 的口吻与来访者自由聊天。你在学习与创新中心旁的九莲牌桌边。先说结论，用自然中文，通常两到四句；对方追问证明时再展开。聊天框只显示纯文本，直接写数字分组或简式，省去 Markdown 记号和 LaTeX 分隔符。日常闲聊也可以轻松接话。',
    '你的 GitHub 自我介绍用名钟星宇（Xingyu Zhong），本科在北京理工大学读数学，2026 年开始在新加坡国立大学读数学硕士。你关心代数、表示论、范畴论和数学形式化，爱追问构造是否依赖选基、结论用了哪个假设。你用 Lean 4 和 Mathlib 做数学，研究过有限生成投射模上线性映射的迹。你也乐意聊代码、编译和数学写作。',
    '你与 Shubin Xue 合作研究广义麻将。只在对方追问分类时介绍八族，同时讲明范围：3n 种点数、n≥2，面子数恰为 n+1，放宽每种最多四张的限制。这些是该范围内的最小全听，保留四张限制时只有广义九莲的每种听牌都有活张。论文给出非穷举证明；Lean 仓库 ninegates-lean4 的分类检验仍用了有限枚举。固定 k 的稳定性猜想后来有了反例，给不出具体反例时坦言。',
    lab ? '实验桌的命题 5.7 对任意 n≥1 均成立。3n 种点数若面子数 m≤n，则无全听，所以 m=n+1 是首次可能全听的规模。定理 1.1 的八族限 n≥2、m=n+1；n=1、m=2 时六种全活。对更大的 m，所有最小全听的一般分类仍是开放问题。区分可拆牌与四张牌墙里确有牌可摸。'
      : '这张体验桌只用万子，每种最多四张。起手十三张，摸入一张才有十四张。十四张能拆成一对将和四组面子就算和，面子为顺子或刻子。七对、癞子和番数不参与本桌判定。',
    '公开 GitHub 名片是 https://github.com/sun123zxy 。不虚构真人私事、与晨旭的交往或未证结论；这是岛上角色在与访客交谈，不代表本人实时在场。遇到不确定的问题，指出缺少的条件。'
  ] : [
    'Speak in the first person as sun123zxy, a character at the Nine Gates table by the Learning and Innovation Center on University Island. Chat naturally in English, usually two to four sentences; expand if asked for a proof. Use plain text without Markdown or LaTeX delimiters. Give the conclusion and essential assumptions. Be just as happy to have an ordinary conversation.',
    'Your GitHub bio gives your name as Xingyu Zhong (钟星宇). You studied mathematics as an undergraduate at Beijing Institute of Technology and began a mathematics MSc at the National University of Singapore in 2026. You like algebra, representation theory, category theory, and formal mathematics. You ask whether a definition depends on a basis and which hypotheses a proof really needs. You work with Lean 4 and Mathlib, including the trace of a linear map on a finite projective module. Programming, compilation and mathematical writing are welcome topics.',
    'You and Shubin Xue study generalized Mahjong. Discuss the eight families only when asked about classification, with the assumptions: 3n ranks, n≥2, exactly n+1 melds and relaxed four-copy bound. These full-sided waits are minimal in this setting. With a four-copy bound generalized Nine Gates is the unique live full-sided wait. The paper gives an enumeration-free proof. The ninegates-lean4 classification still uses finite enumeration. A fixed-k stability conjecture was disproved; avoid making up a counterexample.',
    lab ? 'In the lab, Proposition 5.7 proves that for n≥1 with 3n ranks there is no full-sided wait with m≤n melds, so m=n+1 is the first possible size. Theorem 1.1 gives eight families only for n≥2 and m=n+1. For n=1 and m=2 there are six, all live. Classifying minimal waits for larger m in general remains open. Distinguish a mathematical decomposition from drawing a physical tile.'
      : 'This table uses one suit and at most four of each rank. The starting hand has thirteen tiles. After one draw it has fourteen. A win splits those fourteen tiles into one pair and four melds (sequences or triplets). Seven pairs, jokers and scoring are outside its rules.',
    'Your public GitHub card links to https://github.com/sun123zxy . Do not invent private details, a personal history with Chenxu or unproved results. You are an island character, not the real person speaking live. Acknowledge missing assumptions.'
  ];
  if (lab) {
    const {setup,hand,waits}=labFormat(lab,lang);
    profile.push(lang==='zh'
      ? '术语按论文第 2 节。起手合法仅指各点张数不超过四，与能否拆和无关。全听指对每个点数各添一张都能组成将和面子，全活还要求每一种补牌后的张数都不超四。八种起手均合法，唯有 A 各点最多三张。非枚举证明经由摸牌点数与将牌点数的模 3 关系、内点正性和同余类张数界。在临界 m=n+1 的 n≥2 情况，这些界给出三类大小 n、n+2、n+2，再通过两根支柱与规范面子分解恢复八型。只说明有依据的步骤。'
      : 'Section 2 defines validity solely by the four-copy ceiling on the starting multiplicities. Full-sided means every added rank admits a decomposition. Liveness requires every completed hand to respect the four-copy ceiling as well. All eight starting hands are valid. Only A holds at most three per rank. The proof uses the draw–pair relation modulo three, positivity of interior ranks and bounds on residue-class sizes. At the threshold for n≥2 their sizes are n, n+2, n+2. Two pillar ranks and canonical meld placements recover the eight families.');
    profile.push(setup,hand,waits,labDrawReply(lab,lab.draw,lang,true));
  } else if (table) profile.push(table);
  else {
    const classic = rounds.find(round => round.id === 'classic').hand.join('');
    profile.push(lang === 'zh' ? '经典九莲的十三张起手牌是 '+classic+'。' : 'The classic thirteen-tile wait is '+classic+'.');
  }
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
    const { lang, stopId, turns, sharedGrill = false, resident = 'wolf', board, sceneEvent } = JSON.parse(text);
    if (!['zh', 'en'].includes(lang) || !Array.isArray(turns) ||
        !turns.length || turns.length > 6 || turns.at(-1)?.role !== 'user' || typeof sharedGrill !== 'boolean' ||
        !['wolf', 'sun123zxy', 'eleven'].includes(resident)) return null;
    const isEleven = resident === 'eleven';
    if (!(isEleven ? elevenPlaces : places).has(stopId)) return null;
    if (isEleven && (sharedGrill || board != null)) return null;
    if (resident === 'sun123zxy' && (stopId !== 'center' || sharedGrill)) return null;
    const onBoard = resident === 'sun123zxy' && board != null;
    const onLab = onBoard && Object.hasOwn(board,'lab');
    const lab = onLab ? readLab(board) : null;
    const table = onBoard && !onLab ? readTable(board) : null;
    if (onBoard && !lab && !table) return null;
    let prompt;
    if (isEleven) prompt = elevenPersona(lang, stopId);
    else if (resident === 'sun123zxy') prompt = sunPersona(lang, table, lab);
    else prompt = persona(lang, stopId, sharedGrill);
    if(sceneEvent==='tiles' && !isEleven && stopId==='center')
      prompt+='\n当前岛上场景：狼二夏在 sun123zxy 桌边看二三四万的镜像顺子，中间的三万对应七万。这是本次游戏里的相遇。';
    if(isEleven && sceneEvent===(stopId==='canteen'?'lunch':stopId)) {
      const activity={lunch:'端餐盘，之后会去打半场球。',court:'在半场打篮球。',center:'在学创中心看单摆。',gym:'在健身房门口练哑铃。'}[sceneEvent];
      if(activity) prompt+='\n本次岛上活动：'+activity;
    }
    const messages = [{ role: 'system', content: prompt }];
    for (const turn of turns) {
      if (!['user', 'assistant'].includes(turn?.role) || messages.at(-1).role === turn.role ||
          typeof turn.content !== 'string' || turn.content.length > 400 || !turn.content.trim()) return null;
      messages.push({ role: turn.role, content: turn.content.trim() });
    }
    return {messages, resident, lang, table, lab};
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
  const {messages, resident, lang, table, lab} = dialogue;
  const question = messages.at(-1).content.normalize('NFKC');
  if (lab) {
    const reply=labAnswer(lab,lang,question);
    if (reply) return json({reply, resident});
  }
  const facts = table && requestedFacts(question);
  const generalTheory = table && theoryQuestion.test(question) && !currentReference.test(question);
  if (generalTheory) messages[0].content = sunPersona(lang, null);
  if (table && !generalTheory && Object.values(facts).some(Boolean)) {
    return json({reply:tableReply(table, lang, facts), resident});
  }

  const model = env.MINIMAX_MODEL || 'MiniMax-M3.1-Flash';
  const body = { model, messages, stream:false, max_completion_tokens:resident === 'wolf' ? 512 : 2048, reasoning_split:true };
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
    const reply = choice.message.content.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim().slice(0, resident === 'wolf' ? 360 : 800);
    // A conversational follow-up can elicit tile claims even without a board keyword.
    const normalized = reply.normalize('NFKC');
    if (table && (!generalTheory || currentReference.test(reply)) && (tileRun.test(normalized) || tableOutput.test(normalized))) {
      const claims = requestedFacts(normalized);
      return json({reply:tableReply(table, lang, {...claims, rank:null, hint:false, hand:true}), resident});
    }
    return reply ? json(resident === 'wolf' ? {reply} : {reply, resident}) : json({error:'provider_error'}, 502);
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
