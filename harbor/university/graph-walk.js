const neighbors={A:['B','C'],B:['A','C'],C:['A','B','D'],D:['C']};
export const graphRoutes=['DCAB','DCBA','BACD','ABCD'];
export function nextVertices(path) {
  const candidates=path.length?neighbors[path.at(-1)]:Object.keys(neighbors);
  return candidates.filter(id=>!path.includes(id));
}
export function graphPrompt(path,t) {
  if(!path.length) return t('Choose any start. Visit each point once.','任选起点，每个点恰好走一次。');
  const trace=path.join(' → ')+' · ';
  if(nextVertices(path).length) return trace+t('Choose an unvisited neighbour.','选一个还没走过的邻点。');
  return trace+t('No exit. Left out: ','走不通了，遗漏了 ')+Object.keys(neighbors).filter(v=>!path.includes(v)).join(', ')+
    t('. Undo or start again.','。可以撤销或重选起点。');
}
