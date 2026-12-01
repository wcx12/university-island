import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createHonedStone,createWovenLinen} from './hillside-social-materials.js';

const walnut='#4f3a31', black='#272422', bronze='#796348';
const graphite='#32312e', paper='#dbd5c8';

function oakFinish() {
  const width=128,height=256,bytes=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const u=x/width,v=y/height;
    const plate=u*4+.052*Math.sin(v*6.28)+.025*Math.sin(v*12.56+u*6.28);
    const annual=Math.sin(plate*6.28+Math.sin(v*6.28)*.41);
    const pore=(.5+.5*Math.sin(plate*6.28*6))**10;
    const fleck=Math.sin(786.32*x+234.97*y)*1.55;
    const variation=annual*7.2-pore*(8+4*Math.sin(v*12.56))+fleck;
    const i=4*(width*y+x);
    bytes[i]=169+variation;bytes[i+1]=128+variation;bytes[i+2]=91+variation;bytes[i+3]=255;
  }
  const map=new THREE.DataTexture(bytes,width,height,THREE.RGBAFormat);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,roughness:.54});
}

export function studyKit() {
  const cube=new THREE.BoxGeometry(),ring=new THREE.TorusGeometry(1,.15,7,24);
  const materials=new Map(),geometries=new Set([cube,ring]);
  const timber=oakFinish(), stone=createHonedStone(), fabric=createWovenLinen();
  fabric.color.set('#c0ac94');
  for(const finish of [timber,stone,fabric]) materials.set(finish,finish);
  function mesh(parent,geo,color,x,y,z) {
    if(!materials.has(color)){
      const metal=[bronze,graphite,'#bfaa88','#b7bcc1'].includes(color);
      materials.set(color,new THREE.MeshStandardMaterial({color,roughness:metal ? .38 : .71,metalness:metal ? .48 : 0}));
    }
    const piece=new THREE.Mesh(geo,materials.get(color));
    piece.position.set(x,y,z);piece.castShadow=piece.receiveShadow=true;parent.add(piece);
    return piece;
  }
  function box(p,x,y,z,w,h,d,color) {
    const piece=mesh(p,cube,color,x,y,z);piece.scale.set(w,h,d);return piece;
  }
  function soft(p,x,y,z,w,h,d,r,color) {
    const geo=new RoundedBoxGeometry(w,h,d,2,r);
    geometries.add(geo);return mesh(p,geo,color,x,y,z);
  }
  function cyl(p,x,y,z,top,base,h,color,sides=12) {
    const geo=new THREE.CylinderGeometry(top,base,h,sides);
    geometries.add(geo);return mesh(p,geo,color,x,y,z);
  }
  function tube(p,points,r,color) {
    const curve=new THREE.CatmullRomCurve3(points.map(pt=>new THREE.Vector3(...pt)),false,'centripetal');
    const geo=new THREE.TubeGeometry(curve,points.length*4,r,7,false);
    geometries.add(geo);return mesh(p,geo,color,0,0,0);
  }
  function loop(p,x,y,z,r,color) {
    const piece=mesh(p,ring,color,x,y,z);piece.rotation.x=-Math.PI/2;piece.scale.setScalar(r);return piece;
  }
  function release() {
    for(const g of geometries) g.dispose();
    for(const m of materials.values()) m.dispose();
  }
  return {box,soft,cyl,tube,loop,timber,stone,fabric,release};
}

function executiveChair(k,chair) {
  const {soft,box,cyl,tube}=k;
  cyl(chair,0,.246,0,.053,.068,.28,graphite);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5+.2,dx=Math.cos(a),dz=Math.sin(a);
    tube(chair,[[0,.162,0],[dx*.15,.143,dz*.15],[dx*.278,.090,dz*.278]],.022,graphite);
    const castor=cyl(chair,dx*.278,.061,dz*.278,.046,.046,.07,black);
    castor.rotation.z=Math.PI/2;castor.rotation.y=-a;
  }
  soft(chair,-.025,.492,0,.620,.116,.647,.046,graphite);
  // The backpack stays in the clear volume between the hips and the angled leather back.
  const back=soft(chair,-.570,.921,0,.071,.768,.655,.035,black);
  back.rotation.z=.056;
  for(let i=0;i<6;i++) {
    const y=.644+i*.121;
    const rib=soft(chair,-.548-(y-.92)*.056,y,0,.068,.125,.598,.038,'#413a35');
    rib.rotation.z=.056;
  }
  for(const side of [-1,1]) {
    const z=side*.352;
    tube(chair,[[-.50,.90,z],[-.39,.80,z],[-.12,.746,z],[.135,.751,z],[.13,.62,z],[.05,.515,z]],.017,graphite);
    soft(chair,-.02,.766,z,.296,.041,.065,.013,black);
  }
  box(chair,-.14,.422,0,.28,.062,.25,black);
}

