// Paint into the existing wrapped sky texture. Ground-level movement never
// redraws these banks, and the coastal side retains an open water horizon.
const field=new Float32Array(1024);
let seed=348761;
for(let i=0;i<field.length;i++) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;field[i]=seed/4294967296;
}
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y);
  let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const v=(u,v)=>field[(u&31)+32*(v&31)];
  return (1-b)*((1-a)*v(i,j)+a*v(i+1,j))+b*((1-a)*v(i,j+1)+a*v(i+1,j+1));
}
export function cloudBank(ctx,x,y,width,height,seed,evening,blueHour) {
  const layer=document.createElement('canvas');
  layer.width=Math.max(28,Math.ceil(width));layer.height=Math.max(16,Math.ceil(height*1.8));
  const g=layer.getContext('2d'),image=g.createImageData(layer.width,layer.height),data=image.data;
  const lit=blueHour?[186,178,193]:evening?[255,228,198]:[255,249,235];
  const shade=blueHour?[116,124,152]:evening?[190,161,160]:[174,199,207];
  for(let j=0;j<layer.height;j++) for(let i=0;i<layer.width;i++) {
    const u=(i+.5)/layer.width,v=(j+.5)/layer.height;
    const bow=Math.sin(Math.PI*u)**.75;
    const broad=noise(8*u+seed,2.8*v+seed),fine=noise(24*u-seed,8*v+seed);
    const fleck=noise(63*u+seed,21*v);
    const top=.74-bow*(.30+.60*broad)-.10*(fine-.5)-.045*(fleck-.5);
    const base=.73+.12*bow+.042*(fine-.5);
    const distance=Math.min(v-top,base-v,u*2,(1-u)*2);
    const opacity=Math.min(1,Math.max(0,distance*12))*(.55+.43*bow);
    const highlight=Math.min(1,Math.max(0,.84-1.35*(v-top)+.50*(broad-.5)+.35*(fine-.5)+.1*(fleck-.5)));
    const k=4*(i+j*layer.width);
    for(let c=0;c<3;c++) data[k+c]=shade[c]+(lit[c]-shade[c])*highlight;
    data[k+3]=Math.round(255*opacity*(blueHour?.63:1));
  }
  g.putImageData(image,0,0);
  ctx.drawImage(layer,x-width*.5,y-height*1.35,width,height*1.8);
}
export function distantRidges(ctx,w,h,evening,blueHour) {
  const hues=blueHour?['#9093a6','#858b9c']:evening?['#c5b9b6','#b3aba9']:['#b6cdd1','#a8c1c0'];
  for(let k=0;k<2;k++) {
    ctx.beginPath();ctx.moveTo(0,h*.54);
    for(let x=0;x<=w;x+=2) {
      const u=x/w,a=2*Math.PI*u,ex=Math.cos(a),ey=Math.sin(a);
      const arc=Math.max(0,.36-.65*ex+.57*ey);
      const ridge=.010+.019*noise(2.9*ex+6*k,2.9*ey+7)+.010*noise(11*ex+7,11*ey+5*k)
        +.004*noise(29*ex+13*k,29*ey);
      const crest=.503-arc*ridge*(k?.61:1);
      ctx.lineTo(x,crest*h);
    }
    ctx.lineTo(w,h*.54);ctx.closePath();ctx.fillStyle=hues[k];ctx.fill();
  }
}
