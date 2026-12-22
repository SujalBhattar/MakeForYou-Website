// MakeForYou immersive hero world: a liquid-inspired shader core, orbiting forms and pointer-reactive motion.
// This is a lightweight real-time visual effect, not a heavyweight fluid solver.
(async()=>{
  const host=document.querySelector('.hero-composition');
  if(!host)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small=matchMedia('(max-width: 700px)').matches;
  let renderer,raf=0,observer,resizeObserver;
  try{
    const THREE=await import('three');
    const canvas=document.createElement('canvas');
    canvas.className='mfy-immersive-canvas';
    canvas.setAttribute('aria-hidden','true');
    host.prepend(canvas);
    renderer=new THREE.WebGLRenderer({
      canvas,alpha:true,antialias:!small,powerPreference:'low-power'
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1:1.35));
    renderer.setSize(host.clientWidth,host.clientHeight,false);
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.05;

    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(38,1,.1,40);
    camera.position.set(0,0,7.2);
    scene.add(new THREE.HemisphereLight(0xf8edda,0x52634c,2.2));
    const key=new THREE.DirectionalLight(0xffe6bd,3.1);
    key.position.set(3,4,5);scene.add(key);
    const rim=new THREE.PointLight(0xc47f61,18,15);
    rim.position.set(-3,-1,3);scene.add(rim);
    const sage=new THREE.PointLight(0x879875,15,14);
    sage.position.set(3,2,-2);scene.add(sage);

    const uniforms={
      uTime:{value:0},
      uPointer:{value:new THREE.Vector2(0,0)},
      uColorA:{value:new THREE.Color(0x879875)},
      uColorB:{value:new THREE.Color(0xc47f61)},
      uColorC:{value:new THREE.Color(0xe7bb72)}
    };
    const liquidMaterial=new THREE.ShaderMaterial({
      uniforms,transparent:true,
      vertexShader:`
        uniform float uTime;
        uniform vec2 uPointer;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;
        varying float vWave;
        void main(){
          vUv=uv;
          vec3 p=position;
          float wave=sin(p.x*3.2+uTime*1.15)*0.055
                    +cos(p.y*3.8-uTime*.9)*0.045
                    +sin((p.x+p.y)*4.0+uTime*.7)*0.025;
          float pull=exp(-length(uv-.5-uPointer*.16)*13.0);
          wave+=pull*.075*sin(uTime*2.0+uv.x*18.0);
          p+=normal*wave;
          vWave=wave;
          vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
          vNormal=normalize(normalMatrix*normal);
          vViewPosition=-mvPosition.xyz;
          gl_Position=projectionMatrix*mvPosition;
        }`,
      fragmentShader:`
        uniform float uTime;
        uniform vec2 uPointer;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;
        varying float vWave;
        void main(){
          vec3 viewDir=normalize(vViewPosition);
          float fresnel=pow(1.0-max(dot(normalize(vNormal),viewDir),0.0),2.1);
          float flow=sin(vUv.x*13.0+vUv.y*8.0-uTime*1.3
                    +sin(vUv.y*17.0+uTime)*.55);
          float bands=smoothstep(-.25,.8,flow+vWave*5.0);
          vec3 base=mix(uColorA,uColorB,bands*.72);
          base=mix(base,uColorC,smoothstep(.35,.95,fresnel)*.72);
          float highlight=pow(max(0.0,1.0-abs(flow)),12.0)*.34;
          vec3 color=base+highlight+fresnel*.22;
          float alpha=.9-fresnel*.12;
          gl_FragColor=vec4(color,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const core=new THREE.Mesh(new THREE.SphereGeometry(1.22,72,56),liquidMaterial);
    scene.add(core);

    const halo=new THREE.Mesh(
      new THREE.SphereGeometry(1.31,48,36),
      new THREE.MeshBasicMaterial({color:0x9db28a,transparent:true,opacity:.055,side:THREE.BackSide})
    );
    scene.add(halo);

    const orbitGroup=new THREE.Group();scene.add(orbitGroup);
    const ringMat=new THREE.MeshBasicMaterial({color:0x879875,transparent:true,opacity:.55});
    const ringA=new THREE.Mesh(new THREE.TorusGeometry(1.78,.009,8,160),ringMat);
    ringA.rotation.set(.8,.25,.2);orbitGroup.add(ringA);
    const ringB=new THREE.Mesh(new THREE.TorusGeometry(1.98,.006,8,160),
      new THREE.MeshBasicMaterial({color:0xc47f61,transparent:true,opacity:.48}));
    ringB.rotation.set(1.18,-.55,.5);orbitGroup.add(ringB);

    const objects=[];
    const objectCount=small?3:5;
    for(let i=0;i<objectCount;i++){
      const geometry=i%3===0
        ?new THREE.IcosahedronGeometry(.13,1)
        :i%3===1?new THREE.TorusGeometry(.12,.035,8,28)
        :new THREE.SphereGeometry(.105,18,14);
      const material=new THREE.MeshPhysicalMaterial({
        color:[0xc47f61,0xe7bb72,0xb7c1a4][i%3],
        roughness:.22,metalness:.22,clearcoat:.9
      });
      const mesh=new THREE.Mesh(geometry,material);
      mesh.userData={phase:i*Math.PI*2/objectCount,radius:1.65+(i%2)*.25,speed:.22+i*.035};
      orbitGroup.add(mesh);objects.push(mesh);
    }

    const particleCount=small?34:78;
    const particlePositions=new Float32Array(particleCount*3);
    for(let i=0;i<particleCount;i++){
      const angle=Math.random()*Math.PI*2,r=2.1+Math.random()*.75;
      particlePositions[i*3]=Math.cos(angle)*r;
      particlePositions[i*3+1]=(Math.random()-.5)*3.7;
      particlePositions[i*3+2]=(Math.random()-.5)*1.4;
    }
    const particleGeometry=new THREE.BufferGeometry();
    particleGeometry.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));
    const particles=new THREE.Points(particleGeometry,
      new THREE.PointsMaterial({color:0x879875,size:small?.025:.032,transparent:true,opacity:.7}));
    scene.add(particles);

    const pointer=new THREE.Vector2(0,0),targetPointer=new THREE.Vector2(0,0);
    const onPointer=e=>{
      const rect=host.getBoundingClientRect();
      targetPointer.set(
        ((e.clientX-rect.left)/rect.width-.5)*2,
        -((e.clientY-rect.top)/rect.height-.5)*2
      );
    };
    host.addEventListener('pointermove',onPointer,{passive:true});
    host.addEventListener('pointerleave',()=>targetPointer.set(0,0),{passive:true});

    const applyTheme=theme=>{
      const dark=theme==='dark';
      uniforms.uColorA.value.setHex(dark?0x9db28a:0x879875);
      uniforms.uColorB.value.setHex(dark?0xd98e6d:0xc47f61);
      uniforms.uColorC.value.setHex(dark?0xe7bb72:0xe7bb72);
      key.intensity=dark?2.4:3.1;
      rim.intensity=dark?15:18;
    };
    applyTheme(document.documentElement.dataset.theme);
    window.addEventListener('themechange',e=>applyTheme(e.detail));

    const resize=()=>{
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    };
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
    let visible=true,started=false;
    observer=new IntersectionObserver(entries=>{
      visible=entries[0]?.isIntersecting??true;
      if(visible&&!started){started=true;draw(0)}
      if(!visible&&raf){cancelAnimationFrame(raf);raf=0}
    },{threshold:0});
    const draw=now=>{
      if(!visible)return;
      raf=requestAnimationFrame(draw);
      const t=now*.001;
      pointer.lerp(targetPointer,.055);
      uniforms.uTime.value=reduced?0:t;
      uniforms.uPointer.value.copy(pointer);
      core.rotation.y=pointer.x*.18+(reduced?0:t*.055);
      core.rotation.x=-pointer.y*.14+(reduced?0:Math.sin(t*.25)*.035);
      halo.rotation.copy(core.rotation);
      orbitGroup.rotation.y=reduced?0:t*.12+pointer.x*.12;
      orbitGroup.rotation.x=reduced?0:Math.sin(t*.22)*.12-pointer.y*.08;
      objects.forEach(mesh=>{
        const d=mesh.userData,a=t*d.speed+d.phase;
        mesh.position.set(Math.cos(a)*d.radius,Math.sin(a*1.17)*.42,Math.sin(a)*.48);
        mesh.rotation.x=a*.7;mesh.rotation.y=a;
      });
      particles.rotation.y=reduced?0:t*.035+pointer.x*.035;
      particles.rotation.x=reduced?0:pointer.y*.025;
      renderer.render(scene,camera);
      if(reduced){cancelAnimationFrame(raf);raf=0}
    };
    if(reduced){visible=true;draw(0)}
    else observer.observe(host);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0}
      else if(!document.hidden&&visible&&!raf)draw(performance.now());
    });
    window.addEventListener('pagehide',()=>{
      if(raf)cancelAnimationFrame(raf);
      observer?.disconnect();resizeObserver?.disconnect();
      renderer?.dispose();
      scene.traverse(obj=>{
        obj.geometry?.dispose();
        if(obj.material){if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose());else obj.material.dispose()}
      });
    },{once:true});
  }catch(error){
    console.warn('MakeForYou immersive scene unavailable; the original hero remains intact.',error);
  }
})();
