import{createScan,along}from'/scan.js?v=1'
import{command,readBarcode,encode}from'/journey-demos.js?v=3'
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},near=(a,b,k)=>a+(b-a)*k
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,hovers=matchMedia('(hover:hover) and (pointer:fine)').matches,portrait=matchMedia('(max-width:819px) and (max-aspect-ratio:13/10),(max-aspect-ratio:9/10)'),light=navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<700
const INK=[.0314,.0431,.0667],state={voice:0},root=document.documentElement;root.classList.add('js')
/* Nothing below reads the scroll position. The browser moves the page; observers say what is on screen. */
const watch=(e,f,rootMargin='0px')=>e&&new IntersectionObserver(l=>f(l[l.length-1].isIntersecting),{rootMargin}).observe(e)
const visible=new Map,onscreen=(e,m)=>{visible.set(e,false);watch(e,v=>{visible.set(e,v);wake()},m)}
let raf=0,last=0;const jobs=[];function wake(){if(!raf&&!document.hidden){last=0;raf=requestAnimationFrame(loop)}}
function loop(now){raf=0;const T=now/1000,dt=last?Math.min(.05,T-last):.016;last=T;let busy=false;for(const j of jobs)if(visible.get(j.el)){j.draw(T,dt);busy=true}if(busy&&!document.hidden)raf=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',wake)

/* ---------- the brain ---------- */
const canvas=$('#scan'),theatre=$('#theatre'),bye=$('#contact'),stage=theatre.querySelector('.pin'),foot=bye.querySelector('.pin'),steps=[...document.querySelectorAll('.step')],words=document.querySelector('.words'),says=[...words.children],views=$('.views'),boxes=[...views.children],pause=$('#pause')
let scan=null;try{scan=createScan(canvas)}catch(e){console.error(e)}if(!scan)document.body.classList.add('no-gl')
let W=1,H=1,F=1,up=false,room=[],flats=[],dpr=Math.min(devicePixelRatio||1,light?1.6:2),step=0,since=0,stopped=calm,ready=false
function fit(force){const w=stage.clientWidth,h=stage.clientHeight;if(!w||(!force&&w===W&&h===H))return;W=w;H=h;F=words.offsetHeight;up=portrait.matches
 const cap=Math.sqrt((light?1.5e6:3.4e6)/(W*H));scan?.size(W,H,Math.min(dpr,cap))
 room=says.map(e=>F-e.offsetHeight-24);window.still?.()
 if(up){const vh=Math.round((W-56)/3);root.style.setProperty('--vh',vh+'px');root.style.setProperty('--vy',Math.round(room[2]-vh-14)+'px')}
 const o=views.getBoundingClientRect();flats=boxes.map(b=>{const r=b.getBoundingClientRect(),s=Math.min(r.width,r.height)-4;return[r.left+(r.width-s)/2,r.top-stage.getBoundingClientRect().top+(r.height-s)/2,s,s]});wake()}
/* pointer: a mouse steers, a sideways drag steers on a phone, and it wanders by itself when left alone */
let px=0,py=0,mx=0,my=0,touched=-9,turn=0,spin=0,held=null
const aim=(x,y)=>{px=clamp((x/innerWidth-.5)*2,-1,1);py=clamp((y/innerHeight-.5)*2,-1,1);touched=performance.now()/1000}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim(e.clientX,e.clientY);if(held&&held.id===e.pointerId){const d=e.clientX-held.x;held.x=e.clientX;spin=d*.006;if(e.pointerType!=='mouse')aim(e.clientX,e.clientY-innerHeight*.12)}},{passive:true})
for(const z of[theatre,bye])z.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;held={id:e.pointerId,x:e.clientX}},{passive:true})
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>held=null,{passive:true})
pause.onclick=()=>{stopped=!stopped;pause.setAttribute('aria-pressed',stopped);pause.textContent=stopped?'Resume':'Pause';wake()}

const s={glass:0,fib:0,reg:0,dots:0,sweep:0,cut:0,roi:0,spine:0,s1:0,s2:0,az:1.15,el:.24,x:0,y:0,k:1,tip:[60,90,80],ball:[0,0,20]};let set=false,clock=0,pickAt=0
const go=(k,to,secs,dt)=>s[k]=calm?to:s[k]<to?Math.min(to,s[k]+dt/secs):Math.max(to,s[k]-dt/secs)
const POSE=[[1.2,.22,1],[.62,.30,1],[.72,.42,.96],[1.95,.62,1.02],[.62,.42,1],[1.2,.22,1]]
function place(i){if(up){const top=document.querySelector('.bar').offsetHeight+8,bot=i===2?room[2]-(W-56)/3-22:i===5?F-foot.parentElement.querySelector('.say').offsetHeight-60:room[i],h=Math.max(120,bot-top);return[W/2,top+h/2,Math.min((W-20)/182,h/156)]}
 const right=i===2?flats[0]?flats[0][0]-20:W:W-24,left=W*(i===2?.42:.475),k=Math.min((right-left)/(i===2?158:178),(F-90)/152)*POSE[i][2];return[(left+right)/2,F*.52,k]}
