import * as T from "three";

// The orbit renders only on interaction. Reuse its resolved depth for short
// contact shadows in metres, without a separate normals or geometry pass.
export function orbitLight(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
) {
  const size = new T.Vector2();
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    colorSpace: T.SRGBColorSpace,
  });
  const shader = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      frame: { value: target.texture },
      depthMap: { value: target.depthTexture },
      inverseProjection: { value: camera.projectionMatrixInverse },
      screen: { value: size },
      scale: { value: 1 },
    },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D frame,depthMap;
      uniform mat4 inverseProjection;
      uniform vec2 screen;
      uniform float scale;
      vec3 viewPoint(vec2 p){
        vec4 v=inverseProjection*vec4(p*2.-1.,texture2D(depthMap,p).r*2.-1.,1.);
        return v.xyz/v.w;
      }
      void main(){
        vec3 position=viewPoint(coord);
        vec3 normal=normalize(cross(dFdx(position),dFdy(position)));
        vec3 light=texture2D(frame,coord).rgb;
        if(position.z > -40.){
          // Rotate a spiral per pixel to distribute samples across fine foliage.
          float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec2 offset=vec2(cos(phase),sin(phase));
          float occlusion=0.;
          float pixelsPerMetre=scale/max(1.,-position.z);
          for(int i=0;i<20;i++){
            float s=(float(i)+.5)/20.;
            vec2 sampleCoord=coord+offset*(1.3+.68*s*s*pixelsPerMetre)/screen;
            vec3 delta=viewPoint(sampleCoord)-position;
            float radius=length(delta);
            float facing=max(0.,dot(delta,normal)-.006-.045*radius);
            occlusion+=facing/max(.012,radius)*(1.-smoothstep(.15,.83,radius));
            offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
          }
          light*=exp(-.137*occlusion);
        }
        // Keep the daylight neutral and retain detail in the deep reveals.
        light*=1.08+.15*smoothstep(.04,.48,light.g);
        light=pow(light,vec3(1.075,1.076,1.066));
        light/=1.+.2*light;
        vec2 shift=coord-.5;
        light*=1.04-.37*dot(shift,shift);
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new T.PlaneGeometry(2, 2);
  screen.add(new T.Mesh(plane, shader));
  return {
    render(scene: T.Scene) {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      shader.uniforms.scale.value =
        size.y * 0.5 * camera.projectionMatrix.elements[5];
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, lens);
    },
    dispose() {
      target.dispose();
      plane.dispose();
      shader.dispose();
    },
  };
}
