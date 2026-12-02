import * as THREE from 'three';
import {buildWalkProps,walkProps} from './campus-walks.js';
import {createRoadsideLeaves} from './roadside-leaves.js';
import {chimeRecording} from './lake-chime.js';

export function createWaysideStations({scene,world,lang,evening,stops,guideToFieldStation,soundEnabled}) {
  const t=(en,zh)=>lang==='zh'?zh:en,art=buildWalkProps(scene,t,world.heightAt);
  const leaves=createRoadsideLeaves(scene,world.heightAt);
  const routes=[
    {stop:'library',station:'library-recommend',en:'Library · the first lab',zh:'图书馆 · 第一次进实验室'},
    {stop:'center',station:'center-nine-gates',en:'Innovation Center · meet friends',zh:'学创中心 · 找朋友'},
    {stop:'north-lake',station:'lake-chimes',en:'North Lake · listen by the water',zh:'北湖 · 去水边听风'},
  ].map(r=>({...r,point:stops.find(s=>s.id===r.stop)}));
  let choice=0,angle=0,velocity=0,ring=4,wasNear=false,look=false,heard=false;
  let audio;
  function bearing(){const p=routes[choice].point;return -Math.atan2(p.z-walkProps.gate.z,p.x-walkProps.gate.x);}
  angle=bearing();art.wheel.rotation.y=angle;
  function sound(){audio??=new Audio(chimeRecording());audio.currentTime=0;audio.play().catch(()=>{});}
  function strike(listen){
    ring=0;
    if(listen){heard=true;evening.remember('bells');sound();}
    else if(soundEnabled?.()) sound();
  }
  const gate={id:'walk-route-wheel',site:'center',x:walkProps.gate.x,z:walkProps.gate.z+1,radius:1.55,pinY:2.7,mesh:art.gate,
    view:{x:walkProps.gate.x,y:1.20,z:walkProps.gate.z,width:6.9,height:5.25,
      cameraOffset:new THREE.Vector3(-48,32,20).normalize().multiplyScalar(235)},title:t('The campus fork','校门外的岔路盘')};
  const lake={id:'lake-chimes',site:'north-lake',x:walkProps.lake.x,z:walkProps.lake.z+1,radius:1.42,pinY:2.8,mesh:art.lake,
    title:t('North Lake listening rail','北湖听风栏')};
  const lakeView={x:38,y:1.2,z:-75,width:32,height:19,cameraOffset:new THREE.Vector3(-18,23,53).normalize().multiplyScalar(235)};
  return {
    interactions:()=>[
      {...gate,label:t('Turn the pointer','拨动指针'),hint:routes[choice][lang],act(){choice=(choice+1)%routes.length;},
        choices:[{id:'walk-follow-pointer',label:t('Follow this direction','沿这个方向走'),act:()=>guideToFieldStation(routes[choice].station)}]},
      {...lake,label:t('Touch the brass tubes','轻拨铜风铃'),act(){strike(true);},hint:t('Three tubes above the shore.','水岸上悬着三支长短不同的铜管。'),view:look?lakeView:undefined,
        choices:[{id:'lake-lookout',label:look?t('Look back at the rail','回到岸边'):t('Look toward the duck house','向湖心鸭舍眺望'),act(){look=!look;}},
          ...(heard?[{id:'keep-bells',label:t('Keep the recording','把铃声夹进手册'),act(){evening.remember('bells','keep');return t('Recording saved.','铃声已收入手册。');}}]:[])]}
    ],
    update(elapsed,dt,player){
      leaves.update(elapsed,dt,player);
      if(!player.active || Math.hypot(player.x-lake.x,player.z-lake.z)>2)look=false;
      if(player.paused) return;
      const gap=Math.hypot(player.x-walkProps.lake.x,player.z-walkProps.lake.z),near=player.active && gap<3;
      if(near && !wasNear && Math.abs(player.speed)>.55)strike(false);
      wasNear=near;ring+=dt;
      const diff=Math.atan2(Math.sin(bearing()-angle),Math.cos(bearing()-angle));
      const step=Math.min(.045,dt);velocity=(velocity+diff*38*step)*Math.exp(-7*step);
      angle=player.reduced?bearing():angle+velocity*step;art.wheel.rotation.y=angle;
      art.swings.forEach((g,i)=>{g.rotation.z=player.reduced?0:Math.sin(ring*(8+i)+i*.5)*.32*Math.exp(-ring*1.5);});
    },dispose(){audio?.pause();leaves.dispose();art.dispose();}
  };
}