function visitorChair(k,group,x,z) {
  const chair=new THREE.Group();chair.position.set(x,.18,z);group.add(chair);
  const {soft,tube}=k;
  soft(chair,-.003,.432,0,.488,.111,.595,.049,k.fabric);
  const shell=soft(chair,.209,.659,0,.086,.45,.586,.039,k.fabric);
  shell.rotation.z=-.16;
  for(const side of [-1,1]) {
    const s=side*.303;
    tube(chair,[[.215,.04,s],[-.19,.04,s],[-.25,.077,s],[-.24,.12,s],[-.146,.53,s],
      [-.105,.646,s],[.163,.671,s],[.224,.613,s],[.20,.477,s]],.014,bronze);
    soft(chair,.005,.662,s,.265,.038,.043,.015,walnut).rotation.z=.06;
  }
}

function shelfWall(k,g) {
  const {box,cyl,loop}=k;
  box(g,-6.174,1.725,-1.385,.046,3.08,4.54,k.stone);
  for(const z of [-3.57,-2.68,-1.75,-.75,.03,.80]) {
    for(const x of [-6.137,-5.84]) box(g,x,1.69,z,.017,3.02,.023,bronze);
  }
  const shelves=[
    [.35,-3.57,.80],[.85,-3.57,-2.01],[.83,-1.75,.80],[1.38,-3.57,-1.75],
    [1.27,-1.75,-.67],[1.39,-.65,.80],[1.91,-3.57,-2.67],[1.88,-2.67,-.64],
    [1.92,-.64,.8],[2.41,-3.57,-1.70],[2.56,-1.7,-.65],[2.44,-.65,.80],[2.94,-3.57,.80],
  ];
  const spines=['#c7bbad','#a99c8b','#d8d5c9','#827262','#67625c','#b8b0a1','#cac2b7'];
  for(const [i,[y,z1,z2]] of shelves.entries()) {
    box(g,-5.996,y,(z1+z2)/2,.324,.041,z2-z1,k.timber);
    if(i===shelves.length-1) continue;
    const type=i%4;
    if(type===0||type===2) {
      const n=type===0?8:5;
      let z=z1+.114;
      for(let j=0;j<n;j++) {
        const width=.032+((i+j*7)%5)*.008,height=.215+((i*3+j*11)%8)*.014;
        box(g,-5.985,y+.021+height/2,z+width/2,.19,height,width,spines[(i+j)%spines.length]);
        if(j%3===0) box(g,-5.888,y+height*.58,z+width/2,.003,.028,width*.58,'#e1d8c0');
        z+=width+.006;
      }
    } else if(type===1) {
      const z=z1+(z2-z1)*.58;
      cyl(g,-5.984,y+.055,z,.109,.074,.07,walnut,20);
      cyl(g,-5.984,y+.152,z,.061,.109,.13,'#b8ada0',20);
      cyl(g,-5.984,y+.238,z,.046,.061,.046,'#b8ada0',20);
    } else {
      const z=z1+(z2-z1)*.55;
      box(g,-5.976,y+.042,z,.175,.042,.249,graphite);
      const sculpture=loop(g,-5.976,y+.18,z,.115,bronze);sculpture.rotation.set(.12,Math.PI/2,0);
      const second=loop(g,-5.984,y+.16,z+.049,.075,'#bfaa88');second.rotation.set(0,.58,0);
    }
  }
}

