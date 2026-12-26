// The suitcase is still a single deliberate choice. Memories describe
// things the visitor actually kept, including an unannotated graph or slip.
export function partingNote(state,lang){
  const t=(zh,en)=>lang==='zh'?zh:en;
  if(state.keyReturned)return t('门边传来一声轻响。这次出门，口袋里少了一把钥匙。',
    'A small click by the door. One less key in my pocket on the walk out.');
  switch(state.packed){
    case 'key':return t('摸到钥匙上的齿，手就知道该往哪个方向拧了。','My thumb finds the teeth. I still know which way to turn it.');
    case 'leaf':return t('落叶夹在两页纸之间。合上书，北湖的风也跟着上了路。','I close the book on the leaf. A little of the wind off North Lake comes along.');
    case 'sketch':return t('草稿还没画完。纸上空着的地方，够我在下一站再试一次。','There’s room on the unfinished sketch for one more attempt at the next stop.');
    case 'ticket':
      if(state.mealEaten && state.meal){
        const meal={rice:t('番茄炒蛋饭','tomato and egg rice'),dumplings:t('韭菜饺子','chive dumplings'),
          noodles:t('香菇汤面','mushroom noodle soup')}[state.meal];
        if(meal)return t('纸票折了两折，想起在窗边吃的那顿'+meal+'。','Two folds in the slip bring back the '+meal+' I ate by the window.');
      }
      return t('这张纸票装进侧袋正合适。过了很久，还记得把它对折的手感。','The slip fits in a side pocket. Long after, I remember how it felt to fold it.');
    case 'wolf':return t('“下次还走这条路吧。”我把留言放在最容易摸到的口袋里。','“Same path next time?” I tuck the note in the easiest pocket to reach.');
    case 'sun':return t('牌背朝上，我还记得三万翻过去该找七万。','Even with the tile face down I remember the seven across from the three.');
    case 'eleven':return t('合影夹在箱盖里。看到半场，又想抬手和他击一下掌。','The photograph goes inside the lid. One glimpse of the half court and my hand goes up for a high five.');
    case 'annotated':case 'graphCopy':{
      const path=state.packed==='graphCopy'?state.copyPath:state.deskPath;
      if(path){
        const line=Array.from(path).join(' → ');
        if(state.packed==='graphCopy')return t('复印件上的 '+line+' 比原稿浅了一点。我把它对折，夹进箱盖。',
          'The copy of '+line+' is a shade lighter than the original. I fold it into the lid of the case.');
        return t('手指顺着 '+line+' 又走了一遍。最后一个点还留着粉笔印。',
          'I trace '+line+' once more. A bit of chalk still marks the last point.');
      }
      if(state.packed==='graphCopy')return t('纸边还有一道滚轮压过的细痕。原稿留在了岛上，这份带走。','A roller has left a faint crease along one edge. I take the copy and leave the original on the island.');
      return t('纸上的线走到最后一个点。原来绕过的弯也留得下来。','The line reaches the final point. Even the detours fit on a sheet of paper.');
    }
    case 'routeSlip':{
      const place={lake:t('北湖','North Lake'),home:t('小窝','home'),food:t('麻辣渔夫','Mala Yufu'),
        center:t('学创中心','the Innovation Center')}[state.routeMark];
      return place?t('校门岔路口，我那次选的是去'+place+'的路。路条另一面还是空的。',
        'At the fork I chose the path '+(state.routeMark==='home'?'':'to ')+place+'. The other side of the slip is still blank.'):
        t('校门到打印亭，短短一截路也值得印在纸上。','From the gate to the kiosk. Even that short walk was worth printing.');
    }
    default:return '';
  }
}