/* on a phone the picture gives way while the page is moving, or for good if the phone is struggling: half the frames, same canvas */
let moving=0,slow=0,thrift=false,skipped=0;if(light)addEventListener('scroll',()=>moving=performance.now(),{passive:true})
function brain(T,dt){if(!ready)return;slow=near(slow,dt,.03);if(slow>.03)thrift=true;if((thrift||performance.now()-moving<160&&light)&&!skipped){skipped=dt;return}dt=Math.min(.07,dt+skipped);skipped=0;const live=!stopped,i=step;clock+=live?dt:0;since+=dt;const t=clock,idle=T-touched>1.8
 mx=near(mx,idle?0:px,1-Math.exp(-dt*4.5));my=near(my,idle?0:py,1-Math.exp(-dt*4.5));turn+=spin;spin*=held?0:Math.exp(-dt*3);if(!held&&(i===2||i===3))turn*=Math.exp(-dt*1.2)
 const P=POSE[i],[x,y,k]=place(i),e=calm||!set?1:1-Math.exp(-dt*3.4),wander=i===2?.10:i===3?.35:i===4?.38:.55
 s.x=near(s.x,x,e);s.y=near(s.y,y,e);s.k=near(s.k,k,e);s.az=near(s.az,P[0]+Math.sin(t*.32)*wander+(i===2||i===3?0:mx*.35),e);s.el=near(s.el,P[1]+Math.sin(t*.23)*.06-(i===2||i===3?0:my*.12),e);set=true
 const home=i===0||i===5,fibres=home||i===3
 go('fib',fibres?1:0,fibres?2.6:.5,dt);go('glass',fibres?1:0,.7,dt)
 if(i===1)go('reg',1,2.6,dt);else if(home)s.reg=0;else s.reg=1
 go('sweep',i===2||(i===1&&s.reg>.97)?1:0,fibres?1.1:1.5,dt);go('dots',i===1&&s.sweep<1?1:0,.4,dt);go('cut',i===2&&s.sweep===1?1:0,1.5,dt);go('roi',i===3&&s.fib>.5?1:0,.6,dt)
 go('spine',i===4?1:0,1.2,dt);const pin=i===4&&s.spine>.8;go('s1',pin?1:0,pin?2.4:.4,dt);go('s2',pin&&s.s1>.7?1:0,pin?2.4:.4,dt)
 scan.clear(INK);const sp=sm(0,1,s.spine),drop=sp*H*.95,az=s.az+turn,c=[0,-17,4]
 /* the three views belong to the steering step only */
 const showViews=i===2&&s.cut>.15;if(views.classList.contains('on')!==showViews)views.classList.toggle('on',showViews)
 if(sp<1){scan.view(az,s.el,s.k,s.x,s.y-drop,c);const z=mix(-82,90,sm(0,1,s.sweep)),far=[62,92,86]
  if(s.cut>0){const a=idle||calm,q=sm(0,1,s.cut),r=[-Math.cos(az),Math.sin(az)],ax=a?Math.sin(t*.55)*.8:mx,ay=a?Math.sin(t*.41+1)*.8:my,to=[clamp(15+r[0]*ax*30+ay*4,3,48),clamp(24+r[1]*ax*34,-22,52),clamp(12-ay*30,-18,44)],g=calm?1:1-Math.exp(-dt*5);s.t??=to;s.t=s.t.map((v,j)=>near(v,to[j],g));s.tip=s.t.map((v,j)=>mix(far[j],v,q))}
  if(s.sweep>0){const on=s.cut>0;scan.mesh('brain',{uSweep:s.sweep===1?999:z,uCut:on?1:0,uTip:s.tip,uC:[.93,.80,.76],uD:[.36,.17,.17],uGloss:.32});if(on){scan.faces(s.tip);scan.mesh('probe',{uM:along(s.tip,[.42,.62,.86]),uC:[.93,.95,.98],uD:[.4,.44,.5],uGloss:.9})}}
  if(s.fib>0){const u={uW:up?.75:1.05,uG:sm(0,1,s.fib)*1.0+s.fib*.2,uT:t}
   if(s.roi>0){const a=idle||calm,ax=a?Math.sin(t*.42):mx,ay=a?Math.sin(t*.3+.6):my,r=[-Math.cos(az),Math.sin(az)],to=[r[0]*ax*36,2+r[1]*ax*50,18-ay*30],g=calm?1:1-Math.exp(-dt*4);s.ball=s.ball.map((v,j)=>near(v,to[j],g));if(T-pickAt>.06){pickAt=T;scan.pick(s.ball,11)}
    scan.strands({...u,uW:u.uW*1.25},true);const R=11/4.6;scan.glass('ball',{uM:[R,0,0,0,0,R,0,0,0,0,R,0,...s.ball,1],uC:[1.4,1.4,1.4],uAl:s.roi});scan.strands({...u,uAl:mix(.99,.07,s.roi)})}
   else scan.strands(u)}
  if(s.glass>0&&s.sweep<1)scan.glass('brain',{uSweep:s.sweep>0?z:-999,uC:[.34,.48,.78],uAl:s.glass*(1-s.roi*.35)})
  if(s.dots>0)scan.dots({uG:s.reg,uPx:(up?1.5:2)*canvas.width/W,uAl:s.dots*.95})
  if(showViews)['axial','coronal','sagittal'].forEach((n,j)=>scan.flat(n,flats[j],s.tip,sm(.15,.8,s.cut)))}
 if(sp>0&&scan.has('vert')){const q=s.k*(up?1.14:1.3);scan.view(s.az+turn+.05,s.el,q,s.x,s.y+(1-sp)*H*.95,[0,14,0]);const M=z=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,z,1],bone={uC:[.90,.85,.76],uD:[.30,.22,.17],uGloss:.18}
  for(const z of[-39,39])scan.mesh('vert',{uM:M(z),...bone});for(const z of[-19.5,19.5])scan.mesh('disc',{uM:M(z),uC:[.44,.56,.68],uD:[.13,.19,.27],uGloss:.4})
  for(const[d,p]of[[1,s.s1],[-1,s.s2]]){const tip=[d*8,-10,1],dir=[d*.30,.94,.15],e=1-Math.pow(1-p,3),l=(1-e)*62,m=Math.hypot(...dir),at=tip.map((v,j)=>v+dir[j]/m*l),rod=along(tip,dir);for(let j=0;j<8;j++)if(j%4<3)rod[j]*=.55;for(let j=8;j<11;j++)rod[j]*=1.55
   scan.mesh('rod',{uM:rod,uC:[1,.32,.27],uD:[1,.32,.27],uGloss:0});if(p>0||s.spine===1)scan.mesh('screw',{uM:along(at,dir,l*.55),uC:[.80,.85,.93],uD:[.20,.25,.34],uGloss:1})}
  scan.glass('vert',{uM:M(0),uC:[1.1,1.,.84],uAl:.85})}
 if(!canvas.classList.contains('drawn')){canvas.classList.add('drawn');setTimeout(()=>$('#still')?.parentElement.remove(),600)}
 tune(dt)}
