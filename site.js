import{createStage}from'/stage.js?v=1'
import{command,readBarcode,encode}from'/journey-demos.js?v=2'
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,hovers=matchMedia('(hover:hover) and (pointer:fine)').matches,canvas=$('#stage')
/* black, white, grey and one red */
const BLACK=hex('#0b0c0d'),LO=hex('#1c2226'),HI=hex('#f1f4f5'),RED=hex('#e5402f'),STEEL=hex('#c9d1d6'),GREY=hex('#5d656a')
const scenes=[...document.querySelectorAll('.scene')],says=scenes.map(e=>e.querySelector('.say')),parts=[...document.querySelectorAll('main>section')]
const hero=$('#top'),talk=$('#zone-mode'),bye=$('#contact'),traceBox=$('#trace'),waveBox=$('#wave'),state={voice:0}
let stage=null;try{stage=createStage(canvas,{anat:'/anatomy.webp',arm:'/media/arm.webp'})}catch(e){console.error(e)}
if(!stage)document.body.classList.add('no-gl')
document.documentElement.classList.add('js')

/* layout, measured when it changes rather than on every scroll */
let W=0,H=0,upright=false,cap=2,tops=[],ends=[],marks=[],talkAt=[0,0],byeAt=0,heroEnd=0,room=[0,0,0]
const topOf=e=>e.getBoundingClientRect().top+scrollY
function measure(force){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
 if(force||w!==W||Math.abs(h-H)>130){W=w;H=h;upright=matchMedia('(max-width:819px) and (max-aspect-ratio:13/10),(max-aspect-ratio:9/10)').matches;stage?.size(W,H,Math.max(.7,Math.min(devicePixelRatio||1,cap,Math.sqrt(2.6e6/(W*H)))))}
 tops=scenes.map(topOf);ends=scenes.map((e,i)=>tops[i]+e.offsetHeight-e.querySelector('.pin').offsetHeight);marks=parts.map(topOf);talkAt=[topOf(talk),topOf(talk)+talk.offsetHeight];byeAt=topOf(bye);heroEnd=hero.offsetHeight
 /* on a phone the picture gets whatever is free between the header and the words */
 const free=e=>e.getBoundingClientRect().top-e.parentElement.getBoundingClientRect().top;room=[free(hero.querySelector('.intro')),Math.min(...says.slice(0,3).map(free)),free(says[3])]}
/* turning the phone or resizing the window keeps you at the same section */
function turned(){const a=marks,w=W,h=H,at=sy;let i=0;while(i<a.length-1&&a[i+1]<=at+2)i++
 const part=i<a.length-1?(at-a[i])/(a[i+1]-a[i]):0;measure();if(W!==w||H!==h){const b=marks;scrollTo({top:b[i]+(i<b.length-1?part*(b[i+1]-b[i]):0),behavior:'instant'});sy=scrollY}}

let px=0,py=0,mx=0,my=0,touched=-9
const aim=p=>{px=clamp((p.clientX-W/2)/(W*.5),-1,1);py=clamp((p.clientY-H/2)/(H*.5),-1,1);touched=performance.now()/1000}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim(e)},{passive:true});addEventListener('touchmove',e=>aim(e.touches[0]),{passive:true})
const played={},play=(k,on,secs,dt)=>played[k]=calm?(on?1:0):clamp((played[k]||0)+(on?dt/secs:-dt/.6))

/* draw fewer pixels only when that really buys speed */
let spent=0,before=0,settled=false,fullCap=2,frames=0
function pace(d){if(settled||d>.25)return;spent+=d;if(++frames<90)return;const avg=spent/frames;spent=frames=0
 if(before){if(avg>before*.85){cap=fullCap;settled=true;measure(true)}before=0;return}
 if(avg>.024){if(cap<=1){settled=true;return}before=avg;fullCap=cap;cap=Math.max(1,cap*.7);measure(true)}}

