import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {planPoint} from './hillside-envelope.js';

// Both rails follow the actual corner of the main suite's glazing. The side
// one ends at the headwall, before the bath; the long one ends at the lounge.
const [cornerX,cornerZ]=planPoint(208,300);
const [loungeEnd]=planPoint(314,300);
const railHeight=3.385,hemHeight=.202;
const rails=[
  {name:'front',x:cornerX+.16,z:cornerZ+.132,dx:1,dz:0,nx:0,nz:1,length:loungeEnd-cornerX-.25},
  {name:'side',x:cornerX+.132,z:cornerZ+.22,dx:0,dz:1,nx:1,nz:0,length:-7.94-cornerZ-.22},
];

// Only the narrow strip actually occupied by the fabric is solid. Furniture
// stays accessible from the room side in both curtain positions.
export const curtainClearance=rails.map(({x,z,dx,dz,nx,nz,length})=>[
  Math.min(x,x+dx*length)-nx*.10,Math.max(x,x+dx*length)+nx*.11,
  Math.min(z,z+dz*length)-nz*.10,Math.max(z,z+dz*length)+nz*.11,
]);

function wovenSheer() {
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const warp=x%4===0, weft=y%5===0;
    const knot=(warp&&weft?1:0), index=(y*size+x)*4;
    const fleck=2.5*Math.sin(x*3.717+y*1.73)+2*Math.sin(y*1.25+x*.19);
    const shade=246-7*Number(warp)-4*Number(weft)+fleck;
    data[index]=shade;data[index+1]=shade-2;data[index+2]=shade-7;
    data[index+3]=180+26*Number(warp)+20*Number(weft)+12*knot;
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
  const fabric=new THREE.MeshLambertMaterial({color:'#fff7e9',map,transparent:true,opacity:.98,
    depthWrite:false,side:THREE.DoubleSide,vertexColors:true,emissive:'#b4a490',emissiveIntensity:.29});
  fabric.forceSinglePass=true;fabric.name='Primary suite · warm ivory linen voile';
  return fabric;
}

