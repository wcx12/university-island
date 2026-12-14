import assert from 'node:assert/strict';
import {test} from 'node:test';
import {campusWalks,footprint,halls,onCampusPlot} from './campus-plots.js';
import {isLand,roadDistance,scenicStops} from './geography.js';

test('academic and residential footprints leave room for the road and pavement',()=>{
  const plots=halls.map(footprint);
  for(const [i,p] of plots.entries()){
    assert.ok(onCampusPlot(p.x,p.z));
    for(const q of plots.slice(i+1)) {
      assert.ok(Math.abs(p.x-q.x)>p.halfX+q.halfX || Math.abs(p.z-q.z)>p.halfZ+q.halfZ,
        p.name+' overlaps '+q.name);
    }
    for(const sign of [-1,1])for(let n=-16;n<=16;n++) {
      const dx=p.halfX*n/16,dz=p.halfZ*n/16;
      assert.ok(roadDistance(p.x+sign*p.halfX,p.z+dz)>4.5,p.name);
      assert.ok(roadDistance(p.x+dx,p.z+sign*p.halfZ)>4.5,p.name);
    }
  }
});

test('arrival links open by the right landmark with vehicles parked on the road',()=>{
  assert.equal(new Set(campusWalks.map(p=>p.id)).size,5);
  for(const p of campusWalks) {
    const [x,z]=p.entry??[p.x,p.z];
    assert.ok(isLand(x,z) && isLand(p.x,p.z),p.id);
    assert.ok(roadDistance(p.parkX,p.parkZ)<1.6,p.id);
    assert.ok(Math.hypot(p.parkX-x,p.parkZ-z)>2.4,p.id);
    const nearest=scenicStops.find(s=>Math.hypot(x-s.x,z-s.z)<(s.radius??11));
    assert.equal(nearest?.id,p.id);
    if(p.entry) {
      // Check that a visitor can walk forward into the arrival radius.
      const dx=p.x-x,dz=p.z-z;
      assert.ok(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw)>0,p.id);
      assert.ok(Math.abs(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))<p.radius,p.id);
    }
  }
});