/* prepare every kind of drawing up front, so nothing has to be prepared in the middle of a swipe */
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],later=f=>(window.requestIdleCallback||(g=>setTimeout(g,60)))(f,{timeout:900});function warm(){const t=[14,24,12],o={uM:I,uC:[0,0,0],uD:[0,0,0]};[()=>scan.mesh('brain',{...o,uCut:1,uTip:t}),()=>scan.dots({uG:1,uPx:1,uAl:0}),()=>{scan.faces(t);scan.mesh('probe',o)},()=>scan.flat('axial',[0,0,8,8],t,0),()=>{scan.pick([0,0,20],11);scan.strands({uW:.1,uG:1,uT:0,uAl:0},true)},()=>{for(const m of['vert','disc','screw','rod'])scan.mesh(m,o)},()=>{scan.glass('vert',{...o,uAl:0});scan.glass('ball',{...o,uAl:0})}].forEach((f,i)=>setTimeout(()=>later(()=>{f();wake()}),i*140))}
/* once, right after the picture appears: use fewer pixels if this device needs it. Never again while you scroll. */
let n=0,sum=0,tuned=false;function tune(dt){if(tuned)return;n++;if(n>12)sum+=dt;if(n===48){tuned=true;const a=sum/36;if(a>.024&&dpr>1.2){dpr=Math.max(1,dpr*.72);fit(true)}}}
if(scan){jobs.push({get el(){return canvas.parentElement},draw:brain});for(const e of[stage,foot])onscreen(e)
 /* the same brain closes the page: the canvas is handed over while neither end is on screen */
 watch(bye,v=>{if(v){foot.append(canvas);if(step!==5)steps0=step;step=5;set=false;wake()}},'70% 0px');watch(theatre,v=>{if(v&&canvas.parentElement!==stage){stage.prepend(canvas);step=steps0;tell(step);set=false;wake()}},'70% 0px')
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.body.classList.add('no-gl')})}
let steps0=0
const tell=i=>says.forEach((e,j)=>e.classList.toggle('on',i===j));tell(0)
steps.forEach((e,i)=>watch(e,v=>{if(v&&canvas.parentElement!==foot){step=steps0=i;since=0;tell(i);wake()}},'-50% 0px -50%'))
says[0].addEventListener('focusin',()=>{if(step)scrollTo({top:0,behavior:'instant'})})
{let w=innerWidth;const re=()=>{fit();if(innerWidth!==w){w=innerWidth;fit(true)}};new ResizeObserver(re).observe(stage);fit(true);document.fonts?.ready.then(()=>fit(true))}
if(scan)Promise.all([scan.brain(),scan.fibers(light?.62:1)]).then(()=>{ready=true;if(step===0)s.glass=s.fib=1;/* the still already shows it whole */wake();return scan.scan()}).then(()=>scan.spine()).then(()=>warm()).catch(e=>{console.error(e);if(!ready)document.body.classList.add('no-gl')})
if(location.hostname==='localhost')Object.assign(window,{scan,s,skipTo:n=>pickAt=n,skip:(secs,T=performance.now()/1000)=>{for(let i=0;i<secs*20;i++)for(const j of jobs)if(visible.get(j.el))j.draw(T+i/20,.05);return[step,canvas.width,canvas.height,dpr]}})

/* ---------- small moving lines, drawn in their own little canvases ---------- */
const lines=(c)=>{const x=c.getContext('2d');let w=0,h=0;new ResizeObserver(()=>{const d=Math.min(2,devicePixelRatio||1);w=c.clientWidth;h=c.clientHeight;if(!w)return;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0)}).observe(c);return(n,level,color)=>{x.clearRect(0,0,w,h);x.fillStyle=color;const g=w/n;x.beginPath();for(let i=0;i<n;i++){const v=Math.max(1.5,level(i)*h);x.rect((i+.3)*g,(h-v)/2,Math.max(1,g*.42),v)}x.fill()}}

/* ---------- the arm: the signal comes first, then the elbow curls all the way up and lets go ---------- */
{const c=$('#arm'),sec=$('#emg'),tr=lines($('#trace')),tape=new Float32Array(150);let A=null,tapeT=0,con=0,w=0,h=0,free=0,started=false,drawArm=null
 const size=()=>{w=c.clientWidth;h=c.clientHeight;const say=sec.querySelector('.say');free=say.offsetTop+say.parentElement.offsetTop;A?.size(w,h,Math.min(devicePixelRatio||1,light?1.5:2,Math.sqrt(2.6e6/(w*h))));wake()}
 watch(sec,async v=>{if(!v||started)return;started=true;try{const{createStage}=await import('/stage.js?v=1');A=createStage(c,{arm:'/media/arm.webp'});if(!A)throw 0;await A.load('arm');new ResizeObserver(size).observe(c);size();drawArm=draw}catch(e){document.body.classList.add('no-gl')}},'120% 0px')
 function draw(T,dt){const t=T%4.6,mine=hovers&&T-touched<1.8,signal=calm?.5:mine?clamp((.75-py)/1.4):sm(.25,.55,t)*(1-sm(2.3,2.7,t)),want=calm?.6:mine?clamp((.75-py)/1.4):sm(.45,1.75,t)*(1-sm(2.45,3.9,t));con+=(want-con)*(calm?1:1-Math.exp(-dt*(mine?7:16)));tapeT+=dt*45;while(tapeT>=1){tapeT--;tape.copyWithin(0,1);tape[149]=(.05+signal*.95)*(.18+.82*Math.random())}
  A.clear(INK);const p=portrait.matches,lo=p?free-6:h*.98,Z=Math.min((lo-64)/1.1,p?(w-16)*.96:w*.56),top=(64+lo)/2-Z*.77;A.quad('arm',[w-Z*.5+4,top+Z*.675],[Z*.55,Z*.675],0,'arm',{uC1:con,uA:1,uPulse:calm||mine?-2:sm(.1,.75,t)*1.5-.2});tr(150,i=>tape[i],'#3fdc8b')}
 onscreen(sec);jobs.push({el:sec,draw:(T,dt)=>drawArm?.(T,dt)})}

/* ---------- Zone Mode's voice ---------- */
const talk=$('#zone-mode');{const c=$('#wave'),d=lines(c);let v=0;onscreen(c);jobs.push({el:c,draw(T,dt){v+=(state.voice-v)*(1-Math.exp(-dt*8));const n=c.clientWidth<420?70:120;d(n,i=>{const q=i/(n-1),e=Math.pow(Math.sin(q*3.14),1.4);return .03+e*(.06*(calm?.4:.5+.5*Math.sin(T*2+i*.2))+v*.9*Math.abs(Math.sin(T*(7+i*.618%1*9)+i*1.7)))},'#161c05')}})}