let shown=false,sy=scrollY,last=0,at=-1
function frame(now){requestAnimationFrame(frame);const T=now/1000,dt=Math.min(.05,T-last||.016);if(document.hidden){last=T;return}
 if(last)pace(T-last);last=T;sy=scrollY
 const auto=T-touched>1.6,ex=auto?Math.sin(T*.5)*.6:px,ey=auto?Math.sin(T*.37)*.35:py;mx+=((calm?0:ex)-mx)*(1-Math.exp(-dt*4));my+=((calm?0:ey)-my)*(1-Math.exp(-dt*4))
 let idx=0;parts.forEach((p,i)=>{if(sy>=marks[i]-40)idx=i});if(idx!==at){at=idx;arrive(parts[idx])}
 says.forEach((e,i)=>{const s=tops[i]-sy,l=sy-ends[i],off=Math.max(s,l,0)/H,o=(1-sm(.1,upright?.3:.5,off)).toFixed(2);if(e.dataset.o!==o){e.dataset.o=o;e.style.opacity=o}})
 const live=sy>tops[0]-H&&sy<ends[3]+H,seen=sy<heroEnd||live||(sy>talkAt[0]-H&&sy<talkAt[1]+H)||sy>byeAt-H;if(!seen||!stage)return
 stage.clear(BLACK)
 if(sy<heroEnd)brain(T,dt,-sy,1,.62)
 if(live){head(T,dt);arm(T,dt)}
 if(sy>talkAt[0]-H&&sy<talkAt[1])voiceWave(T,dt)
 if(sy>byeAt-H)brain(T,dt,Math.max(0,byeAt-sy),1,.62)
 if(!shown){shown=true;canvas.classList.add('drawn')}}

/* where the big picture sits: right of the words, or above them on a phone */
const spot=(high)=>{if(upright){const a=62,b=room[high?0:1]-12,S=Math.min(W*.47,(b-a)/2);return[W/2,high?(a+b)/2:Math.max((a+b)/2-H*.03,a+S),S]}return [W*.72,H*(high?.43:.51),Math.min(H*(high?.34:.42),W*.24)]}
const look=(a,x={})=>({uUV:[0,0,.5,1],uM:[mx,my],uScan:-1,uGhost:0,uA:a,uLo:LO,uHi:HI,...x})
const tract=(c,S,grow,a,T)=>stage.fibers({uC:[c[0],c[1]-S*.02],uS:S*.96,uYaw:mx*.5,uW:upright?.7:1,uGrow:grow,uT:T,uA:a,uC0:STEEL,uC1:RED,uC2:GREY})
function brain(T,dt,dy,a,dim){const[x,y,S]=spot(true),c=[x,y+dy];stage.quad('anat',c,[S,S],mx*.03,'anat',look(a*dim));tract(c,S,play('wake',true,2.6,dt),a*.8,T)}
/* one brain through three moments: line it up, map it, then the spine */
function head(T,dt){const[x,y0,S]=spot(),y=y0+Math.max(0,tops[0]-sy)-Math.max(0,sy-ends[2]);if(y<-S*1.2||y>H+S*1.2)return
 const near=i=>sm(.8,.15,(tops[i]-sy)/H),fib=near(1),up=near(2),h=H
 const reg=play('reg',tops[0]-sy<H*.2,2.6,dt),re=reg*reg*(3-2*reg),grow=play('grow',fib>.55,2.4,dt),ba=1-sm(.4,.9,up),by=y-up*h*.5
 if(ba>.01){stage.quad('anat',[x,by],[S,S],mx*.03,'anat',look(ba*mix(1,.6,grow),{uScan:reg>.86&&reg<1?mix(-.2,1.2,(reg-.86)/.14):-1}))
  const g=ba*(1-sm(.9,1,reg));if(g>.01){const o=1-re,gx=x+o*S*(upright?.34:.55),gy=by-o*S*.14,rr=o*.42
   stage.quad('anat',[gx,gy],[S,S],rr,'anat',look(g*.85,{uGhost:1,uLo:RED,uHi:RED}))
   const m=[],q=Math.cos(rr),s=Math.sin(rr);for(const[a,b]of[[-.62,-.42],[.62,-.42],[0,.62]])for(const[X,Y,c]of[[x+a*S,by+b*S,HI],[gx+(a*q-b*s)*S,gy+(a*s+b*q)*S,RED]])m.push({x:X,y:Y,w:16,h:1.5,c,a:g},{x:X,y:Y,w:1.5,h:16,c,a:g});stage.bars(m)}
  if(grow>.01)tract([x,by],S,grow,ba,T)}
 const va=sm(.3,.85,up);if(va>.01){const vy=y+(1-up)*h*.5,V=look(1,{uUV:[.5,0,.5,1]}),vs=S*1.04
  stage.quad('anat',[x,vy],[vs,vs],mx*.02,'anat',{...V,uA:va})
  ;[[-1,'s1'],[1,'s2']].forEach(([d,k])=>{const p0=play(k,up>.75&&(d<0||(played.s1||0)>.55),1.9,dt),p=1-Math.pow(1-p0,3);if(p0<=0)return
   const hx=x+d*vs*(.45+mx*.03),hy=vy+vs*.33,tx=x+d*vs*.2+mx*vs*.13,ty=vy-vs*.5+my*vs*.05,a=Math.atan2(ty-hy,tx-hx),L=Math.hypot(tx-hx,ty-hy),o=(1-p)*S*.95
   stage.quad('screw',[(hx+tx)/2-Math.cos(a)*o,(hy+ty)/2-Math.sin(a)*o],[vs*.078,L/2],a+Math.PI*1.5,null,{uSpin:p*9,uCol:RED,uA:va*sm(0,.2,p0)})})
  stage.quad('anat',[x,vy],[vs,vs],mx*.02,'anat',{...V,uA:va*.3})}}

