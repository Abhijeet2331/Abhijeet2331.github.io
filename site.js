import{createScan,along}from'/scan.js?v=1'
import{command,readBarcode,encode}from'/journey-demos.js?v=2'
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
 room=says.map(e=>F-e.offsetHeight-24)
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
 if(!canvas.classList.contains('drawn'))canvas.classList.add('drawn')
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
if(scan)Promise.all([scan.brain(),scan.fibers(light?.62:1)]).then(()=>{ready=true;wake();return scan.scan()}).then(()=>scan.spine()).then(()=>warm()).catch(e=>{console.error(e);if(!ready)document.body.classList.add('no-gl')})
if(location.hostname==='localhost')Object.assign(window,{scan,s,skipTo:n=>pickAt=n,skip:(secs,T=performance.now()/1000)=>{for(let i=0;i<secs*20;i++)for(const j of jobs)if(visible.get(j.el))j.draw(T+i/20,.05);return[step,canvas.width,canvas.height,dpr]}})

/* ---------- small moving lines, drawn in their own little canvases ---------- */
const lines=(c)=>{const x=c.getContext('2d');let w=0,h=0;new ResizeObserver(()=>{const d=Math.min(2,devicePixelRatio||1);w=c.clientWidth;h=c.clientHeight;if(!w)return;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0)}).observe(c);return(n,level,color)=>{x.clearRect(0,0,w,h);x.fillStyle=color;const g=w/n;x.beginPath();for(let i=0;i<n;i++){const v=Math.max(1.5,level(i)*h);x.rect((i+.3)*g,(h-v)/2,Math.max(1,g*.42),v)}x.fill()}}

/* ---------- the arm: the signal comes first, then the elbow curls all the way up and lets go ---------- */
{const c=$('#arm'),sec=$('#emg'),tr=lines($('#trace')),tape=new Float32Array(150);let A=null,tapeT=0,con=0,w=0,h=0,free=0,started=false,drawArm=null
 const size=()=>{w=c.clientWidth;h=c.clientHeight;const say=sec.querySelector('.say');free=say.offsetTop+say.parentElement.offsetTop;A?.size(w,h,Math.min(devicePixelRatio||1,light?1.5:2,Math.sqrt(2.6e6/(w*h))));wake()}
 watch(sec,async v=>{if(!v||started)return;started=true;try{const{createStage}=await import('/stage.js?v=1');A=createStage(c,{arm:'/media/arm.webp'});if(!A)throw 0;await A.load('arm');new ResizeObserver(size).observe(c);size();drawArm=draw}catch(e){document.body.classList.add('no-gl')}},'120% 0px')
 function draw(T,dt){const t=T%4.6,mine=hovers&&T-touched<1.8,signal=calm?.5:mine?clamp((.75-py)/1.4):sm(.25,.55,t)*(1-sm(2.3,2.7,t)),want=calm?.6:mine?clamp((.75-py)/1.4):sm(.45,1.75,t)*(1-sm(2.45,3.9,t));con+=(want-con)*(calm?1:1-Math.exp(-dt*(mine?7:16)));tapeT+=dt*45;while(tapeT>=1){tapeT--;tape.copyWithin(0,1);tape[149]=(.05+signal*.95)*(.18+.82*Math.random())}
  A.clear(INK);const p=portrait.matches,lo=p?free-6:h*.98,Z=Math.min((lo-64)/1.1,w*(p?1.02:.56)),top=(64+lo)/2-Z*.77;A.quad('arm',[w-Z*.5+4,top+Z*.675],[Z*.55,Z*.675],0,'arm',{uC1:con,uA:1,uPulse:calm||mine?-2:sm(.1,.75,t)*1.5-.2});tr(150,i=>tape[i],'#3fdc8b')}
 onscreen(sec);jobs.push({el:sec,draw:(T,dt)=>drawArm?.(T,dt)})}

/* ---------- Zone Mode's voice ---------- */
const talk=$('#zone-mode');{const c=$('#wave'),d=lines(c);let v=0;onscreen(c);jobs.push({el:c,draw(T,dt){v+=(state.voice-v)*(1-Math.exp(-dt*8));const n=c.clientWidth<420?70:120;d(n,i=>{const q=i/(n-1),e=Math.pow(Math.sin(q*3.14),1.4);return .03+e*(.06*(calm?.4:.5+.5*Math.sin(T*2+i*.2))+v*.9*Math.abs(Math.sin(T*(7+i*.618%1*9)+i*1.7)))},'#161c05')}})}

