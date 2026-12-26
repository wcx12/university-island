import * as THREE from 'three';

// Thin folded leaves share a single coloured mesh, including the reed beds
// and the willows. Their two faces catch different light as the bank curves.
export function plantLakeBank(kit) {
  const {root,beam,cylinder,obstacles}=kit;
  const positions=[], colours=[], colour=new THREE.Color();
  function triangle(a,b,c,tint) {
    positions.push(...a,...b,...c);
    colour.set(tint);
    for(let i=0;i<3;i++) colours.push(colour.r,colour.g,colour.b);
  }
  function leaf(start,tip,width,bearing,fold,tint,back) {
    const middle=start.map((v,i)=>v+(tip[i]-v)*.44);
    const dx=Math.cos(bearing)*width, dz=Math.sin(bearing)*width;
    const left=[middle[0]-dx,middle[1],middle[2]-dz], right=[middle[0]+dx,middle[1],middle[2]+dz];
    middle[1]+=fold;
    triangle(start,left,middle,tint); triangle(left,tip,middle,tint);
    triangle(start,middle,right,back); triangle(middle,tip,right,back);
  }
  function willowCrown(center,h,a,k) {
    const rings=[];
    // Each bough has a rounded crown and a much longer, irregular hanging
    // skirt on its sunward end. The neighbouring crowns overlap at the fork.
    for(const [height,width] of [[.122,.11],[.080,.70],[-.012,1],[-.091,.84],[-.168,.37]]) {
      const ring=[];
      for(let i=0;i<9;i++) {
        const u=i*2*Math.PI/9, tip=Math.max(0,Math.cos(u)), irregular=1+.095*Math.sin(i*2.13+k);
        const radial=Math.cos(u)*width*h*.211*irregular, cross=Math.sin(u)*width*h*.18*irregular;
        const fall=Math.max(0,-height)*h*tip*(.72+.34*Math.sin(i*4.42+k));
        ring.push([center[0]+Math.cos(a)*radial-Math.sin(a)*cross,
          center[1]+height*h-fall,center[2]+Math.sin(a)*radial+Math.cos(a)*cross]);
      }
      rings.push(ring);
    }
    const tones=['#a6b86e','#96ac63','#849e5c','#75985b','#698b55'];
    for(let j=1;j<rings.length;j++) {
      const high=rings[j-1], low=rings[j];
      for(let i=0;i<9;i++) {
        const next=(i+1)%9, shade=Math.min(4,j-1+Number((i*3+k)%7<3));
        triangle(high[i],high[next],low[i],tones[shade]);
        triangle(high[next],low[next],low[i],tones[shade]);
      }
    }
    for(let i=1;i<8;i++) {
      triangle(rings[0][0],rings[0][i+1],rings[0][i],tones[0]);
      triangle(rings[4][0],rings[4][i],rings[4][i+1],tones[4]);
    }
  }
  function willow(x,z,h,turn) {
    const trunk=[x-.08*h,.46*h,z+.035*h], branch=[x-.06*h,.61*h,z];
    beam(root,[x,0,z],trunk,.060*h,'#675b43');
    beam(root,trunk,branch,.043*h,'#726244');
    for(let k=0;k<6;k++) {
      const a=turn+k*2.39996, dx=Math.cos(a), dz=Math.sin(a);
      const bend=[x+dx*.142*h,h*(.72+.047*Math.cos(k)),z+dz*.137*h];
      const crown=[x+dx*.249*h,h*(.77+.065*Math.sin(2*k)),z+dz*.238*h];
      beam(root,k%2?branch:trunk,bend,.028*h,'#7c734e'); beam(root,bend,crown,.019*h,'#7b8156');
      willowCrown(crown,h,a,k);
      for(let n=0;n<5;n++) {
        const b=a+(n-2)*.34, u=Math.cos(b), v=Math.sin(b);
        const start=[crown[0]+u*.063*h,crown[1],crown[2]+v*.050*h];
        const arc=[start[0]+u*h*(.096+.016*(n%2)),start[1]-.112*h,start[2]+v*h*.113];
        const tip=[arc[0]+u*.031*h,h*(.18+.052*((k+2*n)%6)),arc[2]+v*.031*h];
        beam(root,start,arc,.0095*h,'#81965c');
        beam(root,arc,tip,.0049*h,'#91a163');
        for(let j=0;j<5;j++) {
          const f=(j+.1)/5, flip=(j%2?1:-1), spread=.048-.017*f;
          const at=arc.map((p,i)=>p+(tip[i]-p)*f);
          const end=[at[0]+(u*.03-v*spread*flip)*h,at[1]-h*(.076+.029*Math.sin(2*k+j)),at[2]+(v*.03+u*spread*flip)*h];
          leaf(at,end,h*(.020-.008*f),b+.7,h*.009,k%2?'#b3c67a':'#9cae68',k%2?'#9caf69':'#829e61');
        }
      }
    }
    obstacles.push({x,z,halfX:.28,halfZ:.28});
  }
  willow(23.3,-68.0,4.95,.36); willow(48.5,-67.8,5.38,1.7);
  willow(55.5,-84.8,5.12,2.46); willow(32.8,-89.1,5.62,.80);

  for(const [x,z,a] of [[21.4,-77.4,.2],[24.7,-85.9,.5],[37.3,-87.7,-.6],[51.1,-84.5,.5],[51.9,-74.9,.9],[45.9,-69.0,2.2]]) {
    for(let k=0;k<10;k++) {
      const b=a+k*2.39996, dx=Math.cos(b), dz=Math.sin(b);
      const reach=.19+k*.073, base=[x+dx*reach,.096,z+dz*reach];
      const h=.52+.16*(k%4), top=[base[0]+dx*.13,h,base[2]+dz*.13];
      if(k%3===1) {
        beam(root,base,top,.019,'#82915a');
        cylinder(root,top[0],h+.075,top[2],.037,.043,.18,'#785636',8);
      }
      for(let i=0;i<3;i++) {
        const c=b+i*2.01, scale=i===0?1:.77;
        const edge=[base[0]+Math.cos(c)*.29*scale,h*scale,base[2]+Math.sin(c)*.29*scale];
        leaf(base,edge,.043*scale,c+1.15,.13*scale,k%2?'#7c9958':'#638d65','#557d56');
      }
    }
  }

  // Small forked pads shelter the margins; keep the middle of each of the
  // three wildlife photograph compositions open.
  for(const [x,z,count] of [[24.1,-84.9,10],[52.2,-81.5,9],[36.1,-86.8,7],[47.0,-74.3,6]]) {
    for(let j=0;j<count;j++) {
      const a=j*2.39996, r=.42*Math.sqrt(j), cx=x+r*Math.cos(a), cz=z+.73*r*Math.sin(a);
      const size=.172+.037*Math.sin(j*8+x), cog=[cx,.119,cz];
      for(let k=0;k<10;k++) {
        const ang=a+.28+k*.571, next=ang+.571;
        const rim=t=>[cx+size*Math.cos(t),.128+.011*Math.sin(2*t+a),cz+size*.88*Math.sin(t)];
        triangle(cog,rim(next),rim(ang),k<4?'#7c9b6a':'#819e70');
      }
      if(j===2||j===5) for(let k=0;k<14;k++) {
        const b=k*Math.PI*2/7+.39*Math.floor(k/7);
        const r=k<7?.116:.061;
        leaf([cx,.132,cz],[cx+r*Math.cos(b),k<7?.245:.298,cz+r*Math.sin(b)],.044,b+1.57,.024,
          k<7?'#fff1d7':'#ffd9cc',k<7?'#c57383':'#ed9baa');
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  geo.translate(-39,0,78);
  const leaves=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:1}));
  leaves.name='North Lake · willow leaves, reeds and floating pads';
  leaves.position.set(39,0,-78);
  leaves.castShadow=leaves.receiveShadow=true;
  root.add(leaves);
}
