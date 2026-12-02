import {BufferGeometry, Camera, DepthTexture, Float32BufferAttribute, Mesh, NearestFilter,
  Scene, ShaderMaterial, SRGBColorSpace, UnsignedIntType, Vector2, WebGLRenderTarget} from 'three';

const passes=new WeakMap(), budgetLimited=new WeakSet(), unsupported=new WeakSet();
export function setContactLightBudget(renderer,limited) {
  if(limited) budgetLimited.add(renderer);
  else budgetLimited.delete(renderer);
}
// Reuse the colour and depth of the actual gameplay draw. Sampling in view
// metres keeps the contact under a sneaker and the recess under an eave stable
// as the camera moves between the orthographic map and first person.
export function renderCampusFrame(renderer,scene,camera,radius=.88) {
  if(renderer.getRenderTarget() || renderer.capabilities.maxSamples<2 || budgetLimited.has(renderer) || unsupported.has(renderer)) {
    renderer.render(scene,camera);return;
  }
  let pass=passes.get(renderer);
  if(!pass) {
    pass=createPass(renderer);passes.set(renderer,pass);
  }
  pass(scene,camera,radius);
}

function createPass(renderer) {
  const size=new Vector2(),resolution=new Vector2();
  const depth=new DepthTexture(1,1,UnsignedIntType);
  const destination=new WebGLRenderTarget(1,1,{colorSpace:SRGBColorSpace,depthTexture:depth,
    samples:Math.min(4,renderer.capabilities.maxSamples),minFilter:NearestFilter,magFilter:NearestFilter});
  const uniforms={beauty:{value:destination.texture},depthMap:{value:depth},resolution:{value:resolution},
    inverseProjection:{value:null},projectionScale:{value:1},reach:{value:1},perspective:{value:false}};
  const material=new ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 screenUv;
      void main(){screenUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D beauty,depthMap;
      uniform vec2 resolution;uniform mat4 inverseProjection;
      uniform float reach,projectionScale;uniform bool perspective;
      varying vec2 screenUv;
      vec3 eyePoint(vec2 uv,float depth) {
        vec4 p=inverseProjection*vec4(2.*uv-1.,depth*2.-1.,1.);
        return p.xyz/p.w;
      }
      float shelter(vec2 uv,vec3 p,vec3 n,float r) {
        float d=texture2D(depthMap,uv).x;
        vec3 v=eyePoint(uv,d)-p;
        float len=length(v);
        float slope=dot(n,v)/max(.0001,len);
        return smoothstep(.12,.82,slope)*(1.-smoothstep(.24*r,1.6*r,len));
      }
      void main(){
        vec3 color=texture2D(beauty,screenUv).rgb;
        float d=texture2D(depthMap,screenUv).x;
        vec3 p=eyePoint(screenUv,d);
        vec3 normal=cross(dFdx(p),dFdy(p));
        normal*=inversesqrt(max(dot(normal,normal),1.e-18));
        if(d<.999999){
          float px=clamp(projectionScale*reach/(perspective?max(.05,-p.z):1.),1.,46.);
          vec2 stepUv=px/resolution;
          float contact=0.;
          for(int i=0;i<5;i++){
            float a=float(i)*1.2566371+.27;
            vec2 axis=vec2(cos(a),sin(a));
            contact+=shelter(screenUv+stepUv*axis*.24,p,normal,reach*.35);
            contact+=shelter(screenUv-stepUv*axis*.78,p,normal,reach);
          }
          color*=1.-.107*contact;
        }
        gl_FragColor=vec4(max(color,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`});
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const tri=new Mesh(geometry,material);tri.frustumCulled=false;
  const screen=new Scene(),screenCamera=new Camera();screen.add(tri);
  function dispose() {
    destination.dispose();geometry.dispose();material.dispose();passes.delete(renderer);unsupported.delete(renderer);
  }
  renderer.domElement.addEventListener('webglcontextlost',dispose,{once:true});
  return (scene,camera,radius)=>{
    renderer.getDrawingBufferSize(size);
    const resized=!size.equals(resolution);
    if(resized) {destination.setSize(size.x,size.y);resolution.copy(size);}
    uniforms.inverseProjection.value=camera.projectionMatrixInverse;
    uniforms.projectionScale.value=.5*size.y*camera.projectionMatrix.elements[5];
    uniforms.reach.value=radius;uniforms.perspective.value=camera.isPerspectiveCamera===true;
    try {
      renderer.setRenderTarget(destination);
      if(resized) {
        const gl=renderer.getContext();
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) {
          renderer.setRenderTarget(null);destination.dispose();unsupported.add(renderer);
          renderer.render(scene,camera);return;
        }
      }
      renderer.render(scene,camera);
    } finally {
      renderer.setRenderTarget(null);
    }
    renderer.render(screen,screenCamera);
  };
}