/* ---------- an X-wave, from Lu and Greenleaf's zeroth-order solution: a0 / sqrt((r sin z)^2 + (a0 - i(z cos z - ct))^2) ---------- */
{const c=$('#xwave'),x=c.getContext('2d'),w=c.width,h=c.height,im=x.createImageData(w,h),a0=.05,ze=.72,sn=Math.sin(ze),cs=Math.cos(ze),stops=[[8,11,17],[52,22,92],[150,38,112],[226,82,66],[250,170,52],[252,246,190]],lut=new Uint8Array(256*3);for(let i=0;i<256;i++){const q=i/255*5,k=Math.min(4,q|0);for(let j=0;j<3;j++)lut[i*3+j]=mix(stops[k][j],stops[k+1][j],q-k)}
 let odd=0;const draw=T=>{if(odd++%2)return;const ct=calm?0:((T*.42)%5.2)-2.6;for(let j=0;j<h;j++){const r=(j-h/2+.5)/h*1.5,u=r*r*sn*sn;for(let i=0;i<w;i++){const b=-((i-w/2)/w*6*.9*cs-ct*cs),re=u+a0*a0-b*b,q=2*a0*b,m=Math.hypot(re,q),R=Math.sqrt(m),re2=Math.sqrt((m+re)/2),v=clamp(Math.pow(a0*re2/(R*R+1e-9),.62)*1.05),k=(v*255|0)*3,o=(j*w+i)*4;im.data[o]=lut[k];im.data[o+1]=lut[k+1];im.data[o+2]=lut[k+2];im.data[o+3]=255}}x.putImageData(im,0,0)}
 onscreen(c);jobs.push({el:c,draw})}

/* ---------- VitaVest: breathing, a pause, the vest answers, breathing again. Drawn, not recorded. ---------- */
{const c=$('#breath'),x=c.getContext('2d'),L=11;let w=0,h=0;new ResizeObserver(()=>{const d=Math.min(2,devicePixelRatio||1);w=c.clientWidth;h=c.clientHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);wake()}).observe(c)
 const breath=t=>{t=((t%L)+L)%L;const on=1-sm(4.2,4.9,t)+sm(7.3,8.3,t);return Math.sin(t*Math.PI*12/L)*on*(.92+.08*Math.sin(t*Math.PI*4/L))},help=t=>{t=((t%L)+L)%L;return sm(5.7,5.9,t)*(1-sm(7.5,7.8,t))}
 onscreen(c);jobs.push({el:c,draw(T){if(!w)return;x.clearRect(0,0,w,h);const span=Math.max(6,w/62),now=calm?8.6:T,X=t=>w*.9-(now-t)/span*w*.9,A=h*.2,m=h*.52;x.lineCap=x.lineJoin='round'
  x.strokeStyle='#d92f24';x.lineWidth=3;x.beginPath();for(let t=Math.ceil((now-span)*5)/5;t<now;t+=.2){const q=help(t);if(q>.1){const l=A*(.55+.35*Math.abs(Math.sin(t*9)))*q;x.moveTo(X(t),m-l);x.lineTo(X(t),m+l)}}x.stroke()
  x.strokeStyle='#0d131d';x.lineWidth=2.5;x.beginPath();for(let i=0;i<=w*.9;i+=2){const t=now-(w*.9-i)/(w*.9)*span;i?x.lineTo(i,m-breath(t)*A):x.moveTo(i,m-breath(t)*A)}x.stroke()
  x.fillStyle=help(now)>.1?'#d92f24':'#0d131d';x.beginPath();x.arc(w*.9,m-breath(now)*A,6,0,7);x.fill()}})}

/* ---------- line figures that answer the pointer ---------- */
{const box=$('#projects');let done=false;watch(box,v=>{if(v&&!done){done=true;import('/hair.js?v=1').then(m=>document.querySelectorAll('[data-hair]').forEach(e=>{const f=m.figure(e,e.dataset.hair,{calm,hovers});onscreen(e);jobs.push({el:e,draw:f});wake()})).catch(console.error)}},'60% 0px')}

/* the header follows the section under it */
{const meta=$('meta[name=theme-color]');document.querySelectorAll('main>section').forEach(p=>watch(p,v=>{if(!v)return;const l=p.classList.contains('light');document.body.dataset.at=l?'light':p===theatre||p===bye?'top':'dark';meta.content=l?'#eceff3':'#080b11'},'-28px 0px -'+Math.max(0,innerHeight-60)+'px'));}
const seenOnce=(e,f)=>watch(e,f,'-35% 0px -30%')

/* an iPhone Duo that unfolds the first time you reach it */
const unfold=async d=>{if(!d.classList.contains('open')){d.classList.add('open');await wait(calm?0:1250)}d.classList.add('flat')}

/* Turn the phone, or open and close a real Duo: stay on what you were looking at, and the Duo on the page does what the one in your hand did */
{let at=null,t=0,w=innerWidth,hand=0;/* only your own scrolling moves the bookmark, never the jump a new width causes */for(const n of['touchstart','touchmove','touchend','wheel','keydown','pointerdown'])addEventListener(n,()=>hand=performance.now(),{passive:true,capture:true});const mid=()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.duo,article,#apps li,.bento li,.record li,.jobs li,main>section');if(e){const r=e.getBoundingClientRect();at={e,k:(innerHeight/2-r.top)/r.height}}}
 const stay=()=>{if(!at?.e.isConnected)return;const r=at.e.getBoundingClientRect(),duo=at.e.classList.contains('duo');scrollBy({top:r.top+r.height*(duo?.5:at.k)-innerHeight/2-(duo?document.querySelector('.bar').offsetHeight/2:0),behavior:'instant'})}
 addEventListener('scroll',()=>{if(innerWidth!==w||performance.now()-hand>5000)return;clearTimeout(t);t=setTimeout(()=>innerWidth===w&&mid(),120)},{passive:true});setTimeout(mid,1200)
 addEventListener('resize',()=>{if(innerWidth===w)return;const was=w;w=innerWidth;clearTimeout(t);const now=performance.now();hand=Math.min(hand,now-5001);stay();for(const ms of[30,200,500,1000,1800])setTimeout(()=>hand<now&&stay(),ms)
  if(calm||(was>600)===(w>600))return;const wide=w>600;document.querySelectorAll('.duo.open').forEach(d=>{const c=!wide&&d.id==='handset'?'shutting':wide?'opening':'';if(!c)return;d.classList.remove('shutting','opening');d.offsetWidth;d.classList.add(c);setTimeout(()=>d.classList.remove(c),1100)})})}

