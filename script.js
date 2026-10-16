import * as THREE from 'three';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
$('#year').textContent=new Date().getFullYear();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.addEventListener('load',()=>setTimeout(()=>$('.page-loader')?.classList.add('loaded'),650));

// Scroll reveal with a staggered, gentle rise.
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');revealObserver.unobserve(e.target)}}),{threshold:.12});
$$('.reveal').forEach((el,i)=>{el.style.setProperty('--reveal-delay',`${Math.min(i%5,4)*65}ms`);revealObserver.observe(el)});

// Mobile menu and active section tracking.
const menu=$('.menu-button'), nav=$('.nav');
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)});
$$('.nav a,.header-cta').forEach(a=>a.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('open')}));
const navObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){$$('.nav a').forEach(a=>a.classList.toggle('current',a.hash===`#${e.target.id}`))}}),{rootMargin:'-35% 0px -55% 0px'});
$$('main section[id]').forEach(s=>navObserver.observe(s));

// A quiet reading-progress line adds a little motion without getting in the way.
const progress=document.createElement('div');progress.className='scroll-progress';progress.setAttribute('aria-hidden','true');document.body.append(progress);
let progressQueued=false;
const updateProgress=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?scrollY/max:0})`;progressQueued=false};
addEventListener('scroll',()=>{if(!progressQueued){requestAnimationFrame(updateProgress);progressQueued=true}},{passive:true});
updateProgress();
menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.setAttribute('aria-expanded','false');nav.classList.remove('open');menu.focus()}});

// Cursor halo and magnetic CTA.
const halo=$('.pointer-halo');
if(matchMedia('(pointer:fine)').matches){
  addEventListener('pointermove',e=>{halo.style.left=e.clientX+'px';halo.style.top=e.clientY+'px'},{passive:true});
  $$('.magnetic').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)*.07,y=(e.clientY-r.top-r.height/2)*.1;el.style.transform=`translate(${x}px,${y}px)`});el.addEventListener('pointerleave',()=>el.style.transform='')});
}

// Cursor: the dot tracks the pointer; the ring chases it on a spring (overshoots, wobbles, stretches with speed).
const ring=$('.cursor-ring'), dot=$('.cursor-dot');
if(matchMedia('(pointer:fine)').matches&&ring&&dot){
  document.documentElement.classList.add('has-cursor');
  let tx=innerWidth/2,ty=innerHeight/2,rx=tx,ry=ty,vx=0,vy=0,scale=1,hover=false,down=false;
  const K=.14, DAMP=.76; // spring stiffness / damping: lower damping = more wobble
  addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY;document.body.classList.add('cursor-on');dot.style.transform=`translate(${tx}px,${ty}px)`},{passive:true});
  document.addEventListener('mouseleave',()=>document.body.classList.remove('cursor-on'));
  document.addEventListener('mouseenter',()=>document.body.classList.add('cursor-on'));
  addEventListener('pointerdown',()=>down=true);addEventListener('pointerup',()=>down=false);
  document.addEventListener('pointerover',e=>{hover=!!e.target.closest('a,button,label,select,.magnetic');ring.classList.toggle('is-link',hover)});
  const tick=()=>{
    if(reduced){rx=tx;ry=ty;vx=vy=0}else{vx+=(tx-rx)*K;vy+=(ty-ry)*K;vx*=DAMP;vy*=DAMP;rx+=vx;ry+=vy}
    const speed=Math.hypot(vx,vy), stretch=Math.min(speed*.025,.55), angle=Math.atan2(vy,vx)*180/Math.PI;
    const target=down?.7:hover?1.7:1; scale+=(target-scale)*.18;
    ring.style.transform=`translate(${rx}px,${ry}px) rotate(${angle}deg) scale(${scale*(1+stretch)},${scale*(1-stretch*.55)})`;
    requestAnimationFrame(tick)};
  tick();
}

// Honest contact flow: prepare an email draft rather than pretending to send/store data.
$('#contact-form').addEventListener('submit',e=>{
  e.preventDefault();const d=new FormData(e.currentTarget);
  const name=String(d.get('name')||'').trim(),email=String(d.get('email')||'').trim(),project=String(d.get('project')||'').trim(),details=String(d.get('details')||'').trim();
  const subject=encodeURIComponent(`MakeForYou project enquiry — ${project}`);
  const body=encodeURIComponent(`Hi MakeForYou,\\n\\nI'm ${name} (${email}).\\nProject: ${project}\\n\\nA little about the idea:\\n${details||'I would love to discuss a project.'}\\n\\nSent from the MakeForYou website.`);
  $('#form-status').textContent='Opening your email app with your enquiry…';
  location.href=`mailto:hello@makeforyou.studio?subject=${subject}&body=${body}`;
});

