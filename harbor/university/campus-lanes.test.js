import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Scene,Vector3} from 'three';
import {buildTerrain} from '../world.js';
import {createCampusGround} from './ground.js';
import * as geography from './geography.js';

test('cycle paint yields to campus crossings and never lifts the walker',()=>{
  const ground=createCampusGround();
  let roads=0;
  buildTerrain(new Scene(),{
    geography,ground,stops:[],campus:true,
    addLandmarks:()=>({obstacles:[]}),
    addScenery:({root})=>{
      // Inspect the lanes before the scenery is batched or the old town
      // places its separate zebra crossings over the road.
      const crossing=root.getObjectByName('Campus · crossing and cycle stencils');
      const cycle=root.getObjectByName('Campus · two-way cycle network');
      function hits(mesh,x,z) {
        const ray=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0));
        return ray.intersectObject(mesh,false).length>0;
      }
      for(const [x,z] of [[16,-39],[-28,6.78],[-10,-43.6],[36,-60],[108,-34]]) {
        assert.ok(hits(crossing,x,z));
        assert.ok(ground.heightAt(x,z)<.058);
      }
      assert.ok(!hits(crossing,-44,-55),'existing library crossing not painted twice');
      assert.ok(!hits(crossing,9,-39),'no centre dashes in front of classrooms');
      for(const side of [-1,1]) {
        assert.ok(hits(cycle,11,-39+2.1*side));
        assert.ok(!hits(cycle,16,-39+2.1*side),'crossing remains clear');
        assert.ok(!hits(cycle,18.5,-39+2.1*side),'no isolated stub before the fork');
        assert.ok(Math.abs(ground.heightAt(16,-39+2.75*side)-.054)<1e-6);
      }
      // These were gravel wedges at the library and dining hall forks.
      for(const [x,z] of [[-15,11.75],[-20.8,-56.92]]) assert.ok(ground.heightAt(x,z)>.054);
      root.traverse(mesh=>{
        if(mesh.material?.name!=='Campus asphalt') return;
        roads++;
        const {index,attributes}=mesh.geometry;
        for(const vertex of index.array) assert.ok(attributes.normal.getY(vertex)>.999,
          'tight lake bend must have no inverted faces');
      });
    },
  });
  assert.equal(roads,geography.routes.filter(r=>r.kind==='paved').length);
});