export function furnishStudy(k,furniture,seat,lamp,deskX,deskZ) {
  const desk=new THREE.Group();desk.position.set(deskX,0,deskZ);furniture.add(desk);
  const {box,cyl,soft,tube}=k;
  // MASS Beverly pp. 52–55: three waterfall-fronted oak ribbons span the desk.
  // Their end supports face the door and leave a clear knee bay along the sides.
  for(const [x,width] of [[-.332,.310],[0,.258],[.329,.351]]) {
    box(desk,x,1.051,0,width,.063,2.64,k.timber);
    for(const z of [-1.298,1.298]) box(desk,x,.608,z,width,.855,.046,k.timber);
  }
  box(desk,.027,1.017,0,.972,.044,2.53,walnut);
  soft(desk,-.025,1.087,0,.70,.008,1.22,.003,'#594a3e');
  for(const [i,color] of [graphite,'#86725a','#bfae96'].entries()) {
    const book=new THREE.Group();book.position.set(.014,1.083+i*.043,-.965);
    book.rotation.y=[-.16,-.055,.025][i];desk.add(book);
    box(book,0,.021,0,.313,.036,.422,paper);
    box(book,0,.043,0,.324,.01,.434,color);
    box(book,-.154,.021,0,.016,.041,.434,color);
    box(book,.057,.05,0,.104,.003,.123,'#dad0ba');
  }
  const pot=cyl(desk,.34,1.142,-.64,.057,.055,.118,bronze,18);
  for(let i=0;i<3;i++) {
    const pen=cyl(desk,pot.position.x-.03+i*.026,1.228,-.64,.006,.008,.142,i===1?'#a9926a':black,8);
    pen.rotation.z=(i-1)*.11;
  }
  executiveChair(k,seat);
  visitorChair(k,furniture,-3.04,-2.60);visitorChair(k,furniture,-3.04,-1.35);
  shelfWall(k,furniture);
  // Slim adjustable task light; its independent diffuser follows the desk switch.
  cyl(lamp,0,.021,0,.115,.126,.041,graphite,24);
  tube(lamp,[[0,.028,0],[.014,.35,0],[.001,.37,0],[-.182,.45,0]],.013,bronze);
  soft(lamp,-.187,.447,0,.087,.039,.29,.013,graphite);
}

export function makeEntrance(k,door,width) {
  const {box,cyl}=k;
  box(door,width/2,1.435,0,width,2.87,.101,walnut);
  const count=22,spacing=width/count;
  for(const side of [-1,1]) {
    for(let i=0;i<count;i++) {
      box(door,(i+.5)*spacing,1.435,.054*side,spacing*.86,2.852,.016,['#634b3b','#584236','#614a3d'][i%3]);
    }
    for(const y of [.89,1.74]) cyl(door,width-.179,y,.077*side,.014,.014,.044,bronze).rotation.x=Math.PI/2;
    box(door,width-.179,1.315,.109*side,.029,.973,.026,'#a08a6e');
  }
}

export function makeTravelCase(k,body,lid) {
  const {box,cyl,soft}=k;
  for(const x of [-.486,.486]) for(const z of [-.17,.17]) box(body,x,.137,z,.041,.274,.042,graphite);
  soft(body,0,.306,0,1.14,.073,.46,.032,'#504137');
  // The brushed metal luggage with a charcoal lining opens around a real rear hinge.
  soft(body,0,.367,0,.862,.053,.375,.023,'#afb1ad');
  for(const z of [-.174,.174]) box(body,0,.453,z,.853,.155,.027,'#b5b6b2');
  for(const x of [-.414,.414]) box(body,x,.453,0,.031,.155,.350,'#b5b6b2');
  box(body,0,.392,0,.791,.017,.310,'#47443e');
  for(const x of [-.28,.28]) soft(body,x,.490,.196,.066,.082,.019,.008,graphite);
  for(const x of [-.107,.107]) box(body,x,.459,.205,.026,.080,.025,black);
  box(body,0,.497,.213,.239,.023,.034,black);
  soft(lid,0,.036,.183,.865,.072,.373,.020,'#b8b9b4');
  for(let i=0;i<11;i++) soft(lid,-.362+i*.073,.074,.184,.026,.012,.292,.005,'#c3c4bc');
  for(const side of [-1,1]) cyl(lid,side*.275,.009,.009,.019,.019,.119,graphite).rotation.z=Math.PI/2;
}
