import {MeshBasicMaterial, SRGBColorSpace, VideoTexture} from 'three';

export function createHillsideActivities({scene,lang}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const controls={
    'hillside-living':{key:'hearth',on:false,
      start:t('Light the fireplace','点燃壁炉'),stop:t('Put out the fire','熄灭壁炉')},
    'hillside-dining':{key:'pendants',on:true,
      start:t('Turn on the pendants','点亮餐桌吊灯'),stop:t('Dim the pendants','调暗餐桌吊灯')},
    'hillside-kitchen':{key:'kitchen',on:false,
      start:t('Heat the pot','打开炉灶烧水'),stop:t('Switch off the hob','关闭炉灶')},
    'hillside-firepit':{key:'firepit',on:false,
      start:t('Light the terrace fire','点燃露台火炉'),stop:t('Turn off the terrace fire','关闭露台火炉')},
  };
  for(const control of Object.values(controls)) {
    control.act=()=>{
      const next=!control.on;
      if(control.key==='firepit') {
        const terrace=scene.getObjectByName('Hillside · terrace');
        if(!terrace?.userData.setFire) return;
        terrace.userData.setFire(next);
      } else {
        const rooms=scene.getObjectByName('Hillside · social');
        if(!rooms?.userData.setSocialState) return;
        rooms.userData.setSocialState(control.key,next);
      }
      control.on=next;
    };
  }

  // The owner's original 4:28 Manim film is encoded with black side bars to
  // preserve its 16:9 mathematics diagrams on this wider projection screen.
  let video,screen,originalMaterial,projection,film,error=false;
  function loadFilm() {
    screen=scene.getObjectByName('Hillside cinema screen');
    if(!screen) return false;
    video=document.createElement('video');
    video.muted=true; video.playsInline=true; video.preload='none';
    video.src=document.body.dataset.base+'assets/harbor/hillside-clustering.mp4'+(document.body.dataset.assetRevision || '');
    video.onerror=()=>{error=true;};
    film=new VideoTexture(video);
    film.colorSpace=SRGBColorSpace;
    originalMaterial=screen.material;
    projection=new MeshBasicMaterial({map:film,toneMapped:false,side:originalMaterial.side});
    return true;
  }
  function play() {
    if(!video && !loadFilm()) return;
    if(!video.paused && !video.ended) {video.pause();return;}
    if(error) {error=false;video.load();}
    if(video.ended) video.currentTime=0;
    screen.material=projection;
    video.play().catch(()=>{error=true; if(screen) screen.material=originalMaterial;});
  }
  return {
    choices(stopId) {
      const item=controls[stopId];
      if(item) return [{id:'house-'+item.key,label:item.on?item.stop:item.start,act:item.act}];
      if(stopId!=='hillside-cinema') return [];
      const label=error?t('Retry the film','重新加载影片'):video && !video.paused?t('Pause the film','暂停放映'):
        video?.currentTime>0 && !video.ended?t('Resume the film','继续放映'):t('Play Chenxu’s clustering film · 4:28','放映晨旭的谱聚类动画 · 4分28秒');
      return [{id:'house-projector',label,act:play}];
    },
    update(_elapsed,_dt,level,player) {
      if(video && !video.paused && (level!=='lower' || !player?.active || player.paused)) video.pause();
    },
    dispose() {
      if(!video) return;
      video.onerror=null; video.pause(); video.removeAttribute('src'); video.load();
      screen.material=originalMaterial; projection.dispose(); film.dispose();
    },
  };
}
