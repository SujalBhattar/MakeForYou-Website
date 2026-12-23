import * as THREE from '../../vendor/three-0.188.0/three.module.min.js';
import { noise } from './glsl.js';

// Sage ribbons that stream past the centrepiece, part around it, take on its light and ripple from the pointer.
// They are drawn twice: the half behind the centrepiece before it (so the glass refracts it), the half in front after it.
const RIPPLES = 4;

const vertex = /* glsl */`
attribute vec4 aLane;   // height, depth, half width, phase
attribute vec2 aRibbon; // along 0..1, across -1..1
uniform float uTime,uOrbit,uPart;
uniform vec3 uPointer,uCamDir,uCentre;uniform float uPointerPower;
uniform vec4 uRipples[${RIPPLES}];
varying vec3 vN,vPos;varying vec2 vR;varying float vNear,vPhase;varying vec2 vScreen;
${noise}
vec3 place(float s,float w){
  float x=(s-.5)*17.,ph=aLane.w;
  float width=aLane.z*(.62+.38*sin(x*.55+ph*2.3+uTime*.16))*smoothstep(0.,.14,s)*smoothstep(1.,.86,s);
  float twist=ph+x*.13+.7*vnoise(vec3(x*.22,ph,uTime*.07));
  vec3 p=vec3(x,
    aLane.x+.62*sin(x*.4+ph+uTime*.2)+.42*vnoise(vec3(x*.34+ph,3.,uTime*.11)),
    aLane.y+1.05*sin(x*.31+ph*1.7-uTime*.15));
  p+=vec3(.12*sin(twist),cos(twist),sin(twist))*w*width;
  // drawn around the centrepiece like water round a stone
  float a=uOrbit*1.9*exp(-dot(p.xz,p.xz)/11.);
  float c=cos(a),sn=sin(a);p.xz=mat2(c,-sn,sn,c)*p.xz;
  float tilt=.3;p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
  // parting: pushes everything outside the seed's own outline
  vec3 e=vec3(1.24,1.62,1.24)*uPart;vec3 q=p/e;float l=max(length(q),.04);
  p*=pow(l*l*l+1.,.33333)/l;
  p+=uCentre;
  // ripples
  float push=0.;
  float d=distance(p,uPointer);push-=uPointerPower*.34*exp(-d*d*1.6);
  for(int i=0;i<${RIPPLES};i++){float age=uTime-uRipples[i].w;if(age<0.||age>3.5)continue;
    float r=distance(p,uRipples[i].xyz);
    push+=.13*sin(r*7.-age*8.)*exp(-age*1.3)*exp(-pow(r-age*1.15,2.)*2.2);}
  return p+uCamDir*push;
}
void main(){
  float s=aRibbon.x,w=aRibbon.y;
  vec3 p=place(s,w);
  vec3 ds=place(s+.004,w)-p,dw=place(s,w+.05)-p;
  // the ends have no width, so guard against dividing by zero
  vec3 n=cross(ds,dw);n/=max(length(n),1e-7);
  vN=n-dw/max(length(dw),1e-6)*w*.75;
  vPos=p;vR=aRibbon;vPhase=aLane.w;
  vNear=dot(p-uCentre,uCamDir);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  vScreen=gl_Position.xy/gl_Position.w;
}`;

const fragment = /* glsl */`
uniform vec3 uDeep,uBody,uLight,uCentre;uniform float uOpacity,uSide,uTime,uGlow,uClear,uHush;
varying vec3 vN,vPos;varying vec2 vR;varying float vNear,vPhase;varying vec2 vScreen;
void main(){
  if(vNear*uSide<0.)discard;
  vec3 v=normalize(cameraPosition-vPos),n=vN/max(length(vN),1e-4);if(dot(n,v)<0.)n=-n;
  float ndv=clamp(dot(n,v),0.,1.),fres=pow(1.-ndv,2.2);
  vec3 r=reflect(-v,n);
  float edge=abs(vR.y);
  float box=smoothstep(.62,.9,r.y)*.8+smoothstep(.86,.98,dot(r,normalize(vec3(-.75,.35,.55))))*1.25+smoothstep(.93,.99,dot(r,normalize(vec3(.8,.1,.6))))*.7;
  float seed=exp(-dot(vPos-uCentre,vPos-uCentre)*.32);
  vec3 c=mix(uBody,uDeep,smoothstep(.1,.95,edge)*.55+fres*.35);
  c=mix(c,uLight,clamp(box*.75,0.,1.));
  c+=uLight*seed*uGlow;
  float thin=mix(.3,.72,smoothstep(.35,1.,edge))+fres*.3;
  float ends=smoothstep(0.,.2,vR.x)*smoothstep(1.,.8,vR.x);
  float a=clamp(thin+box*.55,0.,.96)*ends*smoothstep(1.,.93,edge)*uOpacity;
  // keep water off the lens
  a*=smoothstep(1.2,3.2,distance(cameraPosition,vPos));
  // stay quiet on the side of the screen that carries text: -1 left, 1 right, 2 both
  float words=uClear>1.?mix(smoothstep(-.3,.05,vScreen.x),smoothstep(.16,.4,abs(vScreen.x)),uClear-1.):uClear>0.?smoothstep(-.3,.05,vScreen.x):smoothstep(.16,-.26,vScreen.x);
  a*=1.-min(abs(uClear),1.)*.94*words;
  a*=1.-uHush*.88*smoothstep(.16,-.12,vScreen.y);
  // leave the header and footer lines of the window clear
  a*=1.-.94*smoothstep(.68,.84,vScreen.y);a*=1.-.7*smoothstep(-.74,-.86,vScreen.y);
  // a ribbon seen edge-on is thinner than a pixel and would break into dots
  a*=1.-smoothstep(.4,1.2,fwidth(vR.y));
  gl_FragColor=vec4(min(c,vec3(4.)),clamp(a,0.,1.));
}`;

