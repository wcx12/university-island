import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { advanceMeal, getMeal } from './dining-state.js';

// These offsets match the street-facing order window and the pan under the awning.
const counter = {x:-1.85, z:1.04};
const table = {x:4.76, z:1.26};
const spices = [
  {id:'mild', en:'Mild', zh:'微辣', broth:'#c78147'},
  {id:'medium', en:'Medium', zh:'中辣', broth:'#b75b37'},
  {id:'hot', en:'Hot', zh:'重辣', broth:'#a53e29'},
];

function fishSupper(scene, stop) {
  const root = new THREE.Group(), plate = new THREE.Group();
  root.name = 'Mala Yufu supper';
  const round = new THREE.IcosahedronGeometry(1, 2);
  const cylinder = new THREE.CylinderGeometry(1,1,1,12);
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

  // Portions are individual mesh batches. Eating one uncovers the ivory backbone below.
  const portions = [-.36,-.01,.34].map((x,i) => {
    const group = new THREE.Group();
    const width = [.19,.24,.21][i];
    piece(group,round,'#f2ce90',0,.054,.002,.225,.114,width);
    piece(group,round,'#d99848',0,.091,.002,.218,.105,width*.97);
    for (const dx of [-.065,.07]) {
      const char = piece(group,cube,'#9a593d',dx,.18,.012,.028,.014,width*.97);
      char.rotation.y = -.30;
    }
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
  piece(remains,round,'#d3934e',.56,.080,.008,.184,.103,.157);
  piece(remains,round,'#344652',.617,.167,.061,.039,.022,.033);
  for (const [x,z] of [[-.5,.23],[-.27,-.21],[.14,.265],[.52,-.19]]) {
    piece(remains,cylinder,'#df6242',x,.035,z,.062,.03,.046);
    piece(remains,cube,'#79a064',x+.11,.034,z,.087,.025,.045).rotation.y=.47;
  }
  const broth = piece(plate,cylinder,spices[0].broth,0,0,0,.91,.026,.394);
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
  const chopsticks = new THREE.Group();
  for (const side of [-1,1]) {
    const stick = piece(chopsticks,cylinder,'#805239',side*.03,.27,0,.021,.57,.021);
    stick.rotation.z = -side*.044;
  }
  const flake = piece(chopsticks,round,'#f3d59f',0,0,0,.088,.050,.066);
  root.add(plate,chopsticks);
  // Each pot is its own pickable model; the brass saucer marks the selected spice.
  const jars = spices.map((s, i) => {
    const jar = new THREE.Group();
    piece(jar,cylinder,'#eedebc',0,0,0,.17,.25,.17);
    piece(jar,cylinder,s.broth,0,.16,0,.16,.066,.16);
    piece(jar,round,s.broth,0,.20,0,.06,.04,.06);
    batchStatic(jar);
    jar.position.set(counter.x-table.x+(i-1)*.50,1.49,counter.z-table.z+.05);
    root.add(jar); return jar;
  });
  const saucer = piece(root,cylinder,'#f5c963',0,1.365,0,.233,.033,.233);
  root.position.set(stop.x+table.x,0,stop.z+table.z);
  scene.add(root);
  let biteAge = Infinity;
  return {
    plate, jars,
    sync(meal) {
      const completed = meal.stage === 'finished';
      plate.visible = completed || meal.stage === 'served';
      const i = Math.max(0,spices.findIndex(s => s.id === meal.spice));
      broth.material.color.set(spices[i].broth);
      saucer.position.x = jars[i].position.x;
      saucer.position.z = jars[i].position.z;
      for (let i=0;i<portions.length;i++) portions[i].visible = !completed && i >= meal.bites;
      if (meal.stage === 'order') biteAge = Infinity;
    },
    eat() { biteAge = 0; },
    animate(dt, reduced) {
      biteAge += dt;
      chopsticks.visible = !reduced && biteAge < 1;
      if (!chopsticks.visible) return;
      const t = Math.min(1,biteAge), arch=Math.sin(Math.PI*t);
      chopsticks.position.set(-.03+1.22*t,1.49+.56*arch-.13*t,.04+.32*t);
      chopsticks.rotation.z = -.55+.44*t;
      chopsticks.rotation.x = .5-.65*t;
      flake.visible = t > .07 && t < .95;
    },
    dispose() {
      root.removeFromParent();
      const geometries = new Set([round,cylinder,cube]), materials = new Set(paints.values());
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
    radius:1.44,pinX:stop.x+table.x,pinZ:stop.z+table.z,pinY:1.62,
    title:t('Fish table','凉棚鱼桌'),mesh:mealModel.plate,
    view:{x:stop.x+table.x,y:1.05,z:stop.z+1.9,width:6.8,height:5.0}};
  let changed=true, active=[];
  function onOrderChange(event) {
    if (event.detail?.venue === 'fish') changed=true;
  }
  globalThis.addEventListener?.('islanddiningchange',onOrderChange);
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
            advanceMeal('fish','spice-'+s.id); sync();
            return t(s.en + ' selected. Place your order when ready.', '选了' + s.zh + '，可以点单了。');
          }})),
        act() {
          advanceMeal('fish','order-fish'); sync();
          return t('Your fish is ready on the table under the orange awning.', '烤鱼上桌了，去橙色凉棚旁的鱼桌。');
        },
      }];
    } else if (meal.stage === 'served') {
      const bites = [t('Pick up a flake of fish','夹一筷子鱼肉'),t('Dip the fish in the broth','蘸一蘸汤汁'),t('Have the last bite','吃掉最后一口')];
      active = [{...besideTable,label:bites[meal.bites],hint:t('Grilled fish · ' + spice.en,spice.zh + '烤鱼'),
        act() {
          if (!advanceMeal('fish','eat-fish')) return;
          sync(); mealModel.eat();
          return [t('The grilled skin gives way to a tender flake.', '拨开微焦的鱼皮，里面的鱼肉一夹就散。'),
            t('The broth clings to the fish. One last bite is left.', '鱼肉裹上了汤汁，鱼尾旁还剩最后一口。'),
            t('All done. Your postcard carries the fish stamp.', '吃完这一锅了。小鱼章已经盖上了明信片。')][meal.bites];
        },
      }];
    } else {
      active = [{...besideTable,label:t('Meal complete','用餐结束'),title:t('Fish stamp collected','已盖小鱼章'),
        hint:t('The fish stamp is on your island postcard.', '小鱼章已经盖在你的大学岛明信片上。')},
        {...byWindow,label:t('Order another pan','再点一锅'),act() {
        advanceMeal('fish','again'); sync();
        return t('Choose the heat for your next pan.', '新的一锅，选个辣度吧。');
      }}];
    }
  }
  sync();
  return {
    interactions() { sync(); return active; },
    update(elapsed,dt,player) { sync(); mealModel.animate(dt,player.reduced); },
    dispose() {
      globalThis.removeEventListener?.('islanddiningchange',onOrderChange);
      mealModel.dispose();
    },
  };
}
