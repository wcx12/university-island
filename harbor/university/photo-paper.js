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

function jpeg(canvas,quality){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>{
      if(!blob){reject(new Error('No photograph'));return;}
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reader.onabort=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    },'image/jpeg',quality);
  });
}

// Never synchronously read back a WebGL texture inside the shutter click.
// Keep full resolution for the original hunt. Only the optional bookshop
// copy has to fit into the local progress budget.
export async function developPhoto(paper){
  const shot=await jpeg(paper,.88);
  if(shot.length<=maxPhotoChars)return {shot,copy:shot};
  const small=document.createElement('canvas');
  small.width=480;small.height=320;
  small.getContext('2d').drawImage(paper,0,0,480,320);
  const copy=await jpeg(small,.68);
  return {shot,copy:copy.length<=maxPhotoChars?copy:null};
}
