import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { tableTurn } from './dining-state.js';
import { createBumpActor } from './bump-actor.js';
import { createSteam } from './dining-steam.js';

const cube = new THREE.BoxGeometry();
const round = new THREE.IcosahedronGeometry(1, 1);
const grain = new THREE.IcosahedronGeometry(1, 0);
const rims = new Map(), colors = new Map();
const up = new THREE.Vector3(0, 1, 0);
const night = '#353b39', steel = '#a5a89b', ivory = '#f5e8cd', tan = '#b77950';
const guestStool = {x:-1.15,z:-1.29};
const guestPlate = {x:-.88,y:1.122,z:-.62};

function guestFloor(x,z) {
  if (Math.abs(x)>7.2 || z < -4.51) return .07;
  return THREE.MathUtils.lerp(.20,.07,THREE.MathUtils.smoothstep(z,2.55,3.2));
}

function part(parent, shape, color, x, y, z, sx, sy, sz) {
  if (!colors.has(color)) colors.set(color, new THREE.MeshStandardMaterial({color, roughness:color===steel ? .30 : .86, metalness:color===steel ? .68 : 0, flatShading:true}));
  const m = new THREE.Mesh(shape, colors.get(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.receiveShadow = m.castShadow = true;
  parent.add(m);
  return m;
}
function box(p, color, x,y,z,w,h,d) { return part(p,cube,color,x,y,z,w,h,d); }
function oval(p, color, x,y,z,w,h,d) { return part(p,round,color,x,y,z,w,h,d); }
function disc(p, color, x,y,z,rx,rz,height,ratio=1) {
  if (!rims.has(ratio)) rims.set(ratio,new THREE.CylinderGeometry(1,ratio,1,20));
  return part(p,rims.get(ratio),color,x,y,z,rx,height,rz);
}
function rod(p, color, a,b, width) {
  const line = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const m = disc(p,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,width,line.length());
  m.quaternion.setFromUnitVectors(up,line.normalize());
  return m;
}

function grillTable() {
  const g = new THREE.Group();
  for (const side of [-1,1]) {
    for (const z of [-.49,.49]) box(g,night,side*1.26,.44,z,.12,.80,.12);
    box(g,night,side*1.26,.12,0,.14,.11,1.15);
    // Stools at the ends leave the front of the table free for the player.
    const stoolX = side*2.05;
    for (const z of [-.18,.18]) {
      box(g,night,stoolX,.29,z,.13,.51,.09);
    }
    disc(g,'#ae523b',stoolX,.57,0,.33,.33,.13);
  }
  // A third place faces the person standing at the open edge of the grate.
  const {x:seatX,z:seatZ}=guestStool;
  for (const side of [-1,1]) {
    box(g,night,seatX+side*.20,.39,seatZ,.085,.39,.32);
  }
  disc(g,night,seatX,.56,seatZ,.34,.32,.074);
  disc(g,'#b7533b',seatX,.605,seatZ,.33,.31,.060);
  box(g,'#714d3b',0,.84,0,3.43,.20,1.40);
  for (let i=0;i<4;i++) box(g,i%2?'#c48959':tan,0,.946,-.57+i*.38,3.50,.07,.365);
  disc(g,night,0,1.055,0,1.14,.57,.14,.92);
  disc(g,steel,0,1.128,0,1.09,.54,.045);
  disc(g,'#614033',0,1.155,0,1.035,.495,.022);
  for (let i=0;i<24;i++) {
    const a=i*2.40, r=Math.sqrt(i/23);
    const x=Math.cos(a)*.855*r,z=Math.sin(a)*.378*r;
    const coal=part(g,grain,i%3?'#9a4225':'#633a34',x,1.163,z,.195,.035,.109);
    coal.rotation.y=.63*Math.cos(a);
    part(g,grain,i%4===0?'#ffc647':'#f27732',x,1.177,z,.143,.019,.056).rotation.y=coal.rotation.y;
  }
  for (let i=-6;i<=6;i++) {
    const x=i*.153, reach=.485*Math.sqrt(1-x*x/(1.035**2));
    rod(g,'#423e36',[x,1.195,-reach],[x,1.195,reach],.017);
  }
  for (const z of [-.23,0,.23]) {
    const reach=Math.sqrt(1-(z/.495)**2);
    rod(g,'#747466',[-reach,1.20,z],[reach,1.20,z],.014);
  }
  // A cream and celadon dish on a small rear ledge marks the guest's place.
  box(g,'#8e5a3c',guestPlate.x,.935,-.72,.79,.09,.32);
  disc(g,'#55756a',guestPlate.x,1.015,guestPlate.z,.255,.21,.07,.80);
  disc(g,ivory,guestPlate.x,1.054,guestPlate.z,.219,.178,.023);
  disc(g,ivory,-1.44,1.02,.22,.24,.22,.072,.82);
  disc(g,'#8d4733',-1.44,1.061,.22,.172,.154,.017);
  for (let i=0;i<9;i++) {
    const a=2.40*i;
    part(g,grain,i%3?'#ffe6a1':'#83ad48',-1.44+.1*Math.cos(a),1.073,.22+.08*Math.sin(a),
      .021,.007,.012).rotation.y=a;
  }
  // A small dish of cabbage kimchi, chopsticks and a stoneware rest.
  disc(g,'#55756a',-1.42,1.024,-.32,.231,.208,.084,.78);
  disc(g,ivory,-1.42,1.068,-.32,.201,.183,.011);
  for (let i=0;i<5;i++) {
    const leaf=part(g,grain,i%2?'#e37836':'#f2bd66',-1.5+i*.034,1.094+i*.008,-.32,.061,.037,.151);
    leaf.rotation.set(-.1*i,.02*i,-.36);
  }
  box(g,'#55756a',-.36,1.007,.616,.073,.056,.18);
  for (const z of [.572,.657]) {
    rod(g,night,[-.52,1.06,z],[.61,1.004,z],.021);
    rod(g,ivory,[.41,1.016,z],[.46,1.013,z],.023);
  }
  disc(g,ivory,1.42,1.02,-.34,.29,.22,.065,.85);
  for (let i=0;i<4;i++) oval(g,i%2?'#7c9d5b':'#658849',1.32+(i%2)*.18,1.081,-.41+Math.floor(i/2)*.12,.108,.056,.084);
  batchStatic(g);
  return g;
}

function grillTongs() {
  const g=new THREE.Group();
  for (const side of [-1,1]) {
    rod(g,steel,[.27,-.02,.43],[side*.065,0,0],.026);
    box(g,night,side*.065,.005,-.03,.065,.037,.12).rotation.y=.42;
  }
  batchStatic(g);
  g.name='Grill tongs';
  g.position.set(1.29,1.06,.06);
  return g;
}

function steak(index) {
  const g = new THREE.Group();
  // Thin irregular cut of meat. The two faces meet along one continuous rim.
  const outline=[[-.25,-.16],[.06,-.205],[.25,-.15],[.308,-.045],[.26,.09],[.07,.176],[-.13,.202],[-.277,.124],[-.31,-.014]];
  const top=[], underside=[], edge=[];
  for (let i=0;i<outline.length;i++) {
    const [x,z]=outline[i], [nx,nz]=outline[(i+1)%outline.length];
    const a=[x,.063,z], b=[nx,.063,nz], c=[x*.97,-.062,z*.97], d=[nx*.97,-.062,nz*.97];
    top.push([0,.075,0],b,a);
    underside.push([0,-.072,0],c,d);
    edge.push(c,a,b, c,b,d);
  }
  for (const [vertices,color] of [[top,'#e3756b'],[underside,'#bd6229'],[edge,'#9e4832']]) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
    geo.computeVertexNormals();
    part(g,geo,color,0,0,0,1,1,1);
  }
  rod(g,'#f4c2a3',[-.19,.069,-.061],[-.071,.075,.022],.014);
  rod(g,'#f4c2a3',[-.071,.075,.022],[.124,.070,.065],.013);
  rod(g,'#f4c2a3',[-.071,.073,.022],[-.026,.070,.129],.009);
  for (const x of [-.183,-.065,.064,.184]) {
    rod(g,'#5d301f',[x-.039,-.067,-.126],[x+.046,-.068,x>.1?.086:.118],.019);
  }
  for (let k=0;k<10;k++) {
    const a=k*2.4+index, r=Math.sqrt(k/10);
    const x=.223*r*Math.cos(a), z=.157*r*Math.sin(a);
    part(g,grain,'#ffdcba',x,.074-r*.007,z,.018,.007,.01).rotation.y=a;
    part(g,grain,k%3?'#e49044':'#ffe0a3',x,-.074+r*.004,z,.023,.007,.012).rotation.y=-a;
  }
  batchStatic(g);
  g.name = 'Grill steak ' + (index+1);
  g.position.set((index-1)*.63,1.285,index===1?-.025:.05);
  g.rotation.y = [-.27,.19,-.15][index];
  g.userData.meatIndex = index;
  return g;
}

function makeGuest(index) {
  const g = new THREE.Group(), torso = new THREE.Group();
  const coat = index ? '#cc874f' : '#548783', trim=index?'#e6b473':'#80a49b';
  const skin=index?'#cc9672':'#dbaf8c', hair=index?'#493c36':'#493e35';
  box(torso,'#435357',0,.745,0,.405,.21,.27);
  box(torso,coat,0,1.05,0,.48,.50,.32);
  box(torso,trim,0,.847,0,.50,.073,.33);
  box(torso,'#435357',0,.746,0,.42,.225,.26);
  oval(torso,coat,0,1.24,0,.24,.14,.17);
  box(torso,'#ecdbb8',0,1.24,.143,.12,.17,.053);
  oval(torso,skin,0,1.56,.023,.22,.26,.21);
  oval(torso,hair,0,1.68,-.002,.23,.18,.218);
  if (index) {
    oval(torso,hair,-.09,1.62,-.18,.133,.13,.132);
    rod(torso,coat,[.21,1.24,.04],[.278,1.07,.21],.079);
    rod(torso,skin,[.278,1.07,.21],[.251,1.18,.31],.063);
    box(torso,ivory,.245,1.25,.32,.17,.18,.024).rotation.z=-.17;
    rod(torso,coat,[-.20,1.23,0],[-.249,.878,.05],.075);
    oval(torso,skin,-.249,.855,.051,.073,.083,.067);
  } else {
    for (const k of [-1,1]) {
      rod(torso,coat,[k*.215,1.22,.02],[k*.262,.89,.09],.077);
      oval(torso,skin,k*.263,.861,.10,.071,.082,.067);
    }
    rod(torso,'#544b3a',[-.17,1.28,.166],[.17,.879,.177],.031);
    box(torso,'#a7784d',.20,.88,.12,.21,.21,.19);
  }
  for (const side of [-1,1]) {
    oval(torso,skin,side*.20,1.52,0,.048,.061,.040);
    oval(torso,hair,side*.072,1.554,.208,.017,.019,.011);
  }
  batchStatic(torso);
  g.add(torso);
  const legs = [-1,1].map(side => {
    const leg = new THREE.Group();
    box(leg,'#435357',0,-.273,0,.166,.52,.18);
    box(leg,'#50443d',0,-.55,.043,.18,.11,.25);
    box(leg,'#c6bda9',0,-.608,.056,.185,.037,.25);
    batchStatic(leg);
    leg.position.set(side*.12,.68,0);
    g.add(leg);
    return leg;
  });
  g.name = 'Huo Lu Huo guest ' + (index+1);
  g.visible = false;
  return {root:g, torso, legs, rejoining:false};
}

// Amber dot-matrix display on the existing ticket machine.
function callingBoard() {
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  const width=75, height=24, pixels=new Uint8Array(width*height*4);
  const texture=new THREE.DataTexture(pixels,width,height);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.NearestFilter;
  texture.minFilter=THREE.LinearFilter;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.68,.56),new THREE.MeshBasicMaterial({map:texture}));
  screen.name='Ticket counter calling board';
  screen.rotation.y=-.12;
  screen.position.set(4.24-.135*Math.sin(-.12),2.68,.85-.135*Math.cos(-.12));
  screen.visible=false;
  let lastNumber='';
  function update(number) {
    screen.visible=Number.isInteger(number);
    if (!screen.visible || lastNumber===number) return;
    lastNumber=number;
    for (let i=0;i<pixels.length;i+=4) pixels.set([45,42,36,255],i);
    function print(x, rows, cols) {
      for (let y=0;y<rows.length;y++) for (let col=0;col<cols;col++) {
        if (!(rows[y] & (1<<(cols-1-col)))) continue;
        for (let dy=0;dy<2;dy++) for (let dx=0;dx<2;dx++) {
          const offset=((height-1-(5+3*y+dy))*width + x+col*3+dx)*4;
          pixels.set([255,207,118,255],offset);
        }
      }
    }
    print(6,[4,14,14,31,4],5); // bell
    print(29,'25755',3); // A
    const pair=String(number).padStart(2,'0');
    print(44,digits[Number(pair[0])],3);
    print(58,digits[Number(pair[1])],3);
    texture.needsUpdate=true;
  }
  return {screen,update};
}