function curtainPanel(rail,right,fabric) {
  const mesh=new THREE.BufferGeometry(),closed=[],gathered=[],uv=[],color=[],indices=[];
  const width=rail.length/2,folds=Math.round(width/.32),columns=folds*8;
  // Tight rows at both ends describe the doubled header, stitching and hem.
  const rows=[0,.014,.040,.055,.064,.079,.19,.36,.55,.74,.86,.943,.953,.977,1];
  for(let row=0;row<rows.length;row++) for(let col=0;col<=columns;col++) {
    const u=col/columns,v=rows[row],direction=right?-1:1;
    const interlock=Math.sin(Math.PI*u),angle=u*folds*Math.PI*2;
    const drift=(.17*Math.sin(u*8+v*3.6)+.10*Math.sin(u*14.1-v*2.4))*v*interlock;
    const pleat=Math.cos(angle+drift);
    const wave=pleat+.08*Math.cos(2*angle+.4);
    const sag=v*(.025+.019*Math.cos(u*4.3+v))*(1-pleat)*.5;
    const y=THREE.MathUtils.lerp(railHeight-.032,hemHeight,v)-sag*Math.sin(Math.PI*v)
      +v**6*(.015+.009*Math.cos(angle*.53+v));
    for(const [vertices,open] of [[closed,false],[gathered,true]]) {
      // Each fold keeps its depth as the carriers bunch along the rail.
      // Smaller pitch gives the gathered cloth a pleated edge rather than
      // flattening the same broad wave into a sliver.
      const run=open?Math.max(.49,width*.18):width+.019;
      const billow=(open?.018:.036)*Math.sin(Math.PI*v)*Math.sin(u*4.4+.35);
      const across=direction*u*run+(right?rail.length:0)
        +direction*v*v*interlock*.027*Math.sin(angle*.45);
      const normal=wave*(open?.066:.047)*(1+.19*Math.sin(Math.PI*v))+billow+(right?.012:-.012);
      vertices.push(rail.x+rail.dx*across+rail.nx*normal,y,rail.z+rail.dz*across+rail.nz*normal);
    }
    uv.push(u*width/.20,v*3.18/.19);
    const seam=(v>=.04&&v<=.064)||(v>=.943&&v<=.953);
    const selvedge=u>.989 || u<.011;
    const shade=.89+.162*Math.cos(angle+.65);
    const value=shade*(seam?.65:selvedge?.80:1);
    color.push(value,value*.990,value*.971);
    if(row+1<rows.length && col<columns) {
      const a=row*(columns+1)+col,b=a+1,c=a+columns+1,d=c+1;
      indices.push(a,c,b,b,c,d);
    }
  }
  mesh.setIndex(indices);
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(closed,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  mesh.computeVertexNormals();
  // Endpoint normals are evaluated from their folded geometry once. Three
  // blends these GPU targets during travel without rebuilding a grid per frame.
  const openState=new THREE.BufferGeometry();
  openState.setIndex(mesh.index);openState.setAttribute('position',new THREE.Float32BufferAttribute(gathered,3));
  openState.computeVertexNormals();
  mesh.morphAttributes.position=[openState.attributes.position];
  mesh.morphAttributes.normal=[openState.attributes.normal];
  mesh.computeBoundingSphere();openState.dispose();
  const curtain=new THREE.Mesh(mesh,fabric);
  curtain.name='Bedroom sheer · '+rail.name+' · '+(right?'right':'left');
  // Broad facade batches sort by their shared centre. A bedroom visitor
  // initially sees fabric in front of the glass.
  curtain.renderOrder=2;curtain.castShadow=false;curtain.receiveShadow=true;
  return curtain;
}

function trackHardware(parent) {
  const hardware=new THREE.Group();hardware.name='Primary suite · inset champagne curtain tracks';
  const box=new THREE.BoxGeometry();
  const champagne=new THREE.MeshStandardMaterial({color:'#aa9480',metalness:.62,roughness:.32});
  const channel=new THREE.MeshStandardMaterial({color:'#51493f',metalness:.30,roughness:.50});
  function part(r,along,y,width,height,depth,material) {
    const mesh=new THREE.Mesh(box,material);
    mesh.scale.set(width,height,depth);
    mesh.rotation.y=-Math.atan2(r.dz,r.dx);
    mesh.position.set(r.x+along*r.dx,y,r.z+along*r.dz);
    mesh.castShadow=false;hardware.add(mesh);
  }
  for(const rail of rails) {
    part(rail,rail.length/2,railHeight+.019,rail.length+.073,.046,.091,champagne);
    part(rail,rail.length/2,railHeight-.006,rail.length,.018,.028,channel);
    for(const along of [-.019,rail.length+.019]) part(rail,along,railHeight+.008,.038,.069,.113,champagne);
  }
  parent.add(hardware);batchStatic(hardware);
  box.dispose();champagne.dispose();channel.dispose();
}

export function createBedroomCurtains(parent) {
  trackHardware(parent);
  const fabric=wovenSheer(),panels=[];
  for(const rail of rails) for(const right of [false,true]) {
    const panel=curtainPanel(rail,right,fabric);parent.add(panel);panels.push(panel);
  }
  let travel=1,target=1,aperture=1;
  function pose(value) {
    travel=value;aperture=value*value*(3-2*value);
    for(const panel of panels) panel.morphTargetInfluences[0]=aperture;
  }
  pose(travel);
  return {
    isOpen:()=>target===1,aperture:()=>aperture,
    setOpen(open,immediate=false) {target=open?1:0;if(immediate)pose(target);},
    update(dt,reduced=false,camera) {
      if(camera && parent.visible) {
        const view=camera.matrixWorld.elements,room=parent.matrixWorld.elements;
        const dx=view[12]-room[12],dz=view[14]-room[14];
        const x=dx*room[0]+dz*room[2],z=dx*room[8]+dz*room[10];
        // When viewed from the pool, the glass must reflect in front of the
        // fabric. Judge each face separately at the corner's oblique angles.
        for(let i=0;i<rails.length;i++) {
          const rail=rails[i],order=(x-rail.x)*rail.nx+(z-rail.z)*rail.nz<0?-1:2;
          panels[i*2].renderOrder=panels[i*2+1].renderOrder=order;
        }
      }
      if(travel===target) return;
      const step=reduced?1:Math.max(0,dt)/2.65;
      pose(target>travel?Math.min(target,travel+step):Math.max(target,travel-step));
    },
  };
}
