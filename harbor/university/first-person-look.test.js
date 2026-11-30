import test from 'node:test';
import assert from 'node:assert/strict';
import { createFirstPersonLook } from './first-person-look.js';

function surface() {
  const listeners = new Map(), captures = new Set();
  let active = true;
  const mount = {
    clientWidth:375, clientHeight:700,
    addEventListener:(name,handler) => listeners.set(name,handler),
    removeEventListener:name => listeners.delete(name),
    hasPointerCapture:id => captures.has(id),
    setPointerCapture:id => captures.add(id),
    releasePointerCapture:id => captures.delete(id),
  };
  const look = createFirstPersonLook(mount,()=>active);
  function send(name, x, y, extra={}) {
    const e = { target:mount, clientX:x, clientY:y, pointerId:7, button:0, detail:1,
      preventDefault() { this.prevented=true; },
      stopImmediatePropagation() { this.stopped=true; }, ...extra };
    listeners.get(name)?.(e);
    return e;
  }
  return { look, mount, send, disable() {active=false;} };
}

test('a secondary touch can look while the primary one drives; a returning drag never picks a field object',()=>{
  const {look,mount,send} = surface();
  const touch = {isPrimary:false, pointerType:'touch'};
  send('pointerdown',100,90,touch);
  send('pointermove',103,90,touch);
  assert.equal(look.angles.yaw,0);
  assert.equal(mount.hasPointerCapture(7),false);
  send('pointermove',147,60,touch);
  assert.ok(look.angles.yaw < -.2 && look.angles.pitch > .2);
  assert.ok(mount.hasPointerCapture(7));
  send('lostpointercapture',147,60,{...touch,target:{}});
  send('pointermove',100,90,touch);
  assert.ok(Math.abs(look.angles.yaw)<1e-9 && Math.abs(look.angles.pitch)<1e-9);
  assert.ok(send('pointerup',100,90,touch).stopped);
  assert.equal(mount.hasPointerCapture(7),false);
  assert.ok(send('click',100,90,touch).stopped);
  send('pointerdown',100,90,touch);
  assert.equal(send('pointerup',100,90,touch).stopped,undefined);
});

test('other modes, right clicks and cancelled contacts leave scene input alone',()=>{
  const {look,mount,send,disable} = surface();
  send('pointerdown',60,60,{button:2});
  assert.equal(send('pointermove',110,80).prevented,undefined);
  send('pointerdown',60,60);
  send('pointercancel',60,60);
  send('pointermove',90,85);
  disable();
  send('pointerdown',60,60);
  send('pointermove',90,85);
  assert.deepEqual(look.angles,{yaw:0,pitch:0});
  assert.equal(mount.hasPointerCapture(7),false);
});

test('keyboard and pointer turns can wrap around the island but cannot roll the horizon',()=>{
  const {look,send} = surface();
  look.turn(3*Math.PI,10);
  assert.ok(Math.abs(Math.abs(look.angles.yaw)-Math.PI)<1e-9);
  assert.ok(look.angles.pitch<Math.PI/2);
  look.turn(0,-20);
  assert.ok(look.angles.pitch<0 && look.angles.pitch> -Math.PI/2);
  look.reset();
  look.dispose();
  send('pointerdown',0,0); send('pointermove',90,60);
  assert.deepEqual(look.angles,{yaw:0,pitch:0});
});
