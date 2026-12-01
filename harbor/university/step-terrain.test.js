import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene, Vector3 } from 'three';
import { createCampusTraveler } from './mobility.js';

function stairTraveler(t, heightAt) {
  const original=globalThis.document;
  const paint={beginPath(){},ellipse(){},fill(){},fillText(){},fillRect(){},
    createRadialGradient:()=>({addColorStop(){}})};
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  t.after(()=>{if(original) globalThis.document=original; else delete globalThis.document;});
  const traveler=createCampusTraveler(new Scene(),[],()=>true,{parkX:-30,parkZ:0},heightAt);
  assert.ok(traveler.setMode('walk'));
  return traveler;
}

// Compare the rendered shoes to both sides of the physical edge. Sampling the
// ankle alone misses a toe embedded in a higher tread.
function soleGap(shoe,heightAt) {
  const points=shoe.geometry.attributes.position, matrix=shoe.matrixWorld.elements;
  let gap=Infinity;
  for(let i=0;i<points.count;i++) {
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const worldX=matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12];
    const worldY=matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13];
    const worldZ=matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14];
    gap=Math.min(gap,worldY-heightAt(worldX,worldZ));
  }
  return gap;
}

test('the visible body and shoes step over the teaching plinth without jumping or sinking into its edge',t=>{
  // The teaching building has a 24 cm plinth with a 35 cm second tier.
  const surface=x=>x<0 || x>2.7 ? .002 : x>.43 && x<2.43 ? .35 : .24;
  const traveler=stairTraveler(t,surface), eye=new Vector3();
  const shoes=traveler.root.getObjectByName('Student on foot').getObjectsByProperty('name','海岛步行鞋');
  assert.equal(shoes.length,2);
  for(const rate of [30,60,120]) {
    traveler.reset(-1.8,0,0);
    const dt=1/rate;
    let previous=null;
    for(let i=0;i<4.5*rate;i++) {
      traveler.update(dt,{screenForward:0,forward:true});
      traveler.root.updateMatrixWorld(true);
      const clearance=shoes.map(shoe=>soleGap(shoe,surface));
      assert.ok(Math.min(...clearance)>-.006,'rubber clears the riser');
      assert.ok(Math.min(...clearance)<.025,'at least one shoe supports the walker');
      const frame=[traveler.root.position.y,traveler.getEyePosition(eye).y,
        ...shoes.map(shoe=>shoe.getWorldPosition(eye).y)];
      if(previous) frame.forEach((value,j)=>assert.ok(Math.abs(value-previous[j]) < 2.5*dt));
      previous=frame;
    }
    assert.ok(traveler.root.position.x>4);
    assert.ok(traveler.setStorey(4,.18));
    assert.equal(traveler.root.position.y,4.18);
    traveler.reset(1.25,0);
    assert.equal(traveler.root.position.y,.35);
    traveler.root.updateMatrixWorld(true);
    assert.ok(shoes.every(shoe=>Math.abs(soleGap(shoe,surface))<.003),'reset plants both soles immediately');
  }
});