const lanes = [
  [0.15, 0.5, 0.42, 0.4], [-0.75, -0.6, 0.3, 2.1], [0.85, -0.3, 0.24, 3.6], [-0.25, 1.0, 0.16, 5.2],
  [1.45, 0.4, 0.13, 1.3], [-1.4, 0.3, 0.2, 4.4], [0.45, -1.2, 0.34, 0.1],
];

export function createLiquid(tier) {
  const uniforms = {
    uTime: { value: 0 }, uOrbit: { value: 1 }, uPart: { value: 1 }, uPointer: { value: new THREE.Vector3(0, 0, 99) }, uPointerPower: { value: 0 },
    uCamDir: { value: new THREE.Vector3(0, 0, 1) }, uCentre: { value: new THREE.Vector3() }, uClear: { value: 0 }, uHush: { value: 0 },
    uRipples: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, 0, -99)) },
    uDeep: { value: new THREE.Color() }, uBody: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uOpacity: { value: 1 }, uGlow: { value: 0.2 },
  };
  const layer = (side, transparent) => new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms: { ...uniforms, uSide: { value: side } },
    side: THREE.DoubleSide, depthWrite: false, transparent,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const behind = new THREE.Mesh(new THREE.BufferGeometry(), layer(-1, false));
  const front = new THREE.Mesh(behind.geometry, layer(1, true));
  behind.renderOrder = -10; front.renderOrder = 10;
  behind.frustumCulled = front.frustumCulled = false;

  const build = ({ ribbons, segments }) => {
    const across = 8, row = across + 1, per = (segments + 1) * row;
    const lane = new Float32Array(ribbons * per * 4), ribbon = new Float32Array(ribbons * per * 2), index = [];
    for (let r = 0; r < ribbons; r++) for (let i = 0; i <= segments; i++) for (let j = 0; j <= across; j++) {
      const k = r * per + i * row + j;
      lane.set(lanes[r], k * 4);
      ribbon[k * 2] = i / segments; ribbon[k * 2 + 1] = (j / across) * 2 - 1;
      if (i < segments && j < across) index.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ribbons * per * 3), 3));
    g.setAttribute('aLane', new THREE.BufferAttribute(lane, 4));
    g.setAttribute('aRibbon', new THREE.BufferAttribute(ribbon, 2));
    g.setIndex(index);
    behind.geometry.dispose();
    behind.geometry = front.geometry = g;
  };
  build(tier);

  let next = 0;
  let alpha = 1;
  return {
    objects: [behind, front],
    setTier: build,
    setTheme(p, name) {
      uniforms.uDeep.value.set(p.liquidDeep); uniforms.uBody.value.set(p.liquid); uniforms.uLight.value.set(p.liquidLight);
      alpha = p.liquidAlpha; uniforms.uGlow.value = name === 'dark' ? 0.2 : 0.1;
    },
    ripple(point, time) { uniforms.uRipples.value[next].set(point.x, point.y, point.z, time); next = (next + 1) % RIPPLES; },
    update(s) {
      uniforms.uTime.value = s.time; uniforms.uOrbit.value = s.orbit; uniforms.uPart.value = 1 + s.widest * 0.75;
      uniforms.uOpacity.value = alpha * s.liquid * s.presence; uniforms.uClear.value = s.clear;
      uniforms.uPointer.value.copy(s.pointerWorld); uniforms.uPointerPower.value = s.pointerPower;
      uniforms.uCamDir.value.copy(s.camDir); uniforms.uHush.value = s.hush;
    },
    dispose() { behind.geometry.dispose(); behind.material.dispose(); front.material.dispose(); },
  };
}
