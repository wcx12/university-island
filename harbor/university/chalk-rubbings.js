// The two first rubbings are optional, independent of the graduation slot.
// Only the six seat letters are kept. Never rewrite an existing or newer print.
export const chalkPrefix='university-island.chalk.v1.';
const styles=['friends','strangers'];
const drafts=new WeakMap();
const triple=value=>typeof value==='string'&&/^[A-F]{3}$/.test(value)&&value[0]<value[1]&&value[1]<value[2];
function valid(record){
  return record?.v===1 && Object.keys(record).length===3 && triple(record.a) && triple(record.b) &&
    [...record.a].filter(letter=>record.b.includes(letter)).length<2;
}
function load(host,style){
  try{
    const raw=host.localStorage.getItem(chalkPrefix+style);
    if(raw===null)return {};
    if(typeof raw==='string'&&raw.length<=96){
      try{
        const record=JSON.parse(raw);
        if(valid(record))return {record};
      }catch{}
    }
    return {locked:true};
  }catch{return {unavailable:true};}
}

export function chalkPages(host=window){
  const pages=[];
  for(const style of styles){
    const {record,locked}=load(host,style);
    const draft=drafts.get(host)?.get(style);
    if(record||draft)pages.push({style,...(record||draft),temporary:!record,locked:Boolean(locked)});
  }
  return pages;
}

export function pressChalk(pair,host=window){
  const style=pair?.first?.kind,other=pair?.second?.kind;
  const record={v:1,a:pair?.first?.seats,b:pair?.second?.seats};
  if(!styles.includes(style)||!styles.includes(other)||style===other||!valid(record))return 'invalid';
  const current=load(host,style);
  if(current.record){
    drafts.get(host)?.delete(style);
    return current.record.a===record.a && current.record.b===record.b?'known':'first';
  }
  if(!current.locked&&!current.unavailable){
    try{
      host.localStorage.setItem(chalkPrefix+style,JSON.stringify(record));
      const check=load(host,style);
      if(check.record?.a===record.a&&check.record?.b===record.b){
        drafts.get(host)?.delete(style);
        return 'saved';
      }
    }catch{}
  }
  if(!drafts.has(host))drafts.set(host,new Map());
  drafts.get(host).set(style,record);
  return current.locked?'locked':'temporary';
}

export function keepChalk(pair,lang,host=window){
  const status=pressChalk(pair,host);
  const t=(en,zh)=>lang==='zh'?zh:en;
  if(['saved','first','known'].includes(status)&&load(host,pair.second.kind).record){
    if(status==='saved')return t('Round glasses · Both prints in Journal → Keepsakes. We sat down as strangers. Now nobody wants to leave.',
      '圆眼镜说，“两张拓片都夹进「物件与手记」了。刚坐下时谁也不认识谁，现在谁都不想走。”');
    return t('Journal → Keepsakes has both of your first prints. Pull up another chair anytime.',
      '手记的「物件与手记」留着你两种开局的第一张拓片。随时回来坐坐。');
  }
  switch(status){
    case 'saved':return pair.first.kind==='friends'?
      t('Red hoodie · Saved in Journal → Keepsakes. Next time, let three strangers sit down first.',
        '红帽衫说，“拓片夹进手记的「物件与手记」了。下回让三个陌生人先坐吧。”'):
      t('Blue hoodie · It’s in Journal → Keepsakes. Next time, sit with friends first.',
        '蓝帽衫说，“收进「物件与手记」了。下回让老朋友先坐，咱们再拓一张。”');
    case 'known':return t('You kept this print. Find it in Journal → Keepsakes.','这张拓片已经在手记的「物件与手记」里了。');
    case 'first':return t('Your first print of this kind is safe. Start with the other line style to collect its pair.',
      '这类拓片留着你第一次的解法。换一种线开局，可以收另一张。');
    case 'locked':return t('Another edition is safe. This print is temporary. Download it from Journal → Keepsakes before leaving.',
      '原有版本已保留。这张仅本页可见，离开前可到「物件与手记」下载。');
    case 'temporary':return t('Only on this page. Try saving again or download it from Journal → Keepsakes.',
      '这张只留在本页。可以再试一次，或从「物件与手记」下载。');
    default:return t('Check both triangles again.','再看看两组三角形。');
  }
}
