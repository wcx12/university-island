import * as THREE from 'three';
import {brickBox} from './academic-masonry.js';
import {halls,footprint} from './campus-plots.js';
import {campusGlazing} from './campus-glazing.js';
import {plantBorder} from './perennial-borders.js';

const stone='#d8cdb9', cap='#f2e6cf', cement='#afa899', iron='#304749', jade='#42655d';
const terracotta='#ad5942', shadow='#2d383c', copper='#ae7e4e';
const fabric=['#d4aa78','#7696a0','#f9ebd7','#ca725d','#516d78','#ebe3b8'];

export function addCampusBlocks(kit,inscription) {
  const {group,box,cylinder,beam,root,obstacles,groundBox}=kit;
  const pane=campusGlazing();
  function face(parent,x,z,angle=0) {
    const g=group(parent);
    g.position.set(x,0,z);g.rotation.y=angle;
    return g;
  }
  function opening(g,x,y,w,h,index,split=true) {
    box(g,x,y,.035,w+.11,h+.115,.104,iron);
    pane(g,x,y,.091,w,h,index);
    if(split) box(g,x,y,.107,.052,h,.06,iron);
    box(g,x,y+h*.25,.104,w,.047,.05,iron);
    box(g,x,y-h/2-.05,.10,w+.22,.08,.27,stone);
  }
  function doors(g,x) {
    box(g,x,1.42,.056,3.37,2.65,.17,iron);
    for(const side of [-1,1]) {
      for(const dx of [.5,1.31]) {
        const w=dx<1?.92:.54;
        pane(g,x+side*dx,1.27,.146,w,2.08,7);
        box(g,x+side*dx,1.23,.16,w,.067,.015,cap);
      }
      box(g,x+side*.135,1.22,.22,.044,.67,.058,copper);
      box(g,x+side*.813,2.515,.16,1.55,.27,.03,jade);
    }
    box(g,x,.081,.35,3.7,.154,1.02,cement);
  }
  // A roof is seen as often as the front elevation from the driving camera.
  function roof(g,w,d,h,kind) {
    box(g,0,h+.01,0,w+.38,.18,d+.38,cap);
    box(g,0,h+.142,0,w-.15,.11,d-.15,'#798784');
    for(const side of [-1,1]){
      box(g,0,h+.28,side*d/2,w+.1,.28,.13,cement);
      box(g,side*w/2,h+.28,0,.13,.28,d,cement);
    }
    const lift=face(g,-w*.29,-d*.14);
    brickBox(lift,0,h+.7,0,2.36,1.26,2.38,kind===0);
    box(lift,0,h+1.39,0,2.6,.16,2.55,stone);
    box(lift,0,h+.71,1.2,1.5,.72,.065,shadow);
    for(let j=0;j<5;j++) box(lift,0,h+.44+j*.135,1.28,1.57,.046,.16,jade);
    for(const z of [-1,1]){
      const rack=face(g,w*.135,z*d*.2);
      rack.position.y=h+.54;rack.rotation.x=.22;
      const span=w*.43;
      box(rack,0,0,0,span,.105,1.48,'#3b545b');
      for(const k of [-.5,-.25,0,.25,.5]) box(rack,k*span,.068,0,.045,.035,1.49,'#849b98');
      for(const k of [-.71,0,.71]) box(rack,0,.066,k,span,.032,.03,'#809595');
      for(const k of [-.4,.4]) box(g,w*.135+k*span,h+.36,z*d*.2-.36,.10,.42,.09,cement);
    }
  }
  function hanging(g,x,y,index) {
    // Folded laundry over one balcony rail, with a shallow return towards
    // the inside. Only a few occupied rooms have a towel or a potted plant.
    const width=.42+.11*(index%3),len=.44+.08*(index%4);
    const cloth=new THREE.PlaneGeometry(width,len,9,3),p=cloth.attributes.position;
    for(let i=0;i<p.count;i++) {
      const t=p.getX(i),s=p.getY(i)/len;
      p.setXYZ(i,t,p.getY(i)+.024*Math.cos(12*t),.036*Math.sin(t*29)+.012*Math.cos(s*7));
    }
    cloth.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({color:fabric[index%fabric.length],roughness:1,side:THREE.DoubleSide});
    const towel=new THREE.Mesh(cloth,mat);
    towel.position.set(x,y-len/2,.80);
    towel.castShadow=towel.receiveShadow=true;g.add(towel);
    box(g,x,y,.735,width,.043,.16,fabric[index%fabric.length]);
  }
  function dorm(g,{w,d},variant) {
    const floors=variant?4:5, storey=2.55, height=.22+floors*storey;
    brickBox(g,0,height/2,0,w,height,d,!variant);
    box(g,0,.39,0,w+.12,.73,d+.12,'#948e83');
    for (const dir of [1,-1]){
      const f=face(g,0,dir*d/2,dir===1?0:Math.PI);
      const front=dir===1;
      for(const s of [-1,1]){
        box(f,s*1.9,height/2,.15,.26,height,.37,stone);
        cylinder(f,s*(w/2-.25),height*.50,.14,.061,.061,height,jade,7);
        for(let i=0;i<floors;i++) {
          const base=i*storey+.23, stride=(w*.5-2.4)/2;
          for(let j=0;j<2;j++) {
            const k=(i*3+j+(s>0?1:5)+variant*2)%8;
            const x=s*(2.15+stride*(j+.5));
            opening(f,x,base+1.32,stride*.76,1.47,k);
            if(!front) continue;
            const bx=x+s*(stride*.36);
            if(i && (k===0 || k===3 || k===4)){
              cylinder(f,bx,base+.36,.38,.15,.11,.24,terracotta,7);
              for(let q=-1;q<=1;q++) beam(f,[bx,base+.45,.38],[bx+.10*q,base+.66-.07*q*q,.37+q*.06],.073,jade);
            }
            if(i && (k===1 || k===5 || k===6)) hanging(f,x-.21*s,base+1.06,i*5+j+(s+1)*2);
            if(!i || k%3===1) {
              box(f,bx,base+.44,.22,.58,.39,.36,'#cabfa6');
              for(let q=0;q<3;q++) box(f,bx,base+.34+q*.09,.41,.46,.032,.03,'#736f63');
            }
          }
          if(i && front) {
            const run=2*stride+.17,cx=s*(2.15+stride);
            box(f,cx,base,.315,run,.144,.96,stone);
            box(f,cx,base+1.02,.707,run,.083,.083,iron);
            box(f,cx,base+.26,.707,run,.043,.042,jade);
            for(let k=0;k<=12;k++) box(f,cx+(k/12-.5)*run,base+.54,.707,.033,.96,.036,iron);
            for(const k of [-1,1]) box(f,cx+k*(run-.08)/2,base+.47,.36,.095,.89,.71,stone);
          }
        }
      }
      for(let i=1;i<floors;i++) {
        const y=i*storey+1.62;
        opening(f,0,y,3.18,2.14,i+variant);
        for(const k of [-.8,.8]) box(f,k,y,.108,.07,2.15,.078,iron);
      }
      doors(f,0);
      if(front) {
        box(f,0,2.84,.94,4.45,.16,2.52,jade);
        box(f,0,2.93,.94,4.58,.079,2.59,cap);
        for(const s of [-1,1]) cylinder(f,s*2.01,1.43,1.89,.074,.095,2.81,iron,8);
        box(f,0,2.77,2.213,3.1,.52,.084,jade);
        inscription(f,variant?'学生公寓 · 二舍':'学生公寓 · 一舍','STUDENT RESIDENCE',2.95,.475,0,2.77,2.26,jade,'#fff4d4');
        // Recessed entry and notice board next to the mail slots.
        box(f,-3.3,1.52,.235,1.67,1.09,.19,iron);
        box(f,-3.3,1.52,.343,1.53,.97,.06,'#b88f63');
        for(let j=0;j<5;j++) box(f,-3.88+j*.285,1.42+Math.sin(j*2)*.15,.386,.23,.5,.016,fabric[j]);
      }
    }
    for(const side of [-1,1]) {
      const end=face(g,side*w/2,0,side*Math.PI/2);
      for(let i=0;i<floors;i++) {
        for(const offset of [-1.15,1.15]) opening(end,offset,1.56+storey*i,1.42,1.48,i+(side+1)*2);
        box(end,0,.3+storey*i,.035,d,.14,.21,stone);
      }
      const id=variant?'02':'01';
      box(end,0,height-1.53,.22,1.52,1.79,.21,jade);
      inscription(end,id,null,1.45,1.7,0,height-1.53,.331,jade,'#f8e7c7');
    }
    roof(g,w,d,height,variant);
  }
  // A red-brick science court seen in long perspective from the teaching
  // block. Glass fins, a lighter west portico and an open bridge mark the axis.
  function faculty(g,{w,d},primary) {
    const levels=primary?4:3, step=3.02,h=levels*step+.24;
    brickBox(g,0,h/2,0,w,h,d,true);
    box(g,0,.32,0,w+.06,.64,d+.06,'#897968');
    for(const spin of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
      const end=Math.abs(spin)===Math.PI/2,wide=end?d:w;
      const f=face(g,Math.sin(spin)*(end?w:d)/2,Math.cos(spin)*(end?w:d)/2,spin);
      const main=primary && spin===0;
      const n=wide>14?6:4, stride=(wide-.74)/n;
      for(let i=0;i<n;i++){
        const x=(i-n/2+.5)*stride;
        if (main && Math.abs(x)<2.6) continue;
        for(let k=0;k<levels;k++) {
          const y=k*step+1.73;
          opening(f,x,y,stride-.34,2.14,(i+3*k)%5===1?1:7);
          box(f,x,y+1.20,.21,stride,.115,.54,stone);
          if (primary) for(const s of [-1,1]) box(f,x+s*stride*.33,y,.207,.075,2.37,.32,copper);
        }
      }
      for(let i=0;i<=n;i++){
        const x=(i-n*.5)*stride;
        if(main && !x)continue;
        brickBox(f,x,h*.5,.19,.27,h,.47,true);
        box(f,x,.6,.24,.37,1.20,.56,stone);
        box(f,x,h-.54,.29,.49,.15,.63,cap);
      }
      for(let k=1;k<levels;k++) box(f,0,k*step+.21,.051,wide,.15,.19,'#cea480');
      box(f,0,h-.28,.21,wide+.29,.31,.86,stone);
      if(!main)continue;
      const bay=face(f,0,.21);
      box(bay,0,h*.5,0,4.6,h,.43,iron);
      for(let k=0;k<levels;k++){
        if(!k) doors(face(bay,0,.3),0);
        else for(let i=-1;i<=1;i++)pane(bay,i*1.49,1.69+k*step,.25,1.44,2.91,7);
      }
      for(const s of [-1,1]) {
        box(bay,s*2.37,h*.5,.52,.42,h+.6,1.3,cap);
        box(bay,s*.745,h*.5,.26,.086,h,.10,jade);
        for(const t of [2.22,3.56]) {
          box(bay,s*t,1.67,1.85,.27,3.25,.31,stone);
          box(bay,s*t,.38,1.85,.41,.67,.43,'#ac9981');
        }
      }
      box(bay,0,3.33,1.18,8.14,.23,2.63,iron);
      box(bay,0,3.52,1.18,8.36,.16,2.74,cap);
      box(bay,0,3.34,2.55,4.13,.84,.18,jade);
      inscription(bay,'理 学 楼','SCIENCES',4,.78,0,3.34,2.65,jade,'#fff4d7');
      box(bay,0,h+.53,.57,5.32,.48,1.43,stone);
      // Real openwork orbital sculpture above the entrance.
      const brass=new THREE.MeshStandardMaterial({color:'#e9be74',roughness:.36,metalness:.46});
      const atom=group(bay);atom.position.set(0,8.40,.89);
      for(let k=0;k<3;k++) {
        const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.63,.052,5,36),brass);
        orbit.scale.y=.39;orbit.rotation.z=k*Math.PI/3;
        orbit.castShadow=true;atom.add(orbit);
      }
      atom.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.32,1),brass));
    }
    roof(g,w,d,h,0);
    if(primary){
      const tower=face(g,w*.32,-d*.19);
      brickBox(tower,0,h+.65,0,3.54,1.43,3.66,true);
      for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
        const post=face(tower,Math.sin(a)*1.49,Math.cos(a)*1.49,a);
        box(post,0,h+1.96,0,2.93,1.14,.13,jade);
        for(let j=-3;j<4;j++) box(post,j*.4,h+1.97,.11,.11,1.23,.18,stone);
      }
      box(tower,0,h+2.59,0,3.64,.21,3.7,cap);
      box(tower,0,h+2.76,0,3.46,.14,3.53,jade);
      cylinder(tower,0,h+3.9,0,.029,.065,2.38,copper);
    }
  }
  function bookshop(g,{w,d}) {
    const h=6.19;
    brickBox(g,0,h*.5,0,w,h,d);
    for(const s of [1,-1]) {
      const f=face(g,0,s*d/2,s===1?0:Math.PI);
      for(let j=-3;j<=3;j++){
        const x=j*2.07;
        opening(f,x,4.55,1.68,1.92,[2,3,1,5,6,0,4][j+3]);
        if(s===-1) {opening(f,x,1.53,1.68,1.97,Math.abs(j)); continue;}
        if(Math.abs(j)===1 || !j)continue;
        box(f,x,1.43,.089,2,2.65,.21,shadow);
        for(let k=0;k<4;k++){
          box(f,x,.40+k*.49,.33,1.89,.07,.37,'#b08963');
          for(let i=0;i<11;i++) {
            const bh=.22+.14*Math.sin(i*2+k)**2;
            box(f,x-.81+i*.16,.45+k*.49+bh*.5,.31,.14,bh,.21,
              ['#e5b56d','#bc735b','#e0d5bb','#769896','#6a7767','#dfc09a'][Math.abs(j+k*13+i*5)%6]);
          }
        }
        box(f,x,2.5,.28,1.82,.27,.21,'#e9c885');
        box(f,x,1.39,.52,.049,2.45,.065,iron);
      }
      if (s===-1)continue;
      doors(f,0);
      for(const side of [-1,1]){
        for(const q of [1.94,2.39,2.84,7.37])box(f,q*side,1.56,.4,.23,3.06,.57,stone);
        for(const q of [2.84,7.08])cylinder(f,q*side,1.46,1.9,.064,.095,2.72,jade,8);
      }
      for(let j=-17;j<=17;j++) {
        const x=j*.434,c=Math.abs(j)%2?'#e7dbb7':'#698e73';
        const sheet=box(f,x,2.858,1.15,.437,.091,2.23,c);
        sheet.rotation.x=.16;
        box(f,x,2.58,2.24,.437,.24,.062,c);
      }
      box(f,0,2.854,2.26,3.6,.74,.18,jade);
      inscription(f,'校园书店','BOOKS  &  STATIONERY',3.53,.68,0,2.86,2.36,jade,'#fff2cd');
    }
    for(const side of [-1,1]) {
      const end=face(g,side*w/2,0,side*Math.PI/2);
      for(const x of [-1.29,1.29])for(const y of [1.49,4.56])opening(end,x,y,2,2.12,side+5);
      const blade=face(end,0,.25);
      box(blade,0,3.04,0,1.42,3.81,.23,jade);
      for (const [i,letter] of ['书','店'].entries())inscription(blade,letter,null,1.3,1.62,0,3.87-i*1.63,.122,jade,'#ffeabc');
    }
    roof(g,w,d,h,1);
  }
  for(const [index,plot] of halls.entries()){
    const g=face(root,plot.x,plot.z,plot.yaw);
    g.name=plot.name;
    if (index===0 || index===4) faculty(g,plot,index===0);
    else if (index<3) dorm(g,plot,index-1);
    else bookshop(g,plot);
    const b=footprint(plot);
    obstacles.push(b);
    groundBox(g,0,.02,0,plot.w+.63,.15,plot.d+.76,cement);
    if(index===4) continue;
    // Mark only solid posts. A person can pass under the canopies.
    const supports=index===0?[2.22,3.56]:index===3?[2.84,7.08]:[2.01];
    for(const u of supports)for(const sign of [-1,1]){
      const pos=g.localToWorld(new THREE.Vector3(sign*u,0,plot.d/2+(index===0?2.06:1.89)));
      obstacles.push({x:pos.x,z:pos.z,halfX:.12,halfZ:.12});
    }
    const apron=groundBox(g,0,.095,plot.d/2+.5,3.94,.17,1.19,stone);
    apron.castShadow=false;
  }
  // A short, glazed first-floor connection spans the service passage.
  box(root,49.5,3.28,-46.5,1.15,.25,3.69,cement);
  box(root,49.5,5.94,-46.5,1.23,.22,3.84,cap);
  for(const side of [1,-1]) {
    const span=face(root,49.5,-46.5+side*1.72,side===1?0:Math.PI);
    opening(span,0,4.59,.96,2.34,7);
  }
  const paving=kit.surfaces.pavers('#d5ccbc');
  function court(x,z,w,d,y=.079) {
    kit.groundPolygon(root,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],y,paving);
  }
  court(16,-30.28,15.6,6.75,.085);
  court(35,-23.94,14.8,4.7);
  court(15,-18.95,19.5,1.65);
  court(26,-24.48,2.02,12.81);
  court(30.1,-24.4,6.2,2.01,.075);
  court(24.55,-29.74,1.49,2.34,.074);
  court(35.24,-46.2,8.05,16.43);
  court(30.02,-46.4,2.43,2.55);
  court(33.01,-40.04,1.98,5.0,.071);
  court(34.19,-54.7,2.31,2.1,.074);
  court(50.4,-39.15,18.93,3.97);
  court(53.2,-34.62,2.23,5.13);
  court(14,6.25,16.3,4.6);
  court(12.52,9.88,2.9,2.74,.074);
  // Seating walls and clipped borders face the crossings, with breaks
  // on the desire lines between the street, racks and the entrances.
  function border(x,z,w,angle=0) {
    const bed=face(root,x,z,angle);
    box(bed,0,.246,0,w,.4,.86,'#a99380');
    box(bed,0,.465,0,w+.12,.116,.97,cap);
    box(bed,0,.53,0,w-.16,.056,.68,'#71644b');
    plantBorder(bed,0,0,w-.18,.67,0,'salvia',231+Math.floor(19*w),.559);
    obstacles.push({x,z,halfX:angle ? .49 : w*.5,halfZ:angle?w*.5:.49});
  }
  border(10.35,-28.65,3.32);border(21.66,-28.65,3.54);
  border(32.92,-43.45,2.94,Math.PI/2);border(32.92,-49.28,3.03,Math.PI/2);
  border(30.5,-23.08,3.55);border(39.5,-23.08,3.55);
  border(17.94,7.99,3.73);border(9.97,7.99,2.15);
}
