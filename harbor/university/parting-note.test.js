import test from 'node:test';
import assert from 'node:assert/strict';
import {partingNote} from './parting-note.js';
import {eveningItems} from './evening-markup.mjs';
import {wrapPrintText} from './campus-post-art.js';
import {prints,replyText,replyMemory} from './campus-post-data.js';

test('Each existing graduation choice has a different ending, including a walk away without the key',()=>{
  for(const lang of ['zh','en']){
    const memories=Object.keys(eveningItems).map(packed=>partingNote({packed},lang));
    memories.push(partingNote({keyReturned:true},lang));
    assert.ok(memories.every(row=>row && !/undefined|null/.test(row)));
    assert.equal(new Set(memories).size,memories.length);
    assert.equal(partingNote({},lang),'');
  }
});
test('The folded route, meal and two versions of a sketch retain separate details',()=>{
  const both={deskPath:'ABCD',copyPath:'DCAB',routeMark:'lake',turn:'home',meal:'noodles',mealEaten:true};
  assert.match(partingNote({...both,packed:'annotated'},'zh'),/A → B → C → D/);
  assert.match(partingNote({...both,packed:'graphCopy'},'en'),/D → C → A → B/);
  assert.match(partingNote({...both,packed:'routeSlip'},'zh'),/北湖/);
  assert.match(partingNote({...both,packed:'ticket'},'zh'),/香菇汤面/);
  assert.doesNotMatch(partingNote({...both,packed:'ticket',mealEaten:false},'zh'),/香菇汤面/);
});
test('Postcard line breaks retain all letter text and Chinese sentence endings',()=>{
  const g={measureText:line=>({width:line.length})};
  for(const item of prints)for(const lang of ['zh','en']){
    const state={friends:['wolf','sun','eleven']};
    const reply=replyText(item,replyMemory(item.letter.friend,state),lang);
    const rows=wrapPrintText(g,reply,19);
    assert.equal(rows.join('').replaceAll(' ',''),reply.replaceAll(' ',''));
    assert.ok(rows.every(s=>s.length<=19 && !/^[，。？！、”’）]/.test(s)));
  }
});
