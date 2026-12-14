import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';

// The watch stays rigid as the wrist bends. It is modelled face up in +Z,
// then rolled partly toward the thumb on the outside of the left forearm.
// The elbow is +Y and the hand is -Y. With the wrist raised, twelve
// points along +X and three toward the fingertips. All views share a dial.
export function watchAngles(time) {
  const hour=time.getHours()%12+time.getMinutes()/60;
  return [-Math.PI/2-Math.PI*hour/6, -Math.PI/2-Math.PI*time.getMinutes()/30];
}

let template, syncHands;
function makeWatch() {
  const positions=[], normals=[], colors=[], indices=[], v=new Vector3();
  function mount(g,color,x=0,y=0,z=0) {
    const {position,normal}=g.attributes,first=positions.length/3;
    const tint=new Color(color);
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i);
      positions.push(v.x+x,v.y+y,v.z+z);
      v.fromBufferAttribute(normal,i);
      normals.push(v.x,v.y,v.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(const i of g.index.array)indices.push(i+first);
    g.dispose();
  }
  const dusk=0x667284, steel=0xb3bfcc, bright=0xeff6ff, gold=0xffc262;
  const tau=2*Math.PI;
  // Brushed links alternate with a narrow polished central row. The strap
  // sits on an ellipse matching the wrist rather than on a straight cylinder.
  const count=24;
  for(let i=2;i<count-1;i++) {
    const a=tau*i/count;
    const x=.036*Math.sin(a),z=.032*Math.cos(a);
    const angle=Math.atan2(x/.036**2,z/.032**2);
    const width=.001+.00765*Math.hypot(Math.cos(a),.89*Math.sin(a));
    mount(new BoxGeometry(width,.026,.0048).rotateY(angle),i%2?steel:0x97a4b4,x,0,z);
    mount(new BoxGeometry(width*.84,.011,.0065).rotateY(angle),i%2?bright:0xd1dce6,x,0,z);
  }
  for(const side of [-1,1]){
    mount(new BoxGeometry(.015,.026,.008).rotateY(side*.49),steel,side*.018,0,.030);
    mount(new BoxGeometry(.014,.011,.006).rotateY(side*.49),bright,side*.018,0,.033);
  }
  function disc(radius,depth,z,c) {
    mount(new CylinderGeometry(radius,radius,depth,36).rotateX(Math.PI/2),c,0,0,z);
  }
  disc(.026,.008,.035,dusk);
  disc(.025,.005,.039,steel);
  mount(new TorusGeometry(.0232,.00245,6,40),bright,0,0,.041);
  disc(.0214,.001,.0417,0x24364b);
  // Index batons, gilt hands and a fluted crown remain legible in close-up.
  for(let i=0;i<12;i++) {
    const a=tau*i/12, major=i%3===0;
    mount(new BoxGeometry(major?.0018:.0012,major?.004:.0025,.0007).rotateZ(-a),
      major?gold:bright,.0178*Math.sin(a),.0178*Math.cos(a),.0426);
  }
  const hands=positions.length/3;
  function hand(length,width,z,tint) {
    mount(new BoxGeometry(width,length,.0007).translate(0,length*.5,0),tint,0,0,z);
  }
  hand(.011,.0027,.043,gold);
  hand(.017,.0017,.0437,bright);
  const extent=(positions.length/3-hands)/2;
  disc(.0024,.001,.044,gold);
  mount(new CylinderGeometry(.003,.003,.0042,10),steel,0,-.026,.036);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const watch=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.37}));
  watch.castShadow=watch.receiveShadow=true;
  watch.name='Hero · left wristwatch';
  watch.rotation.y=Math.PI-.419;
  watch.position.y=-.251;
  // Transform only the hand vertices, always from their pristine coordinates.
  // Reuse the single upload for the walker, cyclist and display figure.
  let shown=null;
  syncHands=()=>{
    const minute=Math.floor(Date.now()/60000);
    if (minute===shown) return;
    shown=minute;
    for (const [j,angle] of watchAngles(new Date(minute*60000)).entries()) {
      const c=Math.cos(angle),s=Math.sin(angle);
      const start=hands+j*extent;
      for (const [attribute,source] of [[geometry.attributes.position,positions],[geometry.attributes.normal,normals]]) {
        for(let i=start;i<start+extent;i++) {
          const x=source[3*i], y=source[3*i+1];
          attribute.setXY(i,c*x-s*y,s*x+c*y);
        }
        attribute.needsUpdate=true;
      }
    }
  };
  syncHands();
  return watch;
}
export function createHeroWatch() {
  template??=makeWatch();
  const copy=template.clone();
  copy.onBeforeRender=syncHands;
  return copy;
}
