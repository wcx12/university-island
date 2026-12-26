import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Vector3} from 'three';
import {createGroundSurfaces} from './ground-surfaces.js';
import {createShingle} from './rock-strata.js';

function extractWash(routes,fields=createGroundSurfaces(routes)){
  const material=fields.lawn;
  const shader={uniforms:{},fragmentShader:'#include <map_pars_fragment>\n#include <map_fragment>'};
  material.onBeforeCompile(shader);
  const {meadowMap,meadowScale}=shader.uniforms;
  assert.match(shader.fragmentShader,/texture2D\(meadowMap/);
  assert.equal(material.roughness,1);
  const {width,height,data}=meadowMap.value.image;
  const scale=meadowScale.value*material.map.repeat.x;
  return (x,z)=>{
    const i=Math.floor(width*(.5+x*scale)),j=Math.floor(height*(.5-z*scale));
    return [...data.slice(4*(i+width*j),4*(i+width*j)+3)];
  };
}
test('The meadow darkens along the surveyed trail on the correct bank and keeps distant turf unchanged',()=>{
  const bare=extractWash([]);
  const trail={points:[[9,-22],[9,-22],[18,-22],[31,-22]],width:3.9,kind:'trail'};
  const tinted=extractWash([trail,trail]);
  const [r,g,b]=bare(19,-20),[red,green,blue]=tinted(19,-20);
  assert.ok(red>r && green<g && blue<b);
  assert.deepEqual(tinted(19,22),bare(19,22));
  assert.deepEqual(tinted(19,-29),bare(19,-29));
  assert.deepEqual(tinted(19,-20),extractWash([trail])(19,-20),'an intersection never doubles the wear');
});
test('Water-worn shore slabs share a matte finish and a finite, outward-facing geometry',()=>{
  const {material,shape}=createShingle();
  assert.equal(material.metalness,0);
  assert.equal(material.roughness,1);
  const forms=new Set();
  for(let x=0;x<50;x++){
    const g=shape('#a6a58e',x*.191,5);
    assert.equal(g,shape('#a6a58e',x*.191,5));forms.add(g);
    const {normal,color,position}=g.attributes, v=new Vector3(), p=new Vector3();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);
      assert.ok(v.fromBufferAttribute(normal,i).dot(p)>0);
    }
    const peak=new Color().fromBufferAttribute(color,position.count-2);
    const foot=new Color().fromBufferAttribute(color,position.count-1);
    assert.ok(peak.g>foot.g);
  }
  assert.equal(forms.size,6);
});

test('Grove colours feather into turf without replacing its texture or staining the opposite bank',()=>{
  const fields=createGroundSurfaces([]),read=extractWash([],fields);
  const original=read(44,-72),opposite=read(44,72),edge=read(63,-72);
  const originalRed=read(-36,67)[0],texture=fields.lawn.map;
  fields.grove(44,-72,13,9,'pine');
  fields.grove(-36,67,13,11,'sycamore');
  assert.equal(fields.lawn.map,texture);
  assert.deepEqual(read(44,72),opposite);
  assert.deepEqual(read(63,-72),edge);
  assert.ok(read(44,-72)[1]<original[1]);
  assert.ok(read(-36,67)[0]>originalRed);
  const values=new Set();
  for(let i=-6;i<7;i++)values.add(read(44+i,-72)[1]);
  assert.ok(values.size>4,'The brushwork under a canopy still varies locally');
});
