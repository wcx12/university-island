const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const valid = point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);

function project(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  const foot = [a[0] + t * dx, a[1] + t * dz];
  return { point: foot, t, offset: distance(point, foot) };
}

// Return a signed turn from the driver's point of view in the X/Z plane.
function direction(before, junction, after) {
  const ax = junction[0]-before[0], az = junction[1]-before[1];
  const bx = after[0]-junction[0], bz = after[1]-junction[1];
  const angle = Math.atan2(ax*bz - az*bx, ax*bx + az*bz);
  return Math.abs(angle) < Math.PI/7 ? 'straight' : angle > 0 ? 'right' : 'left';
}

function makeRoute(rawPoints, junctions) {
  const points = [rawPoints[0]], cumulative = [0];
  for (const end of rawPoints.slice(1)) {
    const start = points[points.length-1];
    const length = distance(start,end);
    if (length < .015) continue;
    // Keep driveway connectors as finely sampled as the road splines.
    const steps = Math.ceil(length/1.05);
    for (let step = 1; step <= steps; step++) {
      const t = step/steps;
      points.push([start[0] + (end[0]-start[0])*t, start[1] + (end[1]-start[1])*t]);
      cumulative.push(cumulative[cumulative.length-1] + length/steps);
    }
  }
  const length = cumulative[cumulative.length-1];
  const route = { points, cumulative, length, turns: [] };
  if (points.length === 1) return route;
  for (const junction of junctions) {
    const nearest = locateOnRoute(route,junction);
    if (nearest.offset > 1.05 || nearest.along < 3 || nearest.remaining < 3) continue;
    let before = nearest.index, after = nearest.index+1;
    while (before > 0 && nearest.along-cumulative[before] < 4.5) before--;
    while (after < points.length-1 && cumulative[after]-nearest.along < 4.5) after++;
    route.turns.push({ at: nearest.along, point: nearest.point,
      direction: direction(points[before],nearest.point,points[after]) });
  }
  route.turns.sort((a,b) => a.at-b.at);
  return route;
}

/** Closest route segment and progress in world units, suitable for detecting a missed turn. */
export function locateOnRoute(route, position) {
  const { points, cumulative, length } = route;
  let best = { point: points[0], index: 0, offset: distance(points[0],position), along: 0, remaining: length };
  for (let i = 1; i < points.length; i++) {
    const hit = project(position,points[i-1],points[i]);
    if (hit.offset >= best.offset) continue;
    const along = cumulative[i-1]+hit.t*(cumulative[i]-cumulative[i-1]);
    best = { point: hit.point, index: i-1, offset: hit.offset, along, remaining: length-along };
  }
  return best;
}

function crossing(a,b,c,d) {
  const rx = b[0]-a[0], rz = b[1]-a[1], sx = d[0]-c[0], sz = d[1]-c[1];
  const den = rx*sz-rz*sx;
  if (Math.abs(den) < 1e-7) return null;
  const dx = c[0]-a[0], dz = c[1]-a[1];
  const t = (dx*sz-dz*sx)/den, u = (dx*rz-dz*rx)/den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0]+rx*t,a[1]+rz*t] : null;
}

