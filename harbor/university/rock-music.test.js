import test from 'node:test';
import assert from 'node:assert/strict';
import { bandEntry, clipSeconds, createPocketAmp, eighth, soloSeconds } from './rock-music.js';
import { concertCut, concertCuts, friendReaction } from './rock-performance.js';

test('both takes share an opening riff, then the band opens into stereo before the reaction shot', async t => {
  const buffers=[], rate=22050;
  class Audio {
    state='running'; currentTime=0; sampleRate=rate;
    resume() {}
    close() { return Promise.resolve(); }
    createGain() { return {gain:{},connect(){}}; }
    createBufferSource() { return {connect(){},start(){},stop(){},disconnect(){}}; }
    createBuffer(channels,length) {
      const tracks=Array.from({length:channels},()=>new Float32Array(length));
      buffers.push(tracks);
      return {getChannelData:i=>tracks[i]};
    }
  }
  const previous=globalThis.window;
  globalThis.window={AudioContext:Audio};
  t.after(()=>{ if (previous) globalThis.window=previous; else delete globalThis.window; });
  const amp=createPocketAmp();
  assert.ok(await amp.play(false)); assert.ok(await amp.play(true)); amp.dispose();
  const [[solo],[left,right]]=buffers, cut=Math.round(bandEntry*rate);
  assert.equal(solo.length,Math.ceil(soloSeconds*rate));
  assert.equal(left.length,Math.ceil(clipSeconds*rate));
  assert.deepEqual(left.subarray(0,cut),solo.subarray(0,cut));
  assert.deepEqual(right.subarray(0,cut),left.subarray(0,cut));
  assert.ok(right.subarray(cut).some((sample,i)=>Math.abs(sample-left[cut+i])>.12));
  for (const beat of [24,32,38]) {
    const start=Math.round(beat*eighth*rate);
    assert.ok(left.subarray(start,start+rate/2).some(sample=>Math.abs(sample)>.25));
  }
  assert.equal(friendReaction(bandEntry),0);
  assert.equal(friendReaction(2*bandEntry+.5),1);
  assert.equal(friendReaction(clipSeconds-.5),0);
});

test('the edit hits the score in order, returning to the friend and holding the encore',()=>{
  assert.equal(concertCut(0)[1],'strings');
  for(const [beat,id] of concertCuts) assert.equal(concertCut(beat*eighth+.001)[1],id);
  assert.equal(concertCut(16.5*eighth)[1],'friend');
  assert.equal(concertCut(clipSeconds)[1],'encore');
});
