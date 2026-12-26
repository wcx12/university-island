import {findPrint,textFor} from './campus-post-data.js';
import {node,press,roll} from './campus-post-paper.js';
import {downloadPrint,postAsset,postSource,sourceCaption} from './campus-post-art.js';
import {beginPortrait,findPose,groupWords,poses,setBackdrop} from './print-group.js';
import {groupPrint} from './print-group-art.js';

const shortName={
  lamp:['台灯','Lamp'],books:['书架','Books'],flame:['火苗','Flame'],vents:['风帽','Vents'],
  board:['黑板','Board'],table:['圆桌','Table'],
  together:['靠近些','Together'],wave:['挥手','Wave'],late:['看表','Watch'],
};

// Selecting a print replaces its correspondent's strip frame. The shutter
// commits the whole arrangement. Leaving the editor discards only the draft.
export function groupPage({page,state,lang,save,edit,go}){
  const t=textFor(lang),base=state.group;
  let draft=beginPortrait(state),generation=0,output=null;
  const view=node('div','portrait-layout'),preview=node('figure','portrait-stage');
  const surface=node('div','portrait-surface'),caption=node('figcaption','portrait-caption');
  const controls=node('div','portrait-controls');
  const status=node('p','post-feedback portrait-status');status.setAttribute('role','status');
  const warning=node('p','post-small');warning.hidden=true;
  const actions=node('div','post-tools portrait-actions');
  const active=node('p','portrait-note');active.setAttribute('aria-live','polite');
  const code=(words,id,click,primary=false)=>press(t(words),id,click,primary?'post-action post-main':'post-action');
  const shutter=code(base?['拍下并替换合照','Take and replace photo']:['按下快门','Take the photo'],'shutter',()=>{
    if(!output)return;
    if(save.portrait(draft,base))go('portrait');
    else changed();
  },true);
  const download=code(['保存合照 PNG','Download PNG'],'download-group',async()=>{
    if(!output)return;
    download.disabled=true;
    try{
      await downloadPrint(output,'university-island-friends-'+draft.pose+'.png');
      status.textContent=t(['合照已生成，可以留在本机。','Your portrait is ready to keep.']);
    }catch{
      status.textContent=t(['没能导出。合照还在书店里。','Export failed. The bookshop still has your picture.']);
    }finally{download.disabled=false;}
  },true);
  const pin=code(['',''],'pin-group',()=>{
    if(!save.portrait({...draft,pinned:!draft.pinned},draft)){changed();return;}
    draft=save.get().group;pinLabel();
    status.textContent=t(draft.pinned?
      ['已夹进手记，原来的单人回信和行李都保留着。','Pinned in your journal. Your individual reply and luggage are unchanged.']:
      ['已从毕业页取下。合照仍在书店里。','Unpinned. Your portrait stays at the bookshop.']);
  });
  function changed(){
    status.textContent=t(['合照记录已变动。请重新打开，原来的合照已保留。','The portrait changed. Reopen it to continue. No photo was replaced.']);
  }
  function pinLabel(){
    pin.textContent=t(draft.pinned?['从毕业页取下合照','Unpin group photo']:['把合照夹进毕业页','Pin group photo']);
    pin.setAttribute('aria-pressed',String(draft.pinned));
  }
  const refresh=code(['重新载入画面','Reload preview'],'reload-group',()=>paint());
  refresh.hidden=true;
  function options(legend,items,field,onPick){
    const fieldset=node('fieldset','portrait-picks');
    fieldset.append(node('legend','',t(legend)));
    const row=node('div','portrait-row');
    for(const item of items){
      const b=code(shortName[item.id],field+'-'+item.id,()=>{
        const next=onPick(item.id);
        if(next[field]===draft[field])return;
        draft=next;
        for(const key of row.children)key.setAttribute('aria-pressed',String(key===b));
        paint();
      });
      b.setAttribute('aria-label',t(shortName[item.id])+' · '+t(item.label||item.title));
      b.title=t(item.label||item.title);
      b.setAttribute('aria-pressed',String(draft[field]===item.id));
      row.append(b);
    }
    fieldset.append(row);controls.append(fieldset);
  }
  async function paint(){
    const ticket=++generation;
    const {title,line,description,note}=groupWords(draft,state.entries,lang);
    const front=findPrint(draft.front),record=state.entries[draft.front];
    const place=t(front.title)+' · '+sourceCaption(record,lang);
    caption.textContent=place;
    preview.setAttribute('aria-busy','true');warning.hidden=refresh.hidden=true;
    if(edit)active.textContent=description;
    else active.textContent=line+(lang==='zh'?'':' ')+note;
    output=null;shutter.disabled=download.disabled=true;
    surface.classList.add('loading');
    status.textContent=t(['正在冲印…','Developing…']);
    try{
      const {canvas,archive}=await groupPrint(draft,state.entries,lang);
      if(ticket!==generation||!surface.isConnected)return;
      output=canvas;
      surface.replaceChildren(canvas);
      status.textContent='';
      if(archive){
        warning.hidden=false;
        warning.textContent=t(['一张现场照片读不出来，已在这张合照中改用题图。原照片不会被改写。',
          'An island picture could not be read. This portrait uses its archive negative. The original file is unchanged.']);
        if(record.source==='camera')caption.textContent=t(front.title);
      }
      shutter.disabled=download.disabled=false;
      if(!edit)caption.textContent=title+'   /   '+caption.textContent;
    }catch{
      if(ticket!==generation||!surface.isConnected)return;
      surface.replaceChildren(node('p','',description));
      refresh.hidden=false;
      status.textContent=t(['合照暂时没有显影。可以重试，或先读背面的字。','The picture could not be developed. Retry or read the inscription.']);
    }finally{
      if(ticket===generation){preview.setAttribute('aria-busy','false');surface.classList.remove('loading');}
    }
  }
  preview.append(surface,caption);
  if(edit){
    options(['选一张做背景','Choose a backdrop'],roll(state),'front',id=>setBackdrop(draft,id,state.entries));
    options(['快门响起时','When the shutter clicks'],poses,'pose',id=>({...draft,pose:id}));
    actions.append(shutter);
    if(base)actions.append(code(['保留原照','Keep original'],'keep-group',()=>go('portrait')));
  }else{
    pinLabel();
    controls.append(node('h3','',t(['相纸背面','On the back'])),active);
    actions.append(download,pin,code(['再拍一张','Retake'],'retake',()=>go('pose')));
  }
  actions.append(refresh);
  controls.append(actions,warning,status);
  if(edit)controls.append(active);
  view.append(preview,controls);page.append(view);
  if(edit)page.append(node('p','post-small portrait-instruction',t([
    '每人留一张在右边的底片条上。选同一位朋友的另一张，就能换掉那一格。按快门前不会改动原照。',
    'Each friend gets one frame on the right. Pick their other print to change it. Your original stays until you press the shutter.'])));
  paint();
}

// A small, lazy journal insert. The full-size canvas belongs only to the
// active editor and is never attached to the rendered world or the save.
export function portraitInsert(state,lang,reopen){
  const t=textFor(lang),group=state.group,front=findPrint(group.front);
  const words=groupWords(group,state.entries,lang);
  const row=node('section','post-keepsake portrait-insert'),thumb=node('div','portrait-thumb');
  thumb.setAttribute('role','img');thumb.setAttribute('aria-label',words.description);
  for(const src of [postSource(front,state.entries[group.front]).src,postAsset('friends/'+group.pose)]){
    const pic=node('img');pic.alt='';pic.loading='lazy';pic.src=src;
    pic.onerror=()=>{pic.hidden=true;};
    thumb.append(pic);
  }
  const side=node('div');
  side.append(node('h3','',t(['毕业合照 · ','Graduation photo · '])+t(findPose(group.pose).title)),
    node('p','',words.note),press(t(['翻看合照','Open group photo']),'review-group',reopen,'post-link'));
  row.append(thumb,side);return row;
}
