import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const styles = {
  ivory: {paper:'#fff4dc', ink:'#29382f', seal:'#a44031'},
  picked: {paper:'#f6cc73', ink:'#352c21', seal:'#8d412b', mark:'◆'},
  win: {paper:'#bee7bf', ink:'#243f32', seal:'#245c46', mark:'✓'},
  missed: {paper:'#d5ead0', ink:'#294b3c', seal:'#286b53', mark:'○'},
  wrong: {paper:'#f3c5a5', ink:'#622e2a', seal:'#983c34', mark:'×'},
  drawn: {paper:'#ffe5a0', ink:'#433524', seal:'#93522c', mark:'◆'},
  spent: {paper:'#e9bca9', ink:'#693a33', seal:'#8a3d31', mark:'×'},
  aside: {paper:'#c2c2ad', ink:'#5b6659', seal:'#637065'},
};
const stylesInAtlas=Object.keys(styles);

// The rank and suit are printed together. One atlas keeps both rows of tiles
// legible while the entire set of printed faces costs a single draw call.
function tileAtlas(research=false) {
  const w=128,h=176;
  const columns=research?12:9;
  const canvas=document.createElement('canvas');
  canvas.width=columns*w; canvas.height=stylesInAtlas.length*h;
  const ctx=canvas.getContext('2d');
  stylesInAtlas.forEach((id,row)=>{
    const style=styles[id];
    for (let rank=1;rank<=columns;rank++) {
      ctx.save();
      ctx.translate((rank-1)*w,row*h);
      ctx.fillStyle=style.paper; ctx.fillRect(0,0,w,h);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle=style.ink;
      ctx.font='bold '+(rank>9?83:103)+'px "Trebuchet MS","Segoe UI",Arial,sans-serif';
      ctx.fillText(String(rank),w*.50,h*.34);
      ctx.fillStyle=style.seal;
      ctx.font='bold 46px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
      ctx.fillText(research?'点':'万',w*.50,h*.79);
      if (style.mark) {
        ctx.font='bold 25px "Segoe UI Symbol",sans-serif';
        ctx.fillText(style.mark,w*.86,h*.12);
      }
      ctx.restore();
    }
  });
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  return map;
}