/** Build once after scene construction. plan() never moves the car or changes the destination. */
export function createRoadNavigator(geography, obstacles = []) {
  const { routes, canDriveOnLand } = geography;
  const nodes = [], segments = [], junctions = [], ends = [];
  const segmentCells = new Map(), cellSize = 6;
  const cell = value => Math.floor(value/cellSize);
  function connect(a,b) {
    if (a === b || a.edges.includes(b)) return;
    a.edges.push(b); b.edges.push(a);
  }
  function nearbySegments(point) {
    const result = new Set();
    for (let x=cell(point[0]-1); x<=cell(point[0]+1); x++) {
      for (let z=cell(point[1]-1); z<=cell(point[1]+1); z++) {
        for (const segment of segmentCells.get(x+','+z) || []) result.add(segment);
      }
    }
    return result;
  }
  function markJunction(point, a, b) {
    connect(a,b);
    if (!junctions.some(p => distance(p,point) < 1)) junctions.push(point);
  }
  const nearerEnd = (s,p) => distance(s.a.p,p) <= distance(s.b.p,p) ? s.a : s.b;

  // Sample nodes normally have degree two. Join independently sampled roads both at T
  // junctions (the branch can end between samples) and genuine interior crossings.
  routes.forEach((road,line) => {
    let previous;
    road.points.forEach((p,i) => {
      const node = { id: nodes.length, p, edges: [] };
      nodes.push(node);
      if (i === 0 || i === road.points.length-1) ends.push({node,line});
      if (previous) {
        connect(previous,node);
        const segment = { a: previous, b: node, line, width: road.width };
        for (const other of nearbySegments(previous.p)) {
          if (line === other.line) continue;
          const hit = crossing(previous.p,p,other.a.p,other.b.p);
          if (hit) markJunction(hit,nearerEnd(segment,hit),nearerEnd(other,hit));
        }
        segments.push(segment);
        for (let x=cell(Math.min(previous.p[0],p[0])); x<=cell(Math.max(previous.p[0],p[0])); x++) {
          for (let z=cell(Math.min(previous.p[1],p[1])); z<=cell(Math.max(previous.p[1],p[1])); z++) {
            const key = x+','+z;
            if (!segmentCells.has(key)) segmentCells.set(key,[]);
            segmentCells.get(key).push(segment);
          }
        }
      }
      previous = node;
    });
  });
  for (const {node,line} of ends) {
    const nearestByLine = new Map();
    for (const segment of nearbySegments(node.p)) {
      if (segment.line === line) continue;
      const hit = project(node.p,segment.a.p,segment.b.p);
      if (hit.offset <= .16 && hit.offset < (nearestByLine.get(segment.line)?.offset ?? Infinity)) {
        nearestByLine.set(segment.line,{offset: hit.offset, node: nearerEnd(segment,hit.point)});
      }
    }
    for (const other of nearestByLine.values()) markJunction(node.p,node,other.node);
  }

  // Actual roads and bridges have been cleared for the car. New geometry in a
  // route is limited to its two approach lines, which must also be safe to drive.
  function openGround(point) {
    if (!valid(point) || !canDriveOnLand(...point)) return false;
    return !obstacles.some(rect =>
      Math.hypot(Math.max(0,Math.abs(point[0]-rect.x)-rect.halfX),
        Math.max(0,Math.abs(point[1]-rect.z)-rect.halfZ)) < .60);
  }
  function visible(a,b) {
    const length = distance(a,b);
    if (length < .03) return true;
    const dx = (b[0]-a[0])/length, dz = (b[1]-a[1])/length;
    const nearby = obstacles.filter(r =>
      r.x+r.halfX+.8 >= Math.min(a[0],b[0]) && r.x-r.halfX-.8 <= Math.max(a[0],b[0]) &&
      r.z+r.halfZ+.8 >= Math.min(a[1],b[1]) && r.z-r.halfZ-.8 <= Math.max(a[1],b[1]));
    const steps = Math.ceil(length/.5);
    for (let i=0; i<=steps; i++) {
      const x = a[0]+dx*length*i/steps, z = a[1]+dz*length*i/steps;
      if (!canDriveOnLand(x,z) || !canDriveOnLand(x-dz*.48,z+dx*.48) ||
          !canDriveOnLand(x+dz*.48,z-dx*.48)) return false;
      if (nearby.some(r => Math.abs(x-r.x)<r.halfX+.7 && Math.abs(z-r.z)<r.halfZ+.7)) return false;
    }
    return true;
  }
  function projections(p) {
    return segments.map(s => ({ ...project(p,s.a.p,s.b.p), segment: s }))
      .sort((a,b) => a.offset-b.offset);
  }
  function access(p) {
    for (const candidate of projections(p)) {
      if (candidate.offset > 40) break;
      if (visible(p,candidate.point)) return candidate;
    }
    return null;
  }
  function isRoadPoint(p) {
    if (!openGround(p)) return false;
    return projections(p).some(candidate => candidate.offset <= candidate.segment.width/2);
  }

  function pathBetween(start, end) {
    if (start.segment === end.segment) return [start.point,end.point];
    // A* on a sparse graph of long chains. Its frontier only branches at junctions.
    const goal = { id: nodes.length, p: end.point, edges: [] };
    const previous = new Int32Array(nodes.length+1).fill(-1);
    const costs = new Float64Array(nodes.length+1).fill(Infinity);
    const frontier = new Set([start.segment.a,start.segment.b]);
    for (const node of frontier) costs[node.id] = distance(start.point,node.p);
    while (frontier.size) {
      let active, best = Infinity;
      for (const node of frontier) {
        const priority = costs[node.id]+distance(node.p,goal.p);
        if (priority < best) { active=node; best=priority; }
      }
      if (active === goal) {
        const path = [goal.p];
        for (let id=previous[goal.id]; id>=0; id=previous[id]) path.push(nodes[id].p);
        path.push(start.point);
        return path.reverse();
      }
      frontier.delete(active);
      const atEnd = active === end.segment.a || active === end.segment.b;
      for (const next of atEnd ? [...active.edges,goal] : active.edges) {
        const cost = costs[active.id]+distance(active.p,next.p);
        if (cost >= costs[next.id]-1e-7) continue;
        previous[next.id] = active.id;
        costs[next.id] = cost;
        frontier.add(next);
      }
    }
    return null;
  }
  function plan(from,to) {
    if (!openGround(from) || !openGround(to)) return null;
    if (distance(from,to) < 3 && visible(from,to)) return makeRoute([from,to],[]);
    const start = access(from), end = access(to);
    if (!start || !end) return null;
    const roadPath = pathBetween(start,end);
    return roadPath ? makeRoute([from,...roadPath,to],junctions) : null;
  }
  // Link distant walks through the campus lanes, with pedestrian-sized approaches at either end.
  function walkingSpine(from,to,localPath) {
    function approach(p) {
      const tried = [];
      for (const anchor of projections(p)) {
        if (anchor.offset > 40 || tried.length >= 14) break;
        if (tried.some(previous => distance(previous,anchor.point) < 1.1)) continue;
        tried.push(anchor.point);
        const steps = localPath(p,anchor.point);
        if (steps) return {anchor,steps};
      }
      return null;
    }
    const start = approach(from), end = approach(to);
    if (!start || !end) return null;
    const spine = pathBetween(start.anchor,end.anchor);
    return spine ? [...start.steps,...spine,...end.steps.reverse()] : null;
  }
  function nearestRoad(point) {
    return projections(point).find(candidate => openGround(candidate.point))?.point;
  }
  return { plan, isRoadPoint, walkingSpine, nearestRoad };
}

