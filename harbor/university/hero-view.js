import * as THREE from 'three';
import { renderCampusFrame } from './contact-light.js';
import { campusReflection } from './campus-reflection.js';
import { createCar } from '../car.js';
import { createFrameClock } from '../frame-clock.js';
import { createHeroCockpit } from './hero-cockpit.js';
import { createTravelModels } from './travel-models.js';
import { walkingSpeed, walkingAcceleration, walkingDeceleration } from './walking-pace.js';
import { createPixelRatioLimit } from './render-scale.js';

// The island lends this view its canvas. The parked car, the player's position
// and the island camera all stay where the visitor left them.
export function createHeroView({getRenderer, onOpen}) {
  const dialog = document.querySelector('#hero-dialog');
  const stage = dialog.querySelector('[data-hero-stage]');
  const controls = dialog.querySelector('[data-hero-controls]');
  const still = dialog.querySelector('[data-hero-still]');
  const details = dialog.querySelector('[data-hero-detail]');
  const playback = dialog.querySelector('[data-hero-play]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const originalSize = new THREE.Vector2(), renderSize = new THREE.Vector2();
  const focus = new THREE.Vector3(), bounds = new THREE.Box3();
  const headCenter = new THREE.Vector3(), headSize = new THREE.Vector3(), portraitAnchor = new THREE.Vector3();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,45);
  let renderer, owner, scene, models, car, figure, head;
  let originalRatio, limitRatio;
  let mode = 'walk', detail = false, yaw = .63, pitch = .10, fullHeight = 2.4;
  let pointer = null, lastX = 0, lastY = 0;
  let playing = false, clipTime = 0, dirty = true;
  const clock = createFrameClock();
  document.addEventListener('visibilitychange',clock.reset);

  function setPlaying(value) {
    playing=value;
    dirty=true; clock.reset();
    playback.textContent=playing ? playback.dataset.pause : playback.dataset.play;
  }

  function studio() {
    scene = new THREE.Scene();
    scene.environment=campusReflection();
    scene.environmentIntensity=.32;
    scene.background = new THREE.Color('#d9e1da');
    scene.fog = new THREE.Fog(scene.background,8.5,22);
    scene.add(new THREE.HemisphereLight(0xddeaff,0xb9a99d,.92));
    const key = new THREE.DirectionalLight(0xffe9d4,2.18);
    key.position.set(3.3,4.2,4.2); key.castShadow = true;
    Object.assign(key.shadow.camera,{left:-2.8,right:2.8,top:3,bottom:-2.8,near:.1,far:13});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1024,1024); key.shadow.normalBias = .002;
    const rim = new THREE.DirectionalLight(0xe7f0ff,1.32);
    rim.position.set(-2.2,3.5,-3.2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140,140),
      new THREE.MeshStandardMaterial({color:0xc3cfc9,roughness:1}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.001; floor.receiveShadow=true;
    scene.add(floor,key,rim);
    models = createTravelModels();
    scene.add(models.walk,models.bike);
  }
  function select(next) {
    mode=next;
    clipTime=0; dirty=true;
    if (next === 'car' && !car) car=createCar(scene,[],()=>true,{parkX:0,parkZ:0},createHeroCockpit);
    models.walk.visible=next==='walk'; models.bike.visible=next==='bike';
    if (car) car.root.visible=next==='car';
    if (next==='car') { car.stop(); car.update(0); }
    else models.reset(next);
    figure=next==='car' ? car.root : models[next];
    head=figure.getObjectByName('Hero head') ?? figure.getObjectByName('hero-head');
    figure.updateWorldMatrix(true,true);
    // Frame the visible figure from the road to its crown. The bind-pose
    // bounds of skinned trousers extend beyond the feet in a seated pose.
    fullHeight = 2.4;
    if (head) {
      bounds.setFromObject(head).getSize(headSize);
      fullHeight=bounds.max.y;
      bounds.getCenter(portraitAnchor);
      portraitAnchor.y-=headSize.y*.32;
      head.worldToLocal(portraitAnchor);
    }
    if (next==='bike') fullHeight += .22; // The rider rises from a planted foot onto the saddle.
    focus.set(0,fullHeight*.50,0);
    // Stand on the driver's side of the car when switching to the cockpit.
    yaw=next==='car' ? -1.01 : next==='bike' ? .99 : .63;
    pitch=next==='car' ? .33 : .10;
    for (const button of controls.querySelectorAll('[data-hero-mode]')) {
      button.setAttribute('aria-pressed',String(button.dataset.heroMode===next));
    }
  }
  function advanceClip(dt) {
    clipTime=(clipTime+dt)%5.8;
    if (mode==='car') {
      car.update(dt,{left:clipTime>.8 && clipTime<1.8,right:clipTime>2.5 && clipTime<3.5});
      return;
    }
    // Show a push-off, a few strides at island speed, and the full stop.
    const pace=mode==='walk' ? walkingSpeed : 3.1;
    const accel=mode==='walk' ? walkingAcceleration : 3.8;
    const braking=mode==='walk' ? walkingDeceleration : 2.2;
    const speed=Math.max(0,Math.min(pace,(clipTime-.22)*accel,(4.10-clipTime)*braking));
    models.animate(mode,dt,speed,0,0,{dx:speed*dt,dz:0,yaw:0,pedaling:clipTime<2.7});
  }
  function render(time) {
    if (!renderer) return;
    const width=stage.clientWidth, height=stage.clientHeight;
    if (!width || !height) return;
    renderer.getSize(renderSize);
    // This compact portrait can afford its own sampling density even when a
    // large island view had to reduce its resolution on the same device.
    const ratio=limitRatio(width,height,Math.max(2,window.devicePixelRatio || 1));
    const resized=width!==renderSize.x || height!==renderSize.y || ratio!==renderer.getPixelRatio();
    if (!playing && !dirty && !resized) return;
    const dt=clock.sample(time);
    if (dt===null) return;
    if (resized) renderer.setDrawingBufferSize(width,height,ratio);
    dirty=false;
    if (playing && dt>0) advanceClip(dt);
    const aspect=width/height;
    const length=mode==='walk' ? .77 : mode==='bike' ? 2.69 : 3.15;
    const breadth=mode==='walk' ? .83 : mode==='bike' ? .79 : 1.52;
    const side=Math.abs(Math.sin(yaw)), front=Math.abs(Math.cos(yaw));
    const projectedHeight=fullHeight*Math.cos(pitch)+(front*length+side*breadth)*Math.sin(pitch);
    let span=Math.max(projectedHeight*1.13,(side*length+front*breadth)*1.10/aspect);
    let target=focus;
    if (detail && head) {
      head.localToWorld(headCenter.copy(portraitAnchor));
      span=Math.max(headSize.y*2.25,headSize.z*2.1/aspect);
      target=headCenter;
    }
    camera.left=-span*aspect/2; camera.right=-camera.left;
    camera.top=span/2; camera.bottom=-camera.top; camera.updateProjectionMatrix();
    camera.position.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))
      .multiplyScalar(6).add(target);
    camera.lookAt(target);
    renderCampusFrame(renderer,scene,camera,detail ? .045 : .12);
  }
  function staticView() {
    still.src=detail?still.dataset.portraitSrc:still.dataset.src; still.hidden=false;
    controls.hidden=true; stage.removeAttribute('tabindex');
  }
  function release() {
    if (renderer && owner) {
      owner.append(renderer.domElement);
      renderer.setDrawingBufferSize(originalSize.x,originalSize.y,originalRatio);
    }
    renderer=null; owner=null; pointer=null; clock.reset();
  }
  function open(portrait=false) {
    dirty=true; detail=portrait; details.setAttribute('aria-pressed',String(detail));
    if (dialog.open) {
      if (!renderer) staticView();
      return;
    }
    onOpen();
    dialog.showModal();
    renderer=getRenderer();
    if (!renderer) { staticView(); return; }
    owner=renderer.domElement.parentNode;
    renderer.getSize(originalSize);
    originalRatio=renderer.getPixelRatio();
    try {
      limitRatio=createPixelRatioLimit(renderer);
      if (!scene) studio();
      setPlaying(!reduced.matches);
      select('walk');
      controls.hidden=false; still.hidden=true; stage.tabIndex=0;
      stage.append(renderer.domElement);
      render(performance.now());
    } catch (error) {
      console.error('Could not open the protagonist view',error);
      release(); staticView();
    }
  }
  for (const button of controls.querySelectorAll('[data-hero-mode]')) {
    button.onclick=()=>select(button.dataset.heroMode);
  }
  for (const button of controls.querySelectorAll('[data-hero-turn]')) {
    button.onclick=()=>{ yaw+=Number(button.dataset.heroTurn)*Math.PI/6; dirty=true; };
  }
  details.onclick=()=>{ detail=!detail; dirty=true; details.setAttribute('aria-pressed',String(detail)); };
  playback.onclick=()=>setPlaying(!playing);
  reduced.addEventListener('change',()=>{ if (dialog.open) setPlaying(!reduced.matches); });
  stage.addEventListener('pointerdown',e=>{
    if (!renderer || e.button!==0 || pointer!==null) return;
    pointer=e.pointerId; lastX=e.clientX; lastY=e.clientY;
    stage.setPointerCapture(pointer);
  });
  stage.addEventListener('pointermove',e=>{
    if (pointer!==e.pointerId) return;
    yaw-=(e.clientX-lastX)*.012;
    pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.007,-.03,.83);
    lastX=e.clientX; lastY=e.clientY; dirty=true;
  });
  stage.addEventListener('lostpointercapture',()=>{pointer=null;});
  stage.addEventListener('keydown',e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    e.preventDefault(); e.stopPropagation(); yaw+=(e.key==='ArrowLeft'?-1:1)*Math.PI/12; dirty=true;
  });
  dialog.querySelector('[data-hero-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if (dialog.open) return;
    release();
    if (['#protagonist','#protagonist-portrait'].includes(location.hash)) history.replaceState(history.state,'',location.pathname+location.search);
  });
  return {open, close:()=>dialog.close(), isOpen:()=>dialog.open, render,
    contextLost() { if (renderer) {release(); staticView();} }};
}
