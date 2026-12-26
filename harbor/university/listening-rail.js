import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {carpentry,joinedParts} from './cedar-planks.js';

// One seamless sheet for all three tubes. Weathering pools against the
// turned rims. The incised line between them repeats the wake on the lake.
function brassSheet(){
  const w=128,h=256,pixels=new Uint8Array(w*h*4);
  let seed=514;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*Math.PI*2/w,v=y/h;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=seed/4294967296-.5;
    const ring=Math.min(v,1-v);
    const clouds=.18*Math.cos(3*u+24*v)+.12*Math.sin(8*u-42*v)+.11*Math.cos(u*16+48*v);
    const water=Math.min(1,Math.max(0,.39+.19*Math.sin(2*u+71*v)+clouds+.33*grain));
    const patina=water*(.15+.84*Math.exp(-13*ring)+.19*Math.max(0,Math.sin(5*u-9*v)));
    const wake=Math.abs(ring-.107-.013*Math.cos(u*4));
    const etched=wake<.004||Math.abs(ring-.069)<.004||Math.abs(ring-.143)<.004;
    const tone=174+27*clouds+grain*14+3*Math.sin(y*1.71)+
      (etched?-77:wake<.01?19:ring<.018?35:0);
    const k=(y*w+x)*4;
    pixels[k]=Math.max(0,tone*(1-.66*patina));
    pixels[k+1]=tone*(1-.12*patina);
    pixels[k+2]=Math.min(255,tone*(1+.62*patina));
    pixels[k+3]=255;
  }
  const texture=new THREE.DataTexture(pixels,w,h);
  texture.wrapS=THREE.RepeatWrapping;texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=4;texture.needsUpdate=true;
  return texture;
}

function turnedTube(length,tint,shift){
  const parts=joinedParts();
  const profile=[
    [.051,.049,.14],[.052,.003,.24],[.058,-.003,.89],[.065,0,1.19],
    [.065,.009,1.2],[.061,.015,.82],[.061,length-.018,1],
    [.065,length-.013,1.11],[.065,length-.007,1.22],
    [.058,length,.91],[.05,length-.003,.56],[.05,length-.045,.12],
  ];
  const body=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),20);
  parts.add(body,tint,[0,-.24-length,0],[0,0,0],(color,{uv,position},i)=>{
    const j=i%profile.length;
    uv.setXY(i,uv.getX(i)+shift,position.getY(i)/length);
    color.multiplyScalar(profile[j][2]);
  });
  parts.add(new THREE.CylinderGeometry(.051,.051,.003,16),'#383633',[0,-.268,0]);
  // A loop tied through two small holes replaces the unsupported rigid rod.
  const strand='#5b4739';
  for(const side of [-1,1]){
    const x=.065*side;
    parts.add(new THREE.CylinderGeometry(.004,.005,.266,6),strand,[x*.5,-.141,0],[0,0,side*.25]);
    parts.add(new THREE.CylinderGeometry(.009,.009,.013,8),'#513f32',[x,-.27,0],[0,0,Math.PI/2]);
  }
  parts.add(new THREE.TorusGeometry(.015,.004,5,12),'#896f53',[0,-.004,0],[0,Math.PI/2,0]);
  for(let i=0;i<3;i++)parts.add(new THREE.CylinderGeometry(.011,.011,.008,8),
    i===1?'#bfa368':'#8c3d32',[0,-.019-i*.008,0]);
  return parts.merge();
}

export function listeningRail(lake,owned){
  const timber=carpentry(),mount=joinedParts();
  for(const side of [-1,1]){
    const x=.61*side;
    timber.board([x,.41],[x,2.46],.102,.108,'#956845',side*.33);
    timber.board([x,2.14],[x-side*.164,2.323],.053,.066,'#995c38',side*.25,.005);
    // Bronze nails, a split washer, and a dark shoe above the stone.
    mount.add(new RoundedBoxGeometry(.12,.21,.122,1,.007),'#64574c',[x,.583,0]);
    mount.add(new RoundedBoxGeometry(.17,.031,.174,1,.005),'#537162',[x,.493,0]);
    for(const [z,r,tint] of [[.081,.03,'#48392f'],[.086,.025,'#937452'],[.092,.012,'#bb9662']]){
      mount.add(new THREE.CylinderGeometry(r*.94,r,.008,10),tint,[x,2.37,z],[Math.PI/2,0,0]);
    }
    for(const d of [0,.014])mount.add(new THREE.BoxGeometry(.008,.135,.169),
      d?'#99774b':'#455449',[side*(.69+d),2.37,0]);
    mount.add(new THREE.CylinderGeometry(.012,.012,.014,9),'#9b7145',[x,2.16,.055],[Math.PI/2,0,0]);
  }
  timber.board([-.747,2.37],[.747,2.37],.13,.16,'#b18455',.037,.009);
  timber.board([-.767,2.442],[.767,2.442],.021,.182,'#71563b',.413,.006);
  const {item,resources}=timber.wood();
  lake.add(item);owned.push(...resources);
  for(const [y,w,h,d,tint] of [[.203,1.422,.438,.42,'#aea284'],[.433,1.464,.093,.46,'#bdb08e']]){
    mount.add(new RoundedBoxGeometry(w,h,d,1,.022),tint,[0,y,0],[0,0,0],(c,{position},i)=>{
      const v=position.getY(i)/h;
      c.multiplyScalar(.81+.34*v+.06*Math.cos(13*position.getX(i)));
    });
  }
  const swings=[];
  const map=brassSheet();
  const brass=new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.78,metalness:.16});
  owned.push(map,brass);
  for(const [i,length] of [.64,.49,.56].entries()){
    const x=(i-1)*.34;
    mount.add(new THREE.TorusGeometry(.018,.005,5,12),'#9b7441',[x,2.292,0]);
    mount.add(new THREE.CylinderGeometry(.024,.023,.012,10),'#685440',[x,2.306,0]);
    const geometry=turnedTube(length,['#d2a969','#e2b565','#b2aa78'][i],i*.297);
    owned.push(geometry);
    const tube=new THREE.Mesh(geometry,brass);tube.name='Lake · suspended brass '+(i+1);
    tube.position.set(x,2.28,0);tube.castShadow=tube.receiveShadow=true;
    lake.add(tube);swings.push(tube);
  }
  const fittings=mount.merge();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
  const staticParts=new THREE.Mesh(fittings,mat);staticParts.castShadow=staticParts.receiveShadow=true;
  staticParts.name='Lake · stone seat and hardware';lake.add(staticParts);
  owned.push(fittings,mat);
  return swings;
}
