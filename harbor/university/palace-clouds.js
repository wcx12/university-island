import {CanvasTexture, Group, Mesh, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry} from 'three';

// A few long silk-like curls frame the eaves. Clear gaps in the drawing let
// the roof ornaments and the hills behind them stay readable at eye level.
function cloudRibbon() {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=144;
  const c=canvas.getContext('2d');
  c.beginPath();
  c.moveTo(5,97);
  c.bezierCurveTo(59,102,98,64,155,68);
  c.bezierCurveTo(135,39,189,21,237,49);
  c.bezierCurveTo(252,25,309,21,344,44);
  c.bezierCurveTo(374,64,410,57,503,20);
  c.bezierCurveTo(451,61,402,83,349,74);
  c.bezierCurveTo(291,63,270,59,208,84);
  c.bezierCurveTo(148,108,113,104,85,99);
  c.bezierCurveTo(59,96,37,105,5,97);
  c.fillStyle='rgba(246,250,227,.72)'; c.fill();
  c.beginPath();
  c.moveTo(35,111);
  c.bezierCurveTo(103,79,143,121,218,82);
  c.bezierCurveTo(291,43,328,84,367,78);
  c.bezierCurveTo(299,100,282,71,226,96);
  c.bezierCurveTo(141,133,110,97,35,111);
  c.fillStyle='rgba(170,213,204,.58)'; c.fill();
  c.beginPath();
  c.moveTo(79,88);
  c.bezierCurveTo(125,67,157,91,196,75);
  c.bezierCurveTo(227,61,209,48,193,52);
  c.bezierCurveTo(174,58,193,71,203,61);
  c.moveTo(250,52);
  c.bezierCurveTo(276,32,308,35,338,51);
  c.bezierCurveTo(380,73,420,56,452,42);
  c.strokeStyle='rgba(255,221,154,.78)'; c.lineWidth=2; c.lineCap='round'; c.stroke();
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  return texture;
}

export function createPalaceClouds(scene,home) {
  const root=new Group();
  root.name='Clouds around the palace eaves';
  root.position.set(home.x,0,home.z);
  scene.add(root);
  const instrument=new Group();
  instrument.name='Gilded armillary above the rear roof';
  instrument.position.set(.55,8.74,-4.08);
  root.add(instrument);
  const gilded=new MeshStandardMaterial({color:'#ffd98d',roughness:.28,metalness:.30,
    emissive:'#db8b39',emissiveIntensity:.22});
  const porcelain=new MeshStandardMaterial({color:'#fff0c9',roughness:.42,
    emissive:'#ffdfa5',emissiveIntensity:.33});
  const hoop=new TorusGeometry(1.04,.043,8,64);
  const moon=new SphereGeometry(.33,24,16);
  const meridian=new Mesh(hoop,gilded);
  meridian.rotation.set(-.15,-.19,-.17);
  const orbit=new Mesh(hoop,gilded);
  orbit.rotation.set(1.06,-.30,-.25);
  orbit.scale.setScalar(1.15);
  const pearl=new Mesh(moon,porcelain);
  const star=new Mesh(moon,gilded);
  star.scale.setScalar(.32);
  star.position.set(-.79,.66,.16);
  instrument.add(meridian,orbit,pearl,star);
  const map=cloudRibbon();
  const silk=new SpriteMaterial({map,transparent:true,opacity:.82,depthWrite:false,toneMapped:false});
  const clusters=[[-5.62,4.55,-2.75,4.8], [4.96,5.02,-3.30,4.3], [1.95,7.97,-5.27,3.18]];
  const clouds=clusters.map(([x,y,z,width])=>{
    const sprite=new Sprite(silk);
    sprite.position.set(x,y,z); sprite.scale.set(width,width*.27,1);
    sprite.raycast=()=>{};
    root.add(sprite);
    return sprite;
  });
  return {
    update(elapsed,reduced,visible) {
      root.visible=visible;
      if (!visible) return;
      orbit.rotation.z=-.25+(reduced?0:Math.sin(elapsed*.11)*.12);
      for(let i=0;i<clouds.length;i++) {
        const [x,y]=clusters[i];
        const drift=reduced?0:Math.sin(elapsed*.13+i*1.8);
        clouds[i].position.x=x+drift*.46;
        clouds[i].position.y=y+(reduced?0:Math.sin(elapsed*.23+i)*.09);
      }
    },
    dispose() {
      root.removeFromParent();silk.dispose();map.dispose();
      hoop.dispose();moon.dispose();gilded.dispose();porcelain.dispose();
    },
  };
}