/* the arm: the signal comes first, then the elbow curls all the way up and lets go again */
const tape=new Float32Array(150);let tapeT=0,con=0
function arm(T,dt){const enter=tops[3]-sy,leave=sy-ends[3];if(enter>H||leave>H)return
 const c=T%4.6,mine=hovers&&T-touched<1.8&&enter<H*.3,signal=calm?.5:mine?clamp((.75-py)/1.4):sm(.25,.55,c)*(1-sm(2.3,2.7,c)),want=calm?.6:mine?clamp((.75-py)/1.4):sm(.45,1.75,c)*(1-sm(2.45,3.9,c))
 con=calm?want:mine?con+(want-con)*(1-Math.exp(-dt*7)):con+(want-con)*(1-Math.exp(-dt*16))
 tapeT+=dt*45;while(tapeT>=1){tapeT--;tape.copyWithin(0,1);tape[149]=(.05+signal*.95)*(.18+.82*Math.random())}
 const dy=enter>0?enter:-Math.max(0,leave),lo=upright?room[2]-10:H*.98,Z=Math.min((lo-64)/1.1,W*(upright?1.02:.56)),top=(64+lo)/2-Z*.77
 stage.quad('arm',[W-Z*.5+4,top+Z*.675+dy],[Z*.55,Z*.675],0,'arm',{uC1:con,uA:1,uPulse:calm||mine?-2:sm(.1,.75,c)*1.5-.2})
 strip(traceBox,150,i=>tape[i],RED)}
/* a row of thin bars filling an element of the page */
function strip(box,n,level,c){const r=box.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>H)return;const o=+(box.closest('.say')?.style.opacity||1),l=[];for(let i=0;i<n;i++)l.push({x:r.left+(i+.5)/n*r.width,y:r.top+r.height/2,w:Math.max(1,r.width/n*.42),h:Math.max(1.5,level(i)*r.height),c,a:o});stage.bars(l)}
let voice=0
function voiceWave(T,dt){voice+=(state.voice-voice)*(1-Math.exp(-dt*8));const n=upright?70:120;strip(waveBox,n,i=>{const q=i/(n-1),e=Math.pow(Math.sin(q*3.14),1.4);return .02+e*(.05*(calm?.4:.5+.5*Math.sin(T*2+i*.2))+voice*.9*Math.abs(Math.sin(T*(7+i*.618%1*9)+i*1.7)))},voice>.2?RED:STEEL)}

function arrive(p){const dark=p.classList.contains('dark');document.body.dataset.at=dark?'dark':'light';$('meta[name=theme-color]').content=dark?'#0b0c0d':'#f3f4f4'}
const seenOnce=(e,f)=>new IntersectionObserver(l=>l.forEach(x=>f(x.isIntersecting)),{rootMargin:'-35% 0px -30%'}).observe(e)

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
const start=document.body.dataset.start
function begin(){measure(true);const back=performance.getEntriesByType('navigation').some(n=>n.type==='back_forward'||n.type==='reload'),to=location.hash?location.hash.slice(1):start&&!back?start:'';if(to)document.getElementById(to)?.scrollIntoView({behavior:'instant'});sy=scrollY}
begin();document.body.classList.add('ready');addEventListener('resize',turned);new ResizeObserver(()=>measure()).observe($('main'));document.fonts?.ready.then(()=>measure(true))
if(stage){canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.add('no-gl')})
 const first=start==='emg'||location.hash==='#emg'?['arm','anat']:['anat','arm'];stage.load(first[0]).then(()=>{requestAnimationFrame(frame);return stage.load(first[1])}).catch(e=>{console.error(e);document.body.classList.add('no-gl')})}
/* without the canvas, the header still has to follow the light and dark sections */
else addEventListener('scroll',()=>{let p=parts[0];for(const e of parts)if(e.getBoundingClientRect().top<40)p=e;arrive(p)},{passive:true})
seenOnce(talk,v=>v?zoneIntro():hush());seenOnce($('#teardown'),v=>v&&tearIntro())
