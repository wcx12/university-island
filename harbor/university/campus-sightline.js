import {Material,Vector4} from 'three';

// Occluders are batched by finish, so hiding one building would also remove
// unrelated façades. Only stipple the pixels between the player and the lens.
// Keep the original geometry for picking, depth-only shadows and collisions.
export function clearCampusSightline(scene) {
  const centre=new Vector4(0,0,0,0);
  const seen=new Set();
  function prepare(node){
    if(!node.isMesh || node.isSkinnedMesh || node.isInstancedMesh) return;
    const mat=node.material;
    if(!mat || !(mat.isMeshStandardMaterial || mat.isMeshBasicMaterial) ||
       mat.onBeforeCompile!==Material.prototype.onBeforeCompile || seen.has(mat)) return;
    if(!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    const bound=node.geometry.boundingSphere;
    if(bound.radius<.6 && !mat.map) return;
    seen.add(mat);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.campusFocus={value:centre};
      const prefix='uniform vec4 campusFocus;\nvarying vec4 campusRay;\nvarying float campusRise;\n';
      shader.vertexShader=prefix+shader.vertexShader.replace('#include <project_vertex>',
        `#include <project_vertex>
        campusRise=(modelMatrix*vec4(transformed,1.)).y-campusFocus.y;
        vec3 refPoint=(viewMatrix*vec4(campusFocus.xyz,1.)).xyz;
        float t=projectionMatrix[2][3]<0. ? mvPosition.z/min(-.01,refPoint.z) : 1.;
        campusRay=vec4(mvPosition.xy-refPoint.xy*t,mvPosition.z-refPoint.z,t);`);
      shader.fragmentShader=prefix+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        // A street conversation occupies both sides of a narrow footpath.
        // Trim foreground railings as a whole across the three-shot, but
        // keep the pavement (including the outer kerb) beneath the lens.
        if (campusFocus.w<0. && campusRise>-.78 && campusRay.z>1.38) discard;
        if (campusFocus.w>0. && campusRise>-.72 && campusRay.z>.035 && campusRay.w>.0) {
          // When the lens itself is passing through a beam or a canopy,
          // clear the full near field, then feather back to a body-sized
          // silhouette. Parallel rays in the map view always have w = 1.
          if (campusRay.w<.33) discard;
          vec2 eyeOffset=campusRay.xy/campusRay.w;
          float border=length(eyeOffset/vec2(max(.87,campusFocus.w),1.61));
          float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          float visibility=smoothstep(.75,1.19,border)*smoothstep(.33,.55,campusRay.w);
          if (stipple>=visibility) discard;
        }`);
    };
  }
  scene.traverse(prepare);
  function focus(player,meeting){
    if(meeting?.streetMeeting){
      centre.set(meeting.x,meeting.y,meeting.z,-1);
      return;
    }
    if(!player) { centre.w=0;return; }
    const {x,y,z}=player.root.position;
    const car=player.mode==='car';
    centre.set(x,y+(car ? .86 : 1.17),z,car ? 1.75 : player.mode==='bike'?1.36:.87);
  }
  focus.include=group=>group.traverse(prepare);
  return focus;
}
