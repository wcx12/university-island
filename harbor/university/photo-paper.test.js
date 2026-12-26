import {test} from 'node:test';
import assert from 'node:assert/strict';
import {developPhoto,printCrop} from './photo-paper.js';
import {maxPhotoChars} from './campus-post-state.js';

function paperLab(t,images){
  const {document,FileReader}=globalThis;
  t.after(()=>{
    if(document)globalThis.document=document;else delete globalThis.document;
    if(FileReader)globalThis.FileReader=FileReader;else delete globalThis.FileReader;
  });
  const draws=[],qualities=[];
  globalThis.document={
    createElement:tag=>{
      assert.equal(tag,'canvas');
      return {
        getContext:()=>({drawImage:(...args)=>draws.push(args)}),
        toBlob:async (save,type,q)=>{
          assert.equal(type,'image/jpeg');qualities.push(q);
          await Promise.resolve();
          save(images.shift());
        },
      };
    },
  };
  globalThis.FileReader=class {
    readAsDataURL(blob){
      queueMicrotask(()=>{this.result=blob;this.onload();});
    }
  };
  return {draws,qualities};
}

test('The held photo is an exact 3:2 copy of the paused aperture and is only encoded on request',async t=>{
  const {draws,qualities}=paperLab(t,['picture']);
  const frame={width:390,height:844};
  const paper=printCrop(frame);
  assert.deepEqual(draws,[[frame,0,(844-260)*.43,390,260,0,0,720,480]]);
  assert.deepEqual(qualities,[]);
  assert.deepEqual(await developPhoto(paper),{shot:'picture',copy:'picture'});
  assert.deepEqual(qualities,[.88]);
});

test('An oversized photo retains the hunt original and only a bounded copy can reach the journal',async t=>{
  const large='a'.repeat(maxPhotoChars+1);
  const {draws,qualities}=paperLab(t,[large,'postcard',large,large,null]);
  const wide=printCrop({width:1920,height:1080});
  assert.deepEqual(draws[0].slice(1),[150,0,1620,1080,0,0,720,480]);
  assert.deepEqual(await developPhoto(wide),{shot:large,copy:'postcard'});
  assert.deepEqual(draws[1],[wide,0,0,480,320]);
  assert.deepEqual(qualities,[.88,.68]);
  assert.deepEqual(await developPhoto(wide),{shot:large,copy:null});
  await assert.rejects(developPhoto(wide),/No photograph/);
});
