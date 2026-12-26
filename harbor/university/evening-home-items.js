// Both the 3D desk and the text walk show what this visitor really carried.
export function homeMementos(state) {
  const result=[];
  if (state.draft==='sketch' || state.draft==='annotated') result.push(state.draft);
  if (state.souvenir==='ticket' || state.souvenirs?.includes('ticket') || state.mealEaten) result.push('ticket');
  if (state.souvenir==='leaf' || state.souvenirs?.includes('leaf')) result.push('leaf');
  for(const id of ['routeSlip','graphCopy']) if(state.souvenirs?.includes(id)) result.push(id);
  for(const id of state.friends||[]) result.push(id);
  result.push('key');
  return result;
}

export function packingMementos(state) {
  return [...new Set([...state.shelf,'key'])];
}