export function createSunTableArt(scene,lang,plot) {
  const {x,z,top,width,depth}=plot;
  const group=new THREE.Group();
  group.name='Nine Gates · courtyard tile table';
  group.position.set(x,0,z); scene.add(group);

  const resources=[];
  const own=value=>(resources.push(value),value);
  const unit=own(new THREE.BoxGeometry(1,1,1));
  const softened=own(new RoundedBoxGeometry(1,1,1,2,.09));
  const wood=own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.87}));
  const dye=own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.75}));
  const tileBody=own(new THREE.MeshStandardMaterial({color:0xf5ebd2,roughness:.47}));
  const dummy=new THREE.Object3D();
  const color=new THREE.Color();
  function instances(geo,mat,count) {
    const mesh=own(new THREE.InstancedMesh(geo,mat,count));
    // Tile rows shift and split after a successful draw.
    mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true; group.add(mesh);
    return mesh;
  }
  function setPart(mesh,index,x,y,z,w,h,d,hex,tilt=0) {
    dummy.position.set(x,y,z); dummy.rotation.set(tilt,0,0);
    dummy.scale.set(w,h,d); dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
    if (hex) mesh.setColorAt(index,color.set(hex));
  }
  const planks=[];
  function plank(x,y,z,w,h,d,tint) { planks.push([x,y,z,w,h,d,tint]); }
  for (const dx of [-1,1]) for (const dz of [-1,1]) {
    const px=dx*(width/2-.27), pz=dz*(depth/2-.23);
    plank(px,top*.43,pz,.16,top*.86,.16,'#69513c');
    plank(px,.13,pz,.17,.12,.17,'#94734d');
  }
  plank(0,top-.21,0,width-.35,.24,depth-.26,'#79583a');
  plank(0,top-.102,0,width,.18,depth,'#a7784e');
  plank(0,top-.015,0,width-.17,.045,depth-.17,'#2a6257');
  for (const dz of [-1,1]) {
    plank(0,top+.02,dz*(depth/2-.062),width,.07,.115,'#9a6744');
    plank(0,top+.032,dz*(depth/2-.129),width-.22,.019,.012,'#d3b581');
  }
  for (const dx of [-1,1]) {
    plank(dx*(width/2-.060),top+.02,0,.12,.07,depth-.15,'#93623f');
    plank(dx*(width/2-.13),top+.032,0,.012,.019,depth-.23,'#d3b581');
  }
  // The long rack holds the dealt hand. Nine larger sample draws sit in the front tray.
  plank(0,top+.031,-.33,width-.35,.059,.53,'#345a4d');
  plank(0,top+.084,-.55,width-.41,.12,.075,'#816047');
  plank(0,top+.043,.51,4.04,.070,.48,'#3b7263');
  plank(0,top+.075,.77,4.10,.07,.065,'#ae8759');
  const frame=instances(unit,wood,planks.length);
  planks.forEach((p,i)=>setPart(frame,i,...p));
  const bars=instances(unit,dye,6);
  // The largest research rack can display a 17-tile win and 12 candidate draws.
  const slots=29;
  const bodies=instances(softened,tileBody,slots);
  const coin=own(tileAtlas());
  let studyAtlas, columns=9;
  const positions=new Float32Array(slots*12);
  const uvs=new Float32Array(slots*8);
  const geo=own(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv',new THREE.BufferAttribute(uvs,2).setUsage(THREE.DynamicDrawUsage));
  const indices=[];
  for(let i=0;i<slots;i++) {
    const a=i*4; indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  geo.setIndex(indices);
  const faces=new THREE.Mesh(geo,own(new THREE.MeshBasicMaterial({map:coin,toneMapped:false})));
  faces.frustumCulled=false; group.add(faces);
  const p=new THREE.Vector3();
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const tilt=-.59;
  function tile(i,rank,style,px,pz,w,h,d,raised=0) {
    const cy=top+.076+(Math.cos(tilt)*h-Math.sin(tilt)*d)*.5+raised;
    setPart(bodies,i,px,cy,pz,w,h,d,null,tilt);
    const row=stylesInAtlas.indexOf(style);
    for(let j=0;j<4;j++) {
      const [cx,cy]=corners[j];
      // Place the decal inside the tile's beveled edges.
      p.set(cx*.416,cy*.419,.501).applyMatrix4(dummy.matrix);
      positions.set([p.x,p.y,p.z],i*12+j*3);
      uvs.set([(rank-.5+cx*.485)/columns,1-(row+.5-cy*.488)/stylesInAtlas.length],i*8+j*2);
    }
  }
  // The selectable samples stay in fixed slots; their pick shapes are deliberately
  // a little wider than the bevels, so tapping the edge of a piece still works.
  const hitMaterial=own(new THREE.MeshBasicMaterial({visible:false}));
  const choices=Array.from({length:12},(_,i)=>{
    const mesh=new THREE.Mesh(unit,hitMaterial);
    mesh.name='Draw '+String(i+1);
    mesh.position.set(0,top+.34,.46);
    mesh.rotation.x=tilt;
    group.add(mesh);
    return mesh;
  });

  function update({hand,selected=[],phase,draw=null,solution=null,waits=[],research=false,rankCount=9,
    sampleDraw=draw,unavailable=false,aside=false}) {
    if (research && !studyAtlas) studyAtlas=own(tileAtlas(true));
    faces.material.map=research?studyAtlas:coin;
    columns=research?12:9;
    const solved=draw!=null && Boolean(solution);
    const checked=phase==='checked'||phase==='explore';
    const sets=solved ? [[solution.pair,solution.pair],...solution.melds] :
      draw!=null ? [hand,[draw]] : [hand];
    const gap=.105;
    const total=sets.reduce((sum,set)=>sum+set.length,0);
    const step=Math.min(.288,(4.44-gap*(sets.length-1))/total);
    let cursor=-((total-1)*step+(sets.length-1)*gap)/2;
    let index=0, marked=false;
    sets.forEach((set,j)=>{
      const start=cursor;
      for(const rank of set) {
        const added=rank===draw && !marked && (solved || j===1);
        tile(index++,rank,added ? (solved?'drawn':'wrong') : 'ivory',cursor,-.345,step*.94,.429,.150,added ? .053 : 0);
        if(added) marked=true;
        cursor+=step;
      }
      const bar=solved ? (j===0?'#d5a451':j%2?'#81a58a':'#63917c') :
        j===1?'#b8664d':'#b58b62';
      setPart(bars,j,(start+cursor-step)*.5,top+.066,-.073,set.length*step-.024,.055,.083,bar);
      cursor+=gap;
    });
    bars.count=sets.length;
    bars.instanceMatrix.needsUpdate=true; bars.instanceColor.needsUpdate=true;
    if (aside) for(let rank=1;rank<=3;rank++) tile(index++,rank,'aside',1.53+rank*.19,-.79,.17,.25,.102,.018);
    const spacing=Math.min(.438,4.07/rankCount);
    choices.forEach((mesh,i)=>{
      mesh.visible=i<rankCount;
      mesh.position.x=(i-(rankCount-1)/2)*spacing;
      mesh.scale.set(spacing-.007,.57,.245);
    });
    for(let rank=1;rank<=rankCount;rank++) {
      const picked=selected.includes(rank), wins=waits.includes(rank);
      let style=picked?'picked':'ivory';
      if(checked) style=wins?(picked?'win':'missed'):(picked?'wrong':'ivory');
      if (research && rank===sampleDraw) style=unavailable?'spent':solved?'win':'wrong';
      tile(index++,rank,style,(rank-(rankCount+1)/2)*spacing,.46,spacing*.86,.49,.172,
        sampleDraw===rank ? .094 : picked ? .037 : 0);
    }
    bodies.count=index; bodies.instanceMatrix.needsUpdate=true;
    geo.setDrawRange(0,index*6);
    geo.attributes.position.needsUpdate=true; geo.attributes.uv.needsUpdate=true;
  }

  function dispose() {
    group.removeFromParent();
    resources.forEach(resource=>resource.dispose());
  }
  return {group,choices,update,dispose};
}
