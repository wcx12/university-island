import * as THREE from 'three';

// One instanced meadow, one layer of light under the trees, one for street lamps.
// A separate seed keeps the placement of landmarks and obstacles unchanged.
export function addVerge({root,ground},sites,bulbs) {
  const scene=root.parent;
  let seed=732;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pose=new THREE.Object3D(),clock={value:0};
  const height=(x,z)=>ground?.heightAt(x,z)??0;
  const geometry=new THREE.BufferGeometry();
  const vertices=[],colors=[];
  const paint=(x,y,z,hex)=>{
    vertices.push(x,y,z);
    colors.push(...new THREE.Color(hex).toArray());
  };
  for(let j=0;j<15;j++){
    const x=rand()-.5,z=rand()-.5,h=.09+rand()*.16;
    paint(x-.023,0,z,0x687d44);paint(x+.023,0,z,0x829347);
    paint(x+rand()*.17-.07,h,z+.06,0xc7d779);
    if(j%4===0){
      for(let i=0;i<5;i++){
        const a=i*1.257,c=Math.cos(a)*.046,s=Math.sin(a)*.046;
        const tone=j%8?0xffca66:0xfff5df;
        paint(x,h-.025,z+.05,0xf8aa44);paint(x+c-s*.5,h,z+.06+s+c*.5,tone);
        paint(x+c+s*.5,h,z+.06+s-c*.5,tone);
      }
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wind=clock;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=position.y*.17*sin(wind*1.6+instanceMatrix[3].x+position.z);');
  };
  const grass=new THREE.InstancedMesh(geometry,mat,sites.length);
  grass.name='Wildflowers under the trees';grass.receiveShadow=true;
  sites.forEach(([x,z],i)=>{
    pose.rotation.y=rand()*6.28;
    const a=x+.53*Math.cos(pose.rotation.y),b=z+.53*Math.sin(pose.rotation.y);
    pose.position.set(a,height(a,b),b);pose.updateMatrix();grass.setMatrixAt(i,pose.matrix);
  });
  scene.add(grass);
  function wash(points,atNight){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    function dot(x,y,r,alpha){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,255,255,'+alpha+')');g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    if(atNight)dot(64,64,64,1);
    else for(let i=0;i<86;i++){
      const a=rand()*6.28,r=rand()*48;
      dot(64+Math.cos(a)*r,64+Math.sin(a)*r,5+rand()*10,.8);
    }
    const material=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,
      color:atNight?0xffb15e:0xffed99,opacity:atNight?0:.16,depthWrite:false,blending:THREE.AdditiveBlending});
    if(atNight)material.userData.lamplight=.45;
    const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(),material,points.length);
    pools.raycast=()=>{};
    points.forEach(([x,z,h],i)=>{
      const span=atNight?5:h*.79;
      pose.position.set(x,height(x,z)+.029,z);
      pose.rotation.set(-Math.PI/2,0,rand()*6.28);pose.scale.set(span,span,1);
      pose.updateMatrix();pools.setMatrixAt(i,pose.matrix);
    });
    scene.add(pools);
    return pools;
  }
  wash(sites,false).material.userData.sunflecks=true;
  wash(bulbs,true);
  const dust=new THREE.BufferGeometry(),p=[];
  for(const [x,z,h] of sites)for(let i=0;i<5;i++)p.push(x+rand()*2-1,h*.72*rand()+.4,z+rand()*2-1);
  dust.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  const motes=new THREE.Points(dust,new THREE.PointsMaterial({size:.026,color:0xffedbb,opacity:.46,transparent:true,depthWrite:false}));
  motes.raycast=()=>{};motes.visible=false;scene.add(motes);
  scene.userData.sunMotes=motes;
  return t=>{
    clock.value=t;

    motes.position.set(.31*Math.sin(t*.65),.16*Math.sin(t*.87),.17*Math.cos(t*.55));
  };
}
