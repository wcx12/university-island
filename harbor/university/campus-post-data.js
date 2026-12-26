// The bookshop board is a short piece of fiction inside the game. These
// lines are local dialogue. They never go through the residents' chat API.
export const letters=[
  {
    friend:'wolf',name:['狼二夏','Lang Erxia'],place:'library',site:['图书馆','Library'],
    request:['闭馆前最后一圈，我总要从那排拱窗外走过。想留一张给以后，帮我挑个角落？',
      'Before closing time I always walk past those arched windows one last time. Pick a corner for me to remember?'],
    again:['再看一眼那排窗吧。这次，我想知道窗框另一边有什么。',
      'One more look at those arches? This time I’d like to see what’s on the other side of the frame.'],
    view:['砖墙上有三扇浅色拱窗。中间窗内，黄灯罩旁放着一张纸。两侧窗里都是书。',
      'Three pale arches in a brick wall. A yellow lamp and a sheet of paper sit in the middle window. Books fill both sides.'],
    landmark:['浅色石拱窗','pale stone arches'],
    contact:['屋檐下的砖缝','Brickwork under the eaves'],crop:[.18,.25,.59,.35],
    subjects:[
      {id:'lamp',title:['最后一盏灯','The last lamp'],choice:['留一盏灯给晚归的人','Leave a light for the latecomer'],
        detail:['中间拱窗里的台灯','the reading lamp in the middle window'],
        question:['灯罩在哪扇拱窗后面？','Which window holds the lamp?'],
        options:[['靠左','Left'],['中间','Middle'],['靠右','Right']],answer:1,
        hint:['找桌上那张还没写完的纸。','Look for the unfinished sheet on the desk.'],
        frame:[.406,.305,.399,.676],
        reply:['那张纸还摊着呢。原来从窗外看，像有人马上就要坐回来。明天我给你留座。',
          'The page is still open. From outside it looks as if someone’s just about to sit down again. I’ll save you a seat tomorrow.']},
      {id:'books',title:['书架两头','Both ends of the shelf'],choice:['把两边的书都收进来','Keep the books on both sides'],
        detail:['灯两侧的两架书','the bookshelves on both sides of the lamp'],
        question:['哪几扇拱窗内看得见书架？','Which arches frame bookshelves?'],
        options:[['只有左边','Left only'],['中间和右边','Middle and right'],['左右两边','Left and right']],answer:2,
        hint:['从纸和灯罩开始，往两边各看一扇。','Start at the lamp and look one window either way.'],
        frame:[.118,.19,.868,.804],
        reply:['原来隔着一张桌子就能把两架书拍在一起。下回你从左边挑，我从右边挑，读完换。',
          'You fit two whole shelves either side of one desk. Next time you pick from the left, I’ll pick from the right and we’ll swap.']},
    ],
  },
  {
    friend:'eleven',name:['十一号','Eleven'],place:'grill',site:['火炉火','Huo Lu Huo'],
    request:['半场散了，大家走得快慢不一。给我找个远远就能认出来的集合点，饿了谁都找得到。',
      'Everyone leaves the court at a different pace. Find a landmark we can all spot from a distance when we’re hungry.'],
    again:['上回我只顾着赶过去吃饭。还有什么能给落在最后的人认路？',
      'Last time I was in too much of a hurry to eat. Anything else the last one out could use to find us?'],
    view:['招牌外层橙红，里面是一小簇浅黄色火焰。它右上方的屋顶并排立着两根带帽的短烟囱。',
      'A pale yellow flame sits inside a larger orange-red one. Two short, capped chimneys rise from the roof to its upper right.'],
    landmark:['双色火焰招牌','two-tone flame sign'],
    contact:['招牌的一角','Corner of a sign'],crop:[.23,.41,.41,.48],
    subjects:[
      {id:'flame',title:['一团火里还有一团','A flame inside a flame'],choice:['跟着招牌的小火苗走','Follow the little flame'],
        detail:['招牌上的双色火焰','the two-tone flame on the sign'],
        question:['招牌中央那簇小火苗是什么颜色？','What colour is the small inner flame?'],
        options:[['浅黄','Pale yellow'],['橙红','Orange-red'],['深绿','Deep green']],answer:0,
        hint:['别看最外面那一圈，沿着尖角往下找。','Trace the tip down past the outer edge.'],
        frame:[.214,.126,.495,.808],
        reply:['说好了，先到的人在火苗底下等。你要是最后一个出球场，我替你留第一盘。',
          'First one there waits under the flame. If you’re last off the court I’ll save you the first plate.']},
      {id:'vents',title:['两顶小帽子','Two little hats'],choice:['抬头看屋顶那一对','Look up at the pair on the roof'],
        detail:['屋顶的两顶烟囱帽','both chimney caps on the roof'],
        question:['招牌旁边有几根带帽的短烟囱？','How many capped chimneys sit beside the sign?'],
        options:[['一根','One'],['两根','Two'],['三根','Three']],answer:1,
        hint:['顺着火焰往右上看，找屋顶上并排的两个底座。','Follow the flame up to the right. Look for side-by-side bases.'],
        frame:[.349,.03,.547,.693],
        reply:['从球场那头先看到的就是这两顶帽子。以后不用跑了，咱们走慢点，也一起到。',
          'Those two little hats are the first thing you see from the court. No sprint next time. Let’s walk in together.']},
    ],
  },
  {
    friend:'sun',name:['钟星宇 · sun123zxy','sun123zxy'],place:'center',site:['学创中心','Innovation Center'],
    request:['粉笔快用完了，桌上还有两张纸。擦黑板之前，替今天的讨论留一张？',
      'We’re down to a stub of chalk and two sheets of paper. Keep a picture of today’s discussion before I erase the board?'],
    again:['刚才那张拍下了讨论的一半。另一半也值得留给明天。','That print caught half the discussion. Let’s keep the other half for tomorrow.'],
    view:['绿黑板上六个点以实线和虚线相连。最左边写 F，最右边写 C。圆桌边坐着三个人，桌上有两张纸。',
      'Six points on a green board linked by solid and dashed lines. F is farthest left and C farthest right. Three people sit at a round table with two sheets of paper.'],
    landmark:['画着六点图的绿黑板','green board with six points'],
    contact:['几段粉笔线','Lines of chalk'],crop:[.055,.252,.391,.305],
    subjects:[
      {id:'board',title:['还没擦掉的线','Before the chalk fades'],choice:['留住黑板上最后一笔','Keep the last line of chalk'],
        detail:['绿黑板上的连线图','the graph on the green chalkboard'],
        question:['沿着粉笔线往右看，最右边的点写着什么？','Follow the chalk lines. Which letter sits farthest right?'],
        options:[['F','F'],['B','B'],['C','C']],answer:2,
        hint:['从最左边的 F 出发，顺着横穿黑板的那条实线看过去。','Start at F on the left. Follow the long solid line across the board.'],
        frame:[0,.163,.646,.592],
        reply:['我正要擦掉 C，你把它留下了。下回从这儿接着画，省得我们又讲一遍开头。',
          'I was about to rub out C. You saved it. We can pick up right here instead of starting from scratch again.']},
      {id:'table',title:['桌边再添一把椅子','One more chair'],choice:['记住围桌讨论的人','Remember the people around the table'],
        detail:['圆桌和围坐的三个人','the round table and all three students'],
        question:['圆桌边已经坐着几个人？','How many people are seated at the round table?'],
        options:[['三个人','Three'],['两个人','Two'],['四个人','Four']],answer:0,
        hint:['顺着桌边看，别落下黑板前只露出半截身子的人。','Look all the way around the table. Count the person half hidden by the far edge.'],
        frame:[.262,.408,.611,.591],
        reply:['三个人，两张纸，难怪总得挤着写。下次我多拿一张，再搬把椅子给拍照的人。',
          'Three of us sharing two sheets. No wonder we kept leaning over each other. Next time I’ll bring another sheet and a chair for the photographer.']},
    ],
  },
];

