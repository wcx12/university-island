import * as THREE from 'three';
import { renderCampusFrame } from './contact-light.js';
import { campusReflection } from './campus-reflection.js';
import { createCar } from '../car.js';
import { createFrameClock } from '../frame-clock.js';
import { portraitLean } from './hero-torso.js';
import { lookAtPortraitLens } from './hero-head.js';
import { createHeroCockpit } from './hero-cockpit.js';
import { createTravelModels } from './travel-models.js';
import { walkingSpeed, runningSpeed, walkingAcceleration } from './walking-pace.js';
import { heroShot, heroHash } from './hero-links.js';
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
  const sheet=dialog.querySelector('[data-hero-sheet]');
  const art=dialog.querySelector('[data-hero-art]');
  const clips=controls.querySelector('.hero-clips');
  let clip='walk', replayAt=0;
  const originalSize = new THREE.Vector2(), renderSize = new THREE.Vector2();
  const up=new THREE.Vector3(0,1,0), portraitLens=new THREE.Vector3(), restRotation=new THREE.Quaternion();
  const focus = new THREE.Vector3(), bounds = new THREE.Box3();
  const headCenter = new THREE.Vector3(), headSize = new THREE.Vector3(), portraitAnchor = new THREE.Vector3();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,45);
  let renderer, owner, scene, models, car, figure, head, neck;
  let originalRatio, limitRatio;
  let mode = 'walk', detail = false, yaw = .63, pitch = .10, fullHeight = 2.4;
  const pointers=new Map();
  let zoom=1;
  const entry=controls.querySelector('.hero-walk-link');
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
    // A seamless daylight backdrop. Only the moving shadow is projected on
    // the floor, so the horizon doesn't cross the face as the user tilts.
    const backdrop=document.createElement('canvas');
    backdrop.width=backdrop.height=768;
    const brush=backdrop.getContext('2d');
    const light=brush.createRadialGradient(468,305,36,452,352,631);
    light.addColorStop(0,'#fff5e8');
    light.addColorStop(.50,'#faeddf');
    light.addColorStop(.86,'#f3e2d2');
    light.addColorStop(1,'#ecdbce');
    brush.fillStyle=light; brush.fillRect(0,0,768,768);
    scene.background=new THREE.CanvasTexture(backdrop);
    scene.background.colorSpace=THREE.SRGBColorSpace;
    scene.add(new THREE.HemisphereLight(0xfff3e8,0xdab8a9,1.02));
    const key = new THREE.DirectionalLight(0xfff0df,1.92);
    key.position.set(3.3,3.3,-4.4); key.castShadow = true;
    Object.assign(key.shadow.camera,{left:-2.8,right:2.8,top:3,bottom:-2.8,near:.1,far:13});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1024,1024); key.shadow.normalBias = .002;
    const rim = new THREE.DirectionalLight(0xfff2e6,1.88);
    rim.position.set(-2.2,3.5,3.2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140,140),
      new THREE.ShadowMaterial({color:0x3f5146,opacity:.32}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.001; floor.receiveShadow=true;
    // Contact at the feet grounds the figure even when the island
    // renderer disables shadow maps on smaller devices.
    const shade=document.createElement('canvas');
    shade.width=shade.height=128;
    const ctx=shade.getContext('2d');
    const fade=ctx.createRadialGradient(64,64,0,64,64,63);
    fade.addColorStop(0,'rgba(59,42,42,.27)');
    fade.addColorStop(1,'rgba(59,42,42,0)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
    const base=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shade),transparent:true,depthWrite:false}));
    base.rotation.x=-Math.PI/2;
    base.name='Contact shadow';
    scene.add(floor,key,rim,base);
    models = createTravelModels();
    scene.add(models.walk,models.bike);
  }
  function resetCamera() {
    yaw=mode==='car' ? -1.01 : mode==='bike' ? .99 : detail && mode==='walk' ? -.44 : -.39;
    pitch=mode==='car' ? .32 : detail ? -.085 : .085;
    zoom=1; dirty=true;
  }
  function setShot(close) {
    detail=close; zoom=1; dirty=true;
    details.textContent=close ? details.dataset.wide : details.dataset.close;
  }
  function select(next) {
    mode=next;
    clipTime=0; replayAt=0; dirty=true;
    const size=mode==='car'?[3.85,2.28]:mode==='bike'?[3.42,1.18]:[1.72,1.18];
    scene.getObjectByName('Contact shadow').scale.set(...size,1);
    clips.hidden=next!=='walk';
    clip=detail?'idle':'walk';
    markClip();
    if (next === 'car' && !car) car=createCar(scene,[],()=>true,{parkX:0,parkZ:0},createHeroCockpit);
    models.walk.visible=next==='walk'; models.bike.visible=next==='bike';
    if (car) car.root.visible=next==='car';
    if (next==='car') { car.stop(); car.update(0); }
    else models.reset(next);
    figure=next==='car' ? car.root : models[next];
    head=figure.getObjectByName('Hero head') ?? figure.getObjectByName('hero-head');
    neck=figure.getObjectByName('Hero neck');
    figure.updateWorldMatrix(true,true);
    // Frame the visible figure from the road to its crown. The bind-pose
    // bounds of skinned trousers extend beyond the feet in a seated pose.
    fullHeight = 2.4;
    if (head) {
      bounds.setFromObject(head).getSize(headSize);
      fullHeight=bounds.max.y;
      bounds.getCenter(portraitAnchor);
      portraitAnchor.y-=headSize.y*.285;
      head.worldToLocal(portraitAnchor);
    }
    if (next==='bike') fullHeight += .22; // The rider rises from a planted foot onto the saddle.
    focus.set(0,fullHeight*.50,0);
    // Stand on the driver's side of the car when switching to the cockpit.
    resetCamera();
    entry.href=mode==='walk'?'#follow-campus':'#follow-campus-'+mode;
    for (const button of controls.querySelectorAll('[data-hero-mode]')) {
      button.setAttribute('aria-pressed',String(button.dataset.heroMode===next));
    }
  }
  function markClip() {
    for(const button of clips.querySelectorAll('[data-clip]')) {
      button.setAttribute('aria-pressed',String(button.dataset.clip===clip));
    }
  }
  function showArt(active) {
    art.setAttribute('aria-pressed',String(active));
    art.textContent=active?art.dataset.model:art.dataset.art;
    if(active && !sheet.hasAttribute('src')) sheet.src=sheet.dataset.src;
    sheet.hidden=!active;
    stage.hidden=active;
    controls.hidden=active || !renderer;
    dirty=true;
    clock.reset();
  }
  art.onclick=()=>showArt(sheet.hidden);
  clips.addEventListener('click',event=>{
    const next=event.target.closest('button[data-clip]')?.dataset.clip;
    if (!next || !models) return;
    clip=next; markClip(); clipTime=replayAt=0;
    if (detail && next!=='idle') {
      setShot(false); resetCamera();
      history.replaceState(history.state,'',heroHash(mode,false));
    }
    models.reset('walk');
    setPlaying(true);
  });
  function advanceClip(dt) {
    clipTime+=dt;
    if (mode==='car') {
      clipTime%=5.8;
      car.update(dt,{left:clipTime>.8 && clipTime<1.8,right:clipTime>2.5 && clipTime<3.5});
      return;
    }
    // Accelerate only once. Looping the brake animation broke the stride.
    if (mode==='walk' && !['walk','run','idle'].includes(clip) && clipTime>=replayAt) {
      if (!models.activeGesture) {
        models.gesture(clip);
        replayAt=clipTime+({wave:2.6,watch:3.15,stretch:3.8})[clip];
      }
    }
    const pace=mode==='bike'?3.1:clip==='run'?runningSpeed:clip==='walk'?walkingSpeed:0;
    const accel=mode==='walk' ? walkingAcceleration*(clip==='run'?1.65:1) : 3.8;
    const speed=Math.min(pace,clipTime*accel);
    models.animate(mode,dt,speed,0,0,{dx:speed*dt,dz:0,yaw:0,pedaling:true,studio:true});
  }
  function render(time) {
    if (!renderer) return;
    const width=stage.clientWidth, height=stage.clientHeight;
    if (!width || !height || !sheet.hidden) return;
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
    const length=mode==='walk' ? (clip==='run'?1.85:1.16) : mode==='bike' ? 2.69 : 3.15;
    const breadth=mode==='walk' ? (clip==='wave'||clip==='stretch'?1.84:1.06) : mode==='bike' ? .79 : 1.52;
    const side=Math.abs(Math.sin(yaw)), front=Math.abs(Math.cos(yaw));
    const projectedHeight=fullHeight*Math.cos(pitch)+(front*length+side*breadth)*Math.abs(Math.sin(pitch));
    let span=Math.max(projectedHeight*1.13,(side*length+front*breadth)*1.10/aspect);
    let target=focus;
    if (mode==='walk' && (clip==='stretch' || clip==='wave')) {
      target=headCenter.copy(focus);
      const headroom=clip==='wave'?.135:.42;
      target.y+=headroom/2;
      span+=headroom;
    }
    const portrait=detail && head && neck && mode==='walk' && clip==='idle';
    if (portrait) {
      // The drawing has a raised chin and a tilted eye line. Pose at the
      // neck, not the camera, so the shoulders stay level when orbiting.
      restRotation.copy(head.quaternion);
      neck.morphTargetInfluences[0]=1;
      head.position.z+=portraitLean;
      head.rotation.x+=.273;
      head.rotation.z+=.107;
      head.rotateOnWorldAxis(up,.279);
    }
    if (detail && head) {
      headCenter.copy(portraitAnchor);
      if (portrait) headCenter.z+=.047;
      head.localToWorld(headCenter);
      span=portrait ? Math.max(headSize.y*1.79,headSize.z*1.52/aspect)
                    : Math.max(headSize.y*2.19,headSize.z*1.82/aspect);
      target=headCenter;
    }
    span/=zoom;
    camera.left=-span*aspect/2; camera.right=-camera.left;
    camera.top=span/2; camera.bottom=-camera.top; camera.updateProjectionMatrix();
    camera.position.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))
      .multiplyScalar(6).add(target);
    camera.lookAt(target);
    if(head && mode==='walk' && clip==='idle' && !models.activeGesture) {
      lookAtPortraitLens(head,head.worldToLocal(portraitLens.copy(camera.position)),clipTime);
    }
    try {
      renderCampusFrame(renderer,scene,camera,detail ? .045 : .12);
    } finally {
      if (portrait) {
        head.quaternion.copy(restRotation);
        head.position.z-=portraitLean;
        neck.morphTargetInfluences[0]=0;
      }
    }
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
    renderer=null; owner=null; pointers.clear(); clock.reset();
  }
  function open(portrait=false, travel='walk') {
    const changed=detail!==portrait;
    showArt(false);
    setShot(portrait);
    if (dialog.open) {
      if (!renderer) staticView();
      else if (mode!==travel || changed) select(travel);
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
      select(travel);
      controls.hidden=false; still.hidden=true; stage.tabIndex=0;
      stage.append(renderer.domElement);
      render(performance.now());
    } catch (error) {
      console.error('Could not open the protagonist view',error);
      release(); staticView();
    }
  }
  for (const button of controls.querySelectorAll('[data-hero-mode]')) {
    button.onclick=()=>{
      if (mode!==button.dataset.heroMode) setShot(false);
      select(button.dataset.heroMode);
      history.replaceState(history.state,'',heroHash(mode,detail));
    };
  }
  for (const button of controls.querySelectorAll('[data-hero-turn]')) {
    button.onclick=()=>{ yaw+=Number(button.dataset.heroTurn)*Math.PI/6; dirty=true; };
  }
  details.onclick=()=>{
    setShot(!detail);
    if (mode==='walk') {
      if (detail) select('walk');
      else resetCamera();
    }
    history.replaceState(history.state,'',heroHash(mode,detail));
  };
  controls.querySelector('[data-hero-reset]').onclick=resetCamera;
  playback.onclick=()=>setPlaying(!playing);
  reduced.addEventListener('change',()=>{ if (dialog.open) setPlaying(!reduced.matches); });
  function magnify(factor) {
    zoom=THREE.MathUtils.clamp(zoom*factor,.70,detail?1.45:1.95);
    dirty=true;
  }
  function orbit(dx,dy) {
    yaw+=dx;
    pitch=THREE.MathUtils.clamp(pitch+dy,-.18,.83);
    dirty=true;
  }
  stage.addEventListener('wheel',e=>{
    if (!renderer || e.ctrlKey) return;
    e.preventDefault(); magnify(Math.exp(-Math.sign(e.deltaY)*.105));
  },{passive:false});
  stage.addEventListener('pointerdown',e=>{
    if (!renderer || e.button!==0 || pointers.size>=2) return;
    pointers.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size===2) {
      const [a,b]=pointers.values(),before=a.distanceTo(b);
      p.set(e.clientX,e.clientY);
      if (before>10) magnify(a.distanceTo(b)/before);
    } else {
      orbit((p.x-e.clientX)*.012,(e.clientY-p.y)*.007);
      p.set(e.clientX,e.clientY);
    }
  });
  stage.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  stage.addEventListener('keydown',e=>{
    switch(e.key) {
      case 'ArrowLeft': orbit(-Math.PI/12,0); break;
      case 'ArrowRight': orbit(Math.PI/12,0); break;
      case 'ArrowUp': orbit(0,.08); break;
      case 'ArrowDown': orbit(0,-.08); break;
      case '+': case '=': magnify(1.1); break;
      case '-': magnify(1/1.1); break;
      case 'Home': resetCamera(); break;
      default:return;
    }
    e.preventDefault(); e.stopPropagation();
  });
  dialog.querySelector('[data-hero-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if (dialog.open) return;
    release();
    if (heroShot(location.hash)) history.replaceState(history.state,'',location.pathname+location.search);
  });
  return {open, close:()=>dialog.close(), isOpen:()=>dialog.open, render,
    contextLost() { if (renderer) {release(); staticView();} }};
}
