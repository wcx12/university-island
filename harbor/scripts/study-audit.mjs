// Independent close-ups of the shipped meshes with the same classroom,
// camera and daylight rig. The regular game paths run in print-camera.mjs.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';

const source=fileURLToPath(new URL('../university/',import.meta.url));
const out=path.resolve(process.argv[2]||'output/playwright/study-'+Date.now());

function takePictures(){
  const scene=new THREE.Scene();
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(960,600);renderer.shadowMap.enabled=true;
  renderer.setClearColor(0xc3d5d8);
  const camera=new THREE.PerspectiveCamera(38,1.6,.056,90);
  buildLandmarks(scene,stops,[discussionRoom],48,null,architecturalOcclusion);
  const chalk=createWorldChalk({scene,lang:'zh',stops});
  const light=createCampusDaylight(scene,renderer);
  const {x,z}=stops.find(s=>s.id==='center');
  const center=new THREE.Vector3(x-1.25,1.348,z-.21);
  const points=[
    ['east',.53,1.86,-.45],['west',-4.42,1.68,-1.28],
    ['sketch',-1.34,2.58,1.72],['elbows',-.94,.67,2.51],
    ['board',-1.98,2.30,4.4],
    ['shelves',2.81,1.95,.24],
  ];
  const pictures=[];
  for(const [id,dx,dy,dz] of points){
    camera.position.set(x+dx,dy,z+dz);
    if(id==='shelves')camera.lookAt(x+3.065,1.8,z-3.1);
    else camera.lookAt(center);
    camera.updateMatrixWorld();
    light(center,8,1.6,camera,true,performance.now());
    renderer.render(scene,camera);
    pictures.push({id,png:renderer.domElement.toDataURL('image/png').split(',')[1]});
  }
  chalk.dispose();renderer.dispose();renderer.forceContextLoss();
  return pictures;
}

const bundle=await build({stdin:{contents:`
import * as THREE from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {discussionRoom} from './neighborhood.js';
import {architecturalOcclusion} from './architectural-occlusion.js';
import {createWorldChalk} from './world-chalk.js';
import {createCampusDaylight} from './daylight.js';
globalThis.takePictures=${takePictures.toString()};`,resolveDir:source},bundle:true,write:false,format:'iife',target:'es2022'});
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:600}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const shots=await page.evaluate(()=>window.takePictures());
  for(const {id,png} of shots){
    const file=Buffer.from(png,'base64');
    assert.ok(file.length>20000,id+' empty render');
    await writeFile(path.join(out,id+'.png'),file,{flag:'wx'});
    console.log(id,file.length);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
