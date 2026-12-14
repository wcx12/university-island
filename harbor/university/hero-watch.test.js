import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHeroWatch,watchAngles} from './hero-watch.js';

test('the dial follows local time, including half-hour positions and noon',()=>{
  for (const hour of [0,12]) {
    const [h,m]=watchAngles(new Date(2026,4,1,hour,0));
    assert.equal(h,-Math.PI/2);
    assert.equal(h,m);
  }
  const [h,m]=watchAngles(new Date(2026,4,1,15,30));
  assert.ok(Math.abs(h+Math.PI*13/12)<1e-9);
  assert.ok(Math.abs(m+Math.PI*1.5)<1e-9);
});

test('all modes use the same dial geometry without sharing wrist orientation',t=>{
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,6,1,12,59,55)});
  const walker=createHeroWatch(),cyclist=createHeroWatch();
  const initial=walker.rotation.y;
  cyclist.rotation.y=1.91;
  assert.equal(walker.rotation.y,initial);
  assert.equal(cyclist.geometry,walker.geometry);
  const attribute=walker.geometry.attributes.position;
  walker.onBeforeRender();
  const before=attribute.version;
  cyclist.onBeforeRender();
  assert.equal(attribute.version,before);
  t.mock.timers.tick(5100);
  cyclist.onBeforeRender();
  assert.ok(attribute.version>before);
  const after=attribute.version;
  walker.onBeforeRender();
  assert.equal(attribute.version,after);
});
