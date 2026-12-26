import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,Raycaster} from 'three';
import {listeningRail} from './listening-rail.js';

function rail(t){
  const rail=new Group(),owned=[];
  const tubes=listeningRail(rail,owned);
  rail.updateMatrixWorld(true);
  t.after(()=>{for(const item of owned)item.dispose();});
  return {rail,tubes,owned};
}

test('The three brass tubes still hang over the old listening spot with separate pivots',t=>{
  const {rail:group,tubes}=rail(t);
  assert.deepEqual(tubes.map(obj=>obj.position.toArray()),[[-.34,2.28,0],[0,2.28,0],[.34,2.28,0]]);
  for(const [i,tube] of tubes.entries()){
    tube.geometry.computeBoundingBox();
    const {min,max}=tube.geometry.boundingBox;
    assert.ok(Math.abs(min.y+.24+[.64,.49,.56][i])<.01);
    assert.ok(max.y>=.01,'The suspension loops meet the rail');
    const ray=new Raycaster(new Vector3(tube.position.x,1.88,1),new Vector3(0,0,-1));
    const hit=ray.intersectObject(group)[0];
    assert.equal(hit.object,tube);
    assert.ok(hit.point.z>.05,'The visible side of the lathed brass must face outwards');
  }
  const snapshot=tubes[2].matrixWorld.clone();
  tubes[0].rotation.z=.21;group.updateMatrixWorld(true);
  assert.ok(tubes[2].matrixWorld.equals(snapshot));
});

test('Cedar and brushed metal remain matte with a bounded draw budget and complete disposal',t=>{
  const {rail:group,tubes,owned}=rail(t);
  const resources=new Set();
  let triangles=0;
  assert.ok(group.children.length<=5);
  for(const {geometry:g,material:m} of group.children){
    assert.ok(m.roughness>=.75 && m.metalness<.2);
    assert.ok(m.vertexColors);
    for(const prop of ['position','normal','color','uv']){
      assert.equal(g.attributes[prop].count,g.attributes.position.count);
      assert.ok(g.attributes[prop].array.every(Number.isFinite));
    }
    triangles+=(g.index||g.attributes.position).count/3;
    resources.add(g);resources.add(m);
    if(m.map)resources.add(m.map);
  }
  assert.ok(triangles<4800);
  assert.ok(tubes.every(tube=>tube.material===tubes[0].material));
  assert.equal(resources.size,owned.length);
  assert.ok(owned.every(item=>resources.has(item)));
});
