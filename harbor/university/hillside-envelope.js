// Main and upper plan sheets published by SAOTA. Pixel coordinates use the
// 1100-wide press image; the graphic scale was measured on its 1550-wide copy.
export function planPoint(px, py) {
  const scale=1550/1100;
  return [(px*scale-530)/15.45, 1.13-(py*scale-191)/15.45];
}

const path=points=>points.map(([x,y])=>planPoint(x,y));
export const houseFloorOutline=path([
  [180,135],[500,135],[537,181],[628,181],[665,265],
  [585,265],[585,355],[555,355],[555,394],[488,394],[488,315],[180,315],
]);
export const mainEnvelopePiers=path([[226,292],[325,292],[474,310],[583,266]]);

function span(a,b,finish,front=false) { return {a,b,finish,front}; }
function sheet(x1,y1,x2,y2,finish,front=false) {
  return span(planPoint(x1,y1),planPoint(x2,y2),finish,front);
}

// Sliding glass leaves are drawn in their stacked, open positions. The gaps
// between these spans give the pool deck and the living rooms shared aisles.
export const mainEnvelopeWalls=[
  span(planPoint(180,135),planPoint(253,135),'slats',true),
  span(planPoint(253,135),planPoint(291,135),'stone',true),
  span(planPoint(291,135),[-3.30,1.13],'glass',true),
  span([-1.54,1.13],planPoint(386,135),'stone',true),
  sheet(386,135,441,135,'glass',true),sheet(441,135,500,135,'slats',true),
  sheet(500,135,537,181,'stone',true),sheet(537,181,581,181,'glass',true),
  sheet(581,181,628,181,'stone',true),sheet(628,181,665,265,'slats',true),
  sheet(180,135,180,189,'stone'),sheet(180,189,224,189,'slats'),
  sheet(224,189,224,229,'glass'),sheet(224,256,224,282,'glass'),
  sheet(224,282,285,282,'glass'),sheet(331,282,375,282,'glass'),
  sheet(375,282,375,235,'glass'),sheet(475,185,475,213,'stone'),
  sheet(475,233,475,264,'glass'),sheet(475,264,509,264,'glass'),
  sheet(543,264,584,264,'glass'),sheet(584,181,584,237,'stone'),
  sheet(584,237,584,264,'glass'),
];

export const upperEnvelopeWalls=[
  sheet(180,135,500,135,'slats',true),sheet(500,135,534,179,'stone',true),
  sheet(534,179,628,179,'slats',true),sheet(628,179,649,224,'stone',true),
  sheet(180,135,180,165,'stone'),sheet(180,165,215,165,'slats'),
  sheet(215,165,215,227,'slats'),sheet(208,227,208,300,'glass'),
  sheet(208,300,314,300,'glass'),sheet(314,300,406,300,'glass'),
  sheet(406,300,406,199,'slats'),
  sheet(461,279,461,379,'glass'),sheet(461,379,556,379,'glass'),
  sheet(556,379,556,241,'slats'),sheet(556,241,580,241,'stone'),
  sheet(580,241,580,223,'stone'),sheet(580,223,649,223,'glass'),
];
