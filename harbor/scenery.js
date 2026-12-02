import * as THREE from 'three';

const palette = {
  pine: ['#3d7061', '#52856b', '#6b9a70'],
  maple: ['#d2854f', '#d9a458', '#a8b46f'],
  willow: ['#65957c', '#8baa74', '#a5b97d'],
  wood: '#9d7251', cream: '#f3e1b8', ink: '#355855', red: '#c86648'
};

// Each ridge is a small triangle mesh. This also supplies the surface height at
// which to plant the timberline so that trees follow the actual rock faces.
function ridge(root, hill, index, random, dressRock) {
  const { x, z, rx, rz, h } = hill;
  const sides = 12;
  const rotation = random() * .5;
  const wobble = Array.from({ length: sides }, () => .88 + random() * .1);
  const rings = [[1, 0], [.73, .25], [.46, .56], [.19, .82]].map(([r, y], k) =>
    Array.from({length:sides}, (_, i) => {
      const a = rotation + i * 2 * Math.PI / sides + .075 * k;
      return [
        x + rx * (Math.cos(a) * wobble[i] * r + k * .024),
        -.095 + h * (y + (k ? (random() - .5) * .105 : 0)),
        z + rz * (Math.sin(a) * wobble[i] * r - k * .021)
      ];
    })
  );
  const rock = [
    ['#94a67a','#9fac81','#90a074'],
    ['#a4a98c','#9da185','#a7a486'],
    ['#b5b39a','#a6aa95','#b8b9a4'],
    ['#d4cdb0','#c6c3a9','#c1bea5'],
  ];
  if(index % 3 === 1) {
    rock[0] = ['#b7ac7a','#b6b382','#b2aa78'];
    rock[1] = ['#b8a17f','#c1aa86','#b69a78'];
    rock[2] = ['#c6a989','#c5b195','#c8ad89'];
  }
  const faces = [], positions = [], colors = [];
  const shade = new THREE.Color();
  function face(a, b, c, band) {
    faces.push([a,b,c]); positions.push(...c,...b,...a);
    shade.set(rock[band][Math.floor(random()*3)]);
    for(let n=0; n<3; n++) colors.push(shade.r,shade.g,shade.b);
  }
  for(let k=0; k<rings.length-1; k++) {
    for(let i=0; i<sides; i++) {
      const j=(i+1)%sides;
      face(rings[k][i], rings[k][j], rings[k+1][i], k);
      face(rings[k][j], rings[k+1][j], rings[k+1][i], k);
    }
  }
  const apex=[x+.105*rx,h,z-.055*rz];
  for(let i=0; i<sides; i++) face(rings[3][i],rings[3][(i+1)%sides],apex,3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  dressRock?.(mesh);
  mesh.castShadow=mesh.receiveShadow=true; root.add(mesh);
  return (px,pz) => {
    for(const [a,b,c] of faces) {
      const dx=px-a[0], dz=pz-a[2];
      const bx=b[0]-a[0], bz=b[2]-a[2], cx=c[0]-a[0], cz=c[2]-a[2];
      const d=bx*cz-cx*bz, u=(dx*cz-dz*cx)/d, v=(bx*dz-bz*dx)/d;
      if(u>=0 && v>=0 && u+v<=1) return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
    }
    return 0;
  };
}

export function addScenery(kit) {
  const {root,group,box,cylinder,stone,shadow,random,obstacles,isLand,isClear,landContours,hills} = kit;
  const moving = new THREE.Group();
  moving.name = 'Coastal weather';
  root.parent.add(moving);
  const gulls = [];
  const {wood,cream,ink,red} = palette;
  const block = (x,z,w,d) => obstacles.push({x,z,halfX:w/2,halfZ:d/2});

  function tree(x,z,y,h,kind) {
    if(y < .08) shadow(root,x+.14,z+.10,h*.23,h*.17);
    if (!kit.addTree) cylinder(root,x,y+h*.25,z,h*.042,h*.065,h*.5,wood,7);
    if(kind==='pine') {
      const angle=random()*Math.PI;
      if (kit.addTree) kit.addTree(x,y,z,h,kind,angle);
      else for(const [level,rx,ht,color] of [[.54,.30,.68,0],[.77,.22,.58,1],[.96,.14,.39,2]]) {
        const crown=cylinder(root,x,y+h*level,z,0,h*rx,h*ht,palette.pine[color],7);
        crown.rotation.y=angle+.2*color;
      }
    } else {
      const shades=palette[kind];
      let rotation=0;
      for(const [a,dy,s] of [[.12,.57,.82],[2.15,.66,.87],[4.4,.72,.84],[1.85,.92,.67]]) {
        const px=x+Math.cos(a)*h*(dy>.9?.03:.15), pz=z+Math.sin(a)*h*(dy>.9?.03:.15);
        const tone=shades[Math.floor(random()*3)], angle=random()*6;
        rotation+=Math.sin(angle+a);
        if (!kit.addTree) stone(px,y+h*dy,pz,h*s*.31,h*s*.40,h*s*.33,tone,angle);
      }
      if (kit.addTree) kit.addTree(x,y,z,h,kind,rotation);
    }
    if(y<.1) block(x,z,h*.13,h*.13);
  }
  for(const [i,hill] of hills.entries()) {
    const surface=ridge(root,hill,i,random,kit.dressRock);
    for(let j=0; j<Math.min(17,Math.ceil((hill.rx+hill.rz)/1.8)); j++) {
      const a=random()*2*Math.PI, r=.27+random()*.53;
      const x=hill.x+Math.cos(a)*r*hill.rx, z=hill.z+Math.sin(a)*r*hill.rz;
      const y=surface(x,z);
      if(y<hill.h*.07 || y>hill.h*.74) continue;
      tree(x,z,y-.12,2.1+random()*2.9, j%4 ? 'pine':'willow');
    }
  }
  function clear(x,z,radius) {
    if(!isClear(x,z,radius)) return false;
    return !hills.some(h=>Math.hypot((x-h.x)/(h.rx+radius),(z-h.z)/(h.rz+radius))<1);
  }
  for(const contour of landContours) {
    const xs = contour.map(([x])=>x), zs=contour.map(([,z])=>z);
    const xmin=Math.min(...xs),zmin=Math.min(...zs),width=Math.max(...xs)-xmin,depth=Math.max(...zs)-zmin;
    const groves=[];
    for(let trial=0;trial<160 && groves.length<Math.min(14,width*depth/360);trial++) {
      const x=xmin+random()*width, z=zmin+random()*depth;
      if(!clear(x,z,2.4) || groves.some(([a,b])=>Math.hypot(x-a,z-b)<12)) continue;
      groves.push([x,z]); const style=x>22 ? 'maple' : z>10 ? 'willow':'pine';
      for(let i=0;i<8;i++) {
        const a=random()*Math.PI*2, r=i===0?0:1.2+random()*4.2;
        const px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r*.66;
        if(!clear(px,pz,1.6)) continue;
        tree(px,pz,0,2.3+random()*3.6, i%5 ? style:'pine');
      }
      for(let i=0;i<3;i++) {
        const a=random()*Math.PI*2, s=.4+random()*.6;
        const px=x+Math.cos(a)*4.8,pz=z+Math.sin(a)*2.8;
        if(clear(px,pz,s)) stone(px,s*.14,pz,s*.92,s*.49,s*.63,'#a4a791');
      }
    }
  }

  const sailboats=[];
  function sailboat(x,z,scale) {
    const g=group();g.position.set(x,-1.96,z);g.scale.setScalar(scale);g.rotation.y=random()*1.5;
    const hullShape=new THREE.Shape([[-.57,-1.25],[.57,-1.25],[.73,.35],[.50,1.02],[0,1.65],[-.5,1.02],[-.73,.35]].map(([u,v])=>new THREE.Vector2(u,v)));
    const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape,{depth:.37,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:'#698b83'}));
    hull.rotation.x=-Math.PI/2; hull.castShadow=true;g.add(hull);
    box(g,0,.39,0,.8,.12,1.6,cream);
    cylinder(g,0,1.81,0,.046,.062,3.24,wood,7);
    const sailShape=new THREE.Shape([new THREE.Vector2(.02,.78),new THREE.Vector2(1.36,.82),new THREE.Vector2(.02,3.38)]);
    const sail=new THREE.Mesh(new THREE.ShapeGeometry(sailShape),new THREE.MeshStandardMaterial({color:'#fff1c4',side:THREE.DoubleSide}));
    sail.rotation.y=-.48; g.add(sail);
    const jibShape=new THREE.Shape([new THREE.Vector2(-.06,.91),new THREE.Vector2(-.85,1.03),new THREE.Vector2(-.06,2.79)]);
    const jib=new THREE.Mesh(new THREE.ShapeGeometry(jibShape),new THREE.MeshStandardMaterial({color:'#cf7658',side:THREE.DoubleSide}));
    jib.rotation.y=.39;g.add(jib);
  }
  for(const coast of landContours) {
    let placed=false;
    for(let i=0;i<coast.length;i+=2) {
      const [ax,az]=coast[i], [bx,bz]=coast[(i+1)%coast.length];
      const length=Math.hypot(bx-ax,bz-az);
      if(length<1) continue;
      for(const sign of [-1,1]) {
        const nx=sign*(bz-az)/length, nz=sign*(ax-bx)/length;
        const x=(ax+bx)/2+nx*7.5,z=(az+bz)/2+nz*7.5;
        if(isLand(x,z) || isLand(x+nx*4,z+nz*4) || isLand(x-nx*3,z-nz*3) || kit.roadDistance(x,z)<8) continue;
        if(!placed && sailboats.length<4 && !sailboats.some(([u,v])=>Math.hypot(x-u,z-v)<22)) {
          sailboat(x,z,.9+random()*.35);sailboats.push([x,z]);placed=true;
        } else if(i%6===0) {
          for(let j=0;j<3;j++) {
            const size=.5+random()*.9, offset=j*1.1;
            stone(x+offset*nx,-2+size*.18,z+offset*nz,size*.77,size*.76,size,'#9da397');
          }
        } else if(i%6===2) {
          cylinder(root,x,-1.86,z,.22,.36,.56,red,8);
          cylinder(root,x,-1.49,z,.15,.22,.22,cream,8);
          cylinder(root,x,-1.25,z,.055,.09,.32,ink,6);
        }
        break;
      }
    }
  }
  // One folded wing silhouette per bird; the few coastal flocks stay over water.
  const wings = new THREE.BufferGeometry();
  wings.setAttribute('position', new THREE.Float32BufferAttribute([
    -1.02,.13,.1, -.43,.24,0, 0,0,.18, -.43,.24,0, 0,0,-.11, 0,0,.18,
    0,0,.18, .43,.24,0, 1.02,.13,.1, 0,0,.18, 0,0,-.11, .43,.24,0
  ],3));
  const feathers = new THREE.MeshBasicMaterial({color:'#fff2d4',side:THREE.DoubleSide});
  for(const [i,anchor] of sailboats.entries()) {
    for(let j=0;j<2;j++) {
      const bird=new THREE.Mesh(wings,feathers);
      bird.scale.setScalar(.65+random()*.25);
      moving.add(bird);
      gulls.push({bird,anchor,phase:i*.9+j*.57, radius:3+j*1.4});
    }
  }
  function animate(elapsed) {
    for(const {bird,anchor,phase,radius} of gulls) {
      const a=elapsed*.18+phase;
      bird.position.set(anchor[0]+radius*Math.cos(a),3.5+phase*.43+.16*Math.sin(2*a),anchor[1]+radius*Math.sin(a));
      bird.rotation.set(0,-a+.22,.16*Math.sin(a));
    }
  }
  animate(0);
  return animate;
}
