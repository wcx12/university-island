// Both the pool and glazing use the same directional grade on their outdoor
// panorama. The warm dawn horizon faces east, opposite the captured sunset.
export const terraceSkyGrade=`
  uniform float estateNight,estateDawn;
  vec3 gradeTerraceSky(vec3 color,vec3 direction) {
    color*=mix(vec3(1.),vec3(.18,.24,.36),estateNight);
    if(estateDawn>0.) {
      float east=smoothstep(-.42,.95,dot(direction,normalize(vec3(135.,7.,-118.))));
      float horizon=exp(-5.*abs(direction.y-.06));
      float luminance=dot(color,vec3(.2126,.7152,.0722));
      color=mix(color,luminance*vec3(.76,.80,.95),.63)*.81;
      color+=horizon*east*vec3(.245,.094,.034);
    }
    return color;
  }`;

// Ray intersections use the stepped glazed faces and overhangs of the two
// wings. Their elevations are the estate's own orthographic photographs, so
// the columns, indoor lighting and headboard stay aligned as the visitor moves.
export const poolReflectionShader=`
  ${terraceSkyGrade}
  uniform sampler2D poolPanorama, poolElevation;
  uniform float panoramaReady, elevationReady, sunset, blueHour;
  uniform vec2 estateOrigin;

  // Each ray retains its nearest intersection. The slab under a projecting
  // balcony is visible from below, particularly when lying at the water's edge.
  void estateBox(vec3 p, vec3 ray, vec3 invRay, vec3 low, vec3 high, inout float nearest, inout vec3 normal) {
    vec3 a=(low-p)*invRay, b=(high-p)*invRay;
    vec3 nearWalls=min(a,b), farWalls=max(a,b);
    float start=max(max(nearWalls.x,nearWalls.y),nearWalls.z);
    float end=min(min(farWalls.x,farWalls.y),farWalls.z);
    if(start<=.014 || start>nearest || end<start) return;
    nearest=start;
    if(nearWalls.x>nearWalls.z && nearWalls.x>nearWalls.y) normal=vec3(-sign(ray.x),0.,0.);
    else if(nearWalls.z>nearWalls.y) normal=vec3(0.,0.,-sign(ray.z));
    else normal=vec3(0.,-sign(ray.y),0.);
  }

  vec3 reflectedEstate(vec3 p,vec3 ray,vec3 skyTint) {
    // The same recorded landscape used by the low-iron picture windows.
    vec3 offset=p-vec3(-9.5,1.85,-13.2);
    float b=dot(offset,ray);
    vec3 dir=normalize(offset+ray*max(.1,-b+sqrt(max(.001,b*b+1444.-dot(offset,offset)))));
    vec2 uv=vec2(.5+atan(dir.z,dir.x)*.1591549431,.5+asin(clamp(dir.y,-1.,1.))*.3183098862);
    vec3 outdoor=skyTint;
    if(panoramaReady>.5) outdoor=texture2D(poolPanorama,uv).rgb;
    outdoor*=mix(vec3(1.),vec3(.31,.42,.66),blueHour);
    outdoor=gradeTerraceSky(outdoor,dir);
    if(elevationReady<.5) return outdoor;
    vec3 invRay=1./(sign(ray)*max(abs(ray),vec3(.00001))+vec3(.0000001));
    float nearest=1000.;
    vec3 normal=vec3(0.);
    estateBox(p,ray,invRay,vec3(-13.87,.18,-12.23),vec3(-.10,3.89,1.13),nearest,normal);
    estateBox(p,ray,invRay,vec3(-15.33,4.34,-13.87),vec3(2.72,7.70,1.13),nearest,normal);
    estateBox(p,ray,invRay,vec3(-17.89,3.90,-15.15),vec3(2.64,4.99,1.13),nearest,normal);
    estateBox(p,ray,invRay,vec3(-17.94,7.66,-15.15),vec3(2.64,7.97,1.13),nearest,normal);
    estateBox(p,ray,invRay,vec3(9.02,.18,-10.59),vec3(18.96,3.9,-2.12),nearest,normal);
    estateBox(p,ray,invRay,vec3(7.74,4.34,-21.07),vec3(16.39,7.50,-7.32),nearest,normal);
    estateBox(p,ray,invRay,vec3(6.55,3.90,-23.81),vec3(16.51,4.99,-10.59),nearest,normal);
    estateBox(p,ray,invRay,vec3(5.39,7.45,-23.81),vec3(16.51,7.78,-10.59),nearest,normal);
    if(nearest>=1000.) return outdoor;
    vec3 hit=p+nearest*ray;
    if(normal.y<-.5) {
      // The dark cedar underside receives indirect light. Sub-pixel boards
      // should not alias into fine bright rings on the moving water.
      float width=fwidth(hit.x)*20.;
      float board=cos(hit.x*20.)*(1.-smoothstep(.35,2.8,width));
      vec3 cedar=mix(vec3(.21,.151,.112),vec3(.085,.057,.044),blueHour);
      return cedar*(1.+.042*board)*mix(1.,.32,estateNight);
    }
    if(normal.x>0. || normal.z>0. || normal.y>0.) return outdoor;
    float side=normal.x<-.5?1.:0.;
    float u=side>.5?(hit.z+30.)/32.:(26.-hit.x)/47.;
    vec2 coord=clamp(vec2(u,(hit.y+.04)/10.04),vec2(.0015),vec2(.9985))*.5;
    coord.x+=side*.5;
    vec4 day=texture2D(poolElevation,coord+vec2(0.,.5),.9);
    vec4 night=texture2D(poolElevation,coord,.9);
    vec4 facade=mix(day,night,clamp(blueHour+.28*sunset,0.,1.));
    facade.rgb*=mix(vec3(1.),vec3(.32,.40,.55),estateNight);
    facade.rgb*=mix(vec3(1.),vec3(.92,.76,.67),estateDawn);
    return mix(outdoor,facade.rgb,facade.a);
  }`;
