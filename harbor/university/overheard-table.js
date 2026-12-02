import * as THREE from 'three';

export function overheardTable(scene,t) {
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=128;
  const ctx=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const sprite=new THREE.Sprite(mat);sprite.name='Overheard at the Nine Gates table';sprite.visible=false;
  sprite.scale.set(4,.80,1);scene.add(sprite);let last=-1;
  const lines=[
    ['sun123zxy',t('Try reflecting 2, 3, 4.','把二、三、四万倒过来想想。')],
    [t('Lang Erxia','狼二夏'),t('So the middle tile becomes seven?','那中间的三万就对应七万？')],
    ['sun123zxy',t('Yes. Both sets still make a run.','对，两边都是顺子。')],
  ];
  return {show(i,p){
    sprite.visible=i>=0;if(i<0)return;
    sprite.position.set(p.x,p.y+2.25,p.z);
    if(last===i)return;last=i;
    ctx.clearRect(0,0,640,128);ctx.fillStyle='#fbf0d4';ctx.beginPath();ctx.roundRect(8,5,624,102,18);ctx.fill();
    ctx.beginPath();ctx.moveTo(296,102);ctx.lineTo(318,124);ctx.lineTo(334,102);ctx.fill();
    ctx.fillStyle='#8b523b';ctx.font='600 24px "Microsoft YaHei", sans-serif';ctx.fillText(lines[i][0],26,40,586);
    ctx.fillStyle='#243f39';ctx.font='600 34px "Microsoft YaHei",sans-serif';ctx.fillText(lines[i][1],26,83,586);
    map.needsUpdate=true;
  },dispose(){sprite.removeFromParent();mat.dispose();map.dispose();}};
}