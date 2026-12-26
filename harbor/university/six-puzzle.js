// Solid chalk lines connect acquaintances, dashed lines connect strangers.
const tables = [
  'AB AD AE BD BF CE CF',
  'AB AC BC BE CF DE',
  'AC AD AE BC CD BF EF',
  'AB BC BE BD CF EF CE',
];

export const seats = [
  ['A', 118, 35], ['B', 282, 35], ['C', 348, 102],
  ['D', 282, 169], ['E', 118, 169], ['F', 52, 102],
];

export function createSixPuzzle() {
  let round = 0;
  let known = new Set(tables[round].split(' '));
  let selected = [];
  const know = (a, b) => known.has(a < b ? a + b : b + a);
  return {
    know,
    get selected() { return selected; },
    pick(label) {
      if (!seats.some(([id]) => id === label)) return;
      if(selected.includes(label)) selected=selected.filter(id=>id!==label);
      else if(selected.length<3) selected=[...selected,label];
    },
    next() {
      round = (round + 1) % tables.length;
      const order=seats.map(([id])=>id);
      for(let i=order.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      const remap=v=>order[v.charCodeAt(0)-65];
      known = new Set(tables[round].split(' ').map(pair=>[...pair].map(remap).sort().join('')));
      selected = [];
    },
    get result() {
      if (selected.length < 3) return '';
      const [a,b,c] = selected;
      const count = Number(know(a,b)) + Number(know(b,c)) + Number(know(a,c));
      return count === 3 ? 'friends' : count === 0 ? 'strangers' : 'mixed';
    },
    friendsOf(label) {
      return seats.map(([other]) => other).filter(other => know(label, other));
    },
  };
}

// Both the 3D chalkboard texture and the accessible desk panel draw this diagram.
export function drawSixLines(chalk, puzzle) {
  chalk.save();
  for (let i = 0; i < seats.length; i++) {
    const [a, ax, ay] = seats[i];
    for (const [b, bx, by] of seats.slice(i + 1)) {
      const solid = puzzle.know(a, b);
      const active = puzzle.selected.includes(a) && puzzle.selected.includes(b);
      chalk.strokeStyle = active ? '#ffdc91' : solid ? '#dedec0' : '#8fb5ab';
      chalk.globalAlpha = puzzle.selected.length > 1 && !active ? .55 : 1;
      chalk.lineWidth = active ? 3 : 1.6;
      chalk.lineCap = 'round';
      chalk.setLineDash(solid ? [] : [3.4, 4.6]);
      chalk.beginPath();
      chalk.moveTo(ax, ay);
      chalk.lineTo(bx, by);
      chalk.stroke();
    }
  }
  chalk.restore();
}
