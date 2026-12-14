// Studio links remember the vehicle and framing, including on browser Back.
export function heroShot(hash) {
  const match=/^#protagonist(?:-(bike|car))?(-portrait)?$/.exec(hash);
  return match && {mode:match[1] ?? 'walk',portrait:Boolean(match[2])};
}
export function heroHash(mode,portrait) {
  return '#protagonist'+(mode==='walk'?'':'-'+mode)+(portrait?'-portrait':'');
}
