import * as THREE from 'three';
import { createHeroHead,poseHeroHead,setHeroSmile } from './hero-head.js';
import { createHeroHand,createPhoneHand } from './hero-hand.js';

const cherry='#812f47', plum='#4d2437', ink='#262634', denim='#353647';
const bone='#edcfaa', piping='#f0bf8c', nickel='#ddd5cf', skin='#e1ab91';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// Retain the fitted eye sockets and blink targets. Sculpt the friend's nose,
// cheeks, brow tilt and chin on independent surfaces, including the closed lids.
function shapeVisitorFace(head) {
  const owned=[];
  const bell=(value,center,radius)=>Math.exp(-(((value-center)/radius)**2));
  head.traverse(part=>{
    if(!part.isMesh) return;
    const g=part.geometry.clone();
    for(const attr of [g.attributes.position,...(g.morphAttributes.position||[])]) {
      for(let i=0;i<attr.count;i++){
        const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),a=Math.abs(z);
        const front=THREE.MathUtils.smoothstep(x,.01,.13);
        const lower=bell(y,.05,.086),cheek=bell(y,.162,.041)*bell(a,.114,.046);
        const nose=bell(y,.172,.059)*bell(z,0,.021);
        attr.setXYZ(i,x+front*(.020*nose+.011*cheek-.012*lower+.006*bell(y,.026,.029)),
          y-.018*lower+(front*(.0045*z/.12*bell(y,.226,.054)+.0035*bell(z,.044,.021)*bell(y,.081,.017))),
          z*(1-.11*lower+.037*cheek));
      }
    }
    g.computeVertexNormals();g.computeBoundingSphere();part.geometry=g;owned.push(g);
  });
  return owned;
}

