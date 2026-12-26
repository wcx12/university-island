import {photoCrop} from './photo-landmarks.js';
import {maxPhotoChars} from './campus-post-state.js';

// The default WebGL framebuffer is discarded after composition. Copy only
// the visible aperture while the actual paused frame is still available.
export function printCrop(source){
  const {x,y,w,h}=photoCrop(source.width,source.height);
  const paper=document.createElement('canvas');
  paper.width=720;paper.height=480;
  paper.getContext('2d').drawImage(source,x,y,w,h,0,0,paper.width,paper.height);
  return paper;
}

function jpeg(canvas,quality,isCurrent){
  return new Promise((resolve,reject)=>{
    // The browser may lose the encoder callback under memory pressure.
    // Retry the same small 2D exposure once, never the moving WebGL view.
    let done=false;
    const fallback=()=>{
      if(done)return;
      done=true;
      clearTimeout(timer);
      try{
        if(!isCurrent()||!canvas.toDataURL)throw Error('No photograph');
        const data=canvas.toDataURL('image/jpeg',quality);
        if(!data.startsWith('data:image/jpeg;base64,/9j/'))throw Error('No photograph');
        resolve(data);
      }catch(error){reject(error);}
    };
    const timer=setTimeout(fallback,4500);
    try{
      canvas.toBlob(blob=>{
        if(done)return;
        if(!blob||!isCurrent()){fallback();return;}
        try{
          const reader=new FileReader();
          reader.onload=()=>{
            if(done)return;
            done=true;clearTimeout(timer);resolve(reader.result);
          };
          reader.onerror=reader.onabort=fallback;
          reader.readAsDataURL(blob);
        }catch{fallback();}
      },'image/jpeg',quality);
    }catch{fallback();}
  });
}

// Never synchronously read back a WebGL texture inside the shutter click.
// Keep full resolution for the original hunt. Only the optional bookshop
// copy has to fit into the local progress budget.
export async function developPhoto(paper,isCurrent=()=>true){
  const shot=await jpeg(paper,.88,isCurrent);
  if(shot.length<=maxPhotoChars)return {shot,copy:shot};
  if(!isCurrent())throw Error('No photograph');
  const small=document.createElement('canvas');
  small.width=480;small.height=320;
  small.getContext('2d').drawImage(paper,0,0,480,320);
  const copy=await jpeg(small,.68,isCurrent);
  return {shot,copy:copy.length<=maxPhotoChars?copy:null};
}
