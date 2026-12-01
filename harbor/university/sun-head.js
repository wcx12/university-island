import * as THREE from 'three';

// Sections are measured from the base of the neck. All the smaller features
// sit on this same curved surface, so they remain attached in profile.
export function sculptSunHead(head,{add,shell,oval,stroke,geometries}) {
  const skin='#e7b58a', ink='#392a27';
  const rings=[
    [.012,.060,.103,.081],[.045,.122,.143,.077],[.091,.175,.174,.070],
    [.148,.223,.204,.062],[.223,.266,.224,.048],[.297,.289,.226,.039],
    [.382,.296,.225,.030],[.470,.295,.222,.017],[.550,.285,.219,.002],
    [.614,.244,.187,-.012],[.669,.150,.138,-.015],[.687,.054,.065,-.016]
  ];
  shell(head,skin,rings,28);
  function section(y) {
    let i=1;
    while (i<rings.length-1 && rings[i][0]<y) i++;
    const [y0,w0,d0,z0]=rings[i-1], [y1,w1,d1,z1]=rings[i];
    const t=THREE.MathUtils.clamp((y-y0)/(y1-y0),0,1);
    const w=THREE.MathUtils.lerp(w0,w1,t), d=THREE.MathUtils.lerp(d0,d1,t);
    return [w,d,THREE.MathUtils.lerp(z0,z1,t)];
  }
  function depth(x,y) {
    const [w,d,z]=section(y);
    return z+d*Math.sqrt(Math.max(0,1-(x/w)**2));
  }
  function surface(color,points,faces) {
    const g=new THREE.BufferGeometry().setFromPoints(points);
    g.setIndex(faces);g.computeVertexNormals();geometries.add(g);return add(head,g,color,0,0,0);
  }
  function onFace(x,y,h=0) {return new THREE.Vector3(x,y,depth(x,y)+h);}
  function ellipse(color,x,y,rx,ry,lift) {
    const p=[onFace(x,y,lift)],f=[];
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      p.push(onFace(x+rx*Math.cos(a),y+ry*Math.sin(a),lift));f.push(0,j+1,(j+1)%24+1);
    }
    surface(color,p,f);
  }
  function eyeStrip(side,color,lift,top,bottom) {
    const p=[],f=[];
    for(let j=0;j<=14;j++){
      const t=j/14,x=side*(.045+.155*t), y=.307+.014*t;
      p.push(onFace(x,y+bottom(t),lift),onFace(x,y+top(t),lift));
      if(j>0) {
        const a=2*j-2;
        if(side>0) f.push(a,a+2,a+1,a+1,a+2,a+3);
        else f.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
    surface(color,p,f);
  }
  for(const s of [-1,1]) {
    const ear=oval(head,skin,s*.279,.248,.002,.053,.083,.054);
    ear.rotation.z=-s*.19;
    oval(head,'#c5876c',s*.313,.258,.026,.021,.043,.021);
    oval(head,skin,s*.31,.24,.042,.014,.023,.012);
    const arch=t=>Math.sin(Math.PI*t)**.85;
    eyeStrip(s,'#f5ddbb',.0035,t=>.030*arch(t),t=>-.023*arch(t));
    ellipse('#735033',s*.116,.315,.031,.024,.0055);
    ellipse('#342a23',s*.116,.316,.016,.020,.0065);
    ellipse('#fff0d0',s*.116-.006,.327,.006,.005,.0074);
    eyeStrip(s,ink,.009,t=>.037*arch(t),t=>.023*arch(t));
    eyeStrip(s,'#463128',.003,t=>.075+.022*arch(t),t=>.074+.006*arch(t));
  }
  // The root of the nose blends into the brow while its tip and wings meet above the lip.
  const nose=[],noseFaces=[];
  const ridge=[[.184,.024,0],[.197,.041,.020],[.210,.043,.043],[.224,.039,.055],
    [.239,.033,.044],[.262,.031,.029],[.293,.029,.018],[.333,.027,.007],[.365,.025,0]];
  for(const [y,w,h] of ridge){
    for(let i=0;i<=10;i++){
      const x=w*(i-5)/5;
      nose.push(onFace(x,y,.001+h*(1-(x/w)**2)**1.2));
    }
  }
  for(let j=0;j<ridge.length-1;j++) for(let i=0;i<10;i++) {
    const k=j*11+i;noseFaces.push(k,k+1,k+11,k+1,k+12,k+11);
  }
  surface(skin,nose,noseFaces);
  const lips=[],lipFaces=[],teeth=[],toothFaces=[];
  for(let i=0;i<=18;i++){
    const t=i/18, x=-.082+.164*t, curve=Math.sin(Math.PI*t), y=.136+.018*t-.004*curve;
    lips.push(onFace(x,y-.029*curve,.004),onFace(x,y,.003));
    teeth.push(onFace(x,y-.009*curve,.0065),onFace(x,y-.001*curve,.0065));
    if(i){
      const a=2*i-2;lipFaces.push(a,a+2,a+1,a+1,a+2,a+3);toothFaces.push(a,a+2,a+1,a+1,a+2,a+3);
    }
  }
  surface('#824b3a',lips,lipFaces);surface('#f6dabc',teeth,toothFaces);

  // Gentle bends around the temples leave the eyes visible through the thin round rims.
  const wire=new THREE.TorusGeometry(.105,.0064,6,32); geometries.add(wire);
  for(const s of [-1,1]) {
    const rim=add(head,wire,'#925f37',s*.119,.313,.275);
    rim.scale.y=.93;rim.rotation.y=s*.24;
    stroke(head,'#a66c42',[s*.219,.335,.253],[s*.292,.337,.052],.0066);
    stroke(head,'#614738',[s*.292,.337,.052],[s*.3,.303,-.036],.007);
    oval(head,'#e0aa65',s*.22,.333,.250,.011,.010,.009);
  }
  stroke(head,'#a56a3d',[-.018,.327,.298],[0,.339,.304],.0063);
  stroke(head,'#a56a3d',[0,.339,.304],[.018,.327,.298],.0063);

  // A continuous dark undercut supports wavy, overlapping locks. Its hairline
  // rises above the eyes at the part and descends to a short, uneven nape.
  const cap=[],indices=[], count=28, layers=11;
  for(let j=0;j<=layers;j++){
    const t=j/layers, p=t*Math.PI*.5, r=Math.cos(p);
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count, front=Math.max(0,Math.cos(a));
      const line=.237+.280*front**.88+.036*Math.sin(a*4+.3)*front+.047*(1-front)*Math.sin(a)**2;
      const y=line+(.747-line)*Math.sin(p);
      const [w,d,cz]=section(y);
      const follow=1-THREE.MathUtils.smoothstep(y,.686,.724);
      const sw=Math.max(.307*r,(w+.012)*follow), sd=Math.max(.232*r,(d+.012)*follow);
      cap.push(new THREE.Vector3(-.022*t*(1-follow)+sw*Math.sin(a),y,
        THREE.MathUtils.lerp(-.018,cz,follow)+sd*Math.cos(a)));
      if(j<layers){const k=j*count+i,next=j*count+(i+1)%count;indices.push(k,next,k+count,next,next+count,k+count);}
    }
  }
  surface('#392b27',cap,indices);
  function lock(color,keys,width,depth) {
    const spine=new THREE.CatmullRomCurve3(keys.map(p=>new THREE.Vector3(...p)));
    const vertices=[],faces=[], lanes=6, steps=9;
    for(let j=0;j<=steps;j++){
      const t=j/steps, c=spine.getPoint(t), tangent=spine.getTangent(t);
      const outward=new THREE.Vector3(c.x,c.y-.458,c.z+.025).normalize();
      const across=tangent.clone().cross(outward).normalize();
      const normal=across.clone().cross(tangent).normalize();
      const taper=.025+.975*Math.sin(Math.PI*(.12+.88*t))**.67;
      for(let i=0;i<lanes;i++){
        const a=i*2*Math.PI/lanes;
        vertices.push(c.clone().addScaledVector(across,width*taper*Math.cos(a)).addScaledVector(normal,depth*taper*Math.sin(a)));
        if(j<steps){
          const k=j*lanes+i,next=j*lanes+(i+1)%lanes;
          faces.push(k,k+lanes,next,next,k+lanes,next+lanes);
        }
      }
    }
    surface(color,vertices,faces);
  }
  // The part is slightly off centre: the long left sweep forms the silhouette,
  // while one loose lock on the right curves back towards the spectacles.
  lock('#523b30',[[.091,.698,-.068],[.034,.764,.014],[-.105,.750,.107],[-.219,.646,.187],[-.303,.497,.151],[-.318,.407,.108]],.085,.030);
  lock('#473129',[[.095,.690,-.019],[.046,.742,.095],[-.042,.691,.194],[-.173,.598,.248],[-.236,.459,.206],[-.197,.407,.197]],.080,.036);
  lock('#594033',[[.091,.693,.015],[.075,.709,.132],[.018,.637,.247],[-.008,.544,.265],[.019,.472,.264],[.063,.442,.247]],.062,.028);
  lock('#3d2d28',[[.106,.694,.030],[.080,.659,.173],[.087,.590,.216],[.131,.516,.238],[.128,.472,.232]],.048,.026);
  lock('#48352d',[[.110,.695,-.028],[.180,.703,.069],[.255,.598,.156],[.288,.471,.156],[.254,.372,.156]],.075,.032);
  lock('#543c32',[[.119,.690,-.079],[.227,.645,-.042],[.293,.535,.009],[.322,.441,-.009],[.320,.382,-.033]],.060,.034);
  lock('#523a30',[[.062,.732,.059],[-.035,.722,.178],[-.121,.637,.238],[-.168,.554,.247],[-.218,.516,.226]],.042,.018);
  lock('#43312b',[[.061,.703,.131],[.002,.647,.223],[-.032,.548,.260],[-.010,.483,.247],[.012,.460,.236]],.032,.015);
  lock('#674b3b',[[.076,.751,-.014],[-.027,.765,.060],[-.128,.716,.148],[-.199,.629,.206]],.016,.010);
  lock('#594032',[[.131,.686,.054],[.204,.654,.128],[.247,.562,.158],[.255,.501,.154]],.014,.010);
  for(const s of [-1,1]){
    lock('#49352d',[[.026,.720,-.107],[s*.157,.686,-.164],[s*.262,.554,-.161],[s*.285,.398,-.118],[s*.277,.310,-.082]],.072,.031);
    lock('#40302a',[[.044,.725,-.093],[s*.069,.696,-.206],[s*.120,.569,-.254],[s*.151,.404,-.239],[s*.148,.242,-.209]],.070,.026);
  }
}
