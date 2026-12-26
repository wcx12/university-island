import { requestResidentReply, wolfApiEndpoint, chatNotice } from './wolf-ai.js';

const openings = {
  canteen: ['这儿还能坐。看见那盘串了吗？我有时候先认出晨旭的夜宵，才认出他。', 'There’s a seat here. See that plate of skewers? Sometimes I spot Chenxu’s supper before I spot him.'],
  center: ['来，帮我看一眼。我在这边画摆，那边画它每一刻的摆角和动量。', 'Come take a look. I’ve got a pendulum on this side and its angle and momentum on the other.'],
  court: ['接着！……好，球先放我这儿。你是来打半场，还是找我说点事？', 'Catch! All right, I’ll hold the ball. Here for a half-court game, or did you want a word?'],
  gym: ['等我做完这组。……好了，你刚才想说什么？', 'Let me finish this set. … All yours. What was on your mind?'],
};

const topics = [
  {
    match: /犯愁|焦虑|烦恼|难受|难过|发愁|压力|好累|心里.{0,3}(堵|烦)|不开心|没考好|\b(stressed|anxious|worried|overwhelmed|sad|upset)\b/i,
    replies: [
      ['我听着。你刚才说到最难受的那一段，好像停了一下。想从那儿往下讲吗？', 'I’m listening. It sounded like there was more to the part that’s been bothering you. Want to start there?'],
      ['行，我先不插嘴。你是想让我帮着想办法，还是就想找个人坐一会儿？', 'I’ll let you finish. Want another pair of eyes on it, or would it help just to have some company?'],
    ],
  },
  {
    match: /谁是你|你是谁|叫.{0,3}名字|狼二夏|sun123zxy|\b(who are you|your name|lang erxia)\b/i,
    replies: [['叫我十一号就行，穿白橙球衣那个。我学数学，平时跟晨旭在学创中心聊题。', 'Call me Eleven. White jersey, orange trim. I study maths and work through problems with Chenxu over at the center.']],
  },
  {
    match: /怎么认识|认识.{0,4}(晨旭|多久)|怎么.{0,4}熟|怎么.{0,4}朋友|交情|大二|晨旭.{0,8}(关系|认识)|\b(friendship|friends|met chenxu|meet chenxu)\b|\b(?:how|where|when)\b.{0,45}\b(?:you two|you both|chenxu|you guys)\b.{0,30}\b(?:meet|met|get to know|known)\b/i,
    replies: [
      ['我们是在数学学创中心认识的。大二才熟起来，有道题没想完，下回见面就能接着说。后来反倒是在食堂碰面最多。', 'We met at the maths center and got close in our second year. We could pick up an unfinished problem the next time we met. These days we run into each other most in the canteen.'],
      ['他要是说“这题肯定行”，我会先笑他一句。真卡住了，我倒想听听他刚才略过去的那一步。', 'If he says a problem is in the bag, I’ll give him a hard time. When he actually gets stuck, I want to hear the step he skipped.'],
    ],
  },
  {
    match: /转行|转方向|换方向|以后.{0,6}想做|未来规划|人工智能|\b(ai|change fields?|switch fields?|career)\b/i,
    replies: [
      ['看到 AI 开始碰我们学的纯数学问题，我也有点想换个方向试试。换去哪儿？这步我还真没想定。', 'Seeing AI tackle questions we study in pure maths has made me curious about changing direction. Which direction? I honestly haven’t worked that out.'],
      ['我跟晨旭聊起过这件事。眼下我还是在琢磨哈密顿系统，下一站还没个准数。你也碰上类似的岔路了？', 'I’ve talked it over with Chenxu. I’m still working on Hamiltonian systems while I think. Are you at a similar crossroads?'],
    ],
  },
  {
    match: /单摆|摆角|动量|相图|相轨|哈密顿|研究|数学|能量|\b(pendulum|momentum|hamiltonian|maths?|research|energy|phase portrait)\b/i,
    replies: [
      ['我研究哈密顿动力系统。拿单摆说，只告诉你它现在偏了多少，你猜得到它往哪边走吗？还得看动量。我喜欢把这两个量合成图上的一个点。', 'I study Hamiltonian dynamics. If I only tell you a pendulum’s angle, can you tell which way it’s going? You need its momentum too. Put those together and you get a point in a phase portrait.'],
      ['试着从右边松手。摆到最低点时角度是零，动量的绝对值却最大。等它从左边回来，又是角度零，这回动量的符号反过来了。', 'Release it from the right. At the bottom its angle is zero and the magnitude of its momentum is largest. When it returns from the left, the angle is zero again, but the momentum has the opposite sign.'],
    ],
  },
  {
    match: /健身|练一组|做完这组|训练|推导|\b(gym|lift|workout|set|derivation)\b/i,
    replies: [['没约到球也没事，我自己去练一会儿。晨旭有时偏挑这时候发一页推导，我只能先回他：“等我做完这组。”', 'If I can’t get a game, I go to the gym. Chenxu sometimes sends a whole page of maths in the middle of a set. “Let me finish this one” is all he gets till I’m done.']],
  },
  {
    match: /篮球|球衣|打球|半场|传球|投篮|眼镜|球场|\b(basketball|jersey|glasses|shoot|hoop|pass the ball|court)\b/i,
    replies: [
      ['半场来一局？我发球之前得先推推眼镜，滑下来的时候，看篮筐都要隔着框看。', 'Up for half-court? Give me a second to nudge my glasses back up. Otherwise I’m aiming through the frames.'],
      ['场上找我挺容易的，白底橙边的十一号。没凑齐打球的人我就去健身房练一会儿。', 'I’m easy to find on court. Look for the orange eleven on a white jersey. If we can’t get a game together, I head for the gym.'],
    ],
  },
  {
    match: /食堂|饭堂|夜宵|烤串|烧烤|吃饭|餐盘|\b(canteen|cafeteria|dinner|supper|skewers?|barbecue|bbq)\b/i,
    replies: [
      ['我和晨旭很少约夜宵，偏偏老碰见。端着餐盘找位子，看见一大盘烧烤，我就往对面看一眼，多半是他。', 'Chenxu and I hardly ever arrange supper. I’ll be looking for a seat, spot a plate piled with skewers, and guess who’s sitting opposite.'],
      ['他把串往旁边一挪，就给我空出个放餐盘的地方。有时候坐下来，接着聊的还是上回那道题。', 'He slides the skewers over so there’s room for my tray. Sometimes the first thing we do is pick up whichever problem we left unfinished.'],
    ],
  },
  {
    match: /大话|吹牛|嘴硬|开玩笑|\b(boast|brag|tease)\b/i,
    replies: [['行，这句大话我先替你记着。来，说说你打算怎么证明？', 'That’s a bold claim. I’m keeping you to it. Come on, how would you prove it?']],
  },
];

