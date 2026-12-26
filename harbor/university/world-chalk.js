import * as THREE from 'three';
import { createSixPuzzle, drawSixLines, seats } from './six-puzzle.js';

export function createWorldChalk({scene, lang, stops}) {
  const center = stops.find(stop => stop.id === 'center');
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const puzzle = createSixPuzzle();
  const width = 6.22, height = 2.19;
  const labelRadius = 11;
  // The front corner of the folded roof covers the right side from the footpath.
  // Keep all six chalk circles on the exposed portion of the original board.
  const graphScale = .78, graphLeft = 3;
  const seatX = x => graphLeft + x * graphScale;
  const canvas = document.createElement('canvas');
  canvas.width = 960; canvas.height = 336;
  const chalk = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({map:texture}));
  board.name = 'Innovation Center · six-person chalkboard';
  board.position.set(center.x - 2.13, 2.48, center.z - 3.24);
  scene.add(board);

  const clear = new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const hitGeometry = new THREE.PlaneGeometry(width * .111, height * .245);
  const hits = seats.map(([,x,y]) => {
    const mesh = new THREE.Mesh(hitGeometry, clear);
    mesh.position.set((seatX(x)/400-.5)*width,(.5-y/204)*height,.006);
    board.add(mesh);
    return mesh;
  });

  function paint() {
    chalk.setTransform(canvas.width / 400,0,0,canvas.height / 204,0,0);
    chalk.fillStyle = '#294f45'; chalk.fillRect(0,0,400,204);
    chalk.save(); chalk.translate(graphLeft,0); chalk.scale(graphScale,1);
    drawSixLines(chalk,puzzle);
    chalk.restore();
    for (const [label,x,y] of seats) {
      const picked = puzzle.selected.includes(label);
      chalk.beginPath(); chalk.ellipse(seatX(x),y,labelRadius,labelRadius*1.43,0,0,2*Math.PI);
      chalk.fillStyle = picked ? '#f9d389' : '#294f45';
      chalk.strokeStyle = picked ? '#ebae60' : '#e3e2c3';
      chalk.lineWidth = picked ? 2.4 : 1.5;
      chalk.fill(); chalk.stroke();
      // Compensate for the wide board. The circles and letters stay in proportion.
      chalk.save(); chalk.translate(seatX(x),y); chalk.scale(1,1.43);
      chalk.font = 'bold 17px Georgia, serif'; chalk.textAlign = 'center'; chalk.textBaseline = 'middle';
      chalk.fillStyle = picked ? '#25473b' : '#f7ecd1'; chalk.fillText(label,0,.7);
      chalk.restore();
    }
    texture.needsUpdate = true;
  }

  const viewing = {x:center.x-2, y:1.85, z:center.z-.85, width:9.2, height:6.9};
  const stand = {x:center.x-2.13, z:center.z+2.32, radius:2.55};
  let playing = false;
  const choices = seats.map(([label],i) => ({
    id:'seat-'+label, label, mesh:hits[i],
    get pressed() { return puzzle.selected.includes(label); },
    get disabled() { return puzzle.selected.length===3 && !puzzle.selected.includes(label); },
    act() { puzzle.pick(label); paint(); },
  }));
  choices.push({id:'next', label:t('New seating','换一桌'), act() { puzzle.next(); paint(); }});

  function hint() {
    const selected = puzzle.selected.join(' · ');
    switch (puzzle.result) {
      case 'friends': return t(selected + ' all know each other.',selected + ' 两两认识，找到了！');
      case 'strangers': return t(selected + ' are mutual strangers.',selected + ' 两两都不认识，找到了！');
      case 'mixed': return t(selected + ' has both line styles. Tap a selected seat to remove it first.',selected + ' 有两种线，先点已选座位取消，再选新人。');
    }
    if (puzzle.selected.length === 2) {
      return puzzle.know(...puzzle.selected)
        ? t(selected + ' are acquainted. Pick a third seat.',selected + ' 认识，再选一人。')
        : t(selected + ' are strangers. Pick a third seat.',selected + ' 不认识，再选一人。');
    }
    if (puzzle.selected.length === 1) return t('Seat '+selected+' selected. Pick two more.', '已选 '+selected+'，再选两人。');
    return t('Pick three seats linked entirely by solid lines or entirely by dashes.',
      '选三个座位，让它们之间都连实线，或者都连虚线。');
  }
  paint();
  return {
    update(elapsed,dt,player) {
      if (playing && (player.mode !== 'walk' || Math.hypot(player.x-stand.x,player.z-stand.z) > stand.radius+.3)) playing = false;
    },
    interactions() {
      return [{...stand,id:'center-chalk', title:t('Six-person chalkboard','六人黑板'),
        pinX:board.position.x, pinY:board.position.y+.96, pinZ:board.position.z,
        mesh:board, label:playing ? t('Put the chalk down','放下粉笔') : t('Pick up the chalk','拿起粉笔'),
        hint:playing ? hint() : t('Solve the puzzle on the board.','到黑板前试试六人问题。'),
        choices:playing ? choices : [], view:playing ? viewing : undefined,
        act() { playing = !playing; },
      }];
    },
    dispose() {
      board.removeFromParent();
      board.geometry.dispose(); board.material.dispose(); texture.dispose(); hitGeometry.dispose(); clear.dispose();
    },
  };
}
