// Compare the same library garden and bench in two local checkouts.
// Use the real terrain survey and daylight. No player data or network.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const source=process.argv[3]?path.resolve(process.argv[3],'harbor','university'):fileURLToPath(new URL('../university/',import.meta.url));
const out=path.resolve(process.argv[2]||'output/playwright/garden-'+Date.now());

function takePictures(){
  const scene=new THREE.Scene(),ground=createCampusGround();
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(960,600);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xc3d5d8);
  const camera=new THREE.PerspectiveCamera(42,1.6,.055,135);
  const world=buildTerrain(scene,{geography,ground,stops,campus:true,addScenery,
    addLandmarks:()=>({obstacles:[],animate(){}})});
  const beds=[[-50,-64],[-24,-64],[-36,-46],[-46,-46],[-50,0],[21,-49],[111,14],[117,27],[73,-80]]
    .filter(([x,z])=>world.obstacles.some(b=>b.x===x&&b.z===z&&b.halfX>=1.65));
  if(!beds.length)throw Error('Missing garden');
  const [x,z]=beds.find(([x,z])=>x===-36&&z===-46)||beds[0];
  const light=createCampusDaylight(scene,renderer);
  const center=new THREE.Vector3(x,.86,z);
  const points=[
    ['walk',6.08,1.77,-4.86,.81,1.36,0],
    ['bench',4.75,1.34,-1.39,2.42,.87,.32],
    ['flowers',2.6,1.18,-2.1,1.07,.63,-.73],
    ['above',4.37,8.59,-2.12,.05,.12,.08],
  ];
  const pictures=[];
  for(const period of ['day','blue']){
    scene.userData.campusPeriod=period;
    renderer.setClearColor(period==='blue'?0x73779a:0xc3d5d8);
    for(const [id,dx,dy,dz,tx,ty,tz] of points){
      camera.position.set(x+dx,dy,z+dz);
      camera.lookAt(x+tx,ty,z+tz);
      camera.updateMatrixWorld();
      light(center,8,1.6,camera,true,performance.now());
      renderer.render(scene,camera);
      const {calls,triangles}=renderer.info.render;
      pictures.push({id:id+'-'+period,calls,triangles,beds,png:renderer.domElement.toDataURL('image/png').split(',')[1]});
    }
  }
  renderer.dispose();renderer.forceContextLoss();
  return pictures;
}

const bundle=await build({stdin:{contents:`
import * as THREE from 'three';
import {buildTerrain} from '../world.js';
import {createCampusGround} from './ground.js';
import {addScenery} from './scenery.js';
import {stops} from './content.js';
import * as geography from './geography.js';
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
  for(const {id,png,calls,triangles,beds} of shots){
    const file=Buffer.from(png,'base64');
    assert.ok(file.length>20000,id+' empty render');
    await writeFile(path.join(out,id+'.png'),file,{flag:'wx'});
    console.log(id,file.length,calls,triangles,JSON.stringify(beds));
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
