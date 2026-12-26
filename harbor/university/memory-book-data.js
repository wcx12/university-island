import {graphRoutes} from './graph-walk.js';
import {profileEditions} from './content.js';
import {samplePapers,sampleReaders,rankSamplePapers} from './recommendation-study.js';

const fixed=['study','graph','postcard','lake-ducks','lake-fish','lake-alpaca','bells','table-visit'];
const editions=profileEditions.map(p=>'profile-'+p.date);
export const entryIds=[...fixed,...editions,...sampleReaders.map(r=>'lab-'+r.id)];

export function comparison(readerId, paperId) {
  const reader=sampleReaders.find(r=>r.id===readerId);
  if(!reader || !samplePapers.some(p=>p.id===paperId)) return null;
  const order=rule=>rankSamplePapers(reader,rule).map(({paper,score})=>({id:paper.id,score}));
  return {paper:paperId,topic:order('topic'),interest:order('interest')};
}

export function cleanAlbum(value) {
  const list=a=>Object.freeze(Array.isArray(a)?[...new Set(a.filter(id=>entryIds.includes(id)))]:[]);
  const found=list(value?.found), selected=list(value?.selected).filter(id=>found.includes(id));
  const experiments={};
  for(const reader of sampleReaders) {
    const raw=value?.experiments?.[reader.id];
    if(!raw || !samplePapers.some(p=>p.id===raw.paper)) continue;
    const valid=rows=>Array.isArray(rows) && (rows.length===samplePapers.length || (rows.length===3 && !rows.some(r=>r?.id==="visual-code"))) &&
      new Set(rows.map(r=>r?.id)).size===rows.length &&
      rows.every(r=>samplePapers.some(p=>p.id===r?.id) && Number.isInteger(r.score) && r.score>=0 && r.score<=3);
    if(valid(raw.topic) && valid(raw.interest) && raw.topic.length===raw.interest.length && raw.topic.some(r=>r.id===raw.paper)) experiments[reader.id]={paper:raw.paper,
      topic:raw.topic.map(({id,score})=>({id,score})),interest:raw.interest.map(({id,score})=>({id,score}))};
  }
  const graphPath=graphRoutes.includes(value?.graphPath)?value.graphPath:'';
  return {found,selected:Object.freeze(selected),experiments,graphPath};
}

export function updateAlbum(album,id,action,record) {
  if(!entryIds.includes(id)) return album;
  const selected=new Set(album.selected),found=new Set(album.found);
  found.add(id);
  if(action==='keep') selected.add(id);
  if(action==='remove') selected.delete(id);
  const graphPath=id==='graph' && graphRoutes.includes(record)?record:album.graphPath;
  return {...album, found:[...found],selected:[...selected],graphPath,experiments:record && id.startsWith('lab-')?
    {...album.experiments,[id.slice(4)]:record}:album.experiments};
}