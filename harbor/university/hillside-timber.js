import {BoxGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter,
  MeshStandardMaterial, RepeatWrapping, SRGBColorSpace} from 'three';

// Eight lengths from the same oiled oak finish. UVs run down each member,
// whether it is a vertical screen blade or a horizontal soffit board.
const boards=new Map();
let timber,screen;

function finish(name,width,height,paint) {
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    paint((x+.5)/width,(y+.5)/height,data,4*(y*width+x));
  }
  const map=new DataTexture(new Uint8Array(data.buffer),width,height);
  map.name=name;map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return new MeshStandardMaterial({name,map,roughness:.61});
}

const plankTone=[3,10,-5,6,-9,-3,11,1];
function oakGrain(u,v,out,i) {
  const across=u*8, board=Math.min(7,Math.floor(across)), x=across-board;
  const phase=board*2.39996, y=v*Math.PI*2;
  const swell=.055*Math.sin(y+phase)+.026*Math.sin(2*y-phase)+.009*Math.sin(5*y+phase);
  const cut=x+swell+.023*Math.cos(4*x+y+phase);
  const growth=cut*5.15+.13*Math.sin(8*cut+phase)+phase;
  const ring=Math.cos(2*Math.PI*growth);
  const latewood=Math.max(0,ring-.40)/.60;
  const pores=Math.max(0,Math.cos(2*Math.PI*(cut*18+.32*Math.cos(y+phase)))-.68);
  const shade=plankTone[board]+7*Math.sin(2*Math.PI*growth)-21*latewood*latewood
    -17*pores+4*Math.cos(8*cut+phase)+3*Math.sin(12*cut+2*y+phase);
  out[i]=170+shade;out[i+1]=130+shade*.85;out[i+2]=95+shade*.68;out[i+3]=255;
}

export function cladOakBoard(mesh,index,soffit=false) {
  timber??=finish('Hillside · quarter-sawn oak',512,256,oakGrain);
  const length=Math.round((soffit?mesh.scale.z:mesh.scale.y)*20)/20;
  const variant=(index*5)&15, key=variant+'-'+length+'-'+soffit;
  let geo=boards.get(key);
  if(!geo) {
    geo=new BoxGeometry();
    const {position,normal,uv}=geo.attributes;
    for(let i=0;i<position.count;i++) {
      // Side faces use the thickness axis; leave a margin around each atlas
      // strip so filtering never draws the neighbouring board on a cut edge.
      const side=Math.abs(normal.getX(i))>.5;
      const across=side?(soffit?position.getY(i):position.getZ(i)):position.getX(i);
      const along=soffit?position.getZ(i):position.getY(i);
      const grainU=((variant&7)+.5+across*.91)/8;
      const grainV=along*length/3.9*(variant&8?-1:1)+variant*.137;
      uv.setXY(i,grainU,grainV);
    }
    boards.set(key,geo);
  }
  mesh.geometry=geo;mesh.material=timber;
}

// At atlas distance, keep the rhythm and average brightness of wood against
// its recessed backing. Mipmaps resolve the fins inside a single wall mesh.
export function cladDistantScreen(mesh,width) {
  screen??=finish('Hillside · distant oak screen',128,16,(u,v,out,i)=>{
    const span=u*8, board=Math.floor(span), gap=Math.abs(span-board-.5)>.26;
    if(gap) {out[i]=93;out[i+1]=71;out[i+2]=57;out[i+3]=255;}
    else oakGrain(u,v,out,i);
  });
  const geo=new BoxGeometry(),uv=geo.attributes.uv;
  const periods=Math.max(1,Math.floor(width/.155))/8;
  for(let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)*periods);
  mesh.geometry=geo;mesh.material=screen;
}
