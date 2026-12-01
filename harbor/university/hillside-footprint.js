// Metres from the house's marker. +Z looks back toward the campus road.
export const hillsideLot={west:-22.8,east:27,back:-34.5,front:2.4};

export function insideHillsideLot(x,z) {
  return x>=hillsideLot.west && x<=hillsideLot.east && z>=hillsideLot.back && z<=hillsideLot.front;
}
