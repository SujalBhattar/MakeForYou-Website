import * as THREE from '../../vendor/three-0.188.0/three.module.min.js';
import { noise } from './glsl.js';

// The last pass: the pointer's gravitational lens, the liquid that floods the manifesto,
// a soft mist behind text so it stays readable while the scene passes under it, and output to the screen.
const MAX_WORDS = 14;

export function createPost() {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      uScene: { value: target.texture }, uAspect: { value: 1 }, uHeight: { value: 1 }, uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uLens: { value: 0 }, uFlood: { value: new THREE.Vector2(-9, -9) }, uDim: { value: 0 },
      uWords: { value: Array.from({ length: MAX_WORDS }, () => new THREE.Vector4()) }, uWordCount: { value: 0 }, uDark: { value: 0 }, uMist: { value: new THREE.Color() },
      uBg: { value: new THREE.Color() }, uBody: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uPale: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() },
    },
    vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;uniform sampler2D uScene;uniform float uAspect,uHeight,uTime,uLens,uDim;uniform vec2 uPointer,uFlood;
      uniform vec4 uWords[${MAX_WORDS}];uniform int uWordCount;uniform float uDark;uniform vec3 uMist;uniform vec3 uBg,uBody,uDeep,uPale,uEdge;
      ${noise}
      vec3 shoulder(vec3 c){return mix(c,.82+.18*(1.-exp(-(c-.82)/.18)),step(.82,c));}
      vec3 toSrgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){
        vec2 p=vUv,d=(p-uPointer)*vec2(uAspect,1.);
        float r=length(d),reach=.2;
        float fall=1.-smoothstep(0.,reach,r);
        float bend=uLens*fall*fall;
        vec2 dir=d/max(r,1e-4)/vec2(uAspect,1.);
        vec2 shift=dir*bend*r*1.35;

        // liquid rising through the section: signed distance to its surface, in pixels
        float x=p.x*uAspect;
        float wave=16.*sin(x*3.1+uTime*.55)+9.*sin(x*6.7-uTime*.8)+10.*vnoise(vec3(x*2.2,0.,uTime*.3));
        float pull=-uLens*34.*exp(-pow((p.x-uPointer.x)*uAspect*5.5,2.))*exp(-pow((uFlood.x-uPointer.y)*4.,2.))*sign(uFlood.x-uPointer.y);
        float top=(uFlood.x-p.y)*uHeight+wave+pull,bottom=(p.y-uFlood.y)*uHeight+wave*.8;
        float inside=min(top,bottom);
        float wet=smoothstep(-1.,1.,inside);

        vec3 c;
        vec2 q=p+shift;
        if(wet>.001){
          vec2 f=(q+vec2(0.,uFlood.x*-.35))*vec2(uAspect,1.);
          vec2 warp=vec2(vnoise(vec3(f*1.3,uTime*.09)),vnoise(vec3(f*1.3+5.2,uTime*.1)));
          float band=vnoise(vec3(f.x*.9+warp.x*1.1,f.y*2.1+warp.y*1.1,uTime*.06));
          float vein=pow(1.-abs(vnoise(vec3(f*vec2(1.2,2.4)+warp*1.5,uTime*.08+3.))),9.);
          vec3 water=mix(uDeep,uBody,smoothstep(-.6,.2,band));
          water=mix(water,uPale,smoothstep(.1,.9,band)*.55+vein*.28);
          vec3 under=texture2D(uScene,clamp(q+warp*.02,.001,.999)).rgb;
          float see=.16*exp(-max(inside,0.)/uHeight*1.2)+.05;
          water=mix(water,max(under,uDeep),see);
          water=mix(water,uEdge,exp(-max(inside,0.)/5.)*.75+exp(-max(inside,0.)/38.)*.22);
          c=mix(texture2D(uScene,q).rgb,water,wet);
        }else c=texture2D(uScene,q).rgb;

        float open=1.;
        for(int i=0;i<${MAX_WORDS};i++){
          if(i>=uWordCount)break;
          vec4 b=uWords[i];
          vec2 e=max(max(b.xy-p,p-b.zw),0.)*vec2(uAspect,1.)*uHeight;
          open*=1.-.98*(1.-smoothstep(4.,64.,length(e)));
        }
        c=mix(c,uBg,uDim*(1.-wet));
        // Only pixels too light (dark theme) or too dark (light theme) for the text are softened.
        float light=dot(c,vec3(.2126,.7152,.0722));
        float harm=mix(smoothstep(.72,.6,light),smoothstep(.03,.058,light),uDark);
        c=mix(c,mix(uBg,uMist,uDark),(1.-open)*harm*(1.-wet));
        // a faint rim of gathered light around the pointer
        c+=(uPale+.06)*uLens*.14*exp(-pow((r-reach*.42)/.022,2.))*(1.-.6*uDim);
        c=toSrgb(shoulder(c));
        c+=(hash31(vec3(gl_FragCoord.xy,uTime))-.5)/200.;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = material.uniforms;

  return {
    target,
    words: material.uniforms.uWords.value,
    setTheme(p, name) {
      u.uDark.value = name === 'dark' ? 1 : 0; u.uMist.value.set(p.glow).multiplyScalar(0.62);
      u.uBg.value.set(p.bg); u.uBody.value.set(p.flood); u.uDeep.value.set(p.floodDeep); u.uPale.value.set(p.floodLight); u.uEdge.value.set(p.floodEdge);
    },
    prepare: (renderer) => renderer.compileAsync(scene, camera),
    setSize(w, h) { target.setSize(w, h); },
    render(renderer, s) {
      u.uAspect.value = s.aspect; u.uHeight.value = s.height; u.uTime.value = s.time; u.uDim.value = s.dim;
      u.uPointer.value.set(s.pointer.x, s.pointer.y); u.uLens.value = s.lens; u.uFlood.value.set(s.floodTop, s.floodBottom); u.uWordCount.value = s.words;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); },
  };
}