// Each cross section follows the local centreline. Knees, elbows and locks of
// hair can bend without intersecting cylinders or spherical joint caps.
function sectionMesh(rows, sides, horizontal=false) {
  const p=[],indices=[];
  const centers=rows.map(row=>V(...row.slice(0,3)));
  rows.forEach((row,i)=>{
    const axis=horizontal ? V(0,1,0) :
      centers[Math.min(i+1,rows.length-1)].clone().sub(centers[Math.max(i-1,0)]).normalize();
    const across=V(1,0,0).addScaledVector(axis,-axis.x).normalize();
    const depth=axis.clone().cross(across);
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides;
      centers[i].clone().addScaledVector(across,row[3]*Math.cos(a))
        .addScaledVector(depth,row[4]*Math.sin(a)).toArray(p,p.length);
      if(i<rows.length-1){
        const k=i*sides+j,n=i*sides+(j+1)%sides;
        indices.push(k,n,k+sides,n,n+sides,k+sides);
      }
    }
  });
  for(let j=1;j<sides-1;j++){
    const end=(rows.length-1)*sides;
    indices.push(0,j+1,j,end,end+j,end+j+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(indices);
  g.computeVertexNormals();return g;
}

// The hairline rises above the glasses in front, then drops behind the ear.
// The furrows spiral around an off-centre part and taper away into the crown.
function sweptCrown() {
  const pos=[],idx=[],cols=96,rows=24;
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    for(let i=0;i<cols;i++){
      const a=i/cols*2*Math.PI, front=Math.cos(a);
      const temple=Math.max(0,Math.sin(a))**3;
      const hem=1.93-.59*front-.36*temple+.10*Math.sin(a*2-.7)+.044*Math.cos(7*a+.2);
      const phi=.012+(hem-.012)*v;
      const comb=a+.95*(1-v)+.12*Math.sin(a*2+v*2.4);
      const ridge=.0055*Math.pow(.5+.5*Math.cos(comb*19),1.7)*Math.sin(v*Math.PI*.85);
      const radius=Math.sin(phi);
      pos.push(.045*(1-v)**2+(.177+ridge)*radius*Math.sin(a),
        .214+(.200+ridge)*Math.cos(phi)+.009*Math.sin(a)*radius,
        -.025+(.178+ridge)*radius*front);
      if(j<rows){const k=j*cols+i,n=j*cols+(i+1)%cols;idx.push(k,k+cols,n,n,k+cols,n+cols);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

function leatherShell(side) {
  // Sample the cut from the zipper around to the spine. The gap between the
  // panels is physically open, so a side view reveals the tee and inner collar.
  const cut=[
    [.627,-.084,.212,.15,.026],[.652,-.084,.225,.158,.026],[.704,-.086,.222,.156,.035],
    [.794,-.087,.233,.164,.052],[.920,-.09,.265,.177,.073],[1.010,-.087,.276,.169,.103],
    [1.053,-.082,.250,.155,.119],[1.089,-.075,.198,.129,.101],[1.113,-.069,.126,.098,.085],
  ];
  const pos=[],idx=[],rgb=[],cols=38,rows=45;
  const burgundy=new THREE.Color(cherry), edge=new THREE.Color('#a14b58'),shadow=new THREE.Color('#53283c');
  const shade=new THREE.Color();
  for(let i=0;i<=rows;i++){
    const y=THREE.MathUtils.lerp(cut[0][0],cut.at(-1)[0],i/rows);
    let row=1;while(row<cut.length-1 && y>cut[row][0])row++;
    const lo=cut[row-1],hi=cut[row],t=(y-lo[0])/(hi[0]-lo[0]);
    const at=k=>THREE.MathUtils.lerp(lo[k],hi[k],t);
    const z0=at(1),w=at(2),d=at(3),start=Math.asin(at(4)/w);
    for(let j=0;j<=cols;j++){
      const ang=THREE.MathUtils.lerp(start,Math.PI,j/cols),s=Math.sin(ang),c=Math.cos(ang);
      const crease=(h,r)=>Math.exp(-(((y-h)/r)**2));
      const fold=(.018*crease(.706+.046*s+.027*side*c,.020)-.010*crease(.733+.045*s+.027*side*c,.023)
        +.014*crease(.801+.072*s-.026*side*c,.025))*s;
      const rib=Math.exp(-(((y-.654)/.026)**2));
      const radius=fold+rib*.0017*Math.cos(86*ang);
      pos.push(side*(w+radius)*s,y+.007*s*c,(d+radius)*c+z0);
      shade.copy(burgundy).lerp(edge,.14*Math.max(0,c)+.14*Math.max(0,fold/.02))
        .lerp(shadow,.54*rib+.19*Math.max(0,-c));rgb.push(shade.r,shade.g,shade.b);
      if(i<rows&&j<cols){
        const a=i*(cols+1)+j,b=a+1,l=a+cols+1;
        if(side>0)idx.push(a,b,l,b,l+1,l);else idx.push(a,l,b,b,l,l+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;
}

export function dressRockVisitor(kit,body,head,wrist,foot,steps,phone) {
  const oval=new THREE.SphereGeometry(1,18,12);
  function form(g,rows,color,n=20){return kit.mesh(g,sectionMesh(rows,n),color);}
  function bead(g,p,scale,color){
    const m=kit.mesh(g,oval,color,...p);m.scale.set(...scale);return m;
  }
  function seam(g,points,r,color) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
    const m=kit.mesh(g,new THREE.TubeGeometry(curve,Math.max(9,points.length*3),r,7,false),color);
    if(color===nickel){m.material.metalness=.58;m.material.roughness=.34;}
    return m;
  }
  function patch(g,points,color) {
    // Give patches an actual back as lapel edges lift off the jacket.
    const pos=points.flat(),idx=[];
    for(let i=1;i<points.length-1;i++) idx.push(0,i,i+1);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    const m=kit.mesh(g,geo,color);m.material.side=THREE.DoubleSide;return m;
  }
  function hoop(g,p,r,color) {
    return kit.mesh(g,new THREE.TorusGeometry(r,.0035,7,22),color,...p);
  }
  // High-waisted charcoal denim folds around the step, with deliberate knee volume.
  form(body,[[0,.45,-.10,.16,.12],[0,.52,-.09,.24,.166],[0,.61,-.075,.23,.163],
    [0,.675,-.066,.19,.129]],denim);
  for(const side of [-1,1]){
    const x=side*.149;
    form(body,[[x*.84,.565,-.12,.117,.107],[x,.552,.04,.127,.108],[x*1.06,.554,.225,.126,.115],
      [x*1.13,.515,.307,.122,.108],[x*1.15,.448,.351,.104,.091],
      [x*1.2,.347,.378,.103,.088],[x*1.19,.299,.396,.093,.087],
      [x*1.18,.271,.399,.104,.092],[x*1.16,.178,.423,.097,.081],
      [x*1.16,.146,.431,.089,.075]],denim);
    seam(body,[[x*1.49,.586,.004],[x*1.7,.552,.248],[x*1.73,.487,.326],[x*1.70,.275,.406],
      [x*1.69,.175,.433]],.0032,'#807079');
    seam(body,[[x*.65,.481,.364],[x,.462,.397],[x*1.34,.447,.372]],.004,'#514b59');
    const sg=side<0?foot:body, z0=side<0?.40:0, y0=side<0?.046:0;
    const boot=(rows,c)=>kit.mesh(sg,sectionMesh(rows.map(([y,z,width,depth])=>
      [x*1.16,y-y0,z-z0,width,depth]),26,true),c);
    boot([[.016,.508,.099,.177],[.03,.512,.107,.182],[.054,.511,.107,.182]],'#302932');
    boot([[.054,.511,.108,.179],[.065,.508,.106,.176]],bone);
    const upper=[[.065,.508,.104,.174],[.089,.50,.105,.168],[.12,.474,.099,.148],
      [.155,.444,.090,.096],[.204,.427,.089,.077]];
    boot(upper,'#412a37');
    function vamp(y,across,raise=0){
      let i=1;while(i<upper.length-1&&upper[i][0]<y)i++;
      const lo=upper[i-1],hi=upper[i],t=(y-lo[0])/(hi[0]-lo[0]);
      const at=k=>THREE.MathUtils.lerp(lo[k],hi[k],t);
      return [x*1.16+across,y-y0,at(1)+at(3)*Math.sqrt(Math.max(0,1-(across/at(2))**2))+raise-z0];
    }
    for(let j=0;j<8;j++){
      const a=.103+j*.010,b=a+.010;
      patch(sg,[vamp(a,-.048,.0015),vamp(a,.048,.0015),vamp(b,.048,.0015),vamp(b,-.048,.0015)],'#593843');
    }
    for(let j=0;j<4;j++){
      const y=.113+j*.019;
      for(const s of [-1,1]){
        const eye=vamp(y,s*.052,.003);
        bead(sg,eye,[.006,.005,.0045],nickel);
        if(j<3)seam(sg,[eye,vamp(y+.0095,0,s>0?.007:.005),vamp(y+.019,-s*.052,.003)],.0033,bone);
      }
    }
    seam(sg,Array.from({length:11},(_,j)=>vamp(.100+.006*Math.abs(j-5)/5,(j-5)*.015,.002)),.0024,'#90706b');
  }
  // Cropped oxblood motorcycle jacket, warm interior, black tee and asymmetrical silver hardware.
  form(body,[[0,.619,-.081,.201,.138],[0,.688,-.082,.212,.144],[0,.805,-.084,.216,.147],
    [0,.938,-.085,.243,.155],[0,1.027,-.079,.241,.143],[0,1.065,-.071,.169,.121],
    [0,1.096,-.064,.102,.10]],'#282735',32);
  for(const side of [-1,1]){
    const shell=kit.mesh(body,leatherShell(side),'#ffffff');
    shell.material.vertexColors=true;shell.material.side=THREE.DoubleSide;shell.material.roughness=.52;
  }
  // A one-piece collar wraps the nape and rolls into the two front lapels.
  const rim=[];
  for(let j=0;j<=32;j++){
    const a=THREE.MathUtils.lerp(.79,2*Math.PI-.79,j/32),c=Math.cos(a),s=Math.sin(a);
    const lower=[.155*s,1.072-.018*c,-.073+.128*c];
    const upper=[.119*s,1.139-.026*c,-.068+.099*c];
    if(j) patch(body,[rim[j-1].lower,lower,upper,rim[j-1].upper],plum);
    rim.push({lower,upper});
  }
  seam(body,rim.map(row=>row.upper),.0031,'#9f665d');
  seam(body,[[-.209,1.006,-.191],[-.116,.986,-.245],[0,.975,-.257],
    [.116,.986,-.245],[.209,1.006,-.191]],.0034,'#9c5962');
  seam(body,[[-.091,1.098,.003],[-.061,1.08,.033],[0,1.074,.045],[.062,1.080,.033],
    [.091,1.098,.003]],.005,'#47404a');
  for(const side of [-1,1]){
    const s=side;
    // The collar stands off the neck; the folded lapel turns back toward the chest.
    const lapel=[[s*.064,1.127,.007],[s*.144,1.125,-.025],[s*.184,1.049,.079],
      [s*.129,1.04,.089],[s*.159,.995,.097],[s*.049,.906,.103],[s*.085,1.021,.102]];
    patch(body,[lapel[0],lapel[1],lapel[2],lapel[3]],'#672d41');
    patch(body,[lapel[0],lapel[3],lapel[6]],'#582b3c');
    patch(body,[lapel[3],lapel[4],lapel[5],lapel[6]],plum);
    seam(body,lapel.slice(1,6),.0035,piping);
    bead(body,[s*.139,1.010,.102],[.009,.009,.005],nickel);
    seam(body,[[s*.117,.782,.061],[s*.159,.801,.045],[s*.194,.816,.021]],.005,nickel);
  }
  for(const s of [-1,1]){
    seam(body,[[s*.027,.650,.074],[s*.035,.702,.073],[s*.051,.794,.077],
      [s*.071,.918,.079],[s*.101,1.010,.074]],.0037,s<0?nickel:'#b1897d');
  }
  seam(body,[[-.086,1.102,.035],[-.053,1.036,.094],[.004,1.008,.102],[.061,1.05,.087],[.078,1.103,.028]],.0037,nickel);
  patch(body,[[-.019,1.011,.104],[.008,1.015,.106],[.021,1.003,.106],[.003,.975,.107]],'#e3a866');
  // A two-tone gig bag leans against the seat. The accent tabs echo the clips on his phone sleeve.
  const bag=new THREE.Group();bag.position.set(.695,.442,-.19);bag.rotation.set(-.18,.19,-.11);steps.add(bag);
  const bagRows=[[0,0,.02,.024],[.02,.02,.095,.050],[.083,.02,.124,.059],[.24,.008,.121,.057],
    [.33,.001,.085,.05],[.38,0,.067,.043],[.46,0,.089,.049],[.52,0,.058,.046],
    [.61,0,.038,.037],[.77,0,.036,.034],[.829,0,.045,.038],[.895,0,.036,.031],[.91,0,.014,.018]];
  form(bag,bagRows.map(([y,z,a,b])=>[0,y,z,a,b]),ink);
  for(const s of [-1,1])seam(bag,bagRows.slice(1,-1).map(([y,z,a,b])=>[s*a*.82,y,z+b*.56]),.0048,'#aa695f');
  patch(bag,[[-.086,.102,.080],[.072,.108,.080],[.065,.227,.071],[-.070,.23,.071]],plum);
  kit.box(bag,-.044,.181,.079,.029,.033,.006,'#8bc4d3');
  kit.box(bag,-.013,.149,.079,.029,.029,.006,'#edbb67');
  // Seated sleeves get separate shoulder caps, racing stripes, compressed elbow and knit cuff.
  for(const s of [-1,1]){
    const elbow=s>0?[.30,.795,.14]:[-.296,.808,.113];
    form(body,[[s*.132,1.051,-.082,.040,.043],[s*.162,1.055,-.082,.067,.072],
      [s*.194,1.055,-.077,.085,.089],[s*.226,1.04,-.047,.106,.102],
      [s*.261,1.002,-.02,.106,.10],[s*.284,.923,.039,.095,.088],
      [s*.293,.856,.095,.09,.083],[...elbow,.078,.078]],cherry);
    seam(body,[[s*.233,1.068,.015],[s*.292,.992,.044],[s*.327,.902,.090],[s*.335,.83,.145]],.012,bone);
    seam(body,[[s*.174,1.088,.020],[s*.223,1.071,.046],[s*.263,1.014,.080],[s*.289,.94,.106]],
      .009,bone);
    const fg=s>0?body:wrist, ex=s>0?elbow[0]:0,ey=s>0?elbow[1]:0,ez=s>0?elbow[2]:0;
    const delta=s>0?[-.054,.100,.206]:[.071,-.130,.146];
    const at=(t,w,d)=>[ex+delta[0]*t,ey+delta[1]*t,ez+delta[2]*t,w,d];
    form(fg,[at(-.19,.082,.078),at(.11,.087,.082),at(.29,.082,.074),at(.39,.087,.079),
      at(.53,.074,.072),at(.86,.066,.059),at(.93,.062,.055)],plum);
    form(fg,[at(.84,.067,.064),at(.94,.069,.059),at(1.03,.055,.053)],ink);
    seam(fg,[at(.64,0,0),at(.82,0,0),at(.97,0,0)].map(([x,y,z])=>[x+s*.048,y+.018,z+.034]),.0036,nickel);
  }
  form(body,[[0,1.057,-.070,.148,.113],[0,1.086,-.069,.116,.102],[0,1.116,-.066,.092,.087],
    [0,1.154,-.062,.077,.078],[0,1.204,-.061,.079,.080],[0,1.246,-.061,.096,.089]],skin,32);
  // An asymmetrical wolf cut. Back locks and sideburns extend past the jaw.
  const crown=kit.mesh(head,sweptCrown(),'#432d3c');crown.material.side=THREE.DoubleSide;
  function lock(points,width,color) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new THREE.BufferGeometry(),pos=[],rgb=[],idx=[],rows=24,cols=10;
    const dye=new THREE.Color(color),mid=new THREE.Color(),gloss=new THREE.Color('#af8490');
    for(let i=0;i<=rows;i++) {
      const t=i/rows,p=curve.getPoint(t),along=curve.getTangent(t).normalize();
      const normal=V(p.x/1.0,(p.y-.211)*.86,(p.z+.025)*1.10).normalize();
      const across=along.clone().cross(normal).normalize(),up=across.clone().cross(along).normalize();
      const widthAt=width*(.19*(1-t)+Math.sin(Math.PI*t**.76)**.73+.012);
      for(let j=0;j<=cols;j++) {
        const u=j/cols*2-1,ridge=1-u*u;
        const groove=.5+.5*Math.cos(11*u+.9*Math.sin(t*4));
        const relief=width*(.26*ridge+.055*groove*ridge-.10*u*u)*Math.sin(Math.PI*t)**.75;
        p.clone().addScaledVector(across,u*widthAt).addScaledVector(up,relief).toArray(pos,pos.length);
        mid.copy(dye).multiplyScalar(.73+.27*ridge).lerp(gloss,.15*groove*ridge*Math.sin(Math.PI*t));
        rgb.push(mid.r,mid.g,mid.b);
        if(i<rows&&j<cols){const k=i*(cols+1)+j;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
      }
    }
    g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    const m=kit.mesh(head,g,'#fffefe');m.material.vertexColors=true;m.material.side=THREE.DoubleSide;
    m.material.roughness=.59;
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const z=-.104+i*.038,j=i*.005;
      const swept=s>0?.059:0, tuck=s>0 ? .044+i*.008 : 0;
      lock([[s*.066,.374,z+.060],[s*(.137+j),.304,z+.032],[s*(.157+j),.213,z-.015-swept],
        [s*(.126+j),.041+i*.012+tuck,z-.056-swept]],.038+i*.001,i%2?'#4c3040':'#382a37');
    }
  }
  for(let i=0;i<7;i++){
    const x=-.122+i*.036;
    lock([[x+.071,.336,-.134],[x+.018,.239,-.169],[x,.112,-.157],[x-.02,.009+Math.abs(x)*.19,-.15]],
      .043,i%2?'#452938':'#322835');
  }
  for(let i=0;i<6;i++){
    const x=-.112+i*.040;
    lock([[.059+i*.006,.402,-.035],[x+.058,.388,.068],[x+.004,.324,.129],
      [x-.046,.209+i*.012,.143]],.042,i===1?'#9c6572':i%2?'#674051':'#432e3e');
  }
  lock([[.072,.408,-.018],[.002,.385,.073],[-.075,.319,.143],[-.118,.238,.149]],.014,'#c8a393');
  // Thin warm-metal browline frames, clear below the eye, small asymmetric chain earring.
  for(const s of [-1,1]){
    seam(head,[[s*.018,.199,.142],[s*.055,.207,.151],[s*.111,.202,.134],[s*.135,.188,.107],
      [s*.150,.181,.014]],.0049,'#493642');
    seam(head,[[s*.020,.195,.142],[s*.035,.165,.144],[s*.086,.158,.144],[s*.115,.169,.129],
      [s*.120,.194,.125]],.0027,nickel);
  }
  seam(head,[[-.023,.197,.144],[-.016,.198,.163],[-.007,.207,.176],[.006,.207,.177],
    [.017,.198,.164],[.023,.197,.144]],.0034,nickel);
  hoop(head,[-.15,.126,.033],.016,nickel);
  seam(head,[[-.15,.112,.033],[-.151,.095,.033],[-.149,.086,.034]],.0025,nickel);
  bead(head,[.155,.166,.007],[.022,.023,.017],'#f0e3d3');
  bead(head,[.175,.167,.007],[.003,.010,.008],'#706976');
  const borrowed=[];let owned=[];
  let face,tapping;
  function attachSkin() {
    face=createHeroHead(); face.name='Listening visitor · face';
    face.getObjectByName('Hero · windswept ink hair')?.removeFromParent();
    owned=shapeVisitorFace(face);
    owned.push(face.getObjectByName('hero-eyes').material);
    face.rotation.y=-Math.PI/2;face.scale.set(.86,.85,.81);head.add(face);borrowed.push(face);
    const phoneHand=createPhoneHand();tapping=createHeroHand(-1,'count');
    tapping.position.set(.077,-.135,.146);tapping.rotation.set(-1.02,-.08,.23);
    phone.add(phoneHand);wrist.add(tapping);borrowed.push(phoneHand,tapping);
  }
  return {attachSkin,blink(v,gaze){poseHeroHead(face,v,0,-gaze*.04);setHeroSmile(face,Math.max(0,gaze*3.7));},
    count(beat,strength){for(let i=0;i<2;i++) tapping.morphTargetInfluences[i]=i===(beat%2)?strength:0;},
    detach(){for(const piece of borrowed)piece.removeFromParent();for(const resource of owned)resource.dispose();}};
}