/* Zone Mode: the app's own pile. Real cards from its home screen fall in, and every set you say drops on top. */
let zoneOn=false,sets=[],mine=false,intro=false,rec=null,pit=null,cards=[];const heard=$('#heard'),ask=$('#ask'),list=$('#sets'),well=$('#pit'),mic=$('#mic'),wait=ms=>new Promise(r=>setTimeout(r,ms)),HELLO=ask.textContent
const label=(n,a,b)=>{n.innerHTML='<svg viewBox="0 0 80 26" aria-hidden="true"><path d="M2 13h9M69 13h9M11 7h4v12h-4zM15 4h4v18h-4zM19 1h5v24h-5zM56 1h5v24h-5zM61 4h4v18h-4zM65 7h4v12h-4z"/><path class="bar" d="M24 13h32"/></svg>';for(const[t,x]of[['b',b],['span',a]]){const e=document.createElement(t);e.textContent=x;n.append(e)}},asText=s=>[s.name,s.lb+' lb × '+s.reps]
const pitReady=import('/fall.js?v=6').then(m=>{pit=m.createPit(well);jobs.push({el:well,draw(T,dt){pit.draw(T,dt);/* throwing cards about never costs you any: one stuck above the box is pressed in and the rest make room */over=pit.blocked?over+dt:0;if(over>1.2){over=0;pit.letIn()}}});onscreen(well);new ResizeObserver(()=>{if(pit.bodies.length){trim();wake()}}).observe(well)}).catch(console.error)
let over=0;const extras=[]
const shed=()=>{const old=extras.shift()||(cards.length>1?cards.shift():null);if(!old)return;pit.drop(old);old.classList.add('gone');setTimeout(()=>old.remove(),260)}
function trim(){while(pit.full>.72&&cards.length+extras.length>3)shed()}
let lane=.5;function toss(n){lane=(lane+.382)%1;pit.add(n,.12+lane*.76,(Math.random()-.5)*1.3);if(calm)pit.settle();trim();stacked();wake()}
function paint(prev){if(!pit)return;const add=sets.length-prev.length
 if(add>0){const li=document.createElement('li');li.className='card mine';label(li,...asText(sets[sets.length-1]));list.append(li);cards.push(li);toss(li)}
 else if(add<0){const li=cards.pop();if(li){pit.drop(li);li.classList.add('gone');setTimeout(()=>li.remove(),260)}}
 else if(sets.length){const li=cards[cards.length-1];if(li){label(li,...asText(sets[sets.length-1]));pit.resize(li);pit.bump(li);if(calm)pit.settle()}}wake()}
function say(t){const r=command(t,sets);if(!r){ask.textContent='I didn’t catch a set.';heard.textContent='Heard “'+t.slice(0,60)+'”. Try “log bench 20 x 5”.';return false}const prev=sets;sets=r.sets;paint(prev);heard.textContent=r.say+'.';return r}
const PILE=['/media/cards/pull-big.webp','/media/cards/push-list.webp','/media/cards/map.webp','/media/cards/legs-big.webp','/media/cards/push-bars.webp','/media/cards/pull-22.webp','/media/cards/pull-list.webp','/media/cards/evening.webp','/media/cards/push-nov.webp','/media/cards/pull-nov.webp','/media/cards/legs-fri.webp','/media/cards/push-mon.webp','/media/cards/legs-bars.webp','/media/cards/evening-2.webp','/media/cards/pull-dec.webp','/media/cards/evening-3.webp','/media/cards/legs-big.webp','/media/cards/push-bars.webp','/media/cards/pull-list.webp','/media/cards/pull-big.webp','/media/cards/map.webp','/media/cards/push-list.webp']
async function zoneIntro(){if(intro)return;intro=true;await pitReady;if(!pit)return
 const imgs=await Promise.all(PILE.map(u=>{const i=new Image;i.src=u;i.alt='';i.draggable=false;i.className='card real';return i.decode().then(()=>i,()=>null)}));await unfold($('#zduo'))
 for(const d of imgs){if(!d)continue;well.append(d);if(pit.full+d.offsetWidth*d.offsetHeight/(well.clientWidth*well.clientHeight)>(well.clientWidth<420?.48:.56)){d.remove();continue}extras.push(d);toss(d);if(!calm)await wait(120)}
 for(const t of['Log bench 20 x 5','Make it 25','RDL 150 for 5']){await wait(calm?0:900);if(mine)return;state.voice=1;if(calm)ask.textContent='“'+t+'”';else for(let i=1;i<=t.length;i++){if(mine)return;ask.textContent='“'+t.slice(0,i);await wait(46)}ask.textContent='“'+t+'”';state.voice=0;await wait(calm?0:260);if(mine)return;say(t)}
 await wait(calm?0:1500);if(!mine){ask.textContent=HELLO;heard.textContent=SR?'Tap the mic and say “log bench 20 x 5”.':'Tap a phrase to log it.'}
 while(!calm&&!mine){await wait(7000);if(!mine&&zoneOn&&!document.hidden){pit.scatter();wake()}}}
