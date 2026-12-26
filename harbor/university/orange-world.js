import * as THREE from 'three';
import {orangeStop} from './orange-trip.js';
import {orangeScene,orangeWarning} from './orange-story.js';
import {readingPeriod} from './campus-time.js';

function fruit(){
  const positions=[],colors=[],color=new THREE.Color();
  function shape(tint,cx,cy,cz,rx,ry,rz,tilt,detail){
    const geometry=new THREE.IcosahedronGeometry(1,detail);
    const p=geometry.getAttribute('position');
    const c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      positions.push(cx+x*rx*c-y*ry*s,cy+x*rx*s+y*ry*c,cz+z*rz);
      color.setHex(tint).multiplyScalar(.88+.19*y+.06*x*z);
      colors.push(color.r,color.g,color.b);
    }
    geometry.dispose();
  }
  for(const dir of [-1,1]){
    shape(dir>0?0xf39425:0xe77916,0,.018,dir*.073,.074,.07,.074,0,2);
    shape(0x674822,.012,.086,.073*dir,.007,.023,.007,-.27,0);
    shape(0x5a8546,.043,.097,.069*dir,.039,.009,.015,.16*dir,0);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98}));
  mesh.name='Two mandarins';mesh.visible=false;
  return mesh;
}

// A small underhand toss, sampled from the real palms at each end.
export function passPosition(out,start,end,t){
  const a=THREE.MathUtils.clamp(t,0,1);
  out.lerpVectors(start,end,a);
  out.y+=4*.195*a*(1-a);
  return out;
}

export function createOrangeWalk({oranges,scene,world,traveler,lang,activities,guideToFieldStation,openOrangeBook}){
  const crowd=world?.updateClassChange;
  if(!oranges||!crowd?.meet)return {interactions:()=>[]};
  let visit,here,held,flight,walkHand,arrived=false,facing=false;
  const prop=fruit(),palm=new THREE.Vector3(),giver=new THREE.Vector3(),focus=new THREE.Vector3();
  const offset=new THREE.Vector3();
  scene.add(prop);
  function leave(){
    visit?.release();visit=null;here='';flight=null;arrived=facing=false;
  }
  function prepare(walker){
    const target=orangeStop(oranges.get());
    if(visit&&here===target)return site();
    const next=crowd.meet(target,walker);
    if(!next)return null;
    if(!traveler.canWalkAt(next.x,next.z)){next.release();return null;}
    leave();visit=next;here=target;
    // Look across the path from the far kerb. The hall itself can stand
    // between the ordinary aerial view and the two friends at its entrance.
    if(here==='court'&&Math.abs(next.x-next.cx)<Math.abs(next.z-next.cz))offset.set(-1,.72,-.22);
    else offset.set(.21,.40,-1);
    offset.setLength(235);
    return site();
  }
  function wave(){
    if(visit)return null;
    return prepare(traveler.root.position);
  }
  function period(){
    return scene.userData.campusPeriod||readingPeriod();
  }
  function respond(id,expected){
    if(expected!==oranges.get())return;
    if(id==='journal'){openOrangeBook();return;}
    if(id==='go'){
      const next=prepare();
      if(next)guideToFieldStation(next.id);
      return;
    }
    if(id==='retry'){oranges.retry();return;}
    if(id==='load'){if(oranges.load())leave();return;}
    if(!oranges.act(id,period(),expected))return;
    if(expected.stage==='carry'||expected.stage==='offer'){
      flight={fromPlayer:expected.stage==='carry',time:0};
    }
    held=oranges.get();
  }
  function site(){
    const state=oranges.get(),description=orangeScene(state,here,period(),lang);
    const {x,z,cx,cz,y}=visit;
    const actions=description.choices.map(({id,label})=>({id:'orange-'+id,label,act:()=>respond(id,state)}));
    const extra=(id,zh,en)=>actions.push({id:'orange-'+id,label:lang==='zh'?zh:en,act:()=>respond(id,state)});
    if(oranges.issue==='unavailable')extra('retry','重试保存','Retry saving');
    if(oranges.issue==='conflict')extra('load','读本机进度','Use saved trip');
    const main=actions.shift(),note=orangeWarning(oranges.issue,lang);
    return {id:'orange-'+here,site:here,title:description.title,fieldUI:'orange',skipCheckpoint:true,
      x,z,yaw:visit.yaw,radius:.99,pinX:cx,pinY:y+2.45,pinZ:cz,pinRange:13,
      view:{x:(x+cx)/2,y:y+.97,z:(z+cz)/2,width:5.1,height:3.75,
        cameraOffset:offset,nearDepth:7.2,showPlayer:true,streetMeeting:true},
      meta:description.progress+(note?' · '+note:''),
      hint:description.hint,label:main.label,act:main.act,choices:actions,
      handPoint:()=>visit.hand(focus)};
  }
  function update(_elapsed,dt,player){
    const state=oranges.get();
    if(held&&state!==held)flight=null;
    held=state;
    if(visit&&!player.paused){
      const gap=Math.hypot(player.x-visit.x,player.z-visit.z);
      if(gap<1.11)arrived=true;
      const following=activities?.trip?.field==='orange-'+here;
      if(!player.active||(gap>6&&(arrived||!following)))leave();
      else if(gap<.99&&!facing&&Math.abs(player.speed)<.035&&player.mode==='walk'){
        facing=true;
        if(!traveler.activeGesture)traveler.reachToward(visit.cx,visit.cz,undefined,'face');
      }
    }
    const atPair=visit&&Math.hypot(player.x-visit.cx,player.z-visit.cz)<4.8;
    if(!atPair)flight=null;
    const fromDesk=atPair&&here==='residence'&&state.stage==='offer';
    const delivered=atPair&&here===state.stop&&state.stage==='back';
    const standing=player.active&&player.mode==='walk'&&!traveler.isSeated;
    const carrying=standing&&state.stage==='carry'&&!traveler.activeGesture;
    traveler.holdFruit?.(carrying);
    prop.visible=!!(standing&&(flight||fromDesk||delivered||carrying));
    if(!prop.visible)return;
    walkHand??=traveler.root.getObjectByName('Student on foot')?.getObjectByName('hero-hand-relaxed+z');
    if(walkHand)walkHand.localToWorld(palm.set(.006,-.077,-.051));
    else traveler.root.localToWorld(palm.set(.32,1.11,.28));
    if(atPair)visit.hand(giver);
    if(player.reduced)flight=null;
    if(flight){
      flight.time+=dt;
      const u=(flight.time-.15)/.4;
      const from=flight.fromPlayer?palm:giver,to=flight.fromPlayer?giver:palm;
      passPosition(prop.position,from,to,u);
      if(u>=1)flight=null;
    }else prop.position.copy(fromDesk||delivered?giver:palm);
    prop.rotation.y=traveler.root.rotation.y;
  }
  return {update,prepare,wave,interactions:()=>visit?[site()]:[],
    dispose(){leave();traveler.holdFruit?.(false);prop.removeFromParent();prop.geometry.dispose();prop.material.dispose();}};
}
