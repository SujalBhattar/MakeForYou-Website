import * as THREE from '../../vendor/three-0.188.0/three.module.min.js';
import { noise } from './glsl.js';

// The page colour with slow light falling through leaves, plus the shadow and caustics under the centrepiece.
export function createBackdrop() {
  const sky = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      uBg: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
      uTime: { value: 0 }, uAspect: { value: 1 }, uSeed: { value: new THREE.Vector2() }, uAmount: { value: 1 }, uDark: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: /* glsl */`
      varying vec2 vP;uniform vec3 uBg,uGlow,uShade;uniform float uTime,uAspect,uAmount,uDark;uniform vec2 uSeed;
      ${noise}
      void main(){
        vec2 p=vP*vec2(uAspect,1.);
        vec2 q=vec2(p.x*.82+p.y*.57,-p.x*.57+p.y*.82);
        float leaves=vnoise(vec3(q.x*.55,q.y*1.25,uTime*.05))*.65+vnoise(vec3(q.x*1.3+7.,q.y*2.4,uTime*.07))*.35;
        float dapple=smoothstep(-.35,.6,leaves);
        float halo=exp(-dot(p-uSeed,p-uSeed)*mix(1.15,.9,uDark));
        vec3 c=uBg;
        c=mix(c,uShade,(1.-dapple)*mix(.2,.5,uDark)*uAmount);
        c=mix(c,uGlow,(halo*mix(.75,.85,uDark)+dapple*mix(.12,.1,uDark))*uAmount);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sky);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -100;

  const ground = new THREE.ShaderMaterial({
    depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uShadow: { value: new THREE.Color() }, uCaustic: { value: new THREE.Color() }, uShadowPower: { value: 0 }, uCausticPower: { value: 0 },
      uTime: { value: 0 }, uAmount: { value: 1 }, uSpread: { value: 1 },
    },
    vertexShader: /* glsl */`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */`
      varying vec2 vP;uniform vec3 uShadow,uCaustic;uniform float uShadowPower,uCausticPower,uTime,uAmount,uSpread;
      ${noise}
      float web(vec2 p,float t){
        p+=.45*vec2(vnoise(vec3(p*1.1,t)),vnoise(vec3(p*1.1+9.,t)));
        return pow(1.-abs(vnoise(vec3(p*1.7,t*.8))),7.)+.6*pow(1.-abs(vnoise(vec3(p*2.9+4.,t))),8.);
      }
      void main(){
        float r=length(vP)/uSpread;
        float shadow=exp(-r*r*.95)*uShadowPower;
        float light=web(vP*1.15,uTime*.22)*exp(-r*r*.7)*uCausticPower;
        float a=clamp(shadow+light,0.,1.);
        vec3 c=mix(uShadow,uCaustic,light/max(a,.001));
        gl_FragColor=vec4(c,a*uAmount*smoothstep(3.9,2.4,length(vP)));
      }`,
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), ground);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -1.95;
  groundMesh.renderOrder = -50;

  return {
    objects: [skyMesh, groundMesh],
    setTheme(p, name) {
      sky.uniforms.uBg.value.set(p.bg); sky.uniforms.uGlow.value.set(p.glow); sky.uniforms.uShade.value.set(p.shade);
      sky.uniforms.uDark.value = name === 'dark' ? 1 : 0;
      ground.uniforms.uShadow.value.set(p.shadow); ground.uniforms.uCaustic.value.set(p.caustic);
      ground.uniforms.uShadowPower.value = p.shadowPower; ground.uniforms.uCausticPower.value = p.causticPower;
    },
    update(s) {
      sky.uniforms.uTime.value = ground.uniforms.uTime.value = s.time;
      sky.uniforms.uAspect.value = s.aspect;
      sky.uniforms.uSeed.value.set(s.shiftX * 2 * s.aspect, s.shiftY * 2);
      sky.uniforms.uAmount.value = s.presence;
      ground.uniforms.uAmount.value = s.presence * s.presence;
      ground.uniforms.uSpread.value = 1 + s.bloom * 0.7;
    },
    dispose() { for (const m of [skyMesh, groundMesh]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