const toggle=$('#pilewall'),blow=async()=>{claim();hush();await pitReady;if(!pit)return;pit.scatter();stacked();if(calm)pit.settle();wake()},stacked=()=>{const w=!!pit?.walled;toggle.setAttribute('aria-label',w?'Show as pile':'Show side by side');toggle.classList.toggle('on',w)}
$('#shake').onclick=$('#blow').onclick=blow
toggle.onclick=async()=>{claim();hush();await pitReady;if(!pit?.bodies.length)return;pit.wall();stacked();if(calm)pit.settle();wake()}
function hush(){const r=rec;rec=null;clearTimeout(mic.done);if(r)try{r.abort()}catch{}state.voice=0;mic.setAttribute('aria-pressed','false')}
const claim=()=>{mine=true;state.voice=0}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){mic.hidden=true;heard.textContent='Tap a phrase to log it.';$('#micnote').textContent='This browser can’t listen, so tap a phrase instead.'}
mic.onclick=()=>{claim();if(rec){try{rec.stop()}catch{hush()}return}rec=new SR;rec.lang='en-US';rec.interimResults=true;let final='',latest='',failed=false;const me=rec
 rec.onstart=()=>{mic.setAttribute('aria-pressed','true');ask.textContent='Listening…';heard.textContent='Say “log bench 20 x 5”.'}
 rec.onresult=e=>{let t='';for(const r of e.results){t+=r[0].transcript;if(r.isFinal)final=t}latest=t;clearTimeout(mic.done);mic.done=setTimeout(()=>{if(rec===me)try{me.stop()}catch{}},1500);state.voice=1;ask.textContent='“'+t.trim().replace(/(\d) (x|×|for|by) (?=\d)/,'$1\u00a0$2\u00a0')+'”';clearTimeout(mic.q);mic.q=setTimeout(()=>state.voice=.12,260)}
 rec.onerror=e=>{if(rec!==me)return;const m={'not-allowed':'The mic is blocked. Tap a phrase below instead.','service-not-allowed':'This browser won’t let pages listen. Tap a phrase below instead.','audio-capture':'I can’t find a mic. Tap a phrase below instead.','no-speech':'I didn’t hear anything. Try again?',network:'Speech needs a connection. Tap a phrase below instead.'}[e.error];if(m){failed=true;ask.textContent=HELLO;heard.textContent=m}}
 rec.onend=()=>{if(rec!==me)return;hush();const t=(final||latest).trim();if(t)say(t);else if(!failed){ask.textContent=HELLO;heard.textContent='I didn’t hear anything. Try again?'}};try{rec.start()}catch{hush()}}
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=async()=>{claim();hush();await pitReady;const t=b.dataset.say;ask.textContent='“'+t+'”';state.voice=1;await wait(calm?0:320);state.voice=0;if(!command(t,sets)&&!sets.length)heard.textContent='Log a set first, like “Squat 225 for 5”.';else say(t)})

/* Teardown, working like the app: aim, the parts fly out, tap a part, open what's inside it. The data is the app's own library (build/teardown_data.py). */
const phone=$('#handset'),found=$('#found'),sheet=$('#sheet'),veil=$('#veil'),out=$('#out'),homeview=$('#tearhome'),status=$('#tearstatus'),shelf=[...document.querySelectorAll('[data-pick]')];let tearRun=0,tearSeen=false,tearMine=false,tearOn=false,trail=[],D=null,from=null
const library=()=>D?Promise.resolve(D):fetch('/teardown.json').then(r=>r.json()).then(j=>D=j)
const el=(t,x,p,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;p?.append(e);return e}
const LOOK={human:'/media/human.webp',lamp:'/media/lamp.webp'},ORDER=['yogurt','human','lamp','cola']
const ICON={Muscle:'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12','Body fat':'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 1 2 2 2 2 2 1-3 0-6 2-9z',Organs:'M12 4v8M12 10c-2 1-3 2-3 5v3c0 2-6 3-6-1 0-4 2-9 4-9 1 0 2 1 2 3M12 10c2 1 3 2 3 5v3c0 2 6 3 6-1 0-4-2-9-4-9-1 0-2 1-2 3',Blood:'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z',Brain:'M12 5a3 3 0 0 0-5 1 3 3 0 0 0-3 4 3 3 0 0 0 0 5 3 3 0 0 0 4 3 3 3 0 0 0 4 1zM12 5a3 3 0 0 1 5 1 3 3 0 0 1 3 4 3 3 0 0 1 0 5 3 3 0 0 1-4 3 3 3 0 0 1-4 1z','Hair and nails':'M4 6h16v4H4zM5 10v8M8 10v8M11 10v8M14 10v8M17 10v8M19.5 10v8',Skin:'M7 12V6a1.5 1.5 0 0 1 3 0v5V4.500a1.5 1.5 0 0 1 3 0V11V5.500a1.5 1.5 0 0 1 3 0V12V8.500a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-11 3l-4-5a1.5 1.5 0 0 1 3-1z',Ingredients:'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8',Nutrition:'M12 3a9 9 0 1 0 9 9h-9zM15 3a7 7 0 0 1 6 6h-6z',Allergens:'M12 4 2.5 20h19zM12 10v5M12 17.500v.5',Additives:'M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.5 2h11a1.5 1.5 0 0 0 1.5-2L14 9V3M8 15h8',Claims:'M12 3l2.5 2 3-.5 1 3 2.5 2-1 2.5 1 2.5-2.5 2-1 3-3-.5-2.5 2-2.5-2-3 .5-1-3L3 14.5 4 12 3 9.500l2.5-2 1-3 3 .5zM8.5 12l2.5 2.5 4.5-5'},CUBE='M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9'
const icon=(n,p)=>{const s=el('span',null,p,'icon');s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(ICON[n]||CUBE)+'"/></svg>'}
const pic=(id,p)=>{const i=new Image;i.src=typeof id==='number'?D.photos[id]:id;i.alt='';i.decoding='async';p.append(i);return i}
/* the app's rule for which photo fits a name on a pack: the thing itself comes last, and "gluten-free" never shows gluten */
function photo(raw){const w=raw.replace(/\([^)]*\)?/g,' ').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);if(!w.length||w.some(x=>/^(free|no|without|non|zero)$/.test(x)))return 0
 for(let n=Math.min(4,w.length);n;n--)for(let i=w.length-n;i>=0;i--){const p=w.slice(i,i+n).join(' ');for(const f of[p,p.replace(/ies$/,'y'),p.replace(/es$/,''),p.replace(/s$/,''),p+'s'])if(D.names[f])return D.names[f]}return 0}