export const prints=letters.flatMap(letter=>letter.subjects.map(subject=>({...subject,letter})));
export const findPrint=id=>prints.find(item=>item.id===id);
export const textFor=lang=>pair=>pair[lang==='zh'?0:1];

// Only a small vocabulary of memories is recorded with the print. Never
// copy free text, photographs or a whole after-class save into a reply.
const echoes={
  lesson:['上次在图书馆试过的那份推荐，我也想翻翻。','I’d like to read that recommendation you tried at the library.'],
  return:['见过面再看这排窗，我都认得你常走的那一侧了。','Since we met I can even tell which side you usually pass.'],
  supper:['咱们在食堂吃过了，这顿先欠着。','We already ate at the canteen. Let’s keep this one for another day.'],
  court:['还记得上回场边的击掌吗？这回换我请客。','Remember our high five on the sideline? This one’s on me.'],
  path:['你那张写过路线的草稿也带来吧。','Bring the route you marked on your sketch, too.'],
  table:['上次牌桌边的问题，我又想出了一种问法。','I’ve found another way to ask that question from the game table.'],
};
export function replyMemory(friend,state={}){
  const met=state.friends?.includes(friend);
  if(friend==='wolf') return state.experiment?'lesson':met?'return':'';
  if(friend==='eleven') return state.mealEaten?'supper':met?'court':'';
  if(friend==='sun') return state.draftPath||state.deskPath?'path':met?'table':'';
  return '';
}
export function replyText(item,echo,lang){
  const t=textFor(lang);
  return t(item.reply)+(Object.hasOwn(echoes,echo)?(lang==='zh'?'':' ')+t(echoes[echo]):'');
}
export function isEchoFor(friend,echo){
  const allowed={wolf:['lesson','return'],eleven:['supper','court'],sun:['path','table']};
  return echo===''||Boolean(allowed[friend]?.includes(echo));
}

export const stamps={
  gate:['校门','School gate'],tree:['树影','Tree shade'],library:['借书卡','Library card'],
};
