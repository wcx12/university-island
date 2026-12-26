import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stops} from './content.js';
import {letters} from './campus-post-data.js';
import {aimAtPrint,printViewpoint} from './print-view.js';

test('Bookshop camera guides remain within the original hunt gates and face the photographed wall',()=>{
  for(const {place} of letters){
    const stop=stops.find(s=>s.id===place);
    const open=printViewpoint(stop,()=>true);
    assert.ok(open.z>stop.z);
    assert.equal(open.yaw,Math.PI/2);
    assert.ok(open.pitch>0 && open.pitch<.43);
    assert.ok(Math.hypot(open.x-stop.parkX,open.z-stop.parkZ)<10);
    const shifted=printViewpoint(stop,(x,z)=>x!==open.x && z!==open.z);
    assert.notEqual(open.x,shifted.x);
    assert.ok(shifted.yaw>0 && shifted.yaw<Math.PI);
    assert.ok(Math.hypot(shifted.x-stop.parkX,shifted.z-stop.parkZ)<10);
    assert.deepEqual(aimAtPrint(stop,shifted.x,shifted.z),{yaw:shifted.yaw,pitch:shifted.pitch});
    assert.equal(printViewpoint(stop,()=>false),null);
    const moved=printViewpoint({...stop,x:stop.x+10,parkX:stop.parkX+10},()=>true);
    assert.ok(Math.abs(moved.x-(open.x+10))<1e-10);
  }
  assert.equal(printViewpoint({id:'gate'},()=>true),null);
});
