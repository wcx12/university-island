import {periods} from './campus-time.js';
import {orangeStop} from './orange-trip.js';

const places={
  residence:['一舍楼下','Residence One'],library:['图书馆外','Library walk'],court:['半场边的小路','Courtside path'],
};
const hours={
  residence:{
    dawn:['早课还没开始，车筐里躺着一袋橘子。','Before the first lecture, a bag of oranges sits in a bike basket.'],
    day:['快递箱刚打开，一舍楼下就有一股橘子香。','Someone has opened a parcel. The whole bike rack smells of oranges.'],
    sunset:['从晚课回来，车筐里的橘子也晒得暖暖的。','After class, even the fruit in the bike basket is warm from the sun.'],
    blue:['车棚灯刚亮，两个同学正把橘子往口袋里塞。','The bike shed lights come on. Two students are stuffing oranges into their pockets.'],
    night:['一舍还有几扇窗亮着。楼上又往下递了一袋橘子。','A few windows are still lit. Someone brings down another bag of oranges.'],
  },
  library:{
    dawn:['还没开馆，两个人在台阶边背单词。','Before the doors open, two students practise vocabulary on the steps.'],
    day:['他们把两张借书条翻过来，拼成一张小桌布。','Two checkout slips, turned over, make a tiny tablecloth.'],
    sunset:['日头照到书脊，两个人换到树荫底下。','Sunlight catches the spines. The two readers step into the shade.'],
    blue:['拱窗里的台灯亮了，两个人合上书伸了个懒腰。','The lamp behind the arch comes on. The two readers close their books and stretch.'],
    night:['闭馆了，两个人把没背完的单词夹进书里。','After closing, they tuck the last vocabulary cards between the pages.'],
  },
  court:{
    dawn:['第一场半场刚散，两个人坐在场边系鞋带。','The first game is over. Two students are tying their shoes.'],
    day:['场地有些烫，他们站在边线外等下一轮。','The court is hot. Two players wait beyond the sideline.'],
    sunset:['篮板的影子拉过半场，他们刚好换下来。','The backboard’s shadow stretches across the court as they take a break.'],
    blue:['球场开灯了，两个人还在算最后那球算几分。','Under the floodlights, they’re still counting the last basket.'],
    night:['最后一只球收进袋里了。两个人还在等队友。','The last ball is in the bag. Two students are waiting for their teammate.'],
  },
};

const replies={
  library:{
    share:['“我把橘子分成八瓣，他们给每瓣都起了个生词当名字。”','“We made eight slices and named every one after a word on the list.”'],
    whole:['“给还书的人留了一整个，压在下面的借书条就没被风吹走。”','“We left one for the friend returning books. It kept the checkout slip from blowing away.”'],
  },
  court:{
    share:['“按比分分橘子没分匀，最后大家一人一瓣，剩下一瓣给裁判。”','“We tried dividing by score. In the end everyone got a slice, even the referee.”'],
    whole:['“给跑去拿水的人留了一整个。他回来先数橘子，才数水瓶。”','“One was for the friend fetching water. He counted the oranges before the bottles.”'],
  },
};
const keeps={
  library:{
    share:['八瓣生词','Eight new words','从那以后，我一翻到这一页就能想起橘子的英文。','Ever since, opening this page brings back the word for orange.'],
    whole:['一张借书条','A checkout slip','还书的人在背面写了一行小字。下次别等我，先吃。','On the back the latecomer wrote, “Next time don’t wait for me. Eat.”'],
  },
  court:{
    share:['场边的加时赛','Overtime','那天最后一分记在了裁判名下。','The last point that day went to the referee.'],
    whole:['替补席上一颗橘子','On the bench','一瓶水换一个橘子。后来还没下场，就有人把水带来了。','A bottle of water for an orange. Next game, the water arrived before the final whistle.'],
  },
};

export function orangeBookmark(stop,record,lang){
  const i=lang==='zh'?0:1;
  const item=keeps[stop][record.way],hour=periods.find(([id])=>id===record.light);
  return {title:item[i],line:item[i+2],source:places[stop][i]+' · '+hour[2+i],reply:replies[stop][record.way][i]};
}

export function orangeWarning(issue,lang){
  const t=(zh,en)=>lang==='zh'?zh:en;
  if(issue==='conflict')return t('另一页有新进度。本次暂存，未覆盖。','Another tab saved a change. This trip is temporary.');
  if(issue==='protected')return t('其他版本已保留。本次只在这一页。','A different edition is protected. This trip is temporary.');
  if(issue)return t('本次仅在当前页，刷新会丢失。','This trip will be lost on reload.');
  return '';
}

// The same beats run on the actual paths and in the reading journal.
// A completed hand-off ends at the current pair until the visitor chooses
// to set off. A reload resumes directly at the next pair.
export function orangeScene(state,here,period,lang){
  const i=lang==='zh'?0:1,t=(zh,en)=>i?en:zh;
  const {stage,stop,way}=state,target=orangeStop(state);
  const action=(id,zh,en)=>({id,label:t(zh,en)});
  const go=action('go','去'+places[target][0],'Go to '+places[target][1]);
  const site=places[here][i],light=(hours[here][period]||hours[here].day)[i];
  const part={offer:1,carry:2,back:3,done:3}[stage];
  const current=here===target;
  const intro={title:t('一袋橘子','A bag of oranges')+' · '+site,progress:part+' / 3',target};
  if(!current){
    const hint=stage==='carry'?t('红帽子递来两个橘子。“帮我看看他们今天怎么分。”',
      'The student in the red cap offers two. “Tell me how they divide them.”'):
      stage==='back'&&here===stop?replies[stop][way][i]:t('他们在另一头等你。','They’re waiting at the other end of the walk.');
    return {...intro,hint,choices:[go]};
  }
  if(stage==='offer')return {...intro,hint:light+t('红帽子招招手。“家里寄多了，顺路替我捎两个？”',
    ' “My family sent too many,” says Red Cap. “Who could use two?”'),
    choices:[action('library','给背单词的同学','The readers'),action('court','给打球的同学','The players')]};
  if(stage==='carry')return {...intro,hint:light+(stop==='library'?
    t('“还有一个人去还书了。”',' “Our friend went to return a book.”'):
    t('“还有一个人去拿水了。”',' “Our friend went to get water.”')),
    choices:[action('share','都剥开，一人分几瓣','Peel both and share'),action('whole','给没到的人留一整个','Keep one for the latecomer')]};
  if(stage==='back')return {...intro,hint:t('“那两个橘子呢？”红帽子问。','“What happened to the oranges?” Red Cap asks.')+(i?' ':'')+replies[stop][way][i],
    choices:[action('tell','讲给他听，收下书签','Tell him and take the bookmark')]};
  const kept=orangeBookmark(stop,state.kept[stop],lang);
  return {...intro,hint:t('红帽子用橘子皮做了书签。手记里留着第一次的「'+kept.title+'」。',
    'Red Cap made a bookmark from the peel. Your journal keeps the first one, “'+kept.title+'”.'),
    choices:[action('journal','翻开书签','See bookmark'),action('again','再捎一回','Take another trip')]};
}
