// A contact sheet of the actual generated meshes. Keep the lighting, angles
// and pixel sizes fixed so changes in the model can be separated from grading.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir=fileURLToPath(new URL('../university/',import.meta.url));
const out=path.resolve(process.argv[2]||'output/playwright/models-'+Date.now());
const renderer=async kind=>{
  const scene=new THREE.Scene();
  const c=new THREE.OrthographicCamera(-4,4,4,-4,.01,90);
  scene.background=new THREE.Color('#d3d9ce');
  const sun=new THREE.DirectionalLight(0xffedcd,2.19);
  sun.position.set(-4,6,3);
  scene.add(new THREE.HemisphereLight(0xe2ecff,0xffceb0,1.46),sun);
  let target;
  if(kind==='pine'){
    const grove=createCampusTrees(scene);
    grove.add(0,0,0,6,'pine');
    grove.finish();
    c.position.set(0,3.1,15);c.lookAt(0,3.1,0);
    target=scene.getObjectByName('Campus grove');
  }else{
    target=new THREE.Group();
    listeningRail(target,[]);
    scene.add(target);
    c.position.set(0,1.38,15);c.lookAt(0,1.38,0);
    c.zoom=2.62;c.updateProjectionMatrix();
  }
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(420,420);
  const sheet=document.createElement('canvas');sheet.width=420*3;sheet.height=420;
  const ctx=sheet.getContext('2d'),records=[];
  for(const yaw of [0,Math.PI*.25,-Math.PI*.45]){
    target.rotation.y=yaw;
    renderer.render(scene,c);
    ctx.drawImage(renderer.domElement,records.length*420,0);
    records.push({...renderer.info.render});
  }
  const png=sheet.toDataURL('image/png').split(',')[1];
  scene.traverse(obj=>{
    obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.dispose();
  });
  renderer.dispose();renderer.forceContextLoss();
  return {png,records};
};
const result=await build({stdin:{contents:`
import * as THREE from 'three';
import {createCampusTrees} from './campus-trees.js';
import {listeningRail} from './listening-rail.js';
globalThis.study=${renderer.toString()};`,resolveDir:dir},bundle:true,write:false,format:'iife',target:'es2022'});
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:420,height:420}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addScriptTag({content:result.outputFiles[0].text});
  for(const name of (process.env.KINDS||'pine,rail').split(',')){
    const {png,records}=await page.evaluate(name=>window.study(name),name);
    assert.ok(records.every(r=>r.triangles>40 && r.calls>0));
    console.log(name,records[0].calls,records[0].triangles);
    await writeFile(path.join(out,name+'.png'),Buffer.from(png,'base64'));
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
