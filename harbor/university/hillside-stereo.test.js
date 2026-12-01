import assert from 'node:assert/strict';
import test from 'node:test';
import {createHillsideStereo} from './hillside-stereo.js';

function audioHost() {
  const host = new EventTarget();
  const contexts = [];
  host.document = new EventTarget();
  host.AudioContext = class {
    constructor() { this.state = 'suspended'; contexts.push(this); }
    resume() {
      return new Promise((resolve, reject) => {
        this.allow = () => { this.state = 'running'; resolve(); };
        this.deny = reject;
      });
    }
    async close() { this.state = 'closed'; }
  };
  return {host, contexts};
}

test('the stereo asks for audio only on a deliberate start and ignores a cancelled unlock', async () => {
  const {host, contexts} = audioHost();
  const stereo = createHillsideStereo(host);
  assert.equal(stereo.state, 'off');
  assert.equal(contexts.length, 0);
  stereo.toggle();
  assert.equal(stereo.state, 'starting');
  stereo.toggle();
  assert.equal(stereo.state, 'paused');
  assert.equal(contexts[0].state, 'closed');
  stereo.toggle();
  assert.equal(contexts.length, 2);
  contexts[0].allow();
  await Promise.resolve();
  assert.equal(stereo.state, 'starting');
  host.dispatchEvent(new Event('pagehide'));
  assert.equal(contexts[1].state, 'closed');
  assert.equal(stereo.state, 'paused');
  stereo.dispose();
  stereo.toggle();
  assert.equal(contexts.length, 2);
});

test('a denied audio unlock can be retried and hiding the page cancels the retry', async () => {
  const {host, contexts} = audioHost();
  const stereo = createHillsideStereo(host);
  stereo.toggle();
  contexts[0].deny(new Error('Playback denied'));
  await Promise.resolve();
  assert.equal(stereo.state, 'error');
  assert.equal(contexts[0].state, 'closed');
  stereo.toggle();
  host.document.hidden = true;
  host.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(stereo.state, 'paused');
  assert.equal(contexts[1].state, 'closed');
  const unavailable = createHillsideStereo({});
  unavailable.toggle();
  assert.equal(unavailable.state, 'unavailable');
});
