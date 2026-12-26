import {seats} from './six-puzzle.js';

const labels=seats.map(([label])=>label);
const other={friends:'strangers',strangers:'friends'};
const trio=selection=>[...selection].sort().join('');
const dots=triple=>[...triple].join(' · ');

// Recompute after a shuffle. The seating chart, rather than a fixed answer
// key, decides which lines are worth preserving on the next turn.
export function triangles(puzzle){
  const answers=[];
  for(const a of labels)for(const b of labels)for(const c of labels){
    if(!(a<b&&b<c))continue;
    const count=[puzzle.know(a,b),puzzle.know(a,c),puzzle.know(b,c)].filter(Boolean).length;
    if(count===0||count===3)answers.push({seats:a+b+c,kind:count?'friends':'strangers'});
  }
  return answers;
}

export function suggestSeat(puzzle,target){
  const {selected}=puzzle;
  const answers=triangles(puzzle).filter(a=>!target||a.kind===target);
  const score=answer=>selected.filter(label=>answer.seats.includes(label)).length;
  answers.sort((a,b)=>score(b)-score(a));
  const best=answers[0];
  if(!best||score(best)===3)return null;
  const keep=selected.filter(label=>best.seats.includes(label));
  const erase=selected.find(label=>!best.seats.includes(label));
  const label=erase||[...best.seats].find(label=>!selected.includes(label));
  return {label,keep,erase:Boolean(erase),kind:best.kind};
}

function tableTalk(t,{label,keep,erase,kind}){
  const line=kind==='friends'?t('solid','实线'):t('dashed','虚线');
  if(erase){
    if(!keep.length)return t('Blue hoodie · Rub out '+label+'. No '+line+' triangle here uses that seat.',
      '蓝帽衫说，“先擦掉 '+label+' 吧。今天这桌的'+line+'三角形都没用到它。”');
    if(keep.length===1)return t('Blue hoodie · Keep '+keep[0]+'. Swap '+label+' for someone else on a '+line+' line.',
      '蓝帽衫说，“我先按住 '+keep[0]+'，你把 '+label+' 擦掉。咱们沿'+line+'再试。”');
    return t('Blue hoodie · I’ll hold '+keep.join('–')+'. Rub out '+label+' and try a different third seat.',
      '蓝帽衫说，“'+keep.join('、')+' 这条线我替你按住，擦掉 '+label+' 再试。”');
  }
  if(!keep.length)return t('Red hoodie · I’ve circled '+label+' on my sheet. Follow the '+line+' lines from there.',
    '红帽衫说，“我在纸上圈了 '+label+'。顺着它的'+line+'找找看。”');
  if(keep.length===1)return t('Red hoodie · Slide my sketch over. Trace the '+line+' line from '+keep[0]+' to '+label+'.',
    '红帽衫说，“草稿推过来一点。从 '+keep[0]+' 往 '+label+' 描，先画这条'+line+'。”');
  return t('Round glasses · Try '+label+'. Check its lines back to both '+keep[0]+' and '+keep[1]+'.',
    '圆眼镜说，“试试 '+label+'？别漏看它和 '+keep[0]+'、'+keep[1]+' 各自的连线。”');
}

export function createChalkRelay(puzzle,lang){
  const t=(en,zh)=>lang==='zh'?zh:en;
  let first=null,suggestion=null,reply='';
  const target=()=>first?other[first.kind]:'';
  const valid=()=>Boolean(other[puzzle.result])&&(!first||puzzle.result===target());
  const choice=()=>({seats:trio(puzzle.selected),kind:puzzle.result});
  function prompt(){
    if(reply)return reply;
    if(valid()){
      if(first)return t('Both triangles! Press them onto one sheet to keep in your journal.',
        '两种三角形都找到了！把这两组座位拓在一张纸上，收进手记。');
      return puzzle.result==='friends'?
        t('Round glasses · Three solid lines. Pass me the chalk. Can we find three strangers too?',
          '圆眼镜说，“实线连起来了。粉笔递给我，咱们再找三个互不认识的人？”'):
        t('Round glasses · Three dashed lines. Shall we save the next table for three friends?',
          '圆眼镜说，“三条虚线。再给三个老朋友拼一桌，好吗？”');
    }
    if(first && other[puzzle.result])return t('We have this kind already. Untick a seat and try the other line style.',
      '这种线已经拓过了。点一下选中的座位，换个人试试另一种线。');
    return '';
  }
  function reset(){suggestion=null;reply='';}
  return {
    get first(){return first;},
    get target(){return target();},
    get marker(){return suggestion;},
    get prompt(){return prompt();},
    get summary(){
      if(!first)return '';
      if(valid()){
        const name=kind=>kind==='friends'?t('Solid ','实线 '):t('Dashes ','虚线 ');
        return name(first.kind)+dots(first.seats)+'　'+name(puzzle.result)+dots(choice().seats);
      }
      return (first.kind==='friends'?
        t('Solid '+dots(first.seats)+' · now find dashes','实线 '+dots(first.seats)+'　再找虚线'):
        t('Dashes '+dots(first.seats)+' · now find solid lines','虚线 '+dots(first.seats)+'　再找实线'));
    },
    get action(){return valid()?first?'keep':'pass':'ask';},
    get label(){
      if(!valid())return t('Ask a classmate','问问同桌');
      return first?t('Keep both triangles','拓进手记'):t('Pass the chalk','递过粉笔');
    },
    get pair(){return first&&valid()?{first,second:choice()}:null;},
    pick(label){reset();puzzle.pick(label);},
    next(){reset();first=null;puzzle.next();},
    act(){
      if(!valid()){
        suggestion=suggestSeat(puzzle,target());
        reply=suggestion?tableTalk(t,suggestion):'';
        return null;
      }
      if(first)return {first,second:choice()};
      first=choice();
      for(const label of puzzle.selected)puzzle.pick(label);
      suggestion=null;
      reply=first.kind==='friends'?
        t('Blue hoodie · I’ll copy your solid triangle. You look for three seats joined only by dashes.',
          '蓝帽衫说，“实线这桌我记下了。你找找看，哪三个人之间全是虚线？”'):
        t('Red hoodie · I’ll copy your dashed triangle. Find three seats joined only by solid lines.',
          '红帽衫说，“虚线这桌交给我。你来找三个两两都认识的人吧。”');
      return null;
    },
    respond(message){reply=message;suggestion=null;},
  };
}
