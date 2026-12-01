import {FrontSide, RepeatWrapping, ShaderMaterial, SRGBColorSpace, TextureLoader,
  UniformsLib, UniformsUtils, Vector2} from 'three';
import {terraceSkyGrade} from './hillside-pool-reflection.js';

// Two captures of the actual residence, made at the same point in front of the
// salon glazing. The orthographic deck capture uses the estate's x/z in metres.
// All three are sampled in one glass pass. No extra scene renders run on phones.
function facadeMaterial(day,dusk,deck,site) {
  const uniforms=UniformsUtils.merge([UniformsLib.fog]);
  Object.assign(uniforms,{
    day:{value:day},dusk:{value:dusk},deck:{value:deck},site:{value:new Vector2(site.x,site.z)},
    evening:{value:0},blue:{value:0},estateNight:{value:0},estateDawn:{value:0},
  });
  return new ShaderMaterial({
    name:'Hillside · reflected pool and terrace',uniforms,side:FrontSide,
    transparent:true,depthWrite:false,fog:true,toneMapped:false,
    vertexShader:`
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 facadeWorld,facadeNormal;
      void main() {
        facadeWorld=(modelMatrix*vec4(position,1.)).xyz;
        facadeNormal=inverseTransformDirection(normalMatrix*normal,viewMatrix);
        vec4 mvPosition=viewMatrix*vec4(facadeWorld,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <fog_pars_fragment>
      varying vec3 facadeWorld,facadeNormal;
      uniform sampler2D day,dusk,deck;
      uniform float evening,blue;
      uniform vec2 site;
      ${terraceSkyGrade}
      void main() {
        vec3 eye=normalize(cameraPosition-facadeWorld);
        vec3 normal=normalize(facadeNormal);
        vec3 ray=reflect(-eye,normal);
        vec3 local=vec3(facadeWorld.x-site.x,facadeWorld.y,facadeWorld.z-site.y);
        vec3 offset=local-vec3(-9.5,1.85,-13.2);
        // Intersect a local environment sphere. From upper panes the horizon
        // moves down, and the two wings see different parts of the landscape.
        float b=dot(offset,ray);
        float distance=max(.1,-b+sqrt(max(.001,b*b+38.*38.-dot(offset,offset))));
        vec3 direction=normalize(offset+distance*ray);
        vec2 uv=vec2(.5+atan(direction.z,direction.x)/(2.*PI),
                      .5+asin(clamp(direction.y,-1.,1.))/PI);
        vec3 sky=mix(texture2D(day,uv).rgb,texture2D(dusk,uv).rgb,evening);
        // The near-field reflection instead intersects the actual deck plane.
        // Its exact footprint, chaise cushions, timber boards and stepping
        // stones therefore stay anchored to their real positions as you walk.
        float t=(local.y-.18)/max(.0001,-ray.y);
        vec2 hit=local.xz+t*ray.xz;
        vec2 floorUV=vec2((hit.x+24.)/52.,(4.-hit.y)/40.);
        float edge=min(min(floorUV.x,1.-floorUV.x),min(floorUV.y,1.-floorUV.y));
        float nearField=smoothstep(0.,.02,edge)*(1.-smoothstep(20.,32.,t))*smoothstep(.045,.24,-ray.y);
        vec3 ground=texture2D(deck,clamp(floorUV,0.,1.)).rgb;
        ground*=mix(vec3(1.),vec3(.89,.75,.68),evening);
        vec3 reflection=mix(sky,ground,nearField);
        // After sunset blue exterior reflections give way to the lit rooms.
        reflection*=mix(vec3(.95,1.,1.),vec3(.26,.38,.59),blue);
        reflection=mix(gradeTerraceSky(reflection,direction),
          reflection*mix(vec3(1.),vec3(.23,.27,.32),estateNight)*mix(vec3(1.),vec3(.94,.77,.67),estateDawn),nearField);
        float grazing=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float strength=mix(.20+.50*grazing,.135+.36*grazing,blue);
        gl_FragColor=vec4(reflection,strength);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Leave the ordinary tinted glass in place until all photographs have decoded,
// including if there is no WebGL texture loader in a headless navigation test.
export function createHillsideGlazing() {
  const panes=[],water=new Set();
  let site,finish,elevation,requested=false,disposed=false;
  return {
    registerWater(material) {water.add(material.uniforms);},
    register(node,slot,source,anchor) {
      site=anchor;panes.push({node,slot,source});
    },
    update(inView,mode) {
      const night=mode==='night',dawn=mode==='dawn',blue=mode==='blue'||night;
      const warm=mode==='sunset';
      const assets=globalThis.document?.body?.dataset;
      if(panes.length && inView && !requested && assets?.base!==undefined) {
        requested=true;
        const loader=new TextureLoader();
        const base=assets.base+'assets/harbor/hillside-probe-';
        const revision=assets.assetRevision??'';
        if(water.size) loader.load(base+'facade.webp'+revision,map=>{
          if(disposed) {map.dispose();return;}
          elevation=map;
          elevation.colorSpace=SRGBColorSpace;
          for(const surface of water) {
            surface.poolElevation.value=elevation;
            surface.elevationReady.value=1;
          }
        });
        const maps=[];
        const requests=['day','dusk','deck'].map(name=>loader.loadAsync(base+name+'.webp'+revision).then(map=>{
          map.colorSpace=SRGBColorSpace;
          if(name!=='deck') map.wrapS=RepeatWrapping;
          maps.push(map);return map;
        }));
        Promise.allSettled(requests).then(results=>{
          if(disposed || results.some(result=>result.status==='rejected')) {
            for(const map of maps) map.dispose();
            return;
          }
          finish=facadeMaterial(...results.map(result=>result.value),site);
          for(const {node,slot} of panes) {
            if(Array.isArray(node.material)) node.material[slot]=finish;
            else node.material=finish;
          }
        });
      }
      if(finish) {
        finish.uniforms.evening.value=warm || blue ? 1 : 0;
        finish.uniforms.blue.value=blue?1:0;
        finish.uniforms.estateNight.value=night?1:0;
        finish.uniforms.estateDawn.value=dawn?1:0;
      }
      for(const surface of water) {
        surface.sunset.value=warm?1:0;
        surface.blueHour.value=blue?1:0;
        surface.estateNight.value=night?1:0;
        surface.estateDawn.value=dawn?1:0;
        if(finish) {
          surface.poolPanorama.value=finish.uniforms[(warm || blue)?'dusk':'day'].value;
          surface.panoramaReady.value=1;
        }
      }
    },
    dispose() {
      disposed=true;
      for(const surface of water) {
        surface.poolPanorama.value=null;surface.poolElevation.value=null;
        surface.panoramaReady.value=0;surface.elevationReady.value=0;
      }
      elevation?.dispose();
      if(!finish) return;
      for(const {node,slot,source} of panes) {
        if(Array.isArray(node.material)) node.material[slot]=source;
        else node.material=source;
      }
      for(const key of ['day','dusk','deck']) finish.uniforms[key].value.dispose();
      finish.dispose();
    },
  };
}
