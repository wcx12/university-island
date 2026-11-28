import * as THREE from 'three';
import { hasLakePhoto, recordLakePhoto, saveLakeStrip } from './lake-observation.js';

// Stand on the jogging path. Each camera looks out from its own section of the bank.
// The duck and fish frames cover the full swimming loops, including the ducklings.
const lookouts = [
  {subject:'ducks', name:['Duck family','鸭群'], x:19.2,z:-78.5,
    eye:[19.2,6.2,-76.8], aim:[29.8,.48,-79.6], width:12.8},
  {subject:'fish', name:['Koi','游鱼'], x:35.3,z:-65.5,
    eye:[35.5,5.8,-63.4], aim:[35.3,.20,-68.5], width:9.2},
  {subject:'alpaca', name:['Alpaca','羊驼'], x:43.5,z:-62.3,
    eye:[41.5,3.7,-59.9], aim:[45.7,1.23,-64.7], width:8},
];

// A dedicated camera and render target capture the actual animals where they are
// when the shutter is pressed. No pixel read-back or second render occurs when idle.
function takeFrame({renderer, scene, traveler}, lookout) {
  const width = 544, height = 344, half = lookout.width / 2, halfH = half * height / width;
  const camera = new THREE.OrthographicCamera(-half,half,halfH,-halfH,.03,100);
  camera.position.set(...lookout.eye);
  camera.lookAt(...lookout.aim);
  const target = new THREE.WebGLRenderTarget(width,height, {colorSpace:THREE.SRGBColorSpace});
  const previous = renderer.getRenderTarget();
  const pose = traveler?.root;
  const visible = pose?.visible, shadows = renderer.shadowMap.autoUpdate;
  const pixels = new Uint8Array(4 * width * height);
  try {
    if (pose) pose.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
  } finally {
    renderer.setRenderTarget(previous);
    renderer.shadowMap.autoUpdate = shadows;
    if (pose) pose.visible = visible;
    target.dispose();
  }
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  const picture = ctx.createImageData(width,height);
  for (let y = 0; y < height; y++) {
    const start = (height-1-y) * 4 * width;
    picture.data.set(pixels.subarray(start, start + 4*width), y * 4 * width);
  }
  ctx.putImageData(picture,0,0);
  return canvas.toDataURL('image/jpeg',.86);
}

export function createLakeWalk(options) {
  const {stage,lang,activities} = options;
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const print = document.createElement('figure');
  print.className = 'lake-instant-print';
  print.hidden = true;
  const image = document.createElement('img');
  image.alt = '';
  const caption = document.createElement('figcaption');
  caption.setAttribute('role','status');
  print.append(image, caption);
  stage.append(print);
  let hideAfter;
  function showPrint(src, text) {
    clearTimeout(hideAfter);
    if (src) image.src = src;
    image.hidden = !src;
    caption.textContent = text;
    print.hidden = false;
    hideAfter = setTimeout(() => { print.hidden = true; }, 3800);
  }
  function shoot(lookout) {
    const name = t(...lookout.name);
    try {
      const jpg = takeFrame(options, lookout);
      recordLakePhoto(lookout.subject, jpg);
      const count = lookouts.filter(item => hasLakePhoto(item.subject)).length;
      const msg = name + ' · ' + count + ' / 3';
      showPrint(jpg, msg);
      return msg;
    } catch {
      const msg = t('Could not take the photograph. Try again.', '这张没拍成，可以再拍一次。');
      showPrint(null, msg);
      return msg;
    }
  }
  const save = {id:'lake-save-strip', label:t('Save the three photos','保存三联照'), act() {
    saveLakeStrip(lang).catch(() => showPrint(null, t('Could not save the photo strip.','三联照保存失败，请再试一次。')));
  }};
  const places = lookouts.map(lookout => {
    const name = t(...lookout.name);
    const {x,z,subject,aim} = lookout;
    return {id:'lake-'+subject, site:'north-lake', mode:'walk', x,z, radius:2, pinX:x,pinY:.90,pinZ:z,
      title:t(name+' lookout', name+'观察点'),
      hint:t('Stand on the bank and press the shutter.','站在岸边，按下快门。'),
      view:{x:(x+aim[0])/2, y:.50, z:(z+aim[2])/2, width:Math.max(14,lookout.width+4), height:11.6},
      label:t('Photograph '+name.toLowerCase(),'拍'+name), act:() => shoot(lookout)};
  });
  let currentPlaces = places;
  // Map activities poll every frame. Read persisted state only on a real change.
  const refresh = () => {
    const remaining = lookouts.filter(lookout => !hasLakePhoto(lookout.subject));
    currentPlaces = places.map((place,i) => {
      const choices = remaining.length ? [] : [save];
      if (activities?.walkTo) {
        for (const next of lookouts) {
          if (next === lookouts[i]) continue;
          const name = t(...next.name);
          choices.push({id:'walk-lake-'+next.subject, label:t('Walk to '+name.toLowerCase(),'沿岸去看'+name), act() {
            return activities.walkTo([next.x,next.z])
              ? t('Walking along the shore to the '+name.toLowerCase()+'.','沿岸走向'+name+'观察点。')
              : t('Try the footpath along the shore.','从岸边小路靠近观察点。');
          }});
        }
      }
      return {...place,choices};
    });
  };
  refresh();
  window.addEventListener('lakephotochange',refresh);
  window.addEventListener('storage', refresh);
  return {
    interactions:() => currentPlaces,
    update() {},
    dispose() {
      clearTimeout(hideAfter); print.remove();
      window.removeEventListener('lakephotochange',refresh);
      window.removeEventListener('storage',refresh);
    },
  };
}
