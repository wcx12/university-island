import * as THREE from 'three';
import { createSixPuzzle, drawSixLines, seats } from './six-puzzle.js';
import {createChalkRelay} from './chalk-relay.js';
import {keepChalk} from './chalk-rubbings.js';

export function createWorldChalk({scene, lang, stops}) {
  const center = stops.find(stop => stop.id === 'center');
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const puzzle = createSixPuzzle();
  const relay=createChalkRelay(puzzle,lang);
  const width = 6.22, height = 2.19;
  const labelRadius = 11;
  // Keep the six circles visible from the footpath, leaving room for the
  // first completed triangle in the margin when a classmate takes a turn.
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
      if(label===relay.marker?.label){
        chalk.save();
        chalk.beginPath();chalk.ellipse(seatX(x),y,16,22.88,0,0,Math.PI*2);
        chalk.strokeStyle='#ffe49f';chalk.lineWidth=2;chalk.setLineDash([2.1,3.8]);
        chalk.stroke();chalk.restore();
      }
      // Compensate for the wide board. The circles and letters stay in proportion.
      chalk.save(); chalk.translate(seatX(x),y); chalk.scale(1,1.43);
      chalk.font = 'bold 17px Georgia, serif'; chalk.textAlign = 'center'; chalk.textBaseline = 'middle';
      chalk.fillStyle = picked ? '#25473b' : '#f7ecd1'; chalk.fillText(label,0,.7);
      chalk.restore();
    }
    if(relay.first){
      // The blank right margin stays clear of all six original hit targets.
      chalk.save();chalk.translate(322,62);chalk.scale(1,1.43);
      chalk.strokeStyle='#ffe4a1';chalk.fillStyle='#ffe4a1';chalk.lineWidth=1.9;
      chalk.font='bold 12px Georgia, serif';chalk.textAlign='center';
      if(relay.first.kind==='strangers')chalk.setLineDash([3,3]);
      chalk.beginPath();chalk.moveTo(0,0);chalk.lineTo(-21,35);chalk.lineTo(21,35);
      chalk.closePath();chalk.stroke();
      const [a,b,c]=relay.first.seats;
      chalk.fillText(a,0,-5);chalk.fillText(b,-26,46);chalk.fillText(c,26,46);
      chalk.restore();
    }
    texture.needsUpdate = true;
  }

  // A shallow view keeps both pendants above A and B. Reserve room for the
  // real controls so the side rail never overlaps a seat on a narrow screen.
  const viewing = {x:center.x-2.13, y:2.24, z:center.z-2.5, width:6.96,height:4.5,
    table:true,nearDepth:12.5,cameraOffset:new THREE.Vector3(0,.348,1).normalize().multiplyScalar(235)};
  const stand = {x:center.x-2.13, z:center.z+2.32, radius:2.55};
  let playing = false;
  const choices = seats.map(([label],i) => ({
    id:'seat-'+label, label, mesh:hits[i],
    kind:'seat',
    get description(){
      const friends=puzzle.friendsOf(label);
      return t('Seat '+label+'. Knows '+friends.join(', ')+'.','座位 '+label+'。认识 '+friends.join('、')+'。');
    },
    get pressed() { return puzzle.selected.includes(label); },
    get disabled() { return puzzle.selected.length===3 && !puzzle.selected.includes(label); },
    act() { relay.pick(label); paint(); },
  }));
  choices.push({id:'chalk-partner',get label(){return relay.label;},act(){
    const pair=relay.act();
    if(pair)relay.respond(keepChalk(pair,lang));
    paint();
  }});
  choices.push({id:'next', label:t('New seating','换一桌'), act() { relay.next(); paint(); }});

  function hint() {
    const selected = puzzle.selected.join(' · ');
    if(relay.prompt)return (!relay.pair&&puzzle.selected.length===3?selected+'　':'')+relay.prompt;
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
        fieldUI:playing?'chalk':undefined,meta:playing?relay.summary:'',skipCheckpoint:true,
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