export function createGrillPatio(scene, stop) {
  const root = new THREE.Group(), table = new THREE.Group();
  table.add(grillTable());
  const tongs=grillTongs();
  table.add(tongs);
  const meats = [0,1,2].map(steak);
  table.add(...meats);
  const steam=createSteam(table,1.36,.61);
  table.position.set(-4.1,0,3.2);
  const guests=[makeGuest(0),makeGuest(1)];
  const board=callingBoard();
  root.add(table,...guests.map(person=>person.root),board.screen);
  root.position.set(stop.x,0,stop.z);
  scene.add(root);
  const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const bumpTargets = guests.map((person,i) => createBumpActor(person.root, {
    id:'grill-guest-'+(i+1), radius:.31,
    available:()=>!person.rejoining,
    groundAt:(x,z)=>guestFloor(x-stop.x,z-stop.z),
    pose:({phase,progress})=>{
      if (media?.matches) return;
      const swing = phase==='air' ? .46*Math.sin(Math.PI*progress)
        : phase==='return' ? .30*Math.sin(4*Math.PI*progress) : 0;
      person.legs[0].rotation.x=swing;
      person.legs[1].rotation.x=-swing;
    },
    finish:()=>{ person.rejoining=true; },
  }));
  const front=[2.0,2.70], rear=[3.25,3.25], door=[.17,.22];
  const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
  const ease=t=>THREE.MathUtils.smoothstep(t,0,1);
  let lastMask=null;
  const flippedAt=[-Infinity,-Infinity,-Infinity];
  let lastShared=null, sharedAt=-Infinity, guestTip;
  const pinch=new THREE.Vector3();
  let stage, laidAt=-Infinity, eatenAt=-Infinity;
  function update(elapsed,dt,state,ahead,now=Date.now(),sharedIndex=-1,player) {
    if (sharedIndex!==lastShared) {
      // Existing orders may already contain a gift when a page is loaded.
      sharedAt=lastShared===-1 && sharedIndex>=0 ? elapsed : -Infinity;
      lastShared=sharedIndex;
    }
    const queuing=state.stage==='queue', beforeTicket=state.stage==='door';
    const remaining=queuing?Math.max(0,state.readyAt-now):0;
    board.update(queuing && state.ticket ? Number(state.ticket.slice(1))-ahead : null);
    // An absolute timeline matches the calling board even after re-entering the map.
    for (const [i,person] of guests.entries()) {
      if (bumpTargets[i].active) continue;
      const untilCall=remaining-(i===0?tableTurn:0);
      const stepping=queuing?ease((tableTurn-remaining)/1150):0;
      let x=i?lerp(rear[0],front[0],stepping):front[0];
      let z=i?lerp(rear[1],front[1],stepping):front[1];
      const departing=queuing?ease(1-untilCall/1800):0;
      const fromRear=i && stepping>0 && stepping<1;
      if (media?.matches) {
        // Change seats at the call without a walking or bobbing animation.
        x=i && ahead===2 ? rear[0] : i && beforeTicket ? rear[0] : front[0];
        z=i && ahead===2 ? rear[1] : i && beforeTicket ? rear[1] : front[1];
      } else {
        x=lerp(x,door[0],departing);
        z=lerp(z,door[1],departing);
      }
      const inLine=beforeTicket || (queuing && untilCall>0);
      let heading=fromRear ? Math.atan2(front[0]-rear[0],front[1]-rear[1]) : Math.atan2(door[0]-x,door[1]-z);
      // The number board keeps running during a tumble. A recovered diner
      // catches up with the line, or walks inside if their table was called.
      if (person.rejoining) {
        if (!inLine) [x,z]=door;
        const here=person.root.position, dx=x-here.x, dz=z-here.z;
        const distance=Math.hypot(dx,dz), step=dt*2.4;
        if (distance>Math.max(.02,step)) {
          x=here.x+dx/distance*step;
          z=here.z+dz/distance*step;
          heading=Math.atan2(dx,dz);
        } else person.rejoining=false;
      }
      person.root.visible=inLine || person.rejoining;
      if (!person.root.visible) continue;
      person.root.position.set(x,guestFloor(x,z),z);
      person.root.rotation.y = heading;
      const walking=!media?.matches && (person.rejoining || fromRear || (departing>0 && departing<1));
      const phase=elapsed*10+i;
      person.legs[0].rotation.x=walking?Math.sin(phase)*.37:0;
      person.legs[1].rotation.x=-person.legs[0].rotation.x;
      person.torso.position.y=media?.matches?0:walking?Math.abs(Math.cos(phase))*.036:Math.sin(elapsed*1.6+i)*.013;
    }
    const loaded=state.stage==='grilling'||state.stage==='served';
    if (stage!==state.stage) {
      if (stage==='seated' && loaded) laidAt=elapsed;
      eatenAt=stage==='served' && state.stage==='finished' ? elapsed : -Infinity;
      stage=state.stage;
    }
    const reduced=media?.matches || player?.reduced;
    const close=player && Math.abs(player.x-stop.x-table.position.x)<13 && Math.abs(player.z-stop.z-table.position.z)<13;
    const mask=state.stage==='served'?7:state.flipped||0;
    const giftAge=elapsed-sharedAt;
    const lastBite=sharedIndex===1 ? 2 : 1;
    const eating=!reduced && elapsed-eatenAt<1.22;
    let sizzle=0;
    let tongPiece=null, tongMoment=-Infinity;
    for (const [i,piece] of meats.entries()) {
      const bit=1<<i;
      const x=(i-1)*.63, z=i===1?-.025:.05;
      piece.position.set(x,1.285,z); piece.scale.setScalar(1);
      if (i===sharedIndex) {
        const finishGift=reduced ? 1.30 : 2.02;
        piece.visible=giftAge<finishGift;
        if (!piece.visible) continue;
        const handing=reduced?1:ease((giftAge-.13)/.62);
        piece.position.set(lerp(x,guestPlate.x,handing),
          lerp(1.285,guestPlate.y,handing)+.29*Math.sin(Math.PI*handing),lerp(z,guestPlate.z,handing));
        piece.rotation.z=Math.PI;
        piece.scale.setScalar(lerp(1,.72,handing));
        if (!reduced && giftAge>=1.16) {
          guestTip ||= scene.getObjectByName('Lang Erxia chopstick tips');
          if (guestTip?.visible) {
            guestTip.getWorldPosition(pinch);
            table.worldToLocal(pinch);
            piece.position.lerp(pinch,ease((giftAge-1.16)/.18));
          }
          piece.scale.multiplyScalar(1-ease((giftAge-1.74)/.28));
        }
        continue;
      }
      piece.visible=loaded || eating;
      if (eating) {
        // Bring one piece to the dipping dish, then lift it towards the diner.
        // The rest of the serving clears while the final bite leaves the table.
        const age=elapsed-eatenAt;
        const dip=ease((age-.12)/.48), lift=ease((age-.62)/.53);
        piece.rotation.z=Math.PI;
        if (i!==lastBite) {
          piece.scale.setScalar(1-ease((age-.26-i*.13)/.35));
          piece.visible=piece.scale.x>0;
        }
        else {
          piece.position.set(lerp(lerp(x,-1.44,dip),-.24,lift),
            lerp(1.285,1.124,dip)+.42*Math.sin(Math.PI*dip)+.84*lift,
            lerp(lerp(z,.22,dip),1.2,lift));
          piece.scale.setScalar((1-.34*dip)*(1-ease((age-.95)/.21)));
          piece.visible=piece.scale.x>0;
          tongPiece=piece;
          tongMoment=eatenAt;
        }
        continue;
      }
      if (loaded && (mask&bit) && lastMask!==null && !(lastMask&bit)) flippedAt[i]=elapsed;
      const age=elapsed-flippedAt[i];
      const flipping=loaded && (mask&bit) && !reduced ? clamp((age-.13)/.5,0,1) : 1;
      const lay=loaded && !(mask&bit) && !reduced ? 1-ease((elapsed-laidAt-i*.088)/.32) : 0;
      piece.rotation.z=(mask&bit)?Math.PI*ease(flipping):0;
      piece.position.y=1.285+lay*.39+(flipping<1?Math.sin(flipping*Math.PI)*.39:0);
      if (lay>0) {
        piece.position.z+=.46*lay;
        piece.rotation.z=-.23*lay;
      }
      if ((mask&bit) && age>=.5) sizzle=Math.max(sizzle,1-ease((age-.52)/.71));
      if (loaded && (mask&bit) && !reduced && age<.82 && flippedAt[i]>tongMoment) {
        tongPiece=piece;
        tongMoment=flippedAt[i];
      }
    }
    steam(elapsed,loaded && close && !reduced,.75+.77*sizzle);
    if (sharedIndex>=0 && giftAge<.99 && !reduced) {
      const meat=meats[sharedIndex];
      const reach=ease(giftAge/.13)*(1-ease((giftAge-.75)/.24));
      tongs.position.set(lerp(1.29,meat.position.x,reach),
        lerp(1.06,meat.position.y+.025,reach)+.18*Math.sin(Math.PI*reach),
        lerp(.06,meat.position.z+.12,reach));
      tongs.rotation.z=0;
    } else if (tongPiece) {
      const age=elapsed-tongMoment;
      const reach=ease(age/.13)*(1-ease((age-(eating?1.02:.63))/.19));
      tongs.position.set(lerp(1.29,tongPiece.position.x,reach),
        lerp(1.06,tongPiece.position.y+.025,reach)+.17*Math.sin(Math.PI*reach),
        lerp(.06,tongPiece.position.z+.14,reach));
      tongs.rotation.z=.32*reach*Math.sin(tongPiece.rotation.z);
    } else {
      tongs.position.set(1.29,1.06,.06);
      tongs.rotation.z=0;
    }
    lastMask=loaded?mask:null;
  }
  const seat={x:stop.x+table.position.x+guestStool.x,z:stop.z+table.position.z+guestStool.z,yaw:.57,
    approach:[[stop.x-6.9,stop.z+4.62],[stop.x-6.9,stop.z+1.91]]};
  function dispose() {
    root.removeFromParent();
    const shapes=new Set(), paints=new Set();
    root.traverse(node=>{
      if (!node.isMesh) return;
      shapes.add(node.geometry);
      paints.add(node.material);
    });
    board.screen.material.map.dispose();
    shapes.forEach(shape=>shape.dispose());
    paints.forEach(paint=>paint.dispose());
  }
  return {update, meats, seat, bumpTargets, dispose};
}
