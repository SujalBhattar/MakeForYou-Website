const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
$('#year').textContent=new Date().getFullYear();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.addEventListener('load',()=>setTimeout(()=>$('.page-loader')?.classList.add('loaded'),650));

// Scroll reveal with a staggered, gentle rise.
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');revealObserver.unobserve(e.target)}}),{threshold:.12});
$$('.reveal').forEach((el,i)=>{el.style.setProperty('--reveal-delay',`${Math.min(i%5,4)*65}ms`);revealObserver.observe(el)});

// Smooth, eased in-page scrolling (replaces the browser's abrupt native version).
const easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let scrollRaf=0;
const glideTo=(y,after)=>{
  cancelAnimationFrame(scrollRaf);
  const start=scrollY,max=document.documentElement.scrollHeight-innerHeight,target=Math.max(0,Math.min(y,max)),dist=target-start;
  if(reduced||Math.abs(dist)<2){scrollTo(0,target);after&&after();return}
  const dur=Math.min(1100,Math.max(550,Math.abs(dist)*.45));let t0=null;
  const stop=()=>{cancelAnimationFrame(scrollRaf);removeEventListener('wheel',stop);removeEventListener('touchstart',stop);removeEventListener('keydown',stop)};
  addEventListener('wheel',stop,{passive:true,once:true});addEventListener('touchstart',stop,{passive:true,once:true});addEventListener('keydown',stop,{once:true});
  const step=now=>{t0??=now;const p=Math.min((now-t0)/dur,1);scrollTo(0,start+dist*easeInOut(p));if(p<1)scrollRaf=requestAnimationFrame(step);else{stop();after&&after()}};
  scrollRaf=requestAnimationFrame(step);
};
document.documentElement.classList.add('js-smooth');
$$('a[href^="#"]').forEach(a=>{
  const id=a.getAttribute('href').slice(1);
  if(!id||id==='main'||a.classList.contains('wordmark'))return;
  a.addEventListener('click',e=>{
    const el=document.getElementById(id);if(!el)return;
    e.preventDefault();
    const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    glideTo(el.getBoundingClientRect().top+scrollY-pad,()=>{history.replaceState(null,'','#'+id)});
  });
});

// Mobile menu and active section tracking.
const menu=$('.menu-button'), nav=$('.nav');
const setMenu=open=>{menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');nav.classList.toggle('open',open)};
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
$$('.nav a,.header-cta').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.target.closest('.nav,.menu-button'))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}});
matchMedia('(min-width: 701px)').addEventListener('change',e=>{if(e.matches)setMenu(false)});
// Logo: always returns to the very top and keeps the address bar clean.
$$('.wordmark').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();setMenu(false);glideTo(0);history.replaceState(null,'',location.pathname+location.search)}));
const navObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){$$('.nav a').forEach(a=>a.classList.toggle('current',a.hash===`#${e.target.id}`))}}),{rootMargin:'-35% 0px -55% 0px'});
$$('main section[id]').forEach(s=>navObserver.observe(s));


// Light / dark theme: light by default, the visitor's choice is remembered.
const root=document.documentElement, themeBtn=$('.theme-toggle'), themeMeta=$('meta[name="theme-color"]');
const store={get(){try{return localStorage.getItem('mfy-theme')}catch{return null}},set(v){try{localStorage.setItem('mfy-theme',v)}catch{}}};
const applyTheme=(t,save)=>{
  if(!reduced&&root.dataset.theme&&root.dataset.theme!==t){root.classList.add('theme-fade');clearTimeout(applyTheme.tm);applyTheme.tm=setTimeout(()=>root.classList.remove('theme-fade'),500)}
  root.dataset.theme=t;
  if(themeMeta)themeMeta.content=t==='dark'?'#0e1410':'#e9e3d6';
  themeBtn.setAttribute('aria-checked',String(t==='dark'));
  if(save)store.set(t);
  window.dispatchEvent(new CustomEvent('themechange',{detail:t}));
};
applyTheme(root.dataset.theme==='dark'?'dark':'light',false);
themeBtn.addEventListener('click',()=>applyTheme(root.dataset.theme==='dark'?'light':'dark',true));

