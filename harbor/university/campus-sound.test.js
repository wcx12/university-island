import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCampusSound} from './campus-sound.js';
import {createHeroGait} from './hero-gait.js';

function fixture() {
  const clips=[];
  const context={
    state:'running',currentTime:1,
    createBuffer(_,count,rate) {
      const pcm=new Float32Array(count);
      return {duration:count/rate,getChannelData:()=>pcm};
    },
    createGain() {
      return {connect(){},disconnect(){},gain:{setTargetAtTime(){}}};
    },
    createBufferSource() {
      return {playbackRate:{},connect(gain) {this.gain=gain.gain;return gain;},disconnect(){},
        start(){clips.push(this);},stop(at){this.end=at;}};
    },
  };
  const player={mode:'walk',speed:0,root:{position:{x:9,z:-39},children:[{swingFoot:-1}]}};
  return {sound:createCampusSound(context),context,player,clips};
}

test('footfalls follow shoe contacts at different frame rates, never a movement timer',()=>{
  for (const dt of [1/60,1/10]) {
    const {sound,player,clips}=fixture();
    const walker=player.root.children[0], gait=createHeroGait();
    sound.update(player,dt);
    assert.equal(clips.length,0);
    player.speed=1.55;
    let contacts=0;
    for (let i=0;i<4/dt;i++) {
      gait.advance(dt,dt*player.speed/1.14,0,0);
      if (walker.swingFoot!==-1 && walker.swingFoot!==gait.swingFoot) contacts++;
      walker.swingFoot=gait.swingFoot;
      sound.update(player,dt);
      assert.equal(clips.length,contacts);
    }
    assert.ok(contacts>=5);
    assert.ok(clips.every(clip=>clip.buffer===clips[0].buffer));
    sound.stop();
    player.speed=0;
    for(const foot of [0,-1,1,-1]) {
      walker.swingFoot=foot;
      sound.update(player,dt);
    }
    assert.equal(clips.length,contacts);
  }
});

test('coasting, stopping and switching transport leave no lingering wheel or engine layer',()=>{
  const {player,sound,clips,context}=fixture();
  player.mode='bike'; player.speed=3;
  sound.update(player,.1);
  assert.equal(clips.length,1);
  player.speed=0;
  sound.update(player,.1);
  assert.ok(clips[0].end<=context.currentTime+.02);
  player.speed=-1;
  sound.update(player,.1);
  player.mode='car';
  sound.update(player,.1);
  assert.equal(clips.length,2);
  assert.ok(clips[1].end<=context.currentTime+.02);
  assert.ok(clips[0].gain.value>clips[1].gain.value);
});

test('lake sounds taper off with the shore, leave the chimes clear and stop on pause',()=>{
  const {sound,context,player,clips}=fixture();
  const move=(x,z)=>{
    Object.assign(player.root.position,{x,z});
    sound.update(player,.1);
  };
  move(9,-39);
  move(32,-63.5);
  assert.equal(clips.length,0);
  move(39,-66);
  assert.equal(clips.length,1);
  move(32,-63.5);
  assert.ok(clips[0].end<=context.currentTime+.02);
  move(39,-61);
  assert.ok(clips[0].gain.value>clips[1].gain.value);
  sound.stop(); sound.stop();
  assert.ok(clips.every(v=>v.end<=context.currentTime+.02));
  context.state='suspended';
  move(39,-66);
  context.state='running';
  player.isSeated=true;
  move(39,-66);
  assert.equal(clips.length,2);
  for(const clip of clips) clip.onended();
});
