import assert from 'node:assert/strict';
import test from 'node:test';
import { contactSampleCount } from './contact-light.js';

test('full-resolution contact light keeps the original attachment budget across sizes', () => {
  assert.equal(contactSampleCount(1920,1080,[4,2]),4);
  assert.equal(contactSampleCount(2400,1350,[4,2]),2);
  assert.equal(contactSampleCount(3840,2160,[4,2]),0);
  assert.equal(contactSampleCount(1170,2532,[4]),0);
  assert.equal(contactSampleCount(1170,2532,[4,2]),2);
  assert.equal(contactSampleCount(640,360,[]),0);
});
