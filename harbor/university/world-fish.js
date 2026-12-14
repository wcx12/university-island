import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { advanceMeal, getMeal } from './dining-state.js';
import { createSteam } from './dining-steam.js';

// These offsets match the street-facing order window and the pan under the awning.
const counter = {x:-1.85, z:1.04};
const table = {x:4.76, z:1.26};
const spices = [
  {id:'mild', en:'Mild', zh:'微辣', broth:'#dc9e40'},
  {id:'medium', en:'Medium', zh:'中辣', broth:'#c95221'},
  {id:'hot', en:'Hot', zh:'重辣', broth:'#961f15'},
];

function fishSupper(scene, stop) {
  const root = new THREE.Group(), plate = new THREE.Group();
  root.name = 'Mala Yufu supper';
  const round = new THREE.IcosahedronGeometry(1, 2);
  const cylinder = new THREE.CylinderGeometry(1,1,1,12);
  const ring = new THREE.TorusGeometry(1,.32,5,10);
  const bud = new THREE.IcosahedronGeometry(1,0);
  const cube = new THREE.BoxGeometry(1,1,1);
  const paints = new Map();
  function piece(parent, geometry, shade, x, y, z, sx, sy, sz) {
    if (!paints.has(shade)) paints.set(shade, new THREE.MeshStandardMaterial({color:shade,roughness:.86,flatShading:true}));
    const m = new THREE.Mesh(geometry,paints.get(shade));
    m.position.set(x,y,z); m.scale.set(sx,sy,sz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function scallion(parent,x,y,z,size,tilt) {
    const curl=piece(parent,ring,'#66a040',x,y,z,size,size,size);
    curl.rotation.set(1.2,tilt,.4);
  }
  // Portions are individual mesh batches. Eating one uncovers the ivory backbone below.
  const portions = [-.36,-.01,.34].map((x,i) => {
    const group = new THREE.Group();
    const width = [.19,.24,.21][i];
    piece(group,round,'#ffe3a8',0,.054,.002,.224,.114,width);
    piece(group,round,'#e38c2f',0,.091,.002,.218,.115,width*.97);
    for (const dx of [-.075,.065]) {
      // Let the diagonal scores follow the curve of the toasted skin.
      for (const j of [-1,0,1]) {
        const z=j*width*.39, x=dx+z*.38;
        const y=.091+.115*Math.sqrt(1-(x/.218)**2-(z/width)**2);
        const char=piece(group,bud,'#853e1c',x,y,z,.025,.014,width*.34);
        char.rotation.set(j*.29,.36,0);
      }
    }
    scallion(group,-.018,.207,.039,.037,.24);
    scallion(group,.057,.187,-.088,.032,-.53);
    batchStatic(group);
    group.position.x = x;
    plate.add(group);
    return group;
  });
  const remains = new THREE.Group();
  piece(remains,cube,'#f3dca2',0,.044,-.008,1.21,.055,.052);
  for (const x of [-.4,-.23,-.06,.12,.29]) for (const side of [-1,1]) {
    const rib = piece(remains,cube,'#e1c594',x,.055,side*.068,.029,.02,.14);
    rib.rotation.y=side*.32;
  }
  for (const side of [-1,1]) {
    const tail = piece(remains,round,'#b47949',-.69,.065,side*.080,.171,.039,.082);
    tail.rotation.y = side*.53;
  }
  piece(remains,round,'#c57937',.56,.080,.008,.184,.103,.157);
  piece(remains,round,'#f5d995',.617,.167,.061,.051,.021,.048);
  piece(remains,round,'#37261c',.619,.178,.062,.032,.016,.031);
  for (const [x,z] of [[-.55,.175],[-.31,-.27],[.14,.29],[.47,-.233]]) {
    piece(remains,bud,'#ffe8ad',x,.043,z,.061,.04,.046);
    scallion(remains,x+.09,.054,z,.035,.47);
  }
  // Add one, three or six whole chillies. Each heat level is one static batch.
  const chillies=spices.map((_,i)=>{
    const group=new THREE.Group();
    for (const [x,z,turn] of [[-.29,.266,-.25],[.27,-.279,-.18],[.54,.206,.46],
        [-.53,-.20,.12],[.022,-.309,-.23],[-.05,.311,.08]].slice(0,[1,3,6][i])) {
      const pepper=new THREE.Group();
      piece(pepper,cylinder,'#527233',-.106,.011,0,.013,.055,.013).rotation.z=1.3;
      piece(pepper,bud,'#e22b0e',-.022,0,0,.103,.04,.044);
      piece(pepper,bud,'#c42110',.079,0,-.019,.074,.027,.031).rotation.y=.42;
      pepper.position.set(x,.06,z);
      pepper.rotation.y=turn;
      group.add(pepper);
    }
    batchStatic(group);
    plate.add(group);
    return group;
  });
  const broth = piece(plate,cylinder,'#f0b253',0,.004,0,.94,.026,.417);
  broth.material.roughness=.24;
  // Small pools of chilli oil sit between the portions and stay in the dish
  // when the player lifts a flake with the chopsticks.
  for(let i=0;i<14;i++) {
    const a=i*2.39996,r=.70+.18*Math.sin(i*1.27);
    const oil=piece(remains,round,i%3?'#d99a51':'#bb5934',.87*r*Math.cos(a),.031,.37*r*Math.sin(a),
      .022+.014*(i%3),.004,.015+.009*(i%2));
    oil.material.roughness=.30;oil.castShadow=false;
  }
  batchStatic(remains);
  plate.add(remains);
  plate.position.y=1.298;
  // Two lacquered sticks lift a flake toward the bowl after each bite.
  const chopsticks = new THREE.Group(), lacquer=new THREE.Group();
  chopsticks.name='Fish chopsticks';
  for (const side of [-1,1]) {
    const stick=new THREE.Group();
    piece(stick,cylinder,'#733e29',0,.39,0,.022,.78,.022);
    piece(stick,cylinder,'#46272d',0,.69,0,.028,.19,.028);
    for (const y of [.61,.73]) piece(stick,cylinder,'#efb450',0,y,0,.029,.026,.029);
    stick.position.x=side*.048;
    stick.rotation.z = -side*.064;
    lacquer.add(stick);
  }
  batchStatic(lacquer);
  chopsticks.add(lacquer);
  chopsticks.visible=false;
  const flake=piece(chopsticks,round,'#ffdf9d',0,0,0,.108,.063,.087);
  const steam=createSteam(root,1.47,.49);
  root.add(plate,chopsticks);
  // Each pot is its own pickable model; the brass saucer marks the selected spice.
  const jars = spices.map((s, i) => {
    const jar = new THREE.Group();
    piece(jar,cylinder,'#eedebc',0,0,0,.17,.25,.17);
    piece(jar,cylinder,'#294965',0,.091,0,.176,.024,.176);
    piece(jar,cylinder,s.broth,0,.143,0,.157,.058,.157);
    piece(jar,round,s.broth,0,.172,0,.129,.07,.129);
    for (let j=0;j<=i;j++) {
      const dotX=(j-i*.5)*.067;
      piece(jar,bud,s.broth,dotX,.003,.17-.8*dotX*dotX,.031,.047,.019);
    }
    batchStatic(jar);
    jar.position.set(counter.x-table.x+(i-1)*.50,1.49,counter.z-table.z+.05);
    root.add(jar); return jar;
  });
  const saucer = piece(root,cylinder,'#f5c963',0,1.365,0,.233,.033,.233);
  root.position.set(stop.x+table.x,0,stop.z+table.z);
  scene.add(root);
  let biteAge=Infinity, bite=0, hot=false;
  return {
    plate, jars,
    sync(meal) {
      const completed = meal.stage === 'finished';
      plate.visible = completed || meal.stage === 'served';
      hot=meal.stage==='served';
      const i = Math.max(0,spices.findIndex(s => s.id === meal.spice));
      broth.material.color.set(spices[i].broth);
      chillies.forEach((group,j)=>group.visible=i===j);
      saucer.position.x = jars[i].position.x;
      saucer.position.z = jars[i].position.z;
      for (let i=0;i<portions.length;i++) portions[i].visible = !completed && i >= meal.bites;
      if (meal.stage === 'order') biteAge = Infinity;
    },
    eat(index) { bite=index; biteAge=0; },
    animate(elapsed,dt,player) {
      const close=Math.abs(player.x-root.position.x)<13 && Math.abs(player.z-root.position.z)<13;
      steam(elapsed,hot && close && !player.reduced,1);
      if (player.reduced) biteAge=Infinity;
      biteAge += dt;
      const dip=bite===1, duration=dip ? 1.61 : 1.12;
      chopsticks.visible = biteAge < duration;
      if (!chopsticks.visible) return;
      const t=biteAge/duration, smooth=THREE.MathUtils.smoothstep, lerp=THREE.MathUtils.lerp;
      // The second flake returns to the exposed broth in the middle of the pan.
      const dunk=dip ? smooth(t,.08,.43) : 0;
      const carry=smooth(t,dip ? .45 : .08,.90);
      const arch=Math.sin(Math.PI*carry);
      const height=1.48-.134*dunk+.24*Math.sin(Math.PI*dunk);
      chopsticks.position.set(lerp(portions[bite].position.x,1.18,carry),
        lerp(height,1.334,carry)+.55*arch+.25*(1-smooth(t,0,.08)+smooth(t,.9,1)),
        lerp(.058+.085*dunk,.36,carry));
      chopsticks.rotation.z=-.76+.56*carry;
      chopsticks.rotation.x=.74-.43*carry;
      flake.visible=t>=.08 && t<.9;
      flake.material.color.set('#ffdf9d').lerp(broth.material.color,.46*dunk);
    },
    dispose() {
      root.removeFromParent();
      const geometries = new Set([round,cylinder,cube,ring,bud]), materials = new Set(paints.values());
      root.traverse(m => { if (m.isMesh) { geometries.add(m.geometry); materials.add(m.material); } });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
    },
  };
}

export function createFishWalk({scene, lang, stops}) {
  const stop = stops.find(s => s.id === 'fish');
  const mealModel = fishSupper(scene,stop);
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const byWindow = {id:'fish-order',site:'fish',mode:'walk',x:stop.x+counter.x,z:stop.z+2.26,
    radius:1.32,pinX:stop.x+counter.x,pinZ:stop.z+counter.z,pinY:1.73,
    title:t('Order window','点鱼窗口'),view:{x:stop.x-1.4,y:1.02,z:stop.z+1.64,width:8.5,height:6.3}};
  const besideTable = {id:'fish-table',site:'fish',mode:'walk',x:stop.x+table.x,z:stop.z+2.58,
    radius:1.44,pinX:stop.x+table.x,pinZ:stop.z+table.z-.24,pinY:1.98,
    title:t('Fish table','凉棚鱼桌'),mesh:mealModel.plate,
    // The street lamp is in front of the right bowl. Look in from the left
    // shoulder and above the diner's head, keeping the pan clear of both.
    view:{x:stop.x+table.x,y:1.16,z:stop.z+1.72,width:5.25,height:4.05,
      cameraOffset:new THREE.Vector3(-14,52,32).normalize().multiplyScalar(235)}};
  let changed=true, active=[];
  function onOrderChange(event) {
    if (event.detail?.venue === 'fish') changed=true;
  }
  globalThis.addEventListener?.('islanddiningchange',onOrderChange);
  function order(action) {
    if (!advanceMeal('fish',action)) return false;
    changed=true;
    sync();
    return true;
  }
  function sync() {
    if (!changed) return;
    changed=false;
    const meal = getMeal('fish');
    mealModel.sync(meal);
    const spice = spices.find(s => s.id===meal.spice) || spices[0];
    if (meal.stage === 'order') {
      active = [{...byWindow,
        label:t('Order ' + spice.en.toLowerCase() + ' fish','点一锅' + spice.zh + '烤鱼'),
        hint:t('Pick the heat, then place your order.','先选辣度，再点单。'),
        choices:spices.map((s,i) => ({id:'spice-'+s.id,label:t(s.en,s.zh),selected:s.id===spice.id,mesh:mealModel.jars[i],
          act() {
            order('spice-'+s.id);
            return t(s.en + ' selected. Place your order when ready.', '选了' + s.zh + '，可以点单了。');
          }})),
        act() {
          order('order-fish');
          return t('Your fish is ready on the table under the orange awning.', '烤鱼上桌了，去橙色凉棚旁的鱼桌。');
        },
      }];
    } else if (meal.stage === 'served') {
      const bites = [t('Pick up a flake of fish','夹一筷子鱼肉'),t('Dip the fish in the broth','蘸一蘸汤汁'),t('Have the last bite','吃掉最后一口')];
      active = [{...besideTable,label:bites[meal.bites],hint:t('Grilled fish · ' + spice.en,spice.zh + '烤鱼'),
        act() {
          if (!order('eat-fish')) return;
          mealModel.eat(meal.bites);
          return [t('The grilled skin gives way to a tender flake.', '拨开微焦的鱼皮，里面的鱼肉一夹就散。'),
            t('The broth clings to the fish. One last bite is left.', '鱼肉裹上了汤汁，鱼头旁还剩最后一口。'),
            t('All done. Your postcard carries the fish stamp.', '吃完这一锅了。小鱼章已经盖上了明信片。')][meal.bites];
        },
      }];
    } else {
      active = [{...besideTable,label:t('Meal complete','用餐结束'),title:t('Fish stamp collected','已盖小鱼章'),
        hint:t('The fish stamp is on your island postcard.', '小鱼章已经盖在你的大学岛明信片上。')},
        {...byWindow,label:t('Order another pan','再点一锅'),act() {
        order('again');
        return t('Choose the heat for your next pan.', '新的一锅，选个辣度吧。');
      }}];
    }
  }
  sync();
  return {
    interactions() { sync(); return active; },
    update(elapsed,dt,player) { sync(); mealModel.animate(elapsed,dt,player); },
    dispose() {
      globalThis.removeEventListener?.('islanddiningchange',onOrderChange);
      mealModel.dispose();
    },
  };
}