/* ---------- an X-wave, from Lu and Greenleaf's zeroth-order solution: a0 / sqrt((r sin z)^2 + (a0 - i(z cos z - ct))^2) ---------- */
{const c=$('#xwave'),x=c.getContext('2d'),w=c.width,h=c.height,im=x.createImageData(w,h),a0=.05,ze=.72,sn=Math.sin(ze),cs=Math.cos(ze),stops=[[8,11,17],[52,22,92],[150,38,112],[226,82,66],[250,170,52],[252,246,190]],lut=new Uint8Array(256*3);for(let i=0;i<256;i++){const q=i/255*5,k=Math.min(4,q|0);for(let j=0;j<3;j++)lut[i*3+j]=mix(stops[k][j],stops[k+1][j],q-k)}
 let odd=0;const draw=T=>{if(odd++%2)return;const ct=calm?0:((T*.42)%5.2)-2.6;for(let j=0;j<h;j++){const r=(j-h/2+.5)/h*1.5,u=r*r*sn*sn;for(let i=0;i<w;i++){const b=-((i-w/2)/w*6*.9*cs-ct*cs),re=u+a0*a0-b*b,q=2*a0*b,m=Math.hypot(re,q),R=Math.sqrt(m),re2=Math.sqrt((m+re)/2),v=clamp(Math.pow(a0*re2/(R*R+1e-9),.62)*1.05),k=(v*255|0)*3,o=(j*w+i)*4;im.data[o]=lut[k];im.data[o+1]=lut[k+1];im.data[o+2]=lut[k+2];im.data[o+3]=255}}x.putImageData(im,0,0)}
 onscreen(c);jobs.push({el:c,draw})}

/* ---------- line figures that answer the pointer ---------- */
{const box=$('#projects');let done=false;watch(box,v=>{if(v&&!done){done=true;import('/hair.js?v=1').then(m=>document.querySelectorAll('[data-hair]').forEach(e=>{const f=m.figure(e,e.dataset.hair,{calm,hovers});onscreen(e);jobs.push({el:e,draw:f});wake()})).catch(console.error)}},'60% 0px')}

/* the header follows the section under it */
{const meta=$('meta[name=theme-color]');document.querySelectorAll('main>section').forEach(p=>watch(p,v=>{if(!v)return;const l=p.classList.contains('light');document.body.dataset.at=l?'light':p===theatre||p===bye?'top':'dark';meta.content=l?'#eceff3':'#080b11'},'-28px 0px -'+Math.max(0,innerHeight-60)+'px'));}
const seenOnce=(e,f)=>watch(e,f,'-35% 0px -30%')

/* Zone Mode: talk to it */
let sets=[],mine=false,intro=false,rec=null;const heard=$('#heard'),list=$('#sets'),mic=$('#mic'),wait=ms=>new Promise(r=>setTimeout(r,ms))
function paint(fresh){list.textContent='';sets.slice(-4).forEach((s,i,a)=>{const li=document.createElement('li');for(const t of[s.name,s.lb+' lb','× '+s.reps]){const e=document.createElement('span');e.textContent=t;li.append(e)}if(fresh&&i===a.length-1)li.className='new';list.append(li)})}
function say(t){const r=command(t,sets);if(!r){heard.textContent='Heard “'+t.slice(0,60)+'”. Try “bench 135 for 8”.';return false}sets=r.sets;paint(true);return r}
async function zoneIntro(){if(intro||mine)return;intro=true;for(const t of['Bench 135 for 8','Make it 140','Same again','RDL 150 for 5']){await wait(calm?0:500);if(mine)return;state.voice=1;if(calm)heard.textContent='“'+t+'”';else for(let i=1;i<=t.length;i++){if(mine)return;heard.textContent='“'+t.slice(0,i);await wait(46)}heard.textContent='“'+t+'”';state.voice=0;await wait(calm?0:260);if(mine)return;say(t);await wait(calm?0:650)}if(!mine)heard.textContent='Your turn. Say a set.'}
function hush(){const r=rec;rec=null;clearTimeout(mic.done);if(r)try{r.abort()}catch{}state.voice=0;mic.setAttribute('aria-pressed','false');mic.textContent='Talk to it'}
const claim=()=>{if(!mine){mine=true;state.voice=0;if(!sets.length)paint()}}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){mic.hidden=true;$('#micnote').textContent='This browser can’t listen, so tap one of these instead.'}
mic.onclick=()=>{claim();if(rec){try{rec.stop()}catch{hush()}return}rec=new SR;rec.lang='en-US';rec.interimResults=true;let final='',latest='';const me=rec
 rec.onstart=()=>{mic.setAttribute('aria-pressed','true');mic.textContent='Listening…';heard.textContent='Try “bench 135 for 8”'}
 rec.onresult=e=>{let t='';for(const r of e.results){t+=r[0].transcript;if(r.isFinal)final=t}latest=t;clearTimeout(mic.done);mic.done=setTimeout(()=>{if(rec===me)try{me.stop()}catch{}},1500);state.voice=1;heard.textContent='“'+t.trim()+'”';clearTimeout(mic.q);mic.q=setTimeout(()=>state.voice=.12,260)}
 rec.onerror=e=>{if(rec!==me)return;heard.textContent={'not-allowed':'The mic is blocked. Tap a phrase below instead.','no-speech':'I didn’t hear anything. Try again?',network:'Speech needs a connection. Tap a phrase below instead.'}[e.error]||heard.textContent}
 rec.onend=()=>{if(rec!==me)return;hush();const t=(final||latest).trim();if(t)say(t)};try{rec.start()}catch{hush()}}
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=async()=>{claim();hush();const t=b.dataset.say;heard.textContent='“'+t+'”';state.voice=1;await wait(calm?0:420);state.voice=0;if(!say(t)&&!sets.length)heard.textContent='Log a set first, like “bench 135 for 8”.'})

