// Xue & Zhong, arXiv:2611.06944v2, Theorem 1.1. An entry is the number
// of copies at that rank. A trailing r means reversal of the entire vector.
export const researchOrders = [2, 3, 4];
export const researchFamilies = ['A', 'B', 'Br', 'C', 'Cr', 'D', 'Dr', 'E'];

export function researchHand(n, family) {
  if (!researchOrders.includes(n) || !researchFamilies.includes(family)) return null;
  const ranks = 3*n;
  const ones = length => Array(length).fill(1);
  let counts;
  switch (family[0]) {
    case 'A': counts = [3, ...ones(ranks-2), 3]; break;
    case 'B': counts = [3, ...ones(ranks-5), 4, 1, 1, 0]; break;
    case 'C': counts = [1, 1, 4, ...ones(ranks-5), 3, 0]; break;
    case 'D': counts = [0, 1, 4, 2, ...ones(ranks-6), 3, 0]; break;
    case 'E': counts = n===2 ? [0, 1, 4, 4, 1, 0] : [0, 1, 1, 4, ...ones(ranks-8), 4, 1, 1, 0]; break;
  }
  return family.endsWith('r') ? counts.reverse() : counts;
}

// Remove the sequence 1-2-3; the task is now to form n melds and a pair.
export function researchShortHand(n) {
  const counts = researchHand(n,'A');
  if (counts) for (let i=0; i<3; i++) counts[i]--;
  return counts;
}

// Proposition 3.6. After removing the pair, reserve tiles for sequences
// begun at the two previous ranks. Every remaining triple can be a triplet:
// three identical sequences can always be replaced with three triplets.
function canonicalMelds(counts) {
  const melds = [];
  let previous = 0, twoBack = 0;
  for (let i=0; i<counts.length; i++) {
    const available = counts[i] - previous - twoBack;
    if (available < 0) return null;
    const sequences = available % 3;
    if (sequences && i+2 >= counts.length) return null;
    const rank = i+1;
    for (let j=0; j<Math.floor(available/3); j++) melds.push([rank,rank,rank]);
    for (let j=0; j<sequences; j++) melds.push([rank,rank+1,rank+2]);
    twoBack = previous;
    previous = sequences;
  }
  return melds;
}

export function researchDraw(counts, draw) {
  if (!Array.isArray(counts) || !researchOrders.includes(counts.length/3) ||
      !counts.every(count => Number.isSafeInteger(count) && count>=0) ||
      counts.reduce((sum,count)=>sum+count,0)%3!==1 ||
      !Number.isInteger(draw) || draw<1 || draw>counts.length) return null;
  const held = counts[draw-1], remaining = Math.max(0,4-held);
  const completed = counts.slice();
  completed[draw-1]++;
  for (let i=0; i<completed.length; i++) {
    if (completed[i]<2) continue;
    completed[i]-=2;
    const melds = canonicalMelds(completed);
    completed[i]+=2;
    if (melds) return {draw, held, remaining, abstract:true, live:completed.every(count=>count<=4), pair:i+1, melds};
  }
  return {draw, held, remaining, abstract:false, live:false, pair:null, melds:[]};
}

export function researchWaits(counts) {
  const abstract = [], live = [];
  if (Array.isArray(counts)) {
    for (let rank=1; rank<=counts.length; rank++) {
      const result = researchDraw(counts, rank);
      if (result?.abstract) abstract.push(rank);
      if (result?.live) live.push(rank);
    }
  }
  return {abstract, live};
}
