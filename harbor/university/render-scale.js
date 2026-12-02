import {setContactLightBudget} from './contact-light.js';

// Sample only uninterrupted gameplay. The atlas and dialogue run at deliberately
// lower refresh rates, and loading a new tab says nothing about GPU capacity.
export function createCampusRenderScale(renderer) {
  let ratio=renderer.getPixelRatio(), previous=0, total=0, count=0, fastWindows=0, slowWindows=0;
  return (width,height,now,playing)=>{
    const ceiling=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2600000/(width*height)));
    const floor=Math.min(1,ceiling);
    let next=Math.min(ratio,ceiling);
    const gap=now-previous;
    if (!playing || !previous || gap>250 || gap<=0) {
      total=count=fastWindows=slowWindows=0;
    } else {
      total+=gap; count++;
      if (total>=1800) {
        const mean=total/count;
        fastWindows=mean<19 ? fastWindows+1 : 0;
        slowWindows=mean>29 && ratio<=floor+.01 ? slowWindows+1 : 0;
        if(slowWindows>=2) setContactLightBudget(renderer,true);
        else if(fastWindows>=3) setContactLightBudget(renderer,false);
        if (mean>27) next=Math.max(floor,next-.25);
        else if (fastWindows>=3) {
          next=Math.min(ceiling,next+.15);
          fastWindows=0;
        }
        total=count=0;
      }
    }
    previous=playing ? now : 0;
    if (Math.abs(next-ratio)>.01) {
      ratio=next;
      renderer.setPixelRatio(ratio);
    }
  };
}
