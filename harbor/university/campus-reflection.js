import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat } from 'three';

let sky;
export function campusReflection() {
  if (sky) return sky;
  const w=256,h=128,data=new Uint16Array(w*h*4);
  for(let j=0;j<h;j++) {
    const altitude=Math.PI*((j+.5)/h-.5), y=Math.sin(altitude), horizon=Math.cos(altitude);
    for(let i=0;i<w;i++) {
      const az=2*Math.PI*((i+.5)/w-.5), x=Math.cos(az)*horizon, z=Math.sin(az)*horizon;
      const hills=.035+.026*Math.sin(az*6)+.015*Math.cos(az*13);
      const disk=Math.max(0,(-.56*x+.73*y+.40*z));
      const light=2.5*Math.pow(disk,26)+6*Math.pow(disk,190);
      const ground=y<hills, haze=Math.exp(-4*Math.abs(y-hills));
      const r=ground?.14+.11*haze : .47+.84*haze+light;
      const g=ground?.19+.12*haze : .69+.62*haze+.87*light;
      const b=ground?.14+.09*haze : .99+.39*haze+.61*light;
      const k=4*(i+j*w);
      data[k]=DataUtils.toHalfFloat(r);data[k+1]=DataUtils.toHalfFloat(g);
      data[k+2]=DataUtils.toHalfFloat(b);data[k+3]=0x3c00;
    }
  }
  sky=new DataTexture(data,w,h,RGBAFormat,HalfFloatType);
  sky.name='Campus skyline and sun'; sky.mapping=EquirectangularReflectionMapping;
  sky.colorSpace=LinearSRGBColorSpace; sky.minFilter=sky.magFilter=LinearFilter; sky.needsUpdate=true;
  return sky;
}
