import * as THREE from 'three';

const seat={x:26.5,z:-65.15}, stand={x:27.98,z:-64.86};
const rotation=-.38, seatTop=.566;
const cos=Math.cos(rotation), sin=Math.sin(rotation);
const toWorld=(x,z)=>({x:seat.x+x*cos+z*sin,z:seat.z-x*sin+z*cos});

// Leave the middle of the bench free for the seated rig. Its two end frames
// and the walk-up spot sit away from the jogging path and photo lookouts.
export const lakeBenchObstacles=[-1.12,1.12].map(x=>({
  ...toWorld(x,.07),halfX:.13,halfZ:.20
}));

function buildBench(scene,ground) {
  const group=new THREE.Group();
  group.name='Quiet seat on the south bank';
  group.position.set(seat.x,ground,seat.z); group.rotation.y=rotation;
  scene.add(group);
  const wood=['#a3704d','#ba8960','#b27c52','#bd8c60'], iron='#3e625c';
  const pieces=[];
  const plank=(x,y,z,w,h,d,color,tilt=0)=>pieces.push({x,y,z,w,h,d,color,tilt});
  for(let i=0;i<4;i++) plank(0,seatTop-.043,-.258+i*.168,2.48,.086,.15,wood[i]);
  for(let i=0;i<3;i++) plank(0,.79+i*.163,.348+i*.034,2.48,.14,.067,wood[2-i],.19);
  for(const x of [-1.12,1.12]) {
    plank(x,.04,0,.19,.08,.68,iron);
    for(const z of [-.229,.228]) plank(x,.252,z,.095,.408,.10,iron);
    plank(x,.468,0,.122,.08,.70,iron);
    plank(x,.812,.36,.084,.72,.08,iron,.19);
    plank(x,.64,-.189,.058,.28,.073,iron);
    plank(x,.792,.029,.091,.062,.56,iron);
  }
  const timber=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.89}),pieces.length);
  const pose=new THREE.Object3D(), color=new THREE.Color();
  pieces.forEach(({x,y,z,w,h,d,color:tint,tilt},i)=>{
    pose.position.set(x,y,z); pose.rotation.x=tilt; pose.scale.set(w,h,d); pose.updateMatrix();
    timber.setMatrixAt(i,pose.matrix); timber.setColorAt(i,color.set(tint));
  });
  timber.castShadow=timber.receiveShadow=true;
  group.add(timber);

  // A curled, two-tone willow leaf and its stem, resting on the end slats.
  const leafGeo=new THREE.BufferGeometry(), positions=[], colors=[];
  const triangle=(a,b,c,tint)=>{
    positions.push(...a,...b,...c);
    color.set(tint); for(let i=0;i<3;i++) colors.push(color.r,color.g,color.b);
  };
  const ridge=[[0,.017,0],[.11,.044,.025],[.27,.048,.055],[.43,.074,.025]];
  const widths=[0,.055,.068,0];
  for(let i=1;i<ridge.length;i++) for(const side of [-1,1]) {
    const edge=j=>[ridge[j][0],ridge[j][1]-.012,ridge[j][2]+side*widths[j]];
    triangle(ridge[i-1],edge(i-1),edge(i),side<0?'#ddbb61':'#aa893f');
    triangle(ridge[i-1],edge(i),ridge[i],side<0?'#ddbb61':'#aa893f');
  }
  triangle([-.084,.009,-.009],[-.004,.010,.008],[.049,.030,.024],'#7b6736');
  leafGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  leafGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  leafGeo.computeVertexNormals();
  const leaf=new THREE.Mesh(leafGeo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.93}));
  leaf.name='Fallen willow leaf'; leaf.position.set(.47,seatTop+.003,-.17);
  leaf.rotation.y=-.42;
  group.add(leaf);
  return {group,timber,leaf};
}

export function createEveningLakeBench({scene,lang,world,traveler,evening}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const floor=world?.heightAt?.(seat.x,seat.z)??0;
  const {group,timber,leaf}=buildBench(scene,floor);
  let onBench=false;
  const landscape={x:31.7,y:.48,z:-72.9,width:27,height:19};
  const spot={id:'evening-lake-bench',site:'north-lake',...stand,radius:1.70,
    pinX:seat.x,pinY:1.65,pinZ:seat.z,mode:'walk',mesh:timber,
    title:t('South bank bench','南岸长椅')};

  function sit() {
    if (!traveler.sitAt(seat.x,seat.z,Math.PI/2+rotation,seatTop)) {
      return t('Come around to the open end of the bench.','从长椅开阔的一端走过来。');
    }
    onBench=true;
    evening.set({pause:'lake'});
    return t('The white bridge is to your right. Further out, the ducks pass their little wooden house.',
      '白桥在右手边，再往湖心看，鸭子正从自己的小木屋旁游过。');
  }
  function getUp() {
    if (onBench) traveler.standUp();
    onBench=false;
    return t('Back on the lakeside path.','已回到湖畔小路。');
  }
  function takeLeaf() {
    evening.set({souvenir:'leaf'});
    leaf.visible=false;
    return t('You tucked the willow leaf away to take home.','收好了这片柳叶，可以把它带回小窝。');
  }
  function interactions() {
    const held=evening.get().souvenir;
    leaf.visible=held!=='leaf';
    const choices=onBench && leaf.visible?[{id:'lake-take-leaf',mesh:leaf,act:takeLeaf,
      label:held==='ticket'?t('Swap the slip for the leaf','把手中票根换成柳叶'):t('Keep the fallen leaf','收起椅上的柳叶')}]:[];
    return [{...spot,act:onBench?getUp:sit,label:onBench?t('Get up','起身'):t('Sit facing the lake','坐下看湖'),
      hint:onBench?t('Stay as long as you like, or get up and follow the shore.','可以坐久一点，也可以随时起身，沿岸走走。'):
        t('A wooden bench opens onto the water from the south bank.','从南岸的小路过来，木长椅朝着湖面。'),
      view:onBench?landscape:undefined,choices}];
  }
  return {interactions,update(_elapsed,_dt,player){
    if (!onBench) return;
    if (!traveler.isSeated) onBench=false;
    else if (!player.active || player.mode!=='walk') getUp();
  },dispose(){
    if (onBench) getUp();
    timber.dispose(); timber.geometry.dispose(); timber.material.dispose();
    leaf.geometry.dispose(); leaf.material.dispose();
    group.removeFromParent();
  }};
}
