import * as THREE from 'three';

// Match the six brass joints and ten rods of the sculpture on the teaching forecourt.
const joints = [[-5.56,.84,1.51],[-5.08,1.86,1.01],[-4.62,2.76,.92],
  [-3.62,1.29,1.37],[-4.32,1.88,1.77],[-4.43,.82,1.16]];
const rods = [[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,4],[3,4],[3,5],[4,5]];
const letters = 'ABCDEF';

function makeBadge(letter) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 76px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff0c4';
  ctx.strokeText(letter,48,50); ctx.fillStyle = '#25463d'; ctx.fillText(letter,48,50);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false}));
  badge.position.set(.074,.161,.219); badge.scale.setScalar(.43);
  return badge;
}

export function createWorldTeaching({scene,lang,stops}) {
  const hall = stops.find(stop => stop.id === 'teaching');
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const deck = new THREE.Group(); deck.name = 'Teaching Building · graph sculpture';
  deck.position.set(hall.x,0,hall.z); scene.add(deck);
  const material = color => new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.18});
  const brass = material('#e2a74d'), reached = material('#76d2ae'), last = material('#f98349');
  const lit = new THREE.MeshBasicMaterial({color:'#f3cb67'});
  const bead = new THREE.IcosahedronGeometry(.232,2);
  const rod = new THREE.CylinderGeometry(.077,.077,1,9);
  const vertices = joints.map((point,i) => {
    const lamp = new THREE.Mesh(bead,brass);
    lamp.position.set(...point); lamp.add(makeBadge(letters[i])); deck.add(lamp);
    return lamp;
  });
  const links = rods.map(([a,b]) => {
    const line = new THREE.Mesh(rod,lit), from = vertices[a].position, to = vertices[b].position;
    const dir = new THREE.Vector3().subVectors(to,from);
    line.position.addVectors(from,to).multiplyScalar(.5);
    line.scale.y = dir.length(); line.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    deck.add(line); return line;
  });

  const stand = {x:hall.x-6.27,z:hall.z+3.36,radius:1.65};
  const view = {x:hall.x-4.64,y:1.62,z:hall.z+1.48,width:5.6,height:4.4};
  let playing = false;
  const path = [0];
  const neighbors = () => {
    const end = path.at(-1);
    return rods.filter(edge => edge.includes(end)).map(([a,b]) => a === end ? b : a).filter(i => !path.includes(i));
  };
  function paint() {
    vertices.forEach((v,i) => {
      v.visible = playing;
      v.material = i === path.at(-1) ? last : path.includes(i) ? reached : brass;
      v.scale.setScalar(i === path.at(-1) ? 1.21 : 1);
    });
    rods.forEach(([a,b],i) => {
      const ia = path.indexOf(a), ib = path.indexOf(b);
      links[i].visible = playing && ia >= 0 && ib >= 0 && Math.abs(ia-ib) === 1;
    });
  }
  function toggle() { playing = !playing; paint(); }
  function hint() {
    if (!playing) return t('Try tracing a route across the courtyard sculpture.','试着沿教学楼前的图论模型走一笔。');
    const trace = path.map(i => letters[i]).join(' → ');
    if (path.length === 6) return t(trace+' visits every vertex once. A Hamiltonian path!',trace+'，每点恰好一次。这就是哈密顿路径！');
    if (!neighbors().length) return t(trace+' is a dead end. Undo a step to try another branch.',trace+' 走进了死胡同，退一步试试别的分岔。');
    return t(trace+' · Follow a rod to a new vertex. Visit all six once.',trace+' · 沿杆点亮相邻的新节点，每点只走一次。');
  }
  paint();
  return {
    update(elapsed,dt,player) {
      if (playing && (player.mode !== 'walk' || Math.hypot(player.x-stand.x,player.z-stand.z) > stand.radius+.25)) toggle();
    },
    interactions() {
      const choices = [];
      if (playing) {
        for (const i of neighbors()) choices.push({id:'node-'+letters[i],label:letters[i],mesh:vertices[i],
          act() { if (playing && neighbors().includes(i)) { path.push(i); paint(); } }});
        if (path.length > 1) choices.push({id:'undo',label:t('Undo','退一步'),act() { if (path.length > 1) path.pop(); paint(); }});
        if (path.length === 6) choices.push({id:'reset',label:t('Trace again','再走一笔'),act() { path.length=1; paint(); }});
      }
      return [{...stand,id:'teaching-graph',title:t('Graph sculpture','图论模型'),
        pinX:hall.x-4.61,pinY:3.43,pinZ:hall.z+1.22,label:playing ? t('Leave the sculpture','收手') : t('Light the first vertex','点亮起点'),
        hint:hint(),view:playing ? view : undefined,act:toggle,choices}];
    },
    dispose() {
      deck.removeFromParent();
      for (const vertex of vertices) {
        const badge = vertex.children[0]; badge.material.map.dispose(); badge.material.dispose();
      }
      for (const resource of [brass,reached,last,lit,bead,rod]) resource.dispose();
    },
  };
}
