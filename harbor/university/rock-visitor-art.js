import {inkSurface} from './ink.js';
import * as THREE from 'three';
import { dressRockVisitor } from './rock-wardrobe.js';
import { batchStatic } from '../batch.js';
import { createVenueKit } from './eleven-places.js';

export function createRockVisitorArt(scene, origin, canvas, sleeveCanvas) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const hand = new THREE.Group(), phone = new THREE.Group(), handset=new THREE.Group(),steps = new THREE.Group();
  const tappingFoot=new THREE.Group();
  const kit = createVenueKit(), {box} = kit;
  root.name='Listening on the Innovation Center steps';
  root.position.set(origin.x,origin.y,origin.z);
  // A broad second tread has room for the visitor and the player side by side.
  box(steps,-.36,.105,-.115,2.40,.21,.93,'#c39a78');
  box(steps,-.36,.316,-.19,2.40,.21,.77,'#cfa989');
  box(steps,-.36,.426,-.19,2.43,.035,.78,'#e0bd98');
  head.position.set(0,1.18,-.062);
  hand.position.set(-.296,.808,.113);
  const wardrobe=dressRockVisitor(kit,body,head,hand,tappingFoot,steps,phone);
  phone.position.set(.157,.973,.344); phone.rotation.set(-.56,-.23,-.05);phone.scale.setScalar(.84);
  box(handset,0,0,0,.291,.174,.025,'#252733');
  const wire=new THREE.CatmullRomCurve3([
    new THREE.Vector3(.151,1.345,-.041),new THREE.Vector3(.188,1.04,.061),
    new THREE.Vector3(.108,.794,.184),new THREE.Vector3(.221,.828,.257),new THREE.Vector3(.259,.94,.325)]);
  // Batch rigid parts separately so the head, wrist and phone can still move.
  for(const group of [steps,body,head,hand,handset,tappingFoot]) batchStatic(group);
  for(const part of [body,hand,tappingFoot])part.traverse(o=>{
    if(o.material?.isMeshStandardMaterial)inkSurface(o.material,true);
  });
  kit.release();
  wardrobe.attachSkin();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace; texture.magFilter=THREE.NearestFilter;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.269,.144),new THREE.MeshBasicMaterial({map:texture}));
  face.position.z=.014; handset.add(face);
  const sleeve=new THREE.CanvasTexture(sleeveCanvas);
  sleeve.colorSpace=THREE.SRGBColorSpace; sleeve.magFilter=THREE.NearestFilter;
  const card=new THREE.Mesh(new THREE.PlaneGeometry(.246,.13),new THREE.MeshBasicMaterial({map:sleeve}));
  card.rotation.y=Math.PI; card.position.z=-.014; handset.add(card);phone.add(handset);
  tappingFoot.position.set(0,.046,.40);
  body.add(head,hand,phone,tappingFoot); body.position.x=.25;
  root.add(steps,body); scene.add(root);
  const cableMaterial=new THREE.MeshStandardMaterial({color:'#f0e7dc',roughness:.83});
  const cableGeo=new THREE.TubeGeometry(wire,18,.0055,5,false);
  const cable=new THREE.Mesh(cableGeo,cableMaterial);body.add(cable);
  const wristBridge=new THREE.Mesh(new THREE.CylinderGeometry(.032,.044,1,24),
    new THREE.MeshStandardMaterial({color:'#e8b69b',roughness:.87}));
  wristBridge.castShadow=true;body.add(wristBridge);
  const sleeveEnd=new THREE.Vector3(.247,.888,.331),gripPoint=new THREE.Vector3(),wristAxis=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  const cablePoints=cableGeo.attributes.position,restCable=cablePoints.array.slice();
  const earDelta=new THREE.Vector3(), plugDelta=new THREE.Vector3();
  const lastEar=new THREE.Vector3(Infinity,0,0),lastPlug=new THREE.Vector3(Infinity,0,0);
  function fitCable(){
    head.updateMatrix();phone.updateMatrix();
    gripPoint.set(.111,-.095,-.043).applyMatrix4(phone.matrix);
    wristBridge.position.copy(sleeveEnd).lerp(gripPoint,.5);
    wristAxis.subVectors(gripPoint,sleeveEnd);wristBridge.scale.y=wristAxis.length()+.021;
    wristBridge.quaternion.setFromUnitVectors(up,wristAxis.normalize());
    earDelta.set(.155,.166,.007).applyMatrix4(head.matrix).sub(wire.points[0]);
    plugDelta.set(.128,-.085,0).applyMatrix4(phone.matrix).sub(wire.points.at(-1));
    if(lastEar.distanceToSquared(earDelta)+lastPlug.distanceToSquared(plugDelta)<.000002) return;
    lastEar.copy(earDelta);lastPlug.copy(plugDelta);
    for(let i=0;i<cablePoints.count;i++){
      const t=Math.floor(i/6)/18,a=(1-t)**3,b=t**3;
      cablePoints.setXYZ(i,restCable[3*i]+earDelta.x*a+plugDelta.x*b,
        restCable[3*i+1]+earDelta.y*a+plugDelta.y*b,restCable[3*i+2]+earDelta.z*a+plugDelta.z*b);
    }
    cablePoints.needsUpdate=true;
  }
  let secondEar=null;
  function unplug() {
    if (!secondEar) return;
    secondEar.removeFromParent();
    secondEar.traverse(mesh=>mesh.geometry?.dispose()); secondEar=null;
  }
  function share(eye) {
    unplug(); secondEar=new THREE.Group(); root.add(secondEar);
    const ear=root.worldToLocal(eye.clone());
    ear.x+=.145; ear.y-=.022; ear.z-=.11;
    const cable=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.36,.80,.18),new THREE.Vector3(-.12,.67,.23),
      new THREE.Vector3(ear.x+.14,.85,ear.z+.16),ear]);
    secondEar.add(new THREE.Mesh(new THREE.TubeGeometry(cable,24,.0033,7,false),cableMaterial));
    const bud=new THREE.Mesh(new THREE.SphereGeometry(.016,14,10),cableMaterial);
    bud.scale.set(.80,1.15,1);bud.position.copy(ear); secondEar.add(bud);
  }
  return {root,texture,sleeve,screen:face,share,unplug,
    pose(nod, shared, flipped, inviting=false, elapsed=0, reduced=false,countBeat=0,fingerLift=0,dt=1/60) {
      const blinkPhase=elapsed%4.91;
      wardrobe.blink(reduced?0:Math.max(0,1-Math.abs(blinkPhase-.13)/.095),inviting?.115:shared?.053:-.02);
      wardrobe.count(countBeat,reduced?0:fingerLift);
      body.rotation.z=reduced?0:Math.sin(elapsed*1.65)*.006-nod*.019;
      const turn=(from,to)=>reduced?to:THREE.MathUtils.damp(from,to,9,Math.min(.2,dt));
      head.rotation.x=turn(head.rotation.x,(inviting?-.10:.16)+nod*.15);
      head.rotation.y=turn(head.rotation.y,inviting ? -.74 : shared ? -.36 : -.10);
      head.rotation.z=reduced?0:(inviting?.045:.014)+nod*.052;
      hand.rotation.x=inviting ? -.25 : -.17+nod*.19;
      tappingFoot.rotation.x=-.2*nod;
      phone.rotation.y=shared ? -.47 : -.13;
      phone.rotation.x=inviting ? -.81 : -.56;
      handset.rotation.y=flipped?Math.PI:0;
      fitCable();
    },
    dispose() {
      unplug(); wardrobe.detach();
      root.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.dispose();mesh.material.dispose();}});
      texture.dispose(); sleeve.dispose(); root.removeFromParent();
    },
  };
}
