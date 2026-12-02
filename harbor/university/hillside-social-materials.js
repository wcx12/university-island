import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
  RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three';

// One repeatable noise field supplies both the large mineral folds and the
// small inclusions. Precompute the texels once, including in the canvas-free
// scene used by the navigation tests.
const grain=new Float32Array(64*64);
let seed=557021;
for(let i=0;i<grain.length;i++) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  grain[i]=seed/4294967296;
}

function noise(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  const left=ix&63, right=(ix+1)&63, top=(iy&63)*64, bottom=((iy+1)&63)*64;
  let u=x-ix, v=y-iy;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=grain[top+left]+u*(grain[top+right]-grain[top+left]);
  const b=grain[bottom+left]+u*(grain[bottom+right]-grain[bottom+left]);
  return a+v*(b-a);
}

function seam(distance,width) {
  return Math.max(0,1-Math.abs(distance)/width);
}

// Distance to the split between two crystalline inclusions. The cracks only
// emerge where the denser bedding comes close to the polished surface.
function crystalEdge(x,y) {
  const cx=Math.floor(x),cy=Math.floor(y);
  let near=3,second=3;
  for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
    const cell=((cx+i)&63)+64*((cy+j)&63);
    const dx=cx+i+.1+.8*grain[cell]-x;
    const dy=cy+j+.1+.8*grain[(cell+1437)&4095]-y;
    const d=dx*dx+dy*dy;
    if(d<near) {second=near;near=d;}
    else if(d<second) second=d;
  }
  return Math.max(0,1-5*(second-near));
}

// The two-tone slab is drawn across its entire face; the veins wander and
// split along the long axis, as in the Hillside dining-room photographs.
function stonePainter(dark) {
  return (u,v,out,i,x,y)=>{
    const wide=noise(2.1*u+12,3.8*v+3);
    const chip=noise(14*u,28*v);
    const fine=noise(43*u+3,79*v+1);
    const sand=grain[((y*17+x*3)&63)*64+((x*13-y)&63)];
    const fold=u+v*.39+.36*(wide-.5)+.105*(noise(7*u+2,8*v)-.5)
      +.036*(chip-.5)+.012*(fine-.5);
    const main=seam(fold-.67,.086);
    const hair=seam(fold-.666,.008);
    const fork=seam(fold-(.67+.14*(v-.52)**2+.038*(chip-.5)),.016);
    const second=seam(fold-.28+.04*(wide-.5),.013);
    const bed=noise(4*u+1.1*wide,10*v+.6*wide);
    const fleck=seam(chip+fine*.13-.49,.032)*Math.max(0,bed-.4);
    if(dark) {
      const light=17*bed+8*(fine-.5)+46*hair+23*second+13*fork+15*fleck+3*(sand-.5);
      out[i]=48+light;out[i+1]=46+light;out[i+2]=44+light;
    } else {
      // The darker vein sits in a wider silver band edged with pale calcite.
      const rim=seam(Math.abs(fold-.67)-.039,.013);
      const fracture=crystalEdge(16*u+1.1*wide+.25*fine,43*v+1.8*bed+.32*fine);
      const grains=fracture*(bed-.46)*98+53*(chip-.5)*Math.max(0,wide-.35);
      const shade=43*(wide-.5)+49*(bed-.5)+24*(chip-.5)+14*(fine-.5)
        -72*main-37*hair-25*fork-34*second+29*rim+40*fleck+grains+9*(sand-.5);
      out[i]=199+shade;out[i+1]=196+shade;out[i+2]=187+shade;
    }
    out[i+3]=255;
  };
}

function rugPainter(u,v,out,i,x,y) {
  const cloud=noise(4*u+16,5*v+13);
  const abrash=noise(14*u+.8*cloud,17*v-.6*cloud);
  const pile=grain[(x&63)+64*(y&63)];
  const wash=Math.max(0,cloud+.44*abrash-.72);
  const slub=noise(51*u+cloud,86*v+abrash);
  const scuff=seam(abrash+.24*slub-.66,.085);
  const darkFiber=wash*(72+43*slub)+Math.max(0,cloud-.21)*scuff*(6+37*slub);
  const nap=3.6*Math.sin(y*1.27+x*.29)+2.5*Math.sin(y*1.92-x*.43);
  const light=10*abrash+13*(pile-.5)+nap;
  const selvedge=Math.min(u,v,1-u,1-v)<.006?10:0;
  out[i]=213+light-darkFiber-selvedge;
  out[i+1]=209+light-darkFiber-selvedge;
  out[i+2]=199+light-darkFiber*.96-selvedge;
  out[i+3]=255;
}

function linenPainter(u,v,out,i,x,y) {
  const weft=grain[(y&63)*64+2], warp=grain[x&63];
  const fiber=grain[(x&63)+64*(y&63)];
  const bundle=((x>>1)+(y>>2))%2;
  const twist=bundle ? Math.sin(x*1.57+y*.49) : Math.sin(y*1.57-x*.49);
  const strand=5*twist+12*(weft+warp-1)+12*(fiber-.5);
  out[i]=198+strand;out[i+1]=197+strand;out[i+2]=190+strand;out[i+3]=255;
}

const pixels=new Map();
function finish(name,width,height,paint,roughness) {
  let rgba=pixels.get(name);
  if(!rgba) {
    rgba=new Uint8ClampedArray(width*height*4);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      paint((x+.5)/width,(y+.5)/height,rgba,(y*width+x)*4,x,y);
    }
    rgba=new Uint8Array(rgba.buffer);
    pixels.set(name,rgba);
  }
  const texture=new DataTexture(rgba,width,height,RGBAFormat);
  texture.name=name;texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.generateMipmaps=true;texture.minFilter=LinearMipmapLinearFilter;
  texture.magFilter=LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;
  const material=new MeshStandardMaterial({map:texture,roughness});
  material.name=name;
  return material;
}

export function createHonedStone() {
  return finish('Hillside · honed charcoal quartzite',192,384,stonePainter(true),.41);
}

export function createWovenLinen() {
  return finish('Hillside · pearl-grey woven upholstery',128,128,linenPainter,.94);
}

// Translucent banding follows the same mineral bed across both slabs.
function calcite(u,v,out,i) {
  const fold=.54*u+.82*v+.28*noise(u*2+3,v*3)+.065*noise(u*7,v*8);
  const seamA=Math.abs(Math.sin(fold*13.4+1.0));
  const seamB=Math.abs(Math.sin(fold*34+.4*noise(u*12,v*11)));
  const frost=noise(u*4.5,v*6), grains=noise(u*48,v*47)-.5;
  const vein=Math.exp(-18*seamA), hair=Math.exp(-27*seamB);
  const milk=Math.max(0,.54+.46*Math.sin(fold*14)-.5*frost);
  out[i]=153+79*milk+35*frost-67*vein+23*hair+6*grains;
  out[i+1]=85+106*milk+39*frost-49*vein+36*hair+7*grains;
  out[i+2]=41+110*milk+40*frost-28*vein+38*hair+6*grains;
  out[i+3]=255;
}
export function createSocialFinishes() {
  return {
    calcite:finish('Hillside · golden calcite',256,256,calcite,.34),
    marble:finish('Hillside · silver-veined dining slab',256,512,stonePainter(false),.29),
    stone:createHonedStone(),
    rug:finish('Hillside · ivory and smoke wool rug',384,384,rugPainter,.98),
    linen:createWovenLinen(),
  };
}
