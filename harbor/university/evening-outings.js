import {createEveningLakeBench,lakeBenchObstacles} from './evening-lake-bench.js';
import {createSupperArt,supperMenu,supperTable,supperWindow} from './evening-meal-art.js';

export function eveningOutingObstacles() {
  return [...lakeBenchObstacles,
    {x:supperWindow.x,z:supperWindow.z,halfX:1.36,halfZ:.31},
    {x:supperTable.x,z:supperTable.z,halfX:.405,halfZ:.86}];
}

export function createEveningOutings(ctx) {
  const {scene,lang,evening}=ctx,t=(en,zh)=>lang==='zh'?zh:en;
  const art=createSupperArt(scene,t), lake=createEveningLakeBench(ctx);
  const serving={id:'evening-canteen',site:'center',x:supperWindow.x,z:23.13,radius:1.12,
    pinX:supperWindow.x,pinZ:supperWindow.z,pinY:1.70,title:t('Supper window','食堂晚餐窗口'),
    view:{x:supperWindow.x,y:1.11,z:supperWindow.z+.15,width:4.8,height:3.6}};
  const eating={id:'evening-supper-table',site:'center',x:-19.81,z:25.32,radius:1.03,
    pinX:supperTable.x,pinZ:supperTable.z,pinY:1.52,title:t('Window table','食堂窗边的小桌'),
    view:{x:supperTable.x-.25,y:1.02,z:supperTable.z,width:4.8,height:3.7}};
  const name=recipe=>t(recipe.en,recipe.zh);
  let selected=evening.get().meal || 'rice',eatTime=1,eatingNow=false;
  const choose=recipe=>{
    selected=recipe.id;sync();
    return t(`${recipe.en}. Ready to order?`,`选好了${recipe.zh}，可以取餐了。`);
  };
  const order=()=>{
    evening.set({meal:selected,mealEaten:false});eatingNow=false;sync();
    return t('Your supper is on the little table at the end of the window.','晚餐摆上窗边的小桌了，往窗口右手边走。');
  };
  const eat=()=>{
    const {meal,mealEaten}=evening.get();
    if(!meal||mealEaten) return;
    eatingNow=true;eatTime=0;evening.set({mealEaten:true});sync();
    return t('The chopsticks are down. The bowl on the table is yours.','吃完了，把筷子搁在碗边。');
  };
  const selections=supperMenu.map((recipe,i)=>({id:'canteen-'+recipe.id,label:name(recipe),
    mesh:art.samples[i],act:()=>choose(recipe)}));
  let available=[],lastSelected,lastMeal,lastEaten;
  function sync() {
    const {meal,mealEaten}=evening.get();
    const changed=lastSelected!==selected||lastMeal!==meal||lastEaten!==mealEaten;
    if(!changed&&!eatingNow) return;
    art.show(selected,meal,mealEaten,eatingNow?Math.min(1,eatTime/.88):1);
    if(!changed) return;
    lastSelected=selected;lastMeal=meal;lastEaten=mealEaten;
    const picked=supperMenu.find(r=>r.id===selected)||supperMenu[0];
    const plate=supperMenu.findIndex(r=>r.id===meal);
    available=[{...serving,act:order,label:t(`Order ${picked.en.toLowerCase()}`,`取一份${picked.zh}`),
      hint:t('Tap a dish on the counter, then order your supper.','点柜台上的菜，给今天的自己挑一份晚餐。'),
      choices:selections.map((choice,i)=>({...choice,selected:supperMenu[i].id===selected}))}];
    if(plate>=0) available.push({...eating,
      label:mealEaten?'':t('Pick up the chopsticks and eat','拿起筷子吃饭'),
      hint:mealEaten?t('Your empty bowl is here. Choose another dish at the window whenever you like.',
        '碗已经空了。想换个口味，可以再去窗口看看。'):
        t(`${supperMenu[plate].en}, just served.`,`${name(supperMenu[plate])}，刚端过来。`),
      mesh:art.servings[plate],act:mealEaten?undefined:eat});
  }
  sync();
  return {interactions(){sync();return [...available,...lake.interactions()];},
    update(elapsed,dt,player){
      if(eatingNow&&!player.paused){
        eatTime=player.reduced ? .88 : eatTime+dt;
        sync();
        if(eatTime>=.88)eatingNow=false;
      }else sync();
      lake.update?.(elapsed,dt,player);
    },dispose(){art.dispose();lake.dispose?.();}};
}
