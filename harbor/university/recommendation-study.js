// Fictional catalogue records for the playable example at the library.
// Both rankings use exactly these records and the same subject query.
const query=['graph','path','connectivity'];
const words={
  graph:['graphs','图'],path:['paths','路径'],connectivity:['connectivity','连通性'],
  diagram:['diagrams','配图'],example:['worked examples','实例'],
  implementation:['code','代码'],data:['datasets','数据'],
  proof:['proofs','证明'],bounds:['bounds','界'],
};

export const samplePapers=[
  {id:'proof',title:['Proving a graph is connected','怎样证明图连通'],subjects:['graph','path','connectivity'],format:['proof','bounds']},
  {id:'walk',title:['Sketch a route by hand','动手画一条路线'],subjects:['graph','path'],format:['diagram','example']},
  {id:'visual-code',title:['Draw a graph in code','用代码绘制图'],subjects:['graph','connectivity'],format:['diagram','implementation','proof']},
  {id:'code',title:['Build a graph from data','从数据建一张图'],subjects:['graph'],format:['implementation','data']},
];

export const sampleReaders=[
  {id:'diagram',name:['A visual learner','想看图解的读者'],wants:['diagram','example'],
    request:['“I want to follow a drawing and try one myself.”','“我想照着图，自己动手走一遍。”']},
  {id:'implementation',name:['A reader writing code','想写程序的读者'],wants:['implementation','data'],
    request:['“I have some data. I need an example I can implement.”','“我手上有一份数据，想看怎么写成程序。”']},
  {id:'proof',name:['A reader after a proof','想看证明的读者'],wants:['proof','bounds'],
    request:['“I know the example. I want to see a proof and its bounds.”','“例子我懂了，想看证明和界。”']},
];

export const libraryWords=(keys,t)=>keys.map(key=>t(...words[key])).join(t(', ','、'));
export const libraryQuery=t=>libraryWords(query,t);

export function rankSamplePapers(reader,rule) {
  const matches=(keys,wanted)=>keys.filter(key=>wanted.includes(key)).length;
  const ranked=samplePapers.map(paper=>{
    const topic=matches(paper.subjects,query);
    const interest=matches(paper.format,reader.wants);
    return {paper,topic,interest,score:rule==='interest'?interest:topic};
  });
  return ranked.sort((a,b)=>b.score-a.score || b.topic-a.topic);
}

export function explainRank(reader,id,t) {
  const rank=rule=>rankSamplePapers(reader,rule).findIndex(r=>r.paper.id===id)+1;
  const row=rankSamplePapers(reader,'interest').find(r=>r.paper.id===id);
  const missing=reader.wants.filter(k=>!row.paper.format.includes(k));
  return t('Subject → preference: ','主题榜 → 偏好榜：')+rank('topic')+' → '+rank('interest')+
    (missing.length?t('. Still missing: ','。还缺')+libraryWords(missing,t):t('. Both needs met.','。两项需求都满足了。'));
}
