import * as THREE from 'three';

// A single window atlas for the new buildings. The opening, sill, rails and
// sunbreaks are actual relief. Blinds and reflected sky sit behind the mullions.
export function campusGlazing() {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const ctx=sheet.getContext('2d');
  for(let i=0;i<8;i++) {
    ctx.save();
    ctx.translate(i%4*256,Math.floor(i/4)*256);
    ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
    const warm=i===1 || i===6;
    const gradient=ctx.createLinearGradient(0,0,50,256);
    const tones=warm?['#797a70','#e3c18a','#937e61']:['#364e54','#91aeb0','#3c5b60'];
    for (const [j,tone] of tones.entries()) gradient.addColorStop(j*.5,tone);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
    // Projected ceiling strips, the backs of desks and shelves.
    ctx.fillStyle=warm?'#ffedaf':'#c7d5c9';
    ctx.fillRect(42,52,102,6);ctx.fillRect(160,52,66,6);
    ctx.fillStyle=warm?'#836049':'#304a50';
    ctx.fillRect(0,199,256,9);
    for(let j=0;j<13;j++){
      const h=12+(j*37+i*17)%42;
      ctx.fillStyle=['#426069','#637e7e','#a88e69','#969c86'][j%4];
      ctx.fillRect(128+j*8,199-h,7,h);
    }
    ctx.fillStyle='rgba(24,41,44,.30)';
    ctx.fillRect(0,0,256,24);ctx.fillRect(0,0,15,256);
    for(let j=0;j<[4,0,12,1,0,6,3,0][i];j++){
      ctx.fillStyle='#76918e';ctx.fillRect(0,7+j*12,256,12);
      ctx.fillStyle='#acbbb0';ctx.fillRect(0,8+j*12,256,4);
    }
    if(i===1||i===4||i===6) {
      for(let j=0;j<(i===4?19:6);j++) {
        ctx.fillStyle=j%2?'#bbac93':'#d4c7ad';ctx.fillRect(2+10*j,8,11,245);
      }
    }
    if(i===1||i===3||i===6){
      ctx.fillStyle='#f6e5be';ctx.fillRect(149,108,63,85);
      ctx.fillStyle=i===3?'#326359':i===6?'#3b4971':'#a44b3c';
      ctx.fillRect(155,114,51,43);
      ctx.fillStyle='#ffc365';
      // One small print per room: a ginkgo fan, a campus tree, an orbit.
      if(i===1){
        ctx.beginPath();ctx.moveTo(181,149);ctx.arc(181,146,23,-2.58,-.56);ctx.fill();
        ctx.fillRect(180,145,2,9);
      }else if(i===3){
        ctx.fillRect(179,133,4,20);
        for(const [x,y] of [[172,134],[190,134],[181,126]]){
          ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();
        }
      }else{
        ctx.beginPath();ctx.arc(181,134,9,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(181,134,21,6,-.52,0,Math.PI*2);
        ctx.strokeStyle='#f3d6b5';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.fillStyle='#795643';for(let line=0;line<3;line++)ctx.fillRect(156,164+line*7,42-line*6,3);
    }
    ctx.fillStyle='rgba(189,228,229,.13)';
    ctx.beginPath();ctx.moveTo(144,0);ctx.lineTo(224,0);ctx.lineTo(55,256);ctx.lineTo(-25,256);ctx.fill();
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const glass=new THREE.MeshStandardMaterial({map,color:'#d6e1db',metalness:.14,roughness:.25,emissive:'#17221d'});
  const lit=glass.clone();
  lit.emissiveMap=map;lit.emissive.setHex(0xffce8b);lit.emissiveIntensity=0;lit.userData.lamplight=1.1;
  const panels=Array.from({length:8},(_,i)=>{
    const geometry=new THREE.PlaneGeometry();
    const uv=geometry.attributes.uv;
    for(let v=0;v<uv.count;v++) uv.setXY(v,(i%4+.02+.96*uv.getX(v))/4,(1-Math.floor(i/4)+.02+.96*uv.getY(v))/2);
    return geometry;
  });
  return (g,x,y,z,w,h,variant=0)=>{
    const pane=new THREE.Mesh(panels[variant%8],[1,4,6].includes(variant%8)?lit:glass);
    pane.position.set(x,y,z);pane.scale.set(w,h,1);
    pane.receiveShadow=true;g.add(pane);
  };
}
