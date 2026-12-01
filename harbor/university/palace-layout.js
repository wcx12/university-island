// All dimensions are in the home plot's local coordinates, with the street at +Z.
export const palaceRoom = {
  west:-5.40, east:.55, back:-4.52, front:1.13,
  hinge:-3.30, hingeZ:1.00, leafWidth:1.76, openAngle:3.02,
  chair:{x:-2.52,z:-1.65,height:.55},
  deskApproach:{x:-2.55,z:-.70},
  caseApproach:{x:-3.44,z:-2.61},
};

export function insidePalaceStudy(x,z) {
  return x>palaceRoom.west && x<palaceRoom.east && z>palaceRoom.back && z<palaceRoom.front;
}

export function addPalaceObstacles(kit,plot) {
  const {west,east,back,front,hinge,hingeZ,leafWidth}=palaceRoom;
  const rightJamb=hinge+leafWidth;
  const bounds=(x1,x2,z1,z2)=>kit.block(plot,(x1+x2)/2,(z1+z2)/2,(x2-x1)/2,(z2-z1)/2);
  // Include the depth of the carved plinths beyond the faces of the walls.
  bounds(west-.15,west+.17,back-.14,front+.18);
  bounds(west,east,back-.15,back+.17);
  bounds(west,hinge,front-.13,front+.25);
  bounds(rightJamb,4.75,front-.13,front+.25);
  bounds(east-.14,4.75,back-.13,front);
  bounds(-2.00,-1.10,-2.40,-.61);
  bounds(-3.02,-1.88,-3.26,-2.80);
  const chair=bounds(-3.13,-2.22,-2.00,-1.30);
  chair.name='Home · study chair';
  const floor=bounds(west,east,back,front);
  floor.openToPedestrians=true;
  const jambX=plot.position.x+hinge,jambZ=plot.position.z+hingeZ;
  // Register the whole inward sweep once in the street's spatial index. The
  // narrow phase then tests the actual hinged leaf at its rendered angle.
  const door=bounds(hinge-leafWidth-.15,rightJamb+.15,hingeZ-leafWidth-.15,hingeZ+.15);
  door.name='Home · doorway';
  let cos=1,sin=0;
  door.setAngle=angle=>{cos=Math.cos(angle);sin=Math.sin(angle);};
  function intersects(x,z,radius,cos,sin) {
    const dx=x-jambX,dz=z-jambZ;
    const along=dx*cos-dz*sin;
    const normal=dx*sin+dz*cos;
    return Math.hypot(Math.max(-along,along-leafWidth,0),Math.max(Math.abs(normal)-.09,0))<radius;
  }
  door.blocksCircle=(x,z,radius)=>intersects(x,z,radius,cos,sin);
  door.inSwing=(x,z,radius,from=0,to=palaceRoom.openAngle)=>{
    if (intersects(x,z,radius,Math.cos(from),Math.sin(from)) ||
      intersects(x,z,radius,Math.cos(to),Math.sin(to))) return true;
    const dx=x-jambX,dz=jambZ-z, angle=Math.atan2(dz,dx);
    return angle>=Math.min(from,to) && angle<=Math.max(from,to) && Math.hypot(dx,dz)<leafWidth+radius+.09;
  };
  bounds(5.73,5.97,-2.98,.53);
}
