// Rebuild the three paper cut-outs directly from campus rigs. Runs only
// during art preparation, never on a player's device or in the Pages build.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';

const source=fileURLToPath(new URL('../university/',import.meta.url));
const out=path.resolve(process.argv[2]||'output/playwright/friends-'+Date.now());

function takePictures(){
  const scene=new THREE.Scene();
  const setup=new THREE.Group();scene.add(setup);
  const hero=createHeroRig(),body=new THREE.Group();
  body.scale.setScalar(1.1);body.add(hero.root);setup.add(body);
  const walker=createHeroGait();
  const wolf=createWolfModel(setup,{x:-.386,z:-.12});
  const eleven=createElevenModel(setup,{x:.435,y:0,z:-.04});
  const sun=createSunModel(setup,{x:1.245,y:0,z:.115});
  sun.root.scale.multiplyScalar(.846);
  eleven.root.scale.multiplyScalar(1.066);
  setup.getObjectByName('sun123zxy · stool').visible=false;
  const lamp=(color,power,x,y,z)=>{
    const light=new THREE.DirectionalLight(color,power);
    light.position.set(x,y,z);scene.add(light);
  };
  scene.add(new THREE.HemisphereLight(0xfff7e9,0xf1e2cc,1.76));
  lamp(0xffe3bf,2.1,-3,5,4);lamp(0xc5e8ff,.81,3,1,3);lamp(0xffe8bf,3.2,1,3,-3);
  const camera=new THREE.PerspectiveCamera(25,5/3,.5,15);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setClearColor(0,0);
  renderer.setSize(1440,864);
  const output=[];
  const poses=[
    {id:'together',hero:'',wolf:'idle',eleven:'tuck',turn:[.09,.27,-.23,-.10]},
    {id:'wave',hero:'wave',wolf:'greet',eleven:'greet',turn:[.07,.18,-.18,-.10]},
    {id:'late',hero:'watch',wolf:'glasses',eleven:'tuck',turn:[-.26,.42,-.50,-.48]},
  ];
  for(const {id,hero:action,wolf:greeting,eleven:pose,turn} of poses){
    const track=createGestureTrack();if(action)track.play(action);
    hero.poseWalk(walker,0,0,.72,[0,0],0,track.step(.88,false,false));
    body.rotation.y=-Math.PI/2+turn[1];
    body.position.set(id==='wave'?-1.06:-1.135,0,.075);
    wolf.root.rotation.y=turn[0];
    wolf.animate(1.56,.04,{gesture:greeting,gestureTime:.68});
    eleven.root.rotation.y=turn[3];
    eleven.update(1.12,.04,{gesture:pose,gestureTime:.51,ballVisible:pose==='tuck'});
    sun.root.rotation.y=turn[2];
    sun.poseBump({phase:'stand',progress:1});
    sun.root.position.z=.15;
    scene.updateMatrixWorld(true);
    const bounds=[wolf.root,body,sun.root,eleven.root].map(model=>{
      const box=new THREE.Box3().setFromObject(model,true);
      return [box.min.x,box.max.x,box.min.y,box.max.y].map(v=>+v.toFixed(2));
    });
    camera.position.set(.025,1.81,5.30);camera.lookAt(.025,1.405,0);
    renderer.render(scene,camera);
    output.push({id,bounds,webp:renderer.domElement.toDataURL('image/webp',.952).split(',')[1]});
  }
  renderer.dispose();renderer.forceContextLoss();
  return output;
}

const result=await build({stdin:{contents:`
import * as THREE from 'three';
import {createHeroRig} from './hero-rig.js';
import {createHeroGait} from './hero-gait.js';
import {createGestureTrack} from './hero-gestures.js';
import {createWolfModel} from './wolf-model.js';
import {createElevenModel} from './eleven-model.js';
import {createSunModel} from './sun-model.js';
globalThis.takePictures=${takePictures.toString()};`,resolveDir:source},bundle:true,write:false,format:'iife',target:'es2022'});
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.ISLAND_CHROME?{channel:'chrome'}:
  {args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:720,height:432},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addScriptTag({content:result.outputFiles[0].text});
  const results=await page.evaluate(()=>window.takePictures());
  for(const {id,bounds,webp} of results){
    const file=Buffer.from(webp,'base64');
    assert.equal(file.subarray(8,12).toString(),'WEBP');
    console.log(id,bounds,file.length);
    await writeFile(path.join(out,id+'.webp'),file,{flag:'wx'});
    await page.setContent('<body style="margin:0;background:#d9d1bc"><img width="720" height="432" src="data:image/webp;base64,'+webp+'"></body>');
    await page.locator('img').evaluate(img=>img.decode());
    await page.screenshot({path:path.join(out,id+'.png')});
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