// Full-page ambient 3D: floating organic forms, not a tiny hero sculpture.
const ambient=$('#ambient-scene');
let renderer,scene,camera,world,animationId;
try{
  renderer=new THREE.WebGLRenderer({canvas:ambient,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,100);camera.position.z=10;
  scene.add(new THREE.HemisphereLight(0xf8edda,0x52634c,2.1));
  const key=new THREE.DirectionalLight(0xffe6bd,2.5);key.position.set(4,5,5);scene.add(key);
  const fill=new THREE.PointLight(0xc1cba8,15,24);fill.position.set(-4,1,5);scene.add(fill);
  const warm=new THREE.PointLight(0xc47f61,12,22);warm.position.set(5,-3,2);scene.add(warm);
  world=new THREE.Group();scene.add(world);
  const mats=[
    new THREE.MeshPhysicalMaterial({color:0x879875,roughness:.32,metalness:.08,clearcoat:.65,transparent:true,opacity:.44}),
    new THREE.MeshPhysicalMaterial({color:0xc47f61,roughness:.3,metalness:.08,clearcoat:.7,transparent:true,opacity:.38}),
    new THREE.MeshPhysicalMaterial({color:0xe7bb72,roughness:.35,metalness:.04,clearcoat:.5,transparent:true,opacity:.48}),
    new THREE.MeshPhysicalMaterial({color:0xb7c1a4,roughness:.25,metalness:.12,clearcoat:.8,transparent:true,opacity:.42})
  ];
  const forms=[];
  const isSmallScreen=matchMedia('(max-width: 700px)').matches;
  const formCount=isSmallScreen?8:17;
  for(let i=0;i<formCount;i++){
    let geo;
    if(i%4===0)geo=new THREE.TorusGeometry(.28+(i%3)*.1,.035,10,64);
    else if(i%4===1)geo=new THREE.IcosahedronGeometry(.25+(i%3)*.1,2);
    else if(i%4===2)geo=new THREE.SphereGeometry(.2+(i%3)*.1,24,18);
    else geo=new THREE.TorusKnotGeometry(.19,.035,60,8,2,3);
    const mesh=new THREE.Mesh(geo,mats[i%mats.length]);
    mesh.position.set((Math.random()-.5)*14,(Math.random()-.5)*9,(Math.random()-.5)*4-1);
    mesh.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);
    const scale=.75+Math.random()*1.45;mesh.scale.setScalar(scale);
    mesh.userData={x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,phase:Math.random()*Math.PI*2,speed:.18+Math.random()*.35};
    world.add(mesh);forms.push(mesh);
  }
  const count=isSmallScreen?150:450,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*17;positions[i*3+1]=(Math.random()-.5)*11;positions[i*3+2]=(Math.random()-.5)*6-1}
  const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0x66785c,size:.018,transparent:true,opacity:.55,sizeAttenuation:true}));scene.add(dust);
  let mx=0,my=0;if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5);my=(e.clientY/innerHeight-.5)},{passive:true});
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};resize();addEventListener('resize',resize,{passive:true});
  const render=now=>{animationId=requestAnimationFrame(render);const t=now*.001;
    camera.position.x+=(mx*.38-camera.position.x)*.018;camera.position.y+=(-my*.28-camera.position.y)*.018;camera.lookAt(0,0,0);
    forms.forEach(m=>{const d=m.userData;m.position.y=d.y+Math.sin(t*d.speed+d.phase)*.28;m.position.x=d.x+Math.cos(t*d.speed*.7+d.phase)*.13;if(!reduced){m.rotation.x+=.0012*d.speed;m.rotation.y+=.0018*d.speed}});
    if(!reduced)dust.rotation.y=t*.004;
    renderer.render(scene,camera);
  };animationId=requestAnimationFrame(render);
}catch(err){console.warn('Ambient 3D background unavailable; CSS design remains fully usable.',err);ambient.style.display='none'}
addEventListener('beforeunload',()=>{if(animationId)cancelAnimationFrame(animationId);renderer?.dispose()});