// A quiet reading-progress line adds a little motion without getting in the way.
const progress=document.createElement('div');progress.className='scroll-progress';progress.setAttribute('aria-hidden','true');document.body.append(progress);
let progressQueued=false;
const updateProgress=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?scrollY/max:0})`;progressQueued=false};
addEventListener('scroll',()=>{if(!progressQueued){requestAnimationFrame(updateProgress);progressQueued=true}},{passive:true});
updateProgress();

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
    const target=down?.7:1; scale+=(target-scale)*.18; // pressed shrinks; hovering links no longer enlarges the ring
    ring.style.transform=`translate(${rx}px,${ry}px) rotate(${angle}deg) scale(${scale*(1+stretch)},${scale*(1-stretch*.55)})`;
    requestAnimationFrame(tick)};
  tick();
}

// Honest contact flow: validate, then prepare an email draft (nothing is sent or stored by the site).
const CONTACT_EMAIL='sbhattar688@gmail.com';
const form=$('#contact-form'), status=$('#form-status');
const fields={name:$('#f-name'),email:$('#f-email'),project:$('#f-project')};
const messages={
  name:v=>v.length<2?'Please tell us your name.':'',
  email:v=>!v?'Please add your email so we can reply.':!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?'That email doesn\u2019t look right. Try something like name@example.com.':'',
  project:v=>!v?'Please choose what you\u2019d like to make.':''
};
const setError=(key,msg)=>{const el=fields[key],out=$('#err-'+key);out.textContent=msg;el.setAttribute('aria-invalid',msg?'true':'false');el.closest('label').classList.toggle('has-error',!!msg)};
const showStatus=(type,html)=>{status.hidden=false;status.className='form-status is-'+type;status.innerHTML=html};
Object.entries(fields).forEach(([key,el])=>{
  el.addEventListener('blur',()=>setError(key,messages[key](el.value.trim())));
  el.addEventListener('input',()=>{if(el.getAttribute('aria-invalid')==='true')setError(key,messages[key](el.value.trim()))});
});
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
form.addEventListener('submit',e=>{
  e.preventDefault();
  const d=new FormData(form);
  const name=String(d.get('name')||'').trim(),email=String(d.get('email')||'').trim(),project=String(d.get('project')||'').trim(),details=String(d.get('details')||'').trim();
  const values={name,email,project};
  const bad=Object.keys(fields).filter(k=>{const m=messages[k](values[k]);setError(k,m);return m});
  if(bad.length){
    showStatus('error','<strong>Almost there.</strong> Please fix the highlighted '+(bad.length>1?'fields':'field')+' and try again.');
    fields[bad[0]].focus();return;
  }
  const subjectText=`MakeForYou project enquiry: ${project}`;
  const bodyText=`Hi MakeForYou,\n\nI'm ${name} (${email}).\nProject: ${project}\n\nA little about the idea:\n${details||'I would love to discuss a project.'}\n\nSent from the MakeForYou website.`;
  const mailto=`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
  showStatus('success',`<strong>Thank you, ${esc(name)}!</strong> Your email app should open with your message ready to send. Nothing happened? <button type="button" class="status-link" data-copy>Copy the message</button> or write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`);
  status.focus({preventScroll:true});
  location.href=mailto.length>1900?`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectText)}`:mailto;
  status.querySelector('[data-copy]').addEventListener('click',async ev=>{
    const btn=ev.currentTarget;
    try{await navigator.clipboard.writeText(`To: ${CONTACT_EMAIL}\nSubject: ${subjectText}\n\n${bodyText}`);btn.textContent='Copied \u2713'}
    catch{showStatus('error',`We couldn\u2019t copy automatically. Please email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> directly.`)}
  });
});

// Full-page ambient 3D: floating organic forms. Loaded last and defensively, so the rest of the site works even if it can't load.
(async()=>{
const ambient=$('#ambient-scene');
let renderer,animationId;
try{
  const THREE=await import('three');
  renderer=new THREE.WebGLRenderer({canvas:ambient,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,100);camera.position.z=10;
  const hemi=new THREE.HemisphereLight(0xf8edda,0x52634c,2.1);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffe6bd,2.5);key.position.set(4,5,5);scene.add(key);
  const fill=new THREE.PointLight(0xc1cba8,15,24);fill.position.set(-4,1,5);scene.add(fill);
  const warm=new THREE.PointLight(0xc47f61,12,22);warm.position.set(5,-3,2);scene.add(warm);
  const world=new THREE.Group();scene.add(world);
  const palette={
    light:{colors:[0x879875,0xc47f61,0xe7bb72,0xb7c1a4],opacity:[.44,.38,.48,.42],dust:0x66785c,dustOpacity:.55,hemi:2.1,key:2.5},
    dark:{colors:[0x9db28a,0xd98e6d,0xe7bb72,0xc9d4b6],opacity:[.5,.42,.52,.46],dust:0xb7c1a4,dustOpacity:.5,hemi:1.5,key:2}
  };
  const mats=palette.light.colors.map(c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.32,metalness:.08,clearcoat:.65,transparent:true,opacity:.44}));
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
  const dustMat=new THREE.PointsMaterial({color:0x66785c,size:.018,transparent:true,opacity:.55,sizeAttenuation:true});
  const dust=new THREE.Points(dustGeo,dustMat);scene.add(dust);
  const paint=t=>{const p=palette[t==='dark'?'dark':'light'];mats.forEach((m,i)=>{m.color.setHex(p.colors[i]);m.opacity=p.opacity[i]});dustMat.color.setHex(p.dust);dustMat.opacity=p.dustOpacity;hemi.intensity=p.hemi;key.intensity=p.key};
  paint(document.documentElement.dataset.theme);
  window.addEventListener('themechange',e=>paint(e.detail));
  let mx=0,my=0;if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5);my=(e.clientY/innerHeight-.5)},{passive:true});
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};resize();addEventListener('resize',resize,{passive:true});
  const render=now=>{animationId=requestAnimationFrame(render);const t=now*.001;
    camera.position.x+=(mx*.38-camera.position.x)*.018;camera.position.y+=(-my*.28-camera.position.y)*.018;camera.lookAt(0,0,0);
    forms.forEach(m=>{const d=m.userData;m.position.y=d.y+Math.sin(t*d.speed+d.phase)*.28;m.position.x=d.x+Math.cos(t*d.speed*.7+d.phase)*.13;if(!reduced){m.rotation.x+=.0012*d.speed;m.rotation.y+=.0018*d.speed}});
    if(!reduced)dust.rotation.y=t*.004;
    renderer.render(scene,camera);
  };animationId=requestAnimationFrame(render);
}catch(err){console.warn('Ambient 3D background unavailable; the rest of the site is unaffected.',err);ambient.style.display='none'}
addEventListener('beforeunload',()=>{if(animationId)cancelAnimationFrame(animationId);renderer?.dispose()});
})();
