import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,Vector3} from 'three';
import {abutment} from './cut-stone.js';

test('Lake masonry stays in place, darkens at the waterline and shares one matte surface',()=>{
  const g=new BoxGeometry(3,1,1).translate(0,.5,0);
  const {position:p,normal:n,uv}=g.attributes;
  const original=p.array.slice();
  const stone=abutment(g,'#e6e1cc');
  const second=abutment(g.clone(),'#a5b1a2');
  assert.equal(stone.material,second.material);
  assert.ok(stone.material.roughness>.9);
  assert.ok(stone.material.map.generateMipmaps);
  assert.ok(stone.castShadow&&stone.receiveShadow);
  assert.deepEqual(p.array,original);
  assert.ok(uv.array.every(Number.isFinite));
  const c=g.attributes.color,base=new Color('#e6e1cc');
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    const rgb=new Vector3().fromBufferAttribute(c,i);
    if(y===0)assert.ok(rgb.x<base.r*.7);
    else assert.ok(Math.abs(rgb.x-base.r)<1e-5);
    if(n.getY(i)===-1)assert.ok(rgb.x<base.r*.5);
  }
});
