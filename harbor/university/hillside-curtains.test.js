import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {createBedroomCurtains} from './hillside-curtains.js';

test('the bedroom sheers draw over both corner windows and gather at the jambs',()=>{
  const room=new Group();
  const curtains=createBedroomCurtains(room);
  // Floor-local coordinates: the first ray follows the bed toward the glass
  // opposite its headboard, the other turns toward the side window.
  const bed=new Vector3(-12.25,1.45,-9.35);
  const windows=[
    {id:'front',axis:'x',through:new Vector3(-12.25,1.45,-14.1)},
    {id:'side',axis:'z',through:new Vector3(-15.6,1.45,-10.0)},
  ];
  function measure({id,axis,through}) {
    room.updateMatrixWorld(true);
    const panels=['left','right'].map(end=>{
      const panel=room.getObjectByName('Bedroom sheer · '+id+' · '+end);
      assert.ok(panel?.visible,id+' retains its '+end+' fabric');
      return panel;
    });
    const bounds=panels.map(panel=>new Box3().setFromObject(panel,true))
      .sort((a,b)=>a.min[axis]-b.min[axis]);
    const direction=through.clone().sub(bed);
    const ray=new Raycaster(bed,direction.clone().normalize(),0,direction.length());
    return {bounds,gap:bounds[1].min[axis]-bounds[0].max[axis],
      blocked:ray.intersectObjects(panels,true).length>0};
  }
  const open=windows.map(measure);
  assert.equal(curtains.isOpen(),true);
  for(const [i,{axis}] of windows.entries()) {
    assert.ok(!open[i].blocked && open[i].gap>3,'an open sheer leaves a useful view from the bed');
    for(const box of open[i].bounds) assert.ok(box.max[axis]-box.min[axis]>.12,'a pleated stack remains beside each jamb');
  }
  curtains.setOpen(false);
  for(let i=0;i<300;i++) curtains.update(1/60,false);
  assert.equal(curtains.isOpen(),false);
  const closed=windows.map(measure);
  for(const [i,{axis}] of windows.entries()) {
    assert.ok(closed[i].blocked && closed[i].gap<.12,'closed sheers meet across the window');
    assert.ok(Math.abs(closed[i].bounds[0].min[axis]-open[i].bounds[0].min[axis])<.35);
    assert.ok(Math.abs(closed[i].bounds[1].max[axis]-open[i].bounds[1].max[axis])<.35);
  }

  curtains.setOpen(true);
  for(let i=0;i<8;i++) curtains.update(1/60,false);
  for(const [i,window] of windows.entries()) {
    const {gap}=measure(window);
    assert.ok(gap>closed[i].gap && gap<open[i].gap,'normal motion traverses intermediate folds');
  }
  curtains.setOpen(false);
  curtains.update(1/60,false);
  curtains.setOpen(true);
  for(let i=0;i<300;i++) curtains.update(1/60,false);
  for(const [i,window] of windows.entries()) {
    assert.ok(Math.abs(measure(window).gap-open[i].gap)<.01,'reversing in flight returns both panels to their opened positions');
  }
  curtains.setOpen(false);
  curtains.update(1/60,true);
  for(const [i,window] of windows.entries()) {
    const state=measure(window);
    assert.ok(state.blocked && Math.abs(state.gap-closed[i].gap)<.01,'reduced motion finishes both sheers in one update');
  }
  const camera=new PerspectiveCamera();
  room.position.set(-110,4.2,43);room.updateMatrixWorld(true);
  function layerOrder(x,z) {
    camera.position.set(room.position.x+x,5.7,room.position.z+z);
    camera.updateMatrixWorld(true);
    curtains.update(0,false,camera);
    return windows.map(({id})=>room.getObjectByName('Bedroom sheer · '+id+' · left').renderOrder);
  }
  assert.deepEqual(layerOrder(-12,-10),[2,2],'the fabric veils glazing reflections when seen from the bed');
  assert.deepEqual(layerOrder(-12,-19),[-1,2],'poolside glazing reflects in front of its own fabric');
  assert.deepEqual(layerOrder(-18,-10),[2,-1],'the side pane handles its own facing direction');
});
