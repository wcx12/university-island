// SAOTA's published first-floor drawing (1550 × 1096), calibrated against its
// metric bar. Pixel coordinates are kept beside each other here so the curved
// pool, its stepping stones, the fire lounge and its retaining wall stay aligned.
// https://www.archdaily.com/938650/hillside-house-saota/5eaa19afb357650484000066-hillside-house-saota-first-floor-plan
export const terracePlanPoint=(x,y)=>[(x-530)/15.45,1.13-(y-191)/15.45];
const points=(coords)=>coords.map(([x,y])=>terracePlanPoint(x,y));

// The western edge of the basin is a flowing weir rather than a rectangular
// pool with clipped corners. These stations follow the inside edge of the hedge.
export const wetEdge=points([
  [201,371],[197,387],[193,402],[190,419],[189,437],[190,454],
  [194,471],[201,487],[211,503],[222,516],[235,527],[250,536],
  [268,543],[287,548],[308,550],[330,550],[351,551],[373,552],
  [393,555],[413,559],[433,564],[453,570],[473,578],[494,587],
  [513,597],[531,609],[549,622],[565,635],[579,648],[594,663],
  [608,678],[623,691],[636,699],[648,705],[661,710],
]);

// The returns run round the fire lounge and two timber sun platforms.
export const poolOutline=[...wetEdge,...points([
  [661,641],[783,641],[783,554],[751,554],[751,614],[662,614],
  [662,443],[631,443],[631,554],[589,554],[589,457],
  [480,457],[480,502],[325,502],[325,457],[240,457],[240,371],
])];
export const innerCourtWater=points([[632,295],[663,295],[663,400],[632,400]]);

// The broad structural headland includes the garden under the eastern return,
// the motor-court edge, and the coping beyond the open overflow on the west.
export const residencePlatformOutline=points([
  [181,191],[709,191],[758,252],[882,252],[945,373],[924,432],
  [884,484],[845,544],[816,613],[810,650],[799,678],[780,701],
  [752,719],[723,727],[694,726],[667,720],[642,712],[616,699],
  [596,684],[578,667],[557,647],[535,630],[510,615],[482,602],
  [455,592],[425,584],[392,579],[362,575],[331,574],[300,574],
  [275,572],[250,565],[227,555],[207,540],[190,522],[178,500],
  [169,477],[163,454],[162,430],[164,411],[169,390],[175,363],
  [178,338],[180,308],[181,270],
]);

export function withinPlanPolygon(x,z,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [ax,az]=polygon[i],[bx,bz]=polygon[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

export const withinResidencePlatform=(x,z)=>withinPlanPolygon(x,z,residencePlatformOutline);
