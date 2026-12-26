import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostState,postPrefix,maxPhotoChars,maxPostcardBytes,readPostcard,postcardFile} from './campus-post-state.js';
import {letters,prints,textFor,findPrint,replyText,replyMemory,isEchoFor,stamps} from './campus-post-data.js';
import {stops} from './content.js';
import {availableGroup,beginPortrait,groupWords,poses,setBackdrop,validGroup} from './print-group.js';

const sheet={source:'sheet',period:'blue'};
const camera={source:'camera',period:'dawn',shot:'data:image/jpeg;base64,/9j/4AAQ/9k='};
function page(map=new Map()){
  const listeners=new Set(), writes=[];
  const host={
    map,writes,full:false,locked:false,
    localStorage:{
      getItem(key){
        if(host.locked)throw new Error('blocked');
        return map.get(key)??null;
      },
      setItem(key,value){
        if(host.full)throw new Error('out of space');
        writes.push(key);map.set(key,value);
      },
    },
    signal(key=null){for(const fn of listeners)fn({key});},
    addEventListener(type,fn){assert.equal(type,'storage');listeners.add(fn);},
    removeEventListener(type,fn){assert.equal(type,'storage');listeners.delete(fn);},
  };
  return host;
}

test('All six bookseller notes correspond to existing places, pictures, answers and translations',()=>{
  assert.equal(letters.length,3);
  assert.equal(new Set(prints.map(p=>p.id)).size,6);
  for(const letter of letters){
    const place=stops.find(stop=>stop.id===letter.place);
    assert.ok(place);
    assert.equal(letter.subjects.length,2);
    for(const lang of ['zh','en']){
      const t=textFor(lang);
      for(const pair of [letter.name,letter.site,letter.request,letter.again,letter.view,letter.contact,letter.landmark])
        assert.ok(t(pair)?.trim());
      for(const subject of letter.subjects){
        assert.equal(findPrint(subject.id).letter,letter);
        for(const pair of [subject.title,subject.choice,subject.question,subject.hint,subject.reply])assert.ok(t(pair)?.trim());
        assert.equal(new Set(subject.options.map(t)).size,3);
        assert.ok(t(subject.options[subject.answer]));
        for(const [x,y,w,h] of [subject.frame,letter.crop]){
          assert.ok(w>.3 && h>.25 && x>=0 && y>=0 && x+w<=1 && y+h<=1);
        }
      }
    }
  }
});

test('A print needs a promise, an exposure and a collection, with no writes to legacy keys',()=>{
  const key='university-island.after-class.v1';
  const old='{"shelf":["leaf"],"notes":{"object":"Keep this"},"opaque":[42]}';
  const host=page(new Map([[key,old],['island.hunt.next','close']]));
  const store=createPostState(host);
  assert.deepEqual(host.writes,[]);
  assert.equal(store.expose('lamp',sheet),false);
  assert.equal(store.collect('lamp'),false);
  assert.equal(store.ask('unknown'),false);
  for(const {id} of prints){
    assert.ok(store.ask(id));
    assert.equal(store.ask(id),false);
    assert.equal(store.collect(id),false);
    assert.equal(store.pin(id),false);
    assert.ok(store.expose(id,id==='lamp'?camera:sheet));
    assert.equal(store.expose(id,sheet),false);
    assert.equal(store.pin(id),false);
    assert.ok(store.collect(id,{mealEaten:true,notes:{graduation:'private'}}));
    assert.equal(store.collect(id),false);
    assert.equal(store.get().entries[id].step,'printed');
    assert.equal(store.pin(id),true);
  }
  const reload=createPostState(host).get();
  assert.deepEqual(reload,store.get());
  assert.equal(reload.entries.lamp.shot,camera.shot);
  assert.equal(reload.entries.vents.echo,'supper');
  assert.equal(reload.pin,'table');
  assert.equal(store.pin(''),true);
  assert.equal(store.get().pin,'');
  assert.ok(host.writes.every(k=>k.startsWith(postPrefix)));
  assert.ok([...host.map.values()].every(v=>!v.includes('private')));
  assert.equal(host.map.get(key),old);
  assert.equal(host.map.get('island.hunt.next'),'close');
  assert.throws(()=>{reload.entries.lamp.step='asked';},TypeError);
});

