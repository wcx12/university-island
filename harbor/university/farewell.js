import {lakeMemory} from './lake-observation.js';
import {eveningItems} from './evening-markup.mjs';
import {partingNote} from './parting-note.js';

// Use only photos and objects available in this browser. The printed views are
// scenery, never labelled as photos the visitor took.
export function farewellStrip(state,lang,selected){
  const t=(zh,en)=>lang==='zh'?zh:en;
  const strip=document.createElement('section');strip.className='farewell-strip';
  const label=document.createElement('h3');
  label.textContent=t('2022 — 2026　离岛前一页','2022 — 2026　Before leaving');
  strip.append(label);
  const frames=document.createElement('div');
  const art=file=>document.body.dataset.base+'assets/harbor/'+file+(document.body.dataset.assetRevision||'');
  const add=(url,caption,frame)=>{
    const photo=document.createElement('figure'),img=document.createElement('img'),text=document.createElement('figcaption');
    img.alt='';img.src=url;text.textContent=caption;
    const mount=document.createElement('div');
    if(frame){mount.className='lake-crop';frame(img);}
    mount.append(img);photo.append(mount,text);frames.append(photo);
  };
  if(selected){
    for(const {image,caption} of selected){
      const photo=document.createElement('figure'),text=document.createElement('figcaption');
      text.textContent=caption;
      photo.append(image,text);frames.append(photo);
    }
  }else{
    add(art('university-view.webp'),t('初到校园','First day'));
    const photo=lakeMemory(lang);
    if(photo) add(photo.url,photo.caption,photo.frame);
    else if(state.deskPath) add(art('photo-hunt/center.webp'),state.deskPath.split('').join(' → '));
    else add(art('north-lake.webp'),t('北湖岸边','North Lake'));
    add(art('hillside-living.webp'),t('毕业那天','Graduation'));
  }
  const note=document.createElement('p');
  note.textContent=state.keyReturned?t('钥匙放回门边，空着手离岛。','I left the key by the door and walked away empty-handed.'):
    t('行李里只带一件 · ','One thing for the road · ')+t(...eveningItems[state.packed]);
  strip.append(frames,note);
  const memory=partingNote(state,lang);
  if(memory){
    const line=document.createElement('p');
    line.className='farewell-echo';line.textContent=memory;strip.append(line);
  }
  if(state.notes.graduation){
    const quote=document.createElement('blockquote');quote.textContent=state.notes.graduation;strip.append(quote);
  }
  return strip;
}
