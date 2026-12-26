import test from 'node:test';
import assert from 'node:assert/strict';
import {rankSamplePapers,samplePapers,sampleReaders} from './recommendation-study.js';

test('the same catalogue can disagree or agree with the reader, with subject scores breaking interest ties',()=>{
  const rankings={diagram:['walk','visual-code','proof','code'],implementation:['code','visual-code','proof','walk'],proof:['proof','visual-code','walk','code']};
  for(const reader of sampleReaders) {
    const topic=rankSamplePapers(reader,'topic'), interest=rankSamplePapers(reader,'interest');
    assert.deepEqual(topic.map(row=>[row.paper.id,row.score]),[['proof',3],['walk',2],['visual-code',2],['code',1]]);
    assert.deepEqual(interest.map(row=>row.paper.id),rankings[reader.id]);
    assert.deepEqual(interest.map(row=>row.score),[2,1,0,0]);
    assert.equal(interest[0].topic,topic.find(row=>row.paper===interest[0].paper).topic);
  }
  assert.deepEqual(samplePapers.map(paper=>paper.id),['proof','walk','visual-code','code']);
});
