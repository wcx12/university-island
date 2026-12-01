import {
  BoxGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
  RepeatWrapping, SRGBColorSpace
} from 'three';

// A 4 × 4 set of 1.40 m × 0.84 m vein-cut slabs. The floor geometry provides
// metric UVs, so joints line up from the interior over the glazing threshold.
const slabWidth=1.4, slabHeight=.84;
let atlas;
const panels=[];

function limestoneAtlas() {
  if(atlas) return atlas;
  const size=512, pixels=new Uint8Array(size*size*4);
  const lattice=new Float32Array(4096);
  let state=26171;
  function random() {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state/4294967296;
  }
  for(let i=0;i<lattice.length;i++) lattice[i]=random();
  function grain(x,y) {
    const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
    const a=u*u*(3-2*u),b=v*v*(3-2*v);
    const top=(iy&63)*64,bottom=((iy+1)&63)*64,left=ix&63,right=(ix+1)&63;
    const t=lattice[top+left]+a*(lattice[top+right]-lattice[top+left]);
    const s=lattice[bottom+left]+a*(lattice[bottom+right]-lattice[bottom+left]);
    return t+b*(s-t);
  }
  // Small shell fragments interrupted by the stone saw cut.
  const blocks=Array.from({length:16},()=>({
    offsetX:random()*48,offsetY:random()*48,base:random()*9-4.5,
    shells:Array.from({length:2},()=>{
      const angle=random()*Math.PI;
      return {x:.11+.78*random(),y:.14+.70*random(),radius:.014+.020*random(),
        cos:Math.cos(angle),sin:Math.sin(angle)};
    })
  }));
  for(let y=0;y<size;y++) {
    const j=(y+.5)*4/size,row=Math.floor(j),v=j-row;
    for(let x=0;x<size;x++) {
      const i=(x+.5)*4/size-.5*(row%2),col=Math.floor(i),u=i-col;
      const block=blocks[row*4+(col&3)];
      const px=block.offsetX+u*1.70,py=block.offsetY+v;
      const bed=grain(px,py*2.5),drift=grain(px*2.8,py*3.1);
      const flow=py+.13*(bed-.5)+.04*(drift-.5);
      const layers=grain(px*2.3,flow*18),salt=grain(px*20,py*48);
      const calcite=Math.max(0,1-Math.abs(layers-.51)*19)*Math.max(0,bed-.36);
      const pore=lattice[((Math.imul(x,31)+y)&63)+64*((x+Math.imul(y,23))&63)];
      let shade=block.base+9*(bed-.5)+12*(layers-.5)+9*(salt-.5)
        +calcite*10+(pore-.5)*3.4-(pore>.988?6:0);
      for(const fossil of block.shells) {
        const dx=(u-fossil.x)*slabWidth,dz=(v-fossil.y)*slabHeight;
        if(Math.abs(dx)>.054 || Math.abs(dz)>.054) continue;
        const ax=(dx*fossil.cos+dz*fossil.sin)/fossil.radius;
        const ay=(-dx*fossil.sin+dz*fossil.cos)/(.52*fossil.radius);
        const r=Math.sqrt(ax*ax+ay*ay),rim=Math.max(0,1-Math.abs(r-.8)*3.2);
        shade+=(r<.69?6:0)-rim*Math.min(1,Math.max(0,ax+.8))*19;
      }
      const joint=Math.min(u*slabWidth,(1-u)*slabWidth,v*slabHeight,(1-v)*slabHeight);
      shade-=Math.max(0,1-joint/.008)*42;
      const k=4*(y*size+x);
      pixels[k]=221+shade;pixels[k+1]=215+shade*.97;pixels[k+2]=201+shade*.89;pixels[k+3]=255;
    }
  }
  atlas=new DataTexture(pixels,size,size);
  atlas.name='Hillside · vein-cut limestone';atlas.colorSpace=SRGBColorSpace;
  atlas.wrapS=atlas.wrapT=RepeatWrapping;atlas.repeat.set(1/(slabWidth*4),1/(slabHeight*4));
  atlas.magFilter=LinearFilter;atlas.minFilter=LinearMipmapLinearFilter;
  atlas.generateMipmaps=true;atlas.anisotropy=4;atlas.needsUpdate=true;
  return atlas;
}

export function honedLimestone(roughness) {
  return new MeshStandardMaterial({map:limestoneAtlas(),roughness});
}

export function cladLimestonePanel(mesh,col,row,finish) {
  const r=row&3,c=(col+2*row)&3,index=r*4+c;
  if(!panels[index]) {
    const geometry=new BoxGeometry(),uv=geometry.attributes.uv;
    // Wall panels already have recessed joints in the mesh. Crop to the
    // individual slab, retaining the vein direction without printing a joint.
    for(let i=0;i<uv.count;i++) {
      const u=(c+.5*(r%2)+.015+.97*uv.getX(i))*slabWidth;
      const v=(r+.025+.95*uv.getY(i))*slabHeight;
      uv.setXY(i,u,v);
    }
    panels[index]=geometry;
  }
  mesh.geometry=panels[index];mesh.material=finish;
}
