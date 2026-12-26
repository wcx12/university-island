import {orangePrint} from './orange-print.js';
import {orangeWarning,orangeBookmark} from './orange-story.js';
import {downloadPrint} from './campus-post-art.js';

function el(tag,text){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  return n;
}
const rendered=new WeakMap();
export function orangeDesk(host,trip,lang,lastRoll){
  const state=trip.get(),items=Object.entries(state.kept);
  const id=JSON.stringify([state.kept,trip.issue,trip.temporary]);
  if(rendered.get(host)===id)return;
  rendered.set(host,id);
  host.hidden=!items.length&&!trip.temporary;
  host.replaceChildren();
  if(host.hidden)return;
  const t=(zh,en)=>lang==='zh'?zh:en;
  const heading=el('h3',t('一舍楼下 · 橘子皮书签','Residence One · Peel bookmarks'));
  host.append(heading);
  const status=el('p');
  status.setAttribute('role','status');
  function button(container,label,action){
    const b=el('button',label);
    b.type='button';b.tabIndex=0;b.onclick=action;container.append(b);
  }
  if(trip.issue){
    host.append(el('p',orangeWarning(trip.issue,lang)));
    if(trip.issue==='unavailable')button(host,t('重试保存','Retry saving'),()=>{trip.retry();host.focus();});
    if(trip.issue==='conflict')button(host,t('放弃本次，读本机进度','Discard this trip and read saved progress'),()=>{
      if(!trip.load())status.textContent=t('还不能读取。','Still unavailable.');
    });
  }
  for(const [stop,record] of items){
    const item=orangeBookmark(stop,record,lang),row=el('section'),body=el('div');
    row.dataset.peel=stop;
    const canvas=orangePrint(stop,record,lang);
    body.append(el('strong',item.title),el('p',item.source),el('p',item.line));
    button(body,t('下载书签','Download bookmark')+' · PNG',async()=>{
      try{
        await downloadPrint(canvas,'orange-'+stop+'.png');
        status.textContent=t('书签已生成。','Bookmark prepared.');
      }catch{status.textContent=t('导出没有完成，请重试。','Could not export. Try again.');}
    });
    button(body,t('试排到毕业照里','Preview in graduation print')+' ↗',()=>lastRoll('peel-'+stop));
    row.append(canvas,body);host.append(row);
  }
  host.append(status);
}
