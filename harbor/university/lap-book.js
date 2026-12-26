import * as THREE from 'three';

// Coordinates are in metres in the reader's frame. +X is forward, the
// spine of the book runs along the lap and +Z is the right-hand page.
export function createLapBook(parent){
  const book=new THREE.Group();
  book.name='Borrowed book · reading garden';
  parent.add(book);
  const cloth=new THREE.MeshStandardMaterial({color:0x335e52,roughness:1});
  const paper=new THREE.MeshStandardMaterial({color:0xffefca,roughness:1});
  const ink=new THREE.MeshStandardMaterial({color:0x78694e,roughness:1});
  const red=new THREE.MeshStandardMaterial({color:0xb65932,roughness:1});
  const box=new THREE.BoxGeometry(1,1,1);
  function piece(parent,x,y,z,w,h,d,finish){
    const mesh=new THREE.Mesh(box,finish);
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
    mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  const ticks=[];
  for(const sign of [-1,1]){
    const block=new THREE.Group();
    block.rotation.x=-sign*.155;
    book.add(block);
    piece(block,0,0,sign*.108,.296,.009,.217,cloth);
    piece(block,0,.014,sign*.105,.284,.023,.204,paper);
    for(let i=0;i<6;i++){
      const length=.122+.027*Math.sin(i*3.7);
      const mark=piece(block,.073-.024*i,.026,sign*(.033+length/2),.004,.0016,length,ink);
      if(i===2)ticks.push(mark);
    }
    piece(block,.111,.026,sign*.076,.009,.0018,.084,red);
  }
  piece(book,-.082,.028,.014,.21,.002,.009,red);
  const spine=new THREE.Group();
  spine.position.y=.027;
  const turn=piece(spine,0,0,.098,.273,.0026,.194,paper);
  book.add(spine);
  let elapsed=1;
  book.rotation.z=.169;
  book.visible=false;turn.visible=false;
  return {
    show(up){book.visible=up;if(!up)elapsed=1;},
    place(height){
      // This is a low seat. Leave both bent knees below the lowest corner
      // of the dust jacket, with the spine leaning towards the reader.
      book.position.set(.449,height+.37,0);
      book.visible=true;
    },
    mark(which){
      ticks.forEach((t,i)=>{t.material=which===i?red:ink;});
    },
    turn(){elapsed=0;},
    update(dt,reduced){
      if(!book.visible)return;
      elapsed=reduced?1:Math.min(1,elapsed+dt/.74);
      turn.visible=elapsed>.14&&elapsed<.90;
      const u=THREE.MathUtils.smoothstep(elapsed,.14,.90);
      spine.rotation.x=-(.155+u*(Math.PI-.31));
    },
    dispose(){
      book.removeFromParent();box.dispose();
      for(const m of [ink,cloth,red,paper])m.dispose();
    },
  };
}
