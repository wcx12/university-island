import assert from 'node:assert/strict';
import test from 'node:test';
import {advancePendulum,makePendulum} from './eleven-pendulum.js';

const h=s=>s.momentum**2/2+1-Math.cos(s.angle);

test('energy distinguishes swinging, resting and continuous rotation',()=>{
  for (const [a,p,kind] of [[0,0,'rest'],[1.3,0,'swing'],[0,2.6,'turn'],[0,-2.6,'turn']]) {
    const s=makePendulum(a,p);
    assert.equal(s.kind,kind);
    let min=s.momentum, max=min;
    for (let frame=0;frame<1800;frame++) {
      advancePendulum(s,1/60);
      assert.ok(Math.abs(h(s)-s.energy)<.00015);
      min=Math.min(min,s.momentum); max=Math.max(max,s.momentum);
    }
    if (kind==='swing') assert.ok(min<0 && max>0 && Math.abs(s.angle)<=a+.0001);
    if (kind==='turn') assert.ok((min>0 || max<0) && Math.abs(s.angle)>2*Math.PI);
    if (kind==='rest') assert.equal(s.angle,0);
  }
});

test('critical pushes approach the top in either direction without passing it',()=>{
  for (const a of [-1,0,1]) {
    for (const sign of [-1,1]) {
      const p=sign*2*Math.cos(a/2);
      const s=makePendulum(a,p);
      assert.equal(s.kind,'threshold');
      advancePendulum(s,.0001);
      assert.ok(Math.abs(s.angle-a-p*.0001)<1e-7);
      advancePendulum(s,12);
      assert.ok(Math.abs(h(s)-2)<1e-10 && Math.abs(s.angle-sign*Math.PI)<.00015);
      assert.equal(Math.sign(s.momentum),sign);
    }
  }
});
