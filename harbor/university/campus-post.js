import {findPrint,letters,prints,replyText,stamps,textFor} from './campus-post-data.js';
import {createPostState,postPrefix} from './campus-post-state.js';
import {readingPeriod} from './campus-time.js';
import {downloadPrint,printPostcard} from './campus-post-art.js';
import {groupPage,portraitInsert} from './print-group-page.js';
import {boardStrip,contact,mountedPhoto,node,portrait,postcardImport,press,printStage,replied,roll,stampMark,waiting} from './campus-post-paper.js';

export function createCampusPost({lang,evening,canPlay,onOpen,travel}){
  const t=textFor(lang),save=createPostState();
  const dialog=node('dialog','campus-post');
  dialog.id='campus-post';dialog.setAttribute('aria-labelledby','post-title');
  const bar=node('header','post-bar'),page=node('section','post-page');
  const back=press('','back',goBack,'post-back');
  const heading=node('h2','post-heading');heading.id='post-title';heading.tabIndex=-1;
  const closeButton=press('×','close',()=>close(),'post-close');
  closeButton.setAttribute('aria-label',t(['合上相册','Close prints']));
  const caption=node('div','post-bar-caption',t(['大学岛   /   校园书店','University Island   /   Campus Books']));
  bar.append(back,caption,closeButton);
  const notice=node('div','post-save');notice.setAttribute('role','status');
  dialog.append(bar,notice,page);document.body.append(dialog);
  const time=()=>document.getElementById('campus-time')?.dataset.period||readingPeriod();
  const title=t(['留一张给我','Save me a print']);
  const label=(cn,en)=>node('p','post-copy',t([cn,en]));
  const main=(words,id,action)=>press(t(words),id,action,'post-action post-main');
  const group=(...children)=>{const row=node('div','post-tools');row.append(...children);return row;};
  const select=id=>go('subject',id);
  const visit=id=>go('friend',id);
  const board=()=>{offer=null;go('board');};
  let screen='board',choice='',opener=null,offer=null,requested='';

  function notify(){
    const state=save.get(),count=replied(state).length;
    for(const badge of document.querySelectorAll('[data-post-progress]')){
      badge.textContent=count?t(['回信 ','Replies '])+count+' / 3':t(['三封便条，三处风景','Three notes, three places']);
    }
    notice.hidden=!state.pending && !state.blocked;
    if(!notice.hidden){
      const text=state.blocked?t(['有一份书店记录版本不兼容，原件已保留。','An incompatible bookshop record has been kept unchanged. ']):'';
      const pending=t(['更改仅在此页面有效，刷新会丢失。','Changes are temporary and will be lost on reload. ']);
      notice.replaceChildren(text+(state.pending?pending:''));
      if(state.pending)notice.append(press(t(['重试保存','Retry saving']),'retry',()=>{
        if(save.retry()){heading.focus({preventScroll:true});return;}
        const again=notice.querySelector('button');
        again.textContent=t(['仍未保存，再试一次','Still unsaved · retry']);
        again.focus({preventScroll:true});
      }));
    }
  }
  function close(leaving=false){
    if(!dialog.open)return;
    if(location.hash==='#campus-post')history.replaceState(history.state,'',location.pathname+location.search);
    dialog.close();offer=null;
    const focus=opener;opener=null;
    if(leaving)return;
    const target=focus?.isConnected && focus!==document.body && focus.getClientRects().length?focus:
      document.querySelector('#evening-dialog[open] [aria-selected=true], #photo-hunt-dialog[open] .hunt-primary, .stage.driving [data-field-main]')||
      document.querySelector('.post-directory');
    target?.focus({preventScroll:true});
  }
  function open(key='board',id='',shot=null){
    if(!dialog.open){
      opener=document.activeElement;
      onOpen?.();
    }
    offer=shot;
    go(key,id);
    if(!dialog.open)dialog.showModal();
    heading.focus({preventScroll:true});
  }
  function goBack(){
    if(screen==='pose'||screen==='portrait'){go(screen==='pose'&&save.get().group?'portrait':'finale');return;}
    if(screen==='contact'||screen==='detail'){go(screen==='detail'?'contact':'subject',choice);return;}
    if(screen==='subject'||screen==='counter'){visit(findPrint(choice).letter.friend);return;}
    board();
  }
  function setTitle(text,kicker){
    heading.textContent=text;
    page.append(node('div','post-eyebrow',kicker),heading);
  }
  function go(key,id=''){
    choice=id;screen=key;
    draw();dialog.scrollTop=0;
    if(dialog.open)heading.focus({preventScroll:true});
  }
  function leave(kind,id){
    if(kind==='kiosk'||kind==='route-print')requested=id;
    close(true);travel(kind,id);
  }
  function showBoard(state){
    const count=replied(state).length;
    setTitle(title,t(['校园小剧场   /   回信 ','Campus story   /   Replies '])+count+' / 3');
    const lede=label('选一张朋友的便条。去现场拍照或翻找旧底片，取片时就能读到回信。',
      'Pick a note. Take a picture on the island or search the negatives. Collect the print to read your friend’s reply.');
    page.append(lede);
    if(count===3){
      const end=group(main(['拆开三人合写的信','Open the joint letter'],'finale',()=>go('finale')));
      if(state.group)end.append(press(t(['看四人合照','See our group photo']),'see-group',()=>go('portrait')));
      page.append(end);
    }
    const wall=node('div','post-wall');
    for(const letter of letters)wall.append(boardStrip(letter,state,lang,()=>visit(letter.friend)));
    page.append(wall);
    const links=node('div','post-footer');
    if(canPlay())links.append(press(t(['到书店留言板前','See the bookshop board']),'bookshop',()=>leave('board'),'post-link'));
    const stamp=t(['高中岛来信与纪念章','High School Island mail & stamps'])+(state.stamp?' · '+t(stamps[state.stamp]):'');
    links.append(press(stamp+' ↗','stamp',()=>go('stamp'),'post-link'));
    page.append(links,node('p','post-small',t(['相片和进度仅存于本浏览器。故事里的回信在本地生成。',
      'Pictures and progress stay in this browser. Replies are part of this local story.'])));
  }
  function showLetter(state,letter){
    setTitle(t(letter.name),t(['书店留言板   /   便条 ','Bookshop board   /   Note '])+'0'+(letters.indexOf(letter)+1));
    const quote=node('div','post-letter');
    const seen=letter.subjects.some(s=>state.entries[s.id]?.step==='printed');
    quote.append(portrait(letter.friend),node('blockquote','',t(seen?letter.again:letter.request)));
    page.append(quote);
    const offering=offer?.place===letter.place;
    if(offering)page.append(label('选“留这张”把照片送给朋友。没入镜的细节，可以另接便条去拍。当前挑战会保留。',
      'Choose “Keep shot” to give your friend a copy. Other details need a new shot. Your current hunt stays open.'));
    const choices=node('div','post-subjects');
    for(const {id,title,choice:line} of letter.subjects){
      const record=state.entries[id],accept=offering && offer.copies.includes(id) && (!record||record.step==='asked');
      const b=press('',id,()=>{
        if(!record)save.ask(id);
        if(accept)save.expose(id,{source:'camera',shot:offer.shot,period:offer.period});
        offer=null;select(id);
      },'post-subject');
      const text=node('span');
      text.append(node('b','',t(line)),node('small','',t(title)));
      const action=accept?t(['留这张','Keep shot']):record?printStage(record.step,t):t(['接下','Choose']);
      b.append(stampMark(id),text,node('span','post-note-link',action+' →'));
      choices.append(b);
    }
    page.append(choices);
  }
  function showTask(item){
    const {letter,id}=item;
    setTitle(t(item.title),t(letter.name));
    page.append(node('blockquote','post-quote',t(item.choice)));
    const methods=node('div','post-methods');
    if(canPlay()){
      const live=node('div','post-method');
      live.append(node('h3','',t(['实地取景','On location'])),
        label('把'+t(item.detail)+'拍进画面，再点出其中一格。',
          'Photograph '+t(item.detail)+', then mark a square containing the detail.'),
        group(main(['到取景点','Start at the viewpoint'],'camera',()=>leave('camera',id)),
          press(t(['沿路线走过去','Follow a route']),'walk',()=>leave('walk',id))));
      methods.append(live);
    }
    const paper=node('div','post-method');
    paper.append(node('h3','',t(['书店暗房','Bookshop darkroom'])),
      label('凭便条选出一张底片，再看看画面里的细节。','Match a negative to the note and study one detail.'),
      main(['翻底片','Find a negative'],'negatives',()=>go('contact',id)));
    methods.append(paper);page.append(methods);
  }
  function showContact(item){
    setTitle(t(['哪张是要找的底片？','Which negative fits?']),t(['暗房   /   1 · 2','Darkroom   /   1 of 2']));
    page.append(node('p','post-quote',t(item.choice)+' · '+t(item.letter.landmark)));
    const options=node('div','post-negatives');
    const result=node('p','post-feedback');result.setAttribute('role','status');result.id='post-hint';
    for(const [i,letter] of [letters[2],letters[0],letters[1]].entries()){
      const b=press('','negative-'+letter.place,()=>{
        if(letter===item.letter){go('detail',item.id);return;}
        b.classList.add('post-miss');
        result.textContent=t(letter.site)+' · '+t(['这张留给另一位朋友。再找找','This one belongs to a different note. Look for the '])+t(item.letter.landmark)+t(['。','.']);
      },'post-negative');
      b.setAttribute('aria-describedby',result.id);
      b.append(contact(letter),node('span','','0'+(i+1)+'　'+t(letter.contact)));
      options.append(b);
    }
    page.append(options,result);
  }
  function showDetail(item){
    setTitle(t(item.question),t(['暗房   /   2 · 2','Darkroom   /   2 of 2'])+'   ·   '+t(item.letter.site));
    const picture=contact(item.letter,true,t(item.letter.view));
    const text=node('details','post-help'),result=node('p','post-feedback');
    result.setAttribute('role','status');result.id='post-hint';
    text.append(node('summary','',t(['读图说明','Read an image description'])),node('p','',t(item.letter.view)));
    const answers=group();
    for(const [i,answer] of item.options.entries()){
      const b=press(t(answer),'answer-'+i,()=>{
        if(i!==item.answer){
          result.textContent=t(item.hint);b.classList.add('post-miss');return;
        }
        save.expose(item.id,{source:'sheet',period:time()});
        select(item.id);
      });
      b.setAttribute('aria-describedby',result.id);
      answers.append(b);
    }
    const board=node('div','post-lightbox');
    board.append(picture);
    page.append(board,answers,result,text);
  }
  function showPrint(item,record,state){
    const {letter,id}=item;
    const printed=record.step==='printed',atKiosk=screen==='counter';
    setTitle(t(item.title),t(letter.site)+'   /   '+t(printed?['回信','Reply']:atKiosk?['斑马线旁的打印亭','Crosswalk print kiosk']:['已选好底片','Ready to print']));
    const row=node('div','post-development'),photo=mountedPhoto(item,record,lang);
    const side=node('div','post-delivery');
    if(printed){
      side.append(node('blockquote','post-reply',replyText(item,record.echo,lang)),
        node('p','post-signature','— '+t(letter.name)));
      const status=node('p','post-feedback');status.setAttribute('role','status');
      const pin=state.pin===id;
      const pick=press(t(pin?['从毕业页取下','Unpin from graduation']:state.pin?['换到毕业页','Replace graduation print']:['夹进毕业页','Pin to graduation']),'pin',()=>{
        save.pin(pin?'':id);draw();
        page.querySelector('[data-post-action="pin"]').focus({preventScroll:true});
      });
      pick.setAttribute('aria-pressed',String(pin));
      const download=main(['下载明信片','Download postcard'],'download',async event=>{
        const b=event.currentTarget;
        b.disabled=true;
        try{
          const photo=await printPostcard(item,record,lang,state.stamp);
          if(!b.isConnected)return;
          await downloadPrint(photo,'university-island-'+id+'.png');
          status.textContent=t(['已生成 PNG 明信片。','PNG postcard created.']);
        }catch{
          status.textContent=t(['暂时无法导出图片，回信仍在这里。','The image could not be exported. Your reply is still here.']);
        }finally{b.disabled=false;}
      });
      side.append(group(pick,download),status);
      if(pin)side.append(node('p','post-small',t(['已夹在手记的毕业页。行李仍由你另外选择。','Pinned in the journal. Your suitcase choice is separate.'])));
    }else if(atKiosk){
      row.classList.add('post-roller');
      side.append(label('滚轮停了。白边上盖着书店的章，背面有一行新写的字。',
        'The rollers stop. A bookshop seal marks the border. Someone has written on the back.'),
        main(['取片，翻到背面','Collect and turn over'],'collect',()=>collect(id)));
    }else{
      side.append(label('相片已经送到校门外的打印亭。取出来翻面，就能读到回信。',
        'Your photo is ready at the print kiosk beyond the gate. Turn it over to read the reply.'));
      if(canPlay())side.append(group(
        main(['到打印亭前','Start at the kiosk'],'kiosk',()=>leave('kiosk',id)),
        press(t(['带路到打印亭','Route to the kiosk']),'route-print',()=>leave('route-print',id))));
      side.append(press(t(['图文取片','Visit the kiosk in text']),'paper-kiosk',()=>go('counter',id),
        canPlay()?'post-link':'post-action post-main'));
    }
    row.append(photo,side);page.append(row);
    if(printed){
      const end=group(press(t(['回留言板','Back to the board']),'board',board));
      if(replied(state).length===3)end.append(main(['拆开合写的信','Read joint letter'],'finale',()=>go('finale')));
      page.append(end);
    }
  }
  function showFinale(state){
    setTitle(t(['给拿相机的那个人','To the one behind the camera']),t(['书店打烊前   /   合写的信','Closing time   /   Joint letter']));
    const strip=node('div','post-final-strip');
    const copies=roll(state);
    for(const letter of letters){
      const item=copies.find(p=>p.letter===letter && p.id===state.pin)||copies.find(p=>p.letter===letter);
      const selected=state.entries[item.id];
      const b=press('','read-'+item.id,()=>select(item.id),'post-strip-photo');
      b.append(mountedPhoto(item,selected,lang),node('span','',t(item.title)));
      strip.append(b);
    }
    page.append(strip,label('“你总在镜头后面，三张里一张也没露面。”狼二夏把便条压在书架上。十一号回身扶住快合上的玻璃门，钟星宇从桌边又拉出一把椅子。',
      '“You’re always behind the camera. Three pictures and you’re in none of them.” Lang Erxia pins the note to the shelf. Eleven catches the glass door. At the table, sun123zxy pulls out another chair.'),
      node('blockquote','post-quote',t(['“还有一张，咱们一起。”','“One more. All of us this time.”'])));
    if(copies.length===6)page.append(label('六张照片拼成了三对。印到最后，书店把余下的小半卷也塞进了信封，留给你。',
      'Six prints make three pairs. The bookshop slips the last half-roll into the envelope for you.'));
    page.append(group(main(state.group?['翻看四人合照','See our group photo']:['一起拍张合照','Take a group photo'],
      'pose',()=>go(state.group?'portrait':'pose')),press(t(['回留言板','Back to the board']),'board',board)));
  }
  function draw(){
    const state=save.get(),item=findPrint(choice),letter=letters.find(l=>l.friend===choice);
    if((screen==='friend'&&!letter)||(['finale','pose','portrait'].includes(screen)&&replied(state).length!==3)||
        (['subject','counter','contact','detail'].includes(screen)&&!state.entries[choice]))screen='board';
    if(screen==='portrait'&&!state.group)screen='pose';
    if(item && state.entries[choice]?.step!=='asked' && ['detail','contact'].includes(screen))screen='subject';
    page.replaceChildren();
    page.dataset.screen=screen;
    back.hidden=screen==='board';caption.hidden=!back.hidden;
    back.textContent='← '+t(screen==='pose'&&state.group?['看原照','Original photo']:
      screen==='portrait'||screen==='pose'?['合写的信','Joint letter']:
      screen==='detail'?['底片','Negatives']:screen==='contact'?['选取景方式','Photo options']:
      screen==='subject'||screen==='counter'?['看便条','Note']:['留言板','Board']);
    if(screen==='board')showBoard(state);
    else if(screen==='friend')showLetter(state,letter);
    else if(screen==='subject'||screen==='counter'){
      const record=state.entries[item.id];
      page.dataset.step=record.step;
      if(record.step==='asked')showTask(item);else showPrint(item,record,state);
    }
    else if(screen==='contact')showContact(item);
    else if(screen==='detail')showDetail(item);
    else if(screen==='finale')showFinale(state);
    else if(screen==='pose'||screen==='portrait'){
      const edit=screen==='pose';
      setTitle(t(edit?['这次，一起入镜','Get in the picture']:['我们的合照','All four of us']),
        t(['校园书店   /   四人合照','Campus Books   /   Group portrait']));
      groupPage({page,state,lang,save,go,edit});
    }
    else if(screen==='stamp'){
      setTitle(t(['高中岛来信与纪念章','High School Island mail & stamps']),t(['本地明信片','Local postcard']));
      page.append(label('黄花园的毕业来信收在手记里。信中的文字不会印在书店照片上。',
        'Graduation letters from Huanghuayuan live in the journal. Their text stays off bookshop prints.'),
        main(['打开黄花园收件页','Open the Huanghuayuan inbox'],'mailbox',()=>{
          close();document.dispatchEvent(new Event('islandpostcard'));
        }));
      page.append(postcardImport(save,lang,board));
    }
    if(screen!=='subject'&&screen!=='counter')delete page.dataset.step;
  }
  function collect(id){
    if(requested===id)requested='';
    save.collect(id,evening.get());
    open('subject',id);
  }
  function attach(host){
    const state=save.get(),item=findPrint(state.pin);
    host.hidden=!item&&!state.stamp&&!state.group?.pinned;
    host.replaceChildren();
    if(host.hidden)return;
    if(state.group?.pinned)host.append(portraitInsert(state,lang,()=>open('portrait')));
    if(!item&&!state.stamp)return;
    const insert=node('section','post-keepsake');
    const side=node('div');
    if(item){
      const record=state.entries[item.id];
      insert.append(mountedPhoto(item,record,lang));
      side.append(node('h3','',t(['毕业页 · ','Graduation · '])+t(item.title)),
        node('p','',replyText(item,record.echo,lang)),
        press(t(['翻到回信','Open reply']),'review-'+item.id,()=>open('subject',item.id),'post-link'));
    }
    if(state.stamp){
      const mark=node('div','post-stamp-preview');
      mark.append(stampMark(state.stamp),node('span','',t(['高中岛 · ','High School Island · '])+t(stamps[state.stamp])));
      side.append(mark);
    }
    insert.append(side);host.append(insert);
  }
  function handleOpen(event){
    const trigger=event.target.closest('[data-post-open]');
    if(!trigger || event.defaultPrevented)return;
    if(trigger.tagName==='A' && location.hash!=='#campus-post')return;
    if(event.ctrlKey||event.shiftKey||event.altKey||event.metaKey)return;
    event.preventDefault();open();
  }
  function external(event){
    if(!dialog.open || screen==='stamp' || (event.key && !event.key.startsWith(postPrefix)))return;
    const active=document.activeElement?.dataset.postAction;
    draw();
    const restore=[...dialog.querySelectorAll('[data-post-action]')].find(b=>active && b.dataset.postAction===active);
    (restore||heading).focus({preventScroll:true});
  }
  const stop=save.subscribe(notify);
  notify();
  window.addEventListener('storage',external);
  document.addEventListener('click',handleOpen);
  // A native dialog that first opened on the board can skip the newly
  // revealed Back button when Firefox wraps Tab. Keep both ends reachable
  // as the reader switches pages and the controls change.
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||event.ctrlKey||event.altKey||event.metaKey)return;
    const controls=[...dialog.querySelectorAll('button:enabled,input:enabled,a[href]')]
      .filter(node=>node.tabIndex>=0&&node.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(!first||event.target!==(event.shiftKey?first:last))return;
    event.preventDefault();(event.shiftKey?last:first).focus();
  });
  dialog.addEventListener('cancel',event=>{
    if(event.target!==dialog)return; // cancelling a file picker keeps the board open
    event.preventDefault();close();
  });
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const {left,top,right,bottom}=dialog.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)close();
  });
  return {
    open:()=>open(),close,isOpen:()=>dialog.open,save,attach,
    friend:id=>open('friend',id),
    inspect:id=>open('subject',id),
    waiting:()=>waiting(save.get()),
    get requested(){return requested;},
    collect,
    canKeep:(place,copies)=>prints.some(item=>item.letter.place===place && copies?.includes(item.id) &&
      !['ready','printed'].includes(save.get().entries[item.id]?.step)),
    offer(place,shot,period,copies){
      const letter=letters.find(l=>l.place===place);
      if(letter && copies?.length)open('friend',letter.friend,{place,shot,period,copies});
    },
    keep:(id,shot,period)=>save.expose(id,{source:'camera',shot,period}),
    refresh(){if(dialog.open)draw();},
    dispose(){
      stop();save.dispose();close();dialog.remove();
      document.removeEventListener('click',handleOpen);window.removeEventListener('storage',external);
    },
  };
}
