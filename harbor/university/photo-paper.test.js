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

test('A stuck encoder gets exactly one fallback from the frozen image, never a second shutter',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let late,reads=0;
  const data='data:image/jpeg;base64,/9j/AA==';
  const canvas={
    toBlob(callback){late=callback;},
    toDataURL(type,q){reads++;assert.equal(type,'image/jpeg');assert.equal(q,.88);return data;},
  };
  const work=developPhoto(canvas);
  t.mock.timers.tick(4499);
  assert.equal(reads,0);
  t.mock.timers.tick(1);
  assert.deepEqual(await work,{shot:data,copy:data});
  late(null);late({});t.mock.timers.tick(5000);
  assert.equal(reads,1);
  const cancelled=developPhoto(canvas,()=>false);
  t.mock.timers.tick(4500);
  await assert.rejects(cancelled,/No photograph/);
  assert.equal(reads,1);
});

test('A null blob can recover from the same exposure but a blank or wrong image is never accepted',async()=>{
  const shot='data:image/jpeg;base64,/9j/AA==';
  const paper={toBlob(done){done(null);},toDataURL:()=>shot};
  assert.deepEqual(await developPhoto(paper),{shot,copy:shot});
  for(const data of ['data:,','data:image/png;base64,AA==','https://invalid.example/']){
    await assert.rejects(developPhoto({...paper,toDataURL:()=>data}),/No photograph/);
  }
});