const strip=(p)=>{if(p.name==='Claims')return[];if(p.photo)return[p.photo];const o=[];for(const i of p.items)if(i[2]&&!o.includes(i[2])&&o.length<3)o.push(i[2]);return o}
/* a label, in the app's own order */
const fromLabel=(o)=>({title:o.name,img:o.img,line:o.line,fit:o.fit,foot:o.foot,parts:[['Ingredients',o.ing?.length+' listed, biggest first',o.ing],['Nutrition',o.kcal+' kcal per 100\u00a0g',o.nut],['Allergens','Declared on the label',o.all],['Additives',o.add?.length+' found',o.add],['Claims','What the pack says',o.claims]].filter(p=>p[2]?.length).map(([name,what,items])=>({name,what,tag:items.length+' inside',items}))})
/* anything in the library */
const PEOPLE=/^(Muscle|Body fat|Organs|Blood|Brain|Hair and nails|Skin)$/
function entry(i,k){const[name,what,note,kids]=D.entries[i];return{title:k==='lamp'?'Lamp':name,img:LOOK[k]||photo(name)||null,line:what,foot:note||'What a typical one is made of. Yours may differ.',parts:(kids.length?kids:[[name,'',0,-1]]).slice(0,8).map(([n,tag,ph,e])=>{const own=D.entries[e],items=own?.[3].length?own[3]:[[n,tag,ph,-1]];return{name:n,what:own?.[1]||'',tag:tag||items.length+' inside',photo:ph,person:PEOPLE.test(n),items}})}}
const thing=k=>{const f=D.foods[k];return f?fromLabel({...f,img:f.pic,line:'',fit:f,foot:'A typical label, not one brand. Always check the pack for allergies.'}):entry(D.roots[k],k)}
const show=v=>{phone.dataset.view=v;homeview.inert=v!=='home';found.inert=v!=='page';out.inert=v!=='page';if(v!=='page')closeSheet()}
function closeSheet(){const was=sheet.classList.contains('up');sheet.classList.remove('up');veil.classList.remove('up');sheet.inert=true;if(phone.dataset.view==='page')found.inert=out.inert=false;if(was&&from?.isConnected&&sheet.contains(document.activeElement))from.focus({preventScroll:true});from=null}
function openSheet(p,b,auto){sheet.textContent='';sheet.scrollTop=0;el('i',null,sheet,'grab');el('h4',p.name,sheet);if(p.what)el('p',p.what,sheet);const ul=el('ul',null,sheet)
 for(const[n,amount,ph,e]of p.items){const deep=D.entries[e]?.[3].length>0,li=el('li',null,ul),r=el(deep?'button':'div',null,li,'item'),t=el('span',null,r,'thumb');if(ph&&p.name!=='Claims')pic(ph,t);else icon(p.name,t);const w=el('span',null,r,'words2');el('b',n,w);if(D.entries[e]?.[1])el('span',D.entries[e][1],w);if(amount)el('em',amount,r);if(deep){r.type='button';el('i','›',r,'go').setAttribute('aria-hidden','true');r.onclick=()=>push(entry(e))}}
 from=b;sheet.setAttribute('aria-label',p.name);sheet.inert=false;sheet.classList.add('up');veil.classList.add('up');found.inert=out.inert=true;if(!auto)sheet.focus({preventScroll:true})}