test('Replies refer to the right friend and to a choice made by the time the print was collected',()=>{
  for(const [id,state,expected] of [
    ['lamp',{experiment:'implementation'},'lesson'],['books',{friends:['wolf']},'return'],
    ['flame',{mealEaten:true},'supper'],['vents',{friends:['eleven']},'court'],
    ['board',{deskPath:'DCAB'},'path'],['table',{friends:['sun']},'table'],
  ]){
    const item=findPrint(id),friend=item.letter.friend;
    assert.equal(replyMemory(friend,state),expected);
    assert.ok(isEchoFor(friend,expected));
    for(const other of letters)if(other.friend!==friend)assert.ok(!isEchoFor(other.friend,expected));
    for(const lang of ['zh','en']){
      assert.ok(replyText(item,expected,lang).length>replyText(item,'',lang).length);
      assert.equal(replyText(item,'__proto__',lang),textFor(lang)(item.reply));
    }
  }
});

test('Thumbnails must be small inline camera JPEGs, never remote media or file imports',()=>{
  const host=page(),store=createPostState(host);
  store.ask('board');
  for(const frame of [null,{}, {...sheet,v:2}, {...sheet,period:'auto'}, {...sheet,shot:camera.shot},
    {...camera,source:'upload'}, {...camera,text:'x'}, ...[
      'https://example.invalid/secret.jpeg','data:image/svg+xml;base64,PHN2Zy8+','data:image/jpeg;base64,AAAA',
      camera.shot+'=&1',camera.shot+'a'.repeat(maxPhotoChars),camera.shot.slice(0,-1),
    ].map(shot=>({...camera,shot}))]){
    assert.equal(store.expose('board',frame),false);
  }
  assert.deepEqual(host.writes,[postPrefix+'board.asked']);
  assert.ok(store.expose('board',camera));
});

test('A blocked or full storage area leaves a playable page and an explicit retry',()=>{
  for(const fault of ['full','locked']){
    const host=page();
    host[fault]=true;
    const store=createPostState(host),updates=[];
    const off=store.subscribe(({pending})=>updates.push(pending));
    store.ask('lamp');store.expose('lamp',camera);store.collect('lamp');store.pin('lamp');
    assert.equal(store.get().pin,'lamp');
    assert.deepEqual(host.writes,[]);
    assert.equal(store.retry(),false);
    assert.ok(updates.every(Boolean));
    host[fault]=false;
    assert.equal(store.retry(),true);
    assert.equal(updates.at(-1),false);
    assert.deepEqual(createPostState(host).get(),store.get());
    off();store.pin('');
    assert.equal(updates.length,6);
  }
});

test('Malformed or future records stay untouched, even on retry. Other notes remain usable',()=>{
  for(const raw of ['{','{"v":2}','{"v":1,"newField":1}','null',JSON.stringify({...sheet,v:1}),' '.repeat(maxPhotoChars+500)]){
    const key=postPrefix+'table.asked',host=page(new Map([[key,raw]])),store=createPostState(host);
    assert.equal(store.get().blocked,true);
    assert.equal(store.get().entries.table,undefined);
    store.ask('table');
    assert.equal(store.get().entries.table.step,'asked');
    assert.equal(store.retry(),false);
    assert.equal(host.map.get(key),raw);
    store.ask('flame');
    assert.equal(createPostState(host).get().entries.flame.step,'asked');
  }
});

test('Parallel pages cannot rewind a print or overwrite a concurrent picture on retry',()=>{
  const a=page(),b=page(a.map),left=createPostState(a),right=createPostState(b);
  left.ask('lamp');
  b.signal(postPrefix+'lamp.asked');
  b.full=true;
  assert.ok(right.expose('lamp',sheet));
  left.expose('lamp',camera);
  left.collect('lamp',{experiment:'proof'});
  right.ask('vents');
  b.full=false;
  assert.equal(right.retry(),true);
  b.signal();
  assert.equal(right.get().entries.lamp.shot,camera.shot);
  assert.equal(right.get().entries.lamp.echo,'lesson');
  assert.equal(right.get().entries.vents.step,'asked');
  assert.equal(right.ask('lamp'),false);
  a.signal();
  assert.deepEqual(left.get(),right.get());
  let runs=0;
  left.subscribe(()=>{runs++;});
  a.signal('university-island.after-class.v1');
  assert.equal(runs,0);
  left.dispose();a.signal();
  assert.equal(runs,0);
});