function knownPlace(value) {
  return Object.hasOwn(openings,value) ? value : 'canteen';
}

function localReply(lang, turns, place) {
  const message=turns.at(-1).content.trim();
  const english=/\b[a-z]{3,}\b/i.test(message);
  const index=/\p{Script=Han}/u.test(message) ? 0 : english ? 1 : Number(lang !== 'zh');
  const followup=/^(?:然后呢|继续|为什么|再讲讲|怎么说|还有呢|举个例子|why|go on|tell me more|and then|what next)[？?。.!！…\s]*$/i.test(message);
  const lastQuestion=turns.slice(0,-1).reverse().find(turn=>turn.role==='user');
  const topic=topics.find(item=>item.match.test(followup && lastQuestion ? lastQuestion.content : message));
  if (topic) {
    return (topic.replies.find(pair=>!turns.some(turn=>turn.role==='assistant' && turn.content===pair[index])) || topic.replies[0])[index];
  }
  if (/你好|嗨|在吗|你在哪|\b(hello|hi|hey|where are you)\b/i.test(message)) return openings[place][index];
  if (/谢谢|多谢|\b(thank you|thanks)\b/i.test(message)) return ['别客气，有空再聊。','Any time. Come find me again.'][index];
  return null;
}

export async function requestElevenReply({lang, turns, scene, signal, endpoint=wolfApiEndpoint()}) {
  const place=knownPlace(scene);
  signal.throwIfAborted();
  if (endpoint) {
    try {
      return await requestResidentReply({endpoint, signal, payload:{resident:'eleven',lang,stopId:place,turns}});
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  const reply=localReply(lang,turns,place);
  if (reply) return reply;
  throw new Error('Chat unavailable');
}

export function createElevenChat({lang, getLocation=()=>null}) {
  const zh=lang==='zh', name=zh ? '十一号' : 'Eleven';
  const el=(type,className,content)=>{
    const node=document.createElement(type);
    if (className) node.className=className;
    if (content) node.textContent=content;
    return node;
  };
  const section=el('section','eleven-chat wolf-conversation');
  const log=el('div','wolf-log');
  log.dataset.elevenLog='';
  log.setAttribute('role','log');
  log.setAttribute('aria-label',zh ? '与十一号的聊天记录' : 'Conversation with Eleven');
  log.tabIndex=0;
  const form=el('form','wolf-form'), input=el('input');
  input.dataset.elevenInput='';
  input.maxLength=300;
  input.autocomplete='off';
  input.placeholder=zh ? '跟十一号说点什么…' : 'Message Eleven…';
  input.setAttribute('aria-label',zh ? '给十一号的消息' : 'Message for Eleven');
  const send=el('button','wolf-send',zh ? '发送' : 'Send');
  send.type='submit'; send.dataset.elevenSend='';
  const status=el('p','wolf-status');
  status.setAttribute('role','status');
  form.append(input,send); section.append(log,chatNotice(lang),form,status);
  const opening=openings[knownPlace(getLocation())][zh ? 0 : 1];
  let history=[{role:'assistant',content:opening}], pending;
  function line(role,content) {
    const row=el('div','wolf-line');
    row.dataset.speaker=role;
    row.append(el('small','',role==='assistant' ? name : zh ? '你' : 'You'),el('p','',content));
    log.append(row); log.scrollTop=log.scrollHeight;
    return row;
  }
  const greetingRow=line('assistant',opening);
  function refreshLocation() {
    if (history.length!==1 || pending) return;
    const greeting=openings[knownPlace(getLocation())][zh ? 0 : 1];
    if (history[0].content===greeting) return;
    history[0]={role:'assistant',content:greeting};
    greetingRow.lastElementChild.textContent=greeting;
  }
  async function submit(event) {
    event.preventDefault();
    const content=input.value.trim();
    if (!content || pending) return;
    const turns=[...history,{role:'user',content}];
    const row=line('user',content);
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    window.addEventListener('pagehide',cancel,{once:true});
    pending=controller; form.setAttribute('aria-busy','true');
    input.value=''; send.disabled=true;
    status.textContent=zh ? '十一号正在想…' : 'Eleven is thinking…';
    try {
      const reply=await requestElevenReply({lang,turns,scene:getLocation(),signal:controller.signal});
      controller.signal.throwIfAborted();
      line('assistant',reply);
      history=[...turns,{role:'assistant',content:reply.slice(0,400)}].slice(-5);
      status.textContent='';
    } catch {
      row.remove();
      if (!input.value) input.value=content;
      status.textContent=controller.signal.aborted ? '' : zh ? '这条消息没能送达，可以重试。' : 'Your message didn’t go through. Try again.';
    } finally {
      window.removeEventListener('pagehide',cancel);
      pending=null; send.disabled=false; form.setAttribute('aria-busy','false');
    }
  }
  form.addEventListener('submit',submit);
  input.addEventListener('keydown',event=>{
    if (event.isComposing && event.key==='Enter') event.preventDefault();
  });
  return {section, refreshLocation, focus(){log.scrollTop=log.scrollHeight; input.focus({preventScroll:true});},
    dispose(){pending?.abort(); section.remove();}};
}
