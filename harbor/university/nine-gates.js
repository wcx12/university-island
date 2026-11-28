// One suit, no jokers. Each of the nine ranks has four physical copies.
export const rounds = [
  {id: 'classic', hand: [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9]},
  {id: 'swap', hand: [1, 1, 1, 2, 3, 4, 4, 6, 7, 8, 9, 9, 9]},
];

function validRank(rank) {
  return Number.isInteger(rank) && rank >= 1 && rank <= 9;
}

function splitMelds(counts) {
  const first = counts.findIndex(count => count > 0);
  if (first === -1) return [];

  // The smallest remaining tile can only start a sequence or form a triplet.
  const options = [];
  if (counts[first] >= 3) options.push([first, first, first]);
  if (first <= 7 && counts[first + 1] && counts[first + 2]) {
    options.push([first, first + 1, first + 2]);
  }
  for (const meld of options) {
    const remaining = counts.slice();
    for (const rank of meld) remaining[rank]--;
    const rest = splitMelds(remaining);
    if (rest) return [meld, ...rest];
  }
  return null;
}

export function solveDraw(hand, draw) {
  if (!Array.isArray(hand) || hand.length !== 13 || !validRank(draw)) return null;
  const counts = Array(10).fill(0);
  counts[draw] = 1;
  for (const rank of hand) {
    if (!validRank(rank) || ++counts[rank] > 4) return null;
  }
  for (let pair = 1; pair <= 9; pair++) {
    if (counts[pair] < 2) continue;
    const remaining = counts.slice();
    remaining[pair] -= 2;
    const melds = splitMelds(remaining);
    if (melds) return {pair, melds};
  }
  return null;
}

export function winningDraws(hand) {
  const waits = [];
  for (let draw = 1; draw <= 9; draw++) {
    if (solveDraw(hand, draw)) waits.push(draw);
  }
  return waits;
}