function fillRoll(store,ids=['lamp','flame','table']){
  for(const id of ids){
    assert.ok(store.ask(id));
    assert.ok(store.expose(id,id==='flame'?camera:sheet));
    assert.ok(store.collect(id,{mealEaten:true,experiment:true,draftPath:'DCAB'}));
  }
}
test('Portrait unlocks only after one reply from each friend and never duplicates a photograph',()=>{
  const host=page(),store=createPostState(host);
  assert.equal(beginPortrait(store.get()),null);
  fillRoll(store,['books','lamp','flame']);
  assert.equal(beginPortrait(store.get()),null);
  fillRoll(store,['table']);
  store.pin('books');store.stamp('gate');
  const state=store.get(),first=beginPortrait(state);
  assert.deepEqual(first,{v:1,pose:'together',front:'books',strip:['books','flame','table'],pinned:false});
  assert.equal(setBackdrop(first,'board',state.entries),first);
  const alt=setBackdrop(first,'lamp',state.entries);
  assert.deepEqual(alt.strip,['lamp','flame','table']);
  assert.equal(alt.front,'lamp');
  assert.equal(host.map.has(postPrefix+'group'),false);
  const before=new Map(host.map);
  assert.ok(store.portrait({...alt,pinned:true}));
  const saved=host.map.get(postPrefix+'group');
  assert.ok(saved.length<128&&!saved.includes('base64'));
  for(const [key,raw] of before)assert.equal(host.map.get(key),raw);
  assert.ok(Object.isFrozen(store.get().group.strip));
  assert.deepEqual(createPostState(host).get(),store.get());
  fillRoll(store,['board','vents']);
  assert.deepEqual(beginPortrait(store.get()),{...alt,pinned:true});
  const scenes=new Set();
  for(const item of prints)for(const pose of poses){
    const row={...setBackdrop(alt,item.id,store.get().entries),pose:pose.id};
    assert.ok(store.portrait(row));
    const lines=['zh','en'].map(lang=>groupWords(row,store.get().entries,lang));
    assert.ok(Object.values(lines[0]).every(s=>/[\u4e00-\u9fff]/.test(s)));
    assert.ok(Object.values(lines[1]).every(s=>/[A-Za-z]/.test(s)&&!/[\u4e00-\u9fff]/.test(s)));
    scenes.add(lines[1].line+lines[1].note);
  }
  assert.equal(scenes.size,18);
});
test('Portrait checks the subject order, prerequisites, versions and optional storage recovery',()=>{
  const host=page(),store=createPostState(host);
  fillRoll(store);const group=beginPortrait(store.get());
  assert.ok(validGroup(group));
  assert.equal(availableGroup(group,{}),false);
  for(const patch of [{front:'books'},{v:2},{pose:'<invalid>'},{strip:'abc'},{strip:['lamp','lamp','lamp']},
    {strip:['table','flame','lamp']},{strip:[]},{front:null},{note:'private'},{pinned:1},{pose:['wave']}]){
    assert.equal(store.portrait({...group,...patch}),false);
  }
  const id=postPrefix+'group';
  host.full=true;
  assert.ok(store.portrait(group));
  assert.equal(store.get().pending,true);assert.ok(!host.map.has(id));
  host.full=false;assert.ok(store.retry());
  const elsewhere=createPostState(host),other=elsewhere.get().group;
  assert.ok(store.portrait({...group,pose:'wave'}));
  assert.equal(elsewhere.portrait({...other,pinned:true},other),false);
  assert.equal(elsewhere.get().group.pose,'wave');
  const future=JSON.stringify({...group,v:5});
  host.map.set(id,future);host.signal();
  assert.equal(store.get().group,null);assert.equal(store.get().blocked,true);
  assert.equal(store.portrait(group),false);assert.equal(host.map.get(id),future);
});

test('Import accepts one small, versioned stamp with no player content',async()=>{
  const card={format:'wcx12.island-postcard',from:'high-school',version:1,stamp:'tree'};
  for(const stamp of Object.keys(stamps)){
    const text=JSON.stringify({...card,stamp});
    assert.equal(readPostcard(text),stamp);
    assert.equal(await postcardFile(new Blob([text])),stamp);
  }
  for(const invalid of [null,[card],{...card,version:'1'},{...card,version:2},{...card,from:'unknown'},
    {...card,format:'other'},{...card,stamp:'__proto__'},{...card,stamp:['gate']},{...card,stamp:'text'},
    {...card,id:'42'},{...card,note:'private'},{...card,photo:camera.shot},{...card,url:'https://example.invalid'}]){
    assert.equal(readPostcard(JSON.stringify(invalid)),'');
  }
  assert.equal(readPostcard('{"__proto__":{},"format":"wcx12.island-postcard","from":"high-school","version":1,"stamp":"tree"}'),'');
  let reads=0;
  assert.equal(await postcardFile({size:maxPostcardBytes+1,text(){reads++;}}),'');
  assert.equal(reads,0);
  assert.equal(await postcardFile(null),'');
  assert.equal(await postcardFile(new Blob(['{'])),'');
  const store=createPostState(page());
  assert.equal(store.stamp('gate'),true);
  assert.equal(store.stamp('https://example.invalid'),false);
  assert.equal(store.get().stamp,'gate');
  assert.equal(store.stamp(''),true);
});