/* Teardown: photograph a barcode */
const found=$('#found'),status=$('#tearstatus');let tearRun=0,tearSeen=false
function show(fill,shot){found.classList.toggle('shot',!!shot);found.textContent='';fill(found);found.classList.add('on');scanning(false)}
const scanning=on=>$('#handset').classList.toggle('scanning',on)
function rescan(){found.classList.remove('on');scanning(true)}
const sample=el=>{const i=new Image;i.src='/media/teardown-screen.webp';i.alt='Teardown’s result for a plain nonfat Greek yogurt: a score of 100, with ingredients, nutrition, allergens and claims';el.append(i)}
async function tearIntro(){if(tearSeen)return;tearSeen=true;const r=++tearRun;rescan();await wait(calm?0:2600);if(r===tearRun)show(sample,true)}
$('#sample').onclick=async()=>{const r=++tearRun;tearSeen=true;status.textContent='Scanning the sample…';rescan();await wait(calm?0:1700);if(r===tearRun){show(sample,true);status.textContent='This is a real screen from the app.'}}
const el=(t,x,p)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;p?.append(e);return e}
async function pixels(file){const b=await createImageBitmap(file),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,c.width,c.height);b.close?.();return[c,x.getImageData(0,0,c.width,c.height)]}
$('#snap').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;const r=++tearRun;tearSeen=true;rescan();status.textContent='Reading the barcode on your device…';const t0=performance.now()
 try{const[c,d]=await pixels(file);let code=null;if('BarcodeDetector'in window)try{code=(await new BarcodeDetector({formats:['ean_13','upc_a','ean_8']}).detect(c))[0]?.rawValue||null}catch{}
  code=code||readBarcode(d);await wait(Math.max(0,900-(performance.now()-t0)));if(r!==tearRun)return
  if(!/^\d{8,14}$/.test(code||'')){scanning(false);status.textContent='I couldn’t find a barcode. Fill the frame with it, hold steady and try again.';return}
  status.textContent='Looking up '+code+'…'
  const q=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,brands,image_front_small_url,nutriscore_grade,nova_group,additives_n,ingredients_n,nutriments',{signal:AbortSignal.timeout?.(12000)}),j=q.status===404?{}:await q.json();if(r!==tearRun)return
  if(!j.product?.product_name){scanning(false);status.textContent='I read '+code+', but it isn’t in Open Food Facts. Try another product.';return}
  const p=j.product,n=p.nutriments||{},g=x=>typeof x==='number'?+x.toFixed(1)+' g':null
  show(o=>{const h=el('div',null,o);h.className='prod';if(/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url||'')){const i=el('img',null,h);i.src=p.image_front_small_url;i.alt=''}const t=el('div',null,h);el('b',p.product_name,t);el('span',p.brands||'',t)
   const dl=el('dl',null,o);dl.className='facts';for(const[a,b]of[['Nutri-Score',/^[a-e]$/.test(p.nutriscore_grade||'')?p.nutriscore_grade.toUpperCase():null],['Ingredients',p.ingredients_n],['Additives',p.additives_n],['Sugar per 100 g',g(n.sugars_100g)],['Protein per 100 g',g(n.proteins_100g)],['Salt per 100 g',g(n.salt_100g)]])if(b!=null){const x=el('div',null,dl);el('dt',a,x);el('dd',b,x)}
   el('small','Product data from Open Food Facts, which volunteers fill in.',o)});status.textContent='Found it.'
 }catch(err){if(r===tearRun){scanning(false);status.textContent='That lookup didn’t work. Check your connection, or try the sample.'}}}


/* the barcode on the phone */
{const c=encode('5901234123457'),v=$('#code');let i=0;while(i<95){let n=1;while(c[i+n]===c[i])n++;if(c[i]==='1'){const r=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const[k,x]of[['x',i],['width',n],['height',44]])r.setAttribute(k,x);v.append(r)}i+=n}}


/* start */
{const start=document.body.dataset.start,back=performance.getEntriesByType('navigation').some(n=>n.type==='back_forward'||n.type==='reload'),to=location.hash?location.hash.slice(1):start&&!back?start:'';if(to)document.getElementById(to)?.scrollIntoView({behavior:'instant'})}
seenOnce(talk,v=>v?zoneIntro():hush());seenOnce($('#teardown'),v=>v&&tearIntro())
