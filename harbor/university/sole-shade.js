import {BufferGeometry,DataTexture,DynamicDrawUsage,Float32BufferAttribute,LinearFilter,
  MathUtils,Mesh,MeshBasicMaterial,RGBAFormat,Vector3} from 'three';

// The sun and moon already cast directional shadows. This small penumbra
// estimates how much of the open sky a shoe blocks at the heel and ball.
// Its strength follows the actual lift of each end of the animated shoe.
const falloff=()=>{
  const size=40,pixels=new Uint8Array(4*size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(2*x+1)/size-1,v=(2*y+1)/size-1;
    const shade=Math.max(0,1-u*u-v*v)**2;
    pixels.set([255,255,255,Math.round(255*shade)],4*(y*size+x));
  }
  const map=new DataTexture(pixels,size,size,RGBAFormat);
  map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
  return map;
};

export function createSoleShade(scene,heightAt,passers=[]){
  const span=2*(2+passers.length*2),uv=[],indices=[];
  const geometry=new BufferGeometry();
  const position=new Float32BufferAttribute(new Float32Array(span*12),3).setUsage(DynamicDrawUsage);
  const tint=new Float32BufferAttribute(new Float32Array(span*16),4).setUsage(DynamicDrawUsage);
  for(let j=0;j<span;j++){
    const i=j*4;
    indices.push(i,i+1,i+2,i,i+2,i+3);uv.push(0,0,0,1,1,1,1,0);
  }
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',tint);
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const shade=new Mesh(geometry,new MeshBasicMaterial({
    map:falloff(),transparent:true,vertexColors:true,depthWrite:false,color:0x1d2d35,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  shade.name='Campus · weight underfoot';
  shade.frustumCulled=false;shade.visible=false;shade.raycast=()=>{};
  scene.add(shade);

  const toe=new Vector3(),heel=new Vector3();
  let used=0,walking,feet;
  const slope=(a,b)=>Math.abs(a-b)<.063?(a-b)*.5:0;
  function contact(point,dx,dz,amplitude,length,width){
    const {x,y,z}=point,ground=heightAt(x,z),air=y-ground;
    if(air<-.065||air>.205)return;
    const fade=1-MathUtils.smoothstep(air,.002,.205);
    const strength=amplitude*fade*fade;
    if(strength<.012)return;
    // Match a ramp locally. Across the edge of a high step, leave the
    // upper patch on its own tread and taper it before the drop.
    const along=slope(heightAt(x+dx*length,z+dz*length),heightAt(x-dx*length,z-dz*length));
    const across=slope(heightAt(x-dz*width,z+dx*width),heightAt(x+dz*width,z-dx*width));
    // Thin cycle paint lies above the physical street. Use the same
    // clearance as the road stencil, with no added collision surface.
    const layer=ground+(ground>=.035&&ground<.07?.017:.004);
    for(let j=0;j<4;j++){
      const axis=j<2?-1:1,side=j===0||j===3?-1:1;
      const px=x+axis*length*dx-side*width*dz,pz=z+axis*length*dz+side*width*dx;
      const py=layer+along*axis+across*side;
      const overhang=py-heightAt(px,pz)>.06;
      position.setXYZ(used,overhang?(px+x)*.5:px,py,overhang?(pz+z)*.5:pz);
      tint.setXYZW(used++,1,1,1,strength);
    }
  }
  function foot(shoe,hero,amount){
    shoe.updateWorldMatrix(true,false);
    heel.set(hero?-.057:-.036,hero?-.089:-.081,0).applyMatrix4(shoe.matrixWorld);
    toe.set(hero?.115:.112,hero?-.089:-.081,0).applyMatrix4(shoe.matrixWorld);
    const x=toe.x-heel.x,z=toe.z-heel.z,n=Math.hypot(x,z);
    if(n<.02)return;
    const dx=x/n,dz=z/n;
    contact(heel,dx,dz,.38*amount,hero?.232:.203,hero?.174:.148);
    contact(toe,dx,dz,.37*amount,hero?.242:.206,hero?.181:.151);
  }
  function update(traveler,active){
    used=0;
    if(active&&traveler?.mode==='walk'&&!traveler.isSeated){
      if(!walking||walking.parent!==traveler.root){
        walking=traveler.root.getObjectByName('Student on foot');
        feet=walking?.getObjectsByProperty('name','海岛步行鞋');
      }
      if(walking?.visible)for(const shoe of feet)foot(shoe,true,1);
      for(const {mesh,ankles} of passers){
        if(!mesh.visible)continue;
        const distance=mesh.position.distanceToSquared(traveler.root.position);
        if(distance>16*16)continue;
        const gain=(1-MathUtils.smoothstep(distance,10*10,16*16))*(mesh.userData.clearance??1);
        for(const ankle of ankles)foot(ankle,false,gain);
      }
    }
    shade.visible=used>0;
    geometry.setDrawRange(0,used/4*6);
    if(used){position.needsUpdate=tint.needsUpdate=true;}
  }
  update.mesh=shade;
  update.dispose=()=>{shade.removeFromParent();geometry.dispose();shade.material.map.dispose();shade.material.dispose();};
  return update;
}