function push(t){trail.push(t);closeSheet();draw(t)}
function back(){trail.pop();if(trail.length)draw(trail[trail.length-1]);else{press('');show('home')}}
/* parts fly out of the photo to both sides on dashed lines */
function draw(t){found.textContent='';const rows=Math.ceil(t.parts.length/2);phone.style.setProperty('--rows',Math.max(2,rows));found.dataset.rows=rows
 if(trail.length>1)el('p',trail.slice(-3).map(x=>x.title).join(' › '),found,'trail')
 const s=el('div',null,found,'stage'),right=Math.floor(t.parts.length/2),y=i=>((i>>1)+.5)/Math.max(1,i%2?right:rows)*100
 s.insertAdjacentHTML('beforeend','<svg class="leads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+t.parts.map((_,i)=>'M50 50L'+(i%2?70:30)+' '+y(i)).join('')+'"/></svg>')
 const c=el('div',null,s,'core');if(t.img)pic(t.img,c);else icon('',c)
 t.parts.forEach((p,i)=>{const b=el('button',null,s,'part');b.type='button';b.style.top=y(i)+'%';b.style.setProperty('--dy',50-y(i));b.style.animationDelay=calm?'0s':.2+i*.06+'s';if(i%2)b.classList.add('r');const st=el('span',null,b,'strip2'),im=p.person?[]:strip(p);if(im.length)im.forEach(x=>pic(x,st));else icon(p.name,st);el('b',p.name,b);if(p.what)el('span',p.what,b,'what');el('i',p.tag,b);b.setAttribute('aria-label',p.name+'. '+p.what+'. '+p.tag);b.onclick=()=>openSheet(p,b)})
 const e=el('div',null,found,'about2');el('h4',t.title,e);if(t.line)el('p',t.line,e)
 if(t.fit){const f=el('div',null,e,'fit '+t.fit.verdict);f.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="'+t.fit.score+' 100"/><text x="20" y="24.8">'+t.fit.score+'</text></svg>';const w=el('div',null,f);el('b',{best:'Great choice',good:'Good choice',ok:'Okay',avoid:'Skip'}[t.fit.verdict],w);el('span',t.fit.why,w)}
 el('small',t.foot,e);out.classList.toggle('back',trail.length>1);out.setAttribute('aria-label',trail.length>1?'Back':'Close');show('page')}
const press=k=>shelf.forEach(b=>b.setAttribute('aria-pressed',b.dataset.pick===k))
function rescan(img){phone.classList.toggle('bars',!img);if(img)$('#subject').src=img;show('aim')}
const late=r=>r!==tearRun
async function take(k,auto){const r=++tearRun;tearSeen=true;if(!auto)tearMine=true;try{await library()}catch{status.textContent='That didn’t load. Check your connection and try again.';return}await unfold(phone);if(late(r))return
 const t=thing(k);press(k);rescan(typeof t.img==='number'?D.photos[t.img]:t.img);if(!auto)status.textContent='Taking it apart…';await wait(calm?0:auto?1300:850);if(late(r))return;trail=[t];draw(t);if(!auto)status.textContent='Tap a part to see what’s inside it.'}
let nextUp=1;const start=k=>{if(k==='next')k=ORDER[nextUp++%ORDER.length];take(k)}
shelf.forEach(b=>b.onclick=()=>{const p=b.parentElement;p.scrollTo({left:b.offsetLeft-(p.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});start(b.dataset.pick)})
phone.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>start(b.dataset.open));out.onclick=back;veil.onclick=closeSheet
phone.addEventListener('pointerdown',()=>{if(!tearMine){tearMine=true;tearRun++}},true);phone.addEventListener('keydown',e=>{tearMine=true;if(e.key==='Escape')sheet.classList.contains('up')?closeSheet():phone.dataset.view==='page'&&back()})
/* real labels: the same parts, from Open Food Facts */
const tidy=t=>{t=t.replace(/^[a-z]{2}:/,'').replace(/-/g,' ');return t.charAt(0).toUpperCase()+t.slice(1)},num=v=>+v.toFixed(1)
const known=t=>{const c=t.replace(/^en:/,'').toLowerCase();return D.additives[c]||D.additives[c.replace(/[ivx]+$/,'')]||c.toUpperCase()}
function real(p){const n=p.nutriments||{},it=t=>[t,'',photo(t),-1],tags=(a,f)=>(a||[]).filter(x=>/^en:/.test(x)).map(f).slice(0,12),nut=[['Protein','proteins'],['Sugar','sugars'],['Fat','fat'],['Saturated fat','saturated-fat'],['Fibre','fiber'],['Salt','salt']].filter(([,k])=>typeof n[k+'_100g']==='number').map(([a,k])=>[a,num(n[k+'_100g'])+' g',photo(a),-1])
 const ing=(p.ingredients||[]).map(i=>(/^en:(?!e\d)/.test(i.id||'')?tidy(i.id):(i.text||'').replace(/[_*]/g,'').trim())).filter(Boolean).map(t=>it(t.charAt(0).toUpperCase()+t.slice(1,60)))
 return fromLabel({name:p.product_name,img:/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url||'')?p.image_front_small_url:null,kcal:typeof n['energy-kcal_100g']==='number'?num(n['energy-kcal_100g']):'—',ing,nut,all:tags(p.allergens_tags,t=>it(tidy(t))),add:tags(p.additives_tags,t=>it(known(t))),claims:tags(p.labels_tags,t=>[tidy(t),'',0,-1]),line:[p.quantity,/^[a-e]$/.test(p.nutriscore_grade||'')&&'Nutri-Score '+p.nutriscore_grade.toUpperCase(),/^[1-4]$/.test(p.nova_group)&&'processing level '+p.nova_group+' of 4'].filter(Boolean).join(' · '),foot:'From Open Food Facts (ODbL). Check the pack for allergies.'})}
async function pixels(file){const b=await createImageBitmap(file),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,c.width,c.height);b.close?.();return[c,x.getImageData(0,0,c.width,c.height)]}
async function lookup(code,r){status.textContent='Looking up '+code+'…'
 const[q]=await Promise.all([fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,brands,quantity,image_front_small_url,nutriscore_grade,nova_group,ingredients,nutriments,allergens_tags,additives_tags,labels_tags',{signal:AbortSignal.timeout?.(12000)}),library()]),j=q.status===404?{}:await q.json();if(late(r))return
 const t=j.product?.product_name&&real(j.product);if(!t){show('home');status.textContent='I read '+code+', but it isn’t in Open Food Facts. Try another product.';return}
 if(!t.parts.length){show('home');status.textContent='I found '+t.title+', but nobody has typed in its label yet.';return}
 trail=[t];draw(t);status.textContent='Found it. Tap a part to see what’s inside it.'}
$('#snap').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;const r=++tearRun;tearSeen=tearMine=true;await unfold(phone);press('');rescan();status.textContent='Reading the barcode on your device…';const t0=performance.now()
 try{const[c,d]=await pixels(file);let code=null;if('BarcodeDetector'in window)try{code=(await new BarcodeDetector({formats:['ean_13','upc_a','ean_8']}).detect(c))[0]?.rawValue||null}catch{}
  code=code||readBarcode(d);await wait(Math.max(0,900-(performance.now()-t0)));if(r!==tearRun)return
  if(!/^\d{8,14}$/.test(code||'')){show('home');status.textContent='I couldn’t find a barcode. Fill the frame with it, hold steady and try again.';return}
  await lookup(code,r)
 }catch(err){if(r===tearRun){show('home');status.textContent='That lookup didn’t work. Check your connection, or pick something above.'}}}
if(location.hostname==='localhost')Object.assign(window,{pitOf:()=>pit,lookup:c=>{rescan();return lookup(c,++tearRun)}})

/* the barcode on the phone */
{const c=encode('5901234123457'),v=$('#code');let i=0;while(i<95){let n=1;while(c[i+n]===c[i])n++;if(c[i]==='1'){const r=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const[k,x]of[['x',i],['width',n],['height',44]])r.setAttribute(k,x);v.append(r)}i+=n}}


/* start */
{const start=document.body.dataset.start,back=performance.getEntriesByType('navigation').some(n=>n.type==='back_forward'||n.type==='reload'),to=location.hash?location.hash.slice(1):start&&!back?start:'';if(to)document.getElementById(to)?.scrollIntoView({behavior:'instant'})}
{const heap=$('.heap');if(heap)watch(heap,v=>v&&heap.classList.add('in'),'0px 0px -18%')}
seenOnce(talk,v=>{zoneOn=v;v?zoneIntro():hush()})
/* until you touch it, it uses itself: aim, apart, open a part, look inside, next */
async function browse(){tearSeen=true;await Promise.all([unfold(phone),library().catch(()=>0)]);if(!D||tearMine)return;show('home');await wait(calm?0:1100)
 const rest=async ms=>{do{await wait(Math.min(ms,500));ms-=500}while((ms>0||!tearOn||document.hidden)&&!tearMine);return tearMine}
 const press1=async b=>{b.classList.add('tapped');await wait(260);b.classList.remove('tapped')},part=n=>[...found.querySelectorAll('.part')].find(b=>b.querySelector('b').textContent===n),open1=async n=>{const b=part(n);if(!b)return;await press1(b);if(tearMine)return;const p=trail[trail.length-1].parts.find(p=>p.name===n);openSheet(p,b,true)}
 for(let i=0;!tearMine;i++){const k=ORDER[i%4];await take(k,true);if(calm||tearMine)return;if(await rest(3600))return
  await open1({yogurt:'Ingredients',human:'Muscle',lamp:'LED light bulb',cola:'Ingredients'}[k]);if(await rest(3400))return
  if(k==='lamp'||k==='human'){const b=[...sheet.querySelectorAll('button.item')].find(b=>b.querySelector('b').textContent===(k==='lamp'?'Driver board':'Water'));if(b){await press1(b);if(tearMine)return;b.click();if(await rest(3600))return}}
  closeSheet()}}
seenOnce($('#teardown'),v=>{tearOn=v;if(v&&!tearSeen)browse()})