export function createFootNavigator(roads, canWalkAt, estate) {
  const gridSize = .52;
  const onEstate=([x,z])=>estate && x>=estate.west && x<=estate.east && z>=estate.back && z<=estate.front;
  function clearLine(a,b) {
    const length = distance(a,b), steps = Math.max(1,Math.ceil(length/.20));
    for (let i=0; i<=steps; i++) {
      const t = i/steps;
      const margin = Math.min(.14, length*t*.7, length*(1-t)*.7);
      if (!canWalkAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,margin)) return false;
    }
    return true;
  }
  // Search the small part of the pavement around a building, table or parked vehicle.
  function localPath(from,to,area) {
    if (!canWalkAt(...from) || !canWalkAt(...to)) return null;
    if (clearLine(from,to)) return [from,to];
    const pad = 5.5;
    const x0 = area?.west ?? Math.min(from[0],to[0])-pad;
    const z0 = area?.back ?? Math.min(from[1],to[1])-pad;
    const x1 = area?.east ?? Math.max(from[0],to[0])+pad;
    const z1 = area?.front ?? Math.max(from[1],to[1])+pad;
    const fit = area ? Math.floor : Math.ceil;
    const cols = fit((x1-x0)/gridSize)+1, rows = fit((z1-z0)/gridSize)+1;
    const pointAt = id => [x0+(id%cols)*gridSize, z0+Math.floor(id/cols)*gridSize];
    const costs = new Float64Array(cols*rows).fill(Infinity);
    const parents = new Int32Array(cols*rows).fill(-1);
    const open = new Map();
    const sx = Math.round((from[0]-x0)/gridSize), sz = Math.round((from[1]-z0)/gridSize);
    for (let iz=sz-1; iz<=sz+1; iz++) for (let ix=sx-1; ix<=sx+1; ix++) {
      if (ix<0 || ix>=cols || iz<0 || iz>=rows) continue;
      const id = iz*cols+ix, point = pointAt(id);
      if (!canWalkAt(...point,.14) || !clearLine(from,point)) continue;
      costs[id] = distance(from,point);
      open.set(id,costs[id]+distance(point,to));
    }
    while (open.size) {
      let id, lowest = Infinity;
      for (const [candidate,f] of open) if (f < lowest) { lowest=f; id=candidate; }
      open.delete(id);
      const point = pointAt(id);
      if (distance(point,to) < gridSize*2 && clearLine(point,to)) {
        const path = [to];
        for (let p=id; p!==-1; p=parents[p]) path.push(pointAt(p));
        path.push(from);
        path.reverse();
        const smooth = [from];
        for (let i=0; i<path.length-1;) {
          let j = path.length-1;
          while (j>i+1 && !clearLine(path[i],path[j])) j--;
          smooth.push(path[j]);
          i=j;
        }
        return smooth;
      }
      const x = id%cols, z = Math.floor(id/cols);
      for (let dz=-1; dz<=1; dz++) for (let dx=-1; dx<=1; dx++) {
        const nx=x+dx, nz=z+dz;
        if ((!dx && !dz) || nx<0 || nx>=cols || nz<0 || nz>=rows) continue;
        const nextId=nz*cols+nx, cost=costs[id]+gridSize*Math.hypot(dx,dz);
        if (cost+.00001 >= costs[nextId]) continue;
        const next=pointAt(nextId);
        if (!canWalkAt(...next,.14) || !clearLine(point,next)) continue;
        costs[nextId]=cost;
        parents[nextId]=id;
        open.set(nextId,cost+distance(next,to));
      }
    }
    return null;
  }
  function plan(from,to) {
    if (!valid(from) || !valid(to) || !canWalkAt(...from) || !canWalkAt(...to)) return null;
    // A long interior corridor can be further from a sitting room than the
    // normal pavement search range. Find the actual doorway on this storey.
    if (onEstate(from) && onEstate(to)) {
      const path=localPath(from,to,estate);
      return path ? makeRoute(path,[]) : null;
    }
    if (distance(from,to) <= 32) {
      const path = localPath(from,to);
      if (path) return makeRoute(path,[]);
    }
    const spine = roads.walkingSpine(from,to,localPath);
    if (!spine) return null;
    const path = [from];
    for (const point of spine) {
      const last = path[path.length-1];
      if (distance(last,point) < .015 || !canWalkAt(...point)) continue;
      if (clearLine(last,point)) path.push(point);
      else {
        const detour = localPath(last,point);
        if (!detour) return null;
        path.push(...detour.slice(1));
      }
    }
    return makeRoute(path,[]);
  }
  return {plan};
}
