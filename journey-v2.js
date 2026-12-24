import{createStage}from'/journey-gl.js?v=2'
import{command,readBarcode,encode}from'/journey-demos.js?v=2'
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,canvas=$('#stage'),root=document.documentElement
const scenes=['top','brainlab','fibers','screws','emg','zone-mode','teardown','implants'].map(id=>document.getElementById(id))
const SKY=[['#f39a8d','#ffcd90','#000000'],['#05201f','#0e3f39','#0c2f2b'],['#05201f','#0e3f39','#12352f'],['#071d2a','#231a38','#10263a'],['#1f0d1c','#4a1b27','#40160f'],['#0b0f07','#1a220d','#1a2407'],['#f8efde','#ecdabb','#000000'],['#0a2e2b','#13504a','#2b2308']].map(r=>r.map(hex))
const AQUA=hex('#7fe9d8'),LIME=hex('#c8f54a'),INK=hex('#1d1722'),BRASS=hex('#f0b45c'),CORAL=hex('#ff8f7a'),PALE=hex('#f4fbf6')
let stage=null;try{stage=createStage(canvas,{house:innerWidth<820?'/media/house-s.webp':'/media/house.webp',anat:'/anatomy.webp',arm:'/media/arm.webp',plates:'/plates.webp'})}catch(e){console.error(e)}
if(!stage)document.body.classList.add('no-gl');root.classList.add('js')

/* layout: measured once, not on every scroll */
let W=0,H=0,C=[0,0],S=1,phone=false,tops=[],outs=[],end=0,dpr=1,cap=2
/* how far each scene's art hangs below its center, in units of S */
const says=scenes.map(e=>e.querySelector('.say')),seen=[]
const REACH=[.96,.96,1.06,1.44,.92,1.06,1.28]
function measure(force){
 const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
 if(force||w!==W||Math.abs(h-H)>130){W=w;H=h;phone=W<820||W/H<.9
  C=[W*.7,H*.52];S=Math.min(W*.245,H*.385)
  if(phone){ /* fit the art between the menu and the tallest text, in the height left above Safari's toolbar */
   const lift=1.05,roof=70,room=scenes.slice(1).map((e,i)=>[e.querySelector('.say').getBoundingClientRect().top-e.querySelector('.pin').getBoundingClientRect().top-12,REACH[i]])
   S=Math.max(90,Math.min(W*.43,...room.map(([t,r])=>(t-roof)/(lift+r))))
   const lo=roof+lift*S,hi=Math.min(...room.map(([t,r])=>t-r*S));C=[W/2,(lo+Math.max(lo,hi))/2]}
  for(const[k,v]of[['--cx',C[0]],['--cy',C[1]],['--s',S]])root.style.setProperty(k,v+'px')
  dpr=Math.min(devicePixelRatio||1,cap,Math.sqrt(2.6e6/(W*H)));stage?.size(W,H,Math.max(.7,dpr))}
 tops=scenes.map(e=>e.getBoundingClientRect().top+scrollY);outs=scenes.map((e,i)=>says[i]?tops[i]+e.offsetHeight-e.querySelector('.pin').offsetHeight:0);end=$('.rest').getBoundingClientRect().top+scrollY
}
/* pointer: things lean toward the cursor or finger, then settle into their own motion */
let px=0,py=0,mx=0,my=0,touched=-9
const aim=e=>{const p=e.touches?e.touches[0]:e;px=clamp((p.clientX-C[0])/(S*1.4),-1,1);py=clamp((p.clientY-C[1])/(S*1.4),-1,1);touched=performance.now()/1000}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim(e)},{passive:true});addEventListener('touchmove',aim,{passive:true})
/* timed moments: each starts itself when its scene arrives */
const played={};const play=(k,on,secs,dt)=>{let v=played[k]||0;v=calm?(on?1:0):clamp(v+(on?dt/secs:-dt/.7));return played[k]=v}
const RND=Array.from({length:240},(_,i)=>{const x=Math.sin(i*91.7)*4375.5;return x-Math.floor(x)})
const RUNS=(()=>{const c=encode('5901234123457'),r=[];let i=0;while(i<95){let n=1;while(c[i+n]===c[i])n++;if(c[i]==='1')r.push([i+n/2,n]);i+=n}return r})()
const GONE=[9,27,44,58,73,91],env=new Float32Array(128);let envAt=0,voice=0,scanT=0
export const state={voice:0,scanning:false}

/* drop detail only when that really buys speed: a phone in Low Power Mode is held at 30 fps whatever we draw */
let spent=0,before=0,settled=false
function pace(d){if(settled||d>.25)return;spent+=d;if(++frames<90)return;const avg=spent/frames;spent=frames=0
 if(before){if(avg>before*.85){cap=fullCap;settled=true;measure(true)}before=0;return}
 if(avg>.024){if(cap<=1){settled=true;return}before=avg;fullCap=cap;cap=Math.max(1,cap*.7);measure(true)}}
let fullCap=2
let edge='';
let sy=scrollY,last=0,frames=0,scene=-1
function frame(now){requestAnimationFrame(frame)
 const T=now/1000,dt=Math.min(.05,T-last||.016);if(document.hidden){last=T;return}
 if(last)pace(T-last);last=T
 sy=calm||Math.abs(scrollY-sy)>H*2.5?scrollY:sy+(scrollY-sy)*(1-Math.exp(-dt*11))
 if(sy>end+20)return
 /* on a phone the text leaves upward, across the art, so it fades out first */
 says.forEach((e,i)=>{if(!e)return;const o=phone?Math.round((1-sm(.015,.14,(scrollY-outs[i])/H))*50)/50:1;if(seen[i]!==o){seen[i]=o;e.style.opacity=o;e.style.pointerEvents=o<.3?'none':''}})
 const auto=T-touched>1.6,ex=auto?Math.sin(T*.6)*.55:px,ey=auto?Math.sin(T*.43)*.3:py;mx+=((calm?0:ex)-mx)*(1-Math.exp(-dt*5));my+=((calm?0:ey)-my)*(1-Math.exp(-dt*5))
 const u=tops.map((t,i)=>i?sm(.9,.15,(t-sy)/H):1),z=clamp(sy/Math.max(1,(tops[1]-H*.55)))
 let idx=0;u.forEach((v,i)=>{if(v>.5)idx=i});if(idx!==scene){scene=idx;arrive(idx)}
 draw(T,dt,u,z)
}
function draw(T,dt,u,z){
 let top=SKY[0][0],bot=SKY[0][1],glo=SKY[0][2];const dark=sm(.5,.85,z)
 for(let i=1;i<SKY.length;i++){const k=i===1?dark:u[i];top=mix3(top,SKY[i][0],k);bot=mix3(bot,SKY[i][1],k);glo=mix3(glo,SKY[i][2],k)}
 /* Safari paints its own bars with the page color, so keep that in step with the scene */
 const tint=mix3(mix3(mix3(top,bot,.4),hex('#33604b'),sm(.12,.4,z)*(1-dark)),[0,0,0],0).map(v=>Math.round(v*51)*5).join();if(tint!==edge){edge=tint;root.style.backgroundColor='rgb('+tint+')'}
 stage.quad('bg',[W/2,H/2],[W/2,H/2],0,null,{uTop:top,uBot:bot,uGlow:glo,uG:[C[0]/W,C[1]/H],uAsp:W/H})
 const cx=C[0],cy=C[1]
 /* fly into the brain on the operating room monitor */
 const brainW=86,kEnd=S*1.86/brainW,k0=phone?H*(H<720?.52:.6)/941:Math.max(W/1672,H/941),e=calm?0:z*z*(3-2*z)*.35+z*.65,K=k0*Math.pow(kEnd/k0,e),pt=sm(.12,1,z)
 const f0=phone?[W*.74,H-(941-262)*k0]:[W*.5+491*k0+W*.045,(H-941*k0)/2+262*k0]
 let fx=mix(f0[0],cx,pt),fy=mix(f0[1],cy,pt);if(e<.6){fx=clamp(fx,W-345*K,Math.max(1327*K,phone?0:f0[0]));if(!phone)fy=clamp(fy,H-679*K,262*K)}
 const ha=1-sm(.66,.95,z)
 if(ha>0){const drift=calm?0:1;stage.quad('house',[fx+(836-1327)*K-mx*7*drift*(1-z),fy+(470.5-262)*K-my*5*drift*(1-z)],[836*K*1.012,470.5*K*1.012],0,'house',{uA:ha,uFade:phone?1-sm(0,.35,z):0,uWash:phone?0:1-sm(.1,.4,z)})}
 /* brain: registration, then fibers */
 const up=u[3],ba=sm(.6,.92,z)*(1-sm(.45,.95,up)),bs=kEnd?S*Math.pow(K/kEnd,calm?0:1):S,by=fy-up*S*2.5
 const reg=play('reg',z>.93&&u[2]<.5||u[2]>=.5,2.6,dt),re=reg*reg*(3-2*reg),grow=play('grow',u[2]>.55,2.8,dt)
 if(ba>.01){const bx=fx,A={uUV:[0,0,.5,1],uM:[mx,my],uScan:reg>.86&&reg<1?mix(-.2,1.2,(reg-.86)/.14):-1,uGhost:0,uA:ba*mix(1,.62,grow),uLo:hex('#123f42'),uHi:mix3(PALE,hex('#a9d8cf'),grow)}
  stage.quad('anat',[bx,by],[bs,bs],mx*.03,'anat',A)
  const g=ba*(1-sm(.9,1,reg));if(g>.01&&bs>S*.7){const o=1-re,gx=bx+o*S*.62,gy=by-o*S*.3,r=o*.5
   stage.quad('anat',[gx,gy],[bs,bs],r,'anat',{...A,uScan:-1,uGhost:1,uA:g*.8,uLo:CORAL,uHi:CORAL})
   const pts=[[-.62,-.42],[.62,-.42],[0,.62]],m=[];pts.forEach(([a,b])=>{const c=Math.cos(r),s=Math.sin(r);for(const[x,y,col]of[[bx+a*S,by+b*S,AQUA],[gx+(a*c-b*s)*S,gy+(a*s+b*c)*S,CORAL]])m.push({x,y,w:16,h:2,c:col,a:g},{x,y,w:2,h:16,c:col,a:g})});stage.bars(m)}
  if(grow>.01)stage.fibers({uC:[bx,by-S*.02],uS:bs*.96,uYaw:mx*.5,uW:phone?.75:1,uGrow:grow,uT:T,uA:ba,uC0:CORAL,uC1:AQUA,uC2:hex('#ffc56b')})
 }
 /* the cord carries the signal down to the spine */
 if(up>.02&&up<.98&&!calm){const l=[],y0=by+S*.94,y1=cy+(1-up)*S*2.5-S*.2;for(let i=0;i<26;i++){const y=mix(y0,y1,i/25),p=(i/25*3-T*1.6)%1,q=Math.exp(-Math.pow(((p+1)%1-.5)*5,2));l.push({x:cx+Math.sin(i*.5+T)*2,y,w:2+q*3,h:Math.max(2,(y1-y0)/25+1),c:AQUA,a:(.25+q*.75)*Math.sin(up*3.14)})}stage.bars(l)}
 /* vertebra and screws */
 const va=sm(.15,.7,up)*(1-sm(.35,.85,u[4]));if(va>.01){const vy=cy+(1-up)*S*2.5-u[4]*S*2.3,V={uUV:[.5,0,.5,1],uM:[mx,my],uScan:-1,uGhost:0,uLo:hex('#1b3550'),uHi:hex('#e6f0ff')},vs=S*1.12
  stage.quad('anat',[cx,vy],[vs,vs],mx*.02,'anat',{...V,uA:va})
  ;[[-1,'s1',hex('#6fdcf0'),0],[1,'s2',hex('#f2a65a'),.35]].forEach(([d,k,col,wait])=>{const p0=play(k,up>.75&&(d<0||(played.s1||0)>.55),1.9,dt),p=1-Math.pow(1-p0,3);if(p0<=0)return
   const hx=cx+d*vs*(.45+mx*.03),hy=vy+vs*.33,tx=cx+d*vs*.2+mx*vs*.13,ty=vy-vs*.5+my*vs*.05,a=Math.atan2(ty-hy,tx-hx),L=Math.hypot(tx-hx,ty-hy),o=(1-p)*S*.95,mxx=(hx+tx)/2-Math.cos(a)*o,myy=(hy+ty)/2-Math.sin(a)*o
   stage.quad('screw',[mxx,myy],[vs*.078,L/2],a+Math.PI/2+Math.PI,null,{uSpin:p*9,uCol:col,uA:va*sm(0,.2,p0)})})
  stage.quad('anat',[cx,vy],[vs,vs],mx*.02,'anat',{...V,uA:va*.34})}
 /* arm: the signal lands, the muscle fires, by itself */
 const ph=T%3.1,fire=calm?.6:sm(.55,1,ph)*(1-sm(1.55,2.3,ph)),pull=auto4(T)?fire:clamp((1-py)*.5),con=u[4]>.3?pull:0
 envAt+=dt*46;while(envAt>=1){envAt--;env.copyWithin(1,0,127);env[0]=con}
 const aa=sm(.25,.8,u[4])*(1-sm(.1,.6,u[5]));if(aa>.01){const as=S*(phone?1.04:1.06);stage.quad('arm',[cx-(phone?S*.08:0)+(1-u[4])*S*.7,cy+(1-u[4])*S*1.9-u[5]*S*.9-S*.1],[as*1.3,as*1.3],0,'arm',{uC1:con,uA:aa,uPulse:auto4(T)&&!calm?ph/1.1*1.2-.1:-2})}
 /* implant */
 const pa=sm(.4,1,u[7]);if(pa>.01){const s=S*(phone?1.25:1.22);stage.quad('part',[cx+mx*8,cy-S*.16+(1-u[7])*S*.8+my*6],[s,s*.72],mx*.03,'plates',{uUV:[.008,.505,.484,.485],uA:pa,uS:calm?-1:(T*.35)%2.2-.3})}
 /* one row of 100 bars: muscle signal, voice, barcode, then 100 parts */
 voice+=((state.voice)-voice)*(1-Math.exp(-dt*8));const scan=u[6];if(u[4]>.02){const l=[],gone=play('gone',u[7]>.85,1.6,dt),W1=phone?W*.84:S*2.1,x0=cx-W1/2,hide=state.hideBars||0
  for(let i=0;i<100;i++){const r=RND[i],q=i/99,n=Math.abs(Math.sin(T*(7+r*9)+i*1.7))
   let x=x0+q*W1,y=cy+S*(phone?1.2:1.06),w=W1/100*.5,h=3+env[i]*S*(phone?.42:.3)*(.25+.75*Math.abs(Math.sin(i*12.9+Math.floor(T*46-0)*0+r*40))),c=AQUA,a=u[4]
   const v=u[5];if(v>0){const wd=phone?W*.8:S*1.95,b=Math.pow(Math.sin(q*3.14),1.4);x=mix(x,cx-wd/2+q*wd,v);y=mix(y,cy-S*.62,v);h=mix(h,4+b*(S*.09*(.4+.6*Math.sin(T*2+i*.22))*(calm?.4:1)+voice*S*.36*n),v);c=mix3(c,LIME,v)}
   if(scan>0){const R=RUNS[Math.floor(i*RUNS.length/100)],bw=S*1.5,t=sm(q*.35,.6+q*.4,scan);x=mix(x,cx-bw/2+R[0]/95*bw,t);y=mix(y,cy,t);w=mix(w,R[1]/95*bw+.4,t);h=mix(h,S*.95,t);c=mix3(c,INK,t);a*=1-hide*t}
   if(u[7]>0){const k=sm(q*.3,.6+q*.4,u[7]),g=GONE.includes(i)?gone:0;x=mix(x,x0+q*W1,k);y=mix(y,cy+S*(phone?1.0:.94)+g*S*.17,k);w=mix(w,W1/100*.56,k);h=mix(h,S*.17,k);c=mix3(c,g?mix3(BRASS,PALE,g):BRASS,k);a=mix(a,1-g*.62,k)}
   l.push({x,y,w,h,c,a})}
  if(state.scanning&&!hide){scanT+=dt;l.push({x:cx,y:cy+Math.sin(scanT*4)*S*.42,w:S*1.75,h:3,c:hex('#e2432a'),a:u[6]})}
  stage.bars(l)}
}
const auto4=T=>T-touched>1.2
const inks=['#f39a8d','#05201f','#05201f','#071d2a','#1f0d1c','#0b0f07','#f8efde','#0a2e2b'],nav=[...document.querySelectorAll('.bar nav a')],navOf=[-1,0,0,0,-1,1,1,-1]
function arrive(i){$('meta[name=theme-color]').content=inks[i];nav.forEach((a,k)=>navOf[i]===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));if(i===5)zoneIntro();if(i===6)tearIntro();if(i!==5)hush()}

/* Zone Mode: talk to it */
let sets=[],mine=false,intro=false,rec=null;const heard=$('#heard'),list=$('#sets'),mic=$('#mic'),wait=ms=>new Promise(r=>setTimeout(r,ms))
function paint(fresh){list.textContent='';sets.slice(-3).forEach((s,i,a)=>{const li=document.createElement('li');for(const t of[s.name,s.lb+' lb','× '+s.reps]){const e=document.createElement('span');e.textContent=t;li.append(e)}if(fresh&&i===a.length-1)li.className='new';list.append(li)})}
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
function show(fill,shot){found.classList.toggle('shot',!!shot);found.textContent='';fill(found);found.classList.add('on');state.hideBars=1;state.scanning=false}
function rescan(){found.classList.remove('on');state.hideBars=0;state.scanning=true;scanT=0}
const sample=el=>{const i=new Image;i.src='/media/1-s2-product.webp';i.alt='Teardown’s result for a plain nonfat Greek yogurt: a score of 100, with ingredients, nutrition, allergens and claims';el.append(i)}
async function tearIntro(){if(tearSeen)return;tearSeen=true;const r=++tearRun;rescan();await wait(calm?0:2600);if(r===tearRun)show(sample,true)}
$('#sample').onclick=async()=>{const r=++tearRun;tearSeen=true;status.textContent='Scanning the sample…';rescan();await wait(calm?0:1700);if(r===tearRun){show(sample,true);status.textContent='This is a real screen from the app.'}}
const el=(t,x,p)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;p?.append(e);return e}
async function pixels(file){const b=await createImageBitmap(file),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,c.width,c.height);b.close?.();return[c,x.getImageData(0,0,c.width,c.height)]}
$('#snap').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;const r=++tearRun;tearSeen=true;rescan();status.textContent='Reading the barcode on your device…';const t0=performance.now()
 try{const[c,d]=await pixels(file);let code=null;if('BarcodeDetector'in window)try{code=(await new BarcodeDetector({formats:['ean_13','upc_a','ean_8']}).detect(c))[0]?.rawValue||null}catch{}
  code=code||readBarcode(d);await wait(Math.max(0,900-(performance.now()-t0)));if(r!==tearRun)return
  if(!/^\d{8,14}$/.test(code||'')){state.scanning=false;status.textContent='I couldn’t find a barcode. Fill the frame with it, hold steady and try again.';return}
  status.textContent='Looking up '+code+'…'
  const q=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,brands,image_front_small_url,nutriscore_grade,nova_group,additives_n,ingredients_n,nutriments',{signal:AbortSignal.timeout?.(12000)}),j=q.status===404?{}:await q.json();if(r!==tearRun)return
  if(!j.product?.product_name){state.scanning=false;status.textContent='I read '+code+', but it isn’t in Open Food Facts. Try another product.';return}
  const p=j.product,n=p.nutriments||{},g=x=>typeof x==='number'?+x.toFixed(1)+' g':null
  show(o=>{const h=el('div',null,o);h.className='prod';if(/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url||'')){const i=el('img',null,h);i.src=p.image_front_small_url;i.alt=''}const t=el('div',null,h);el('b',p.product_name,t);el('span',p.brands||'',t)
   const dl=el('dl',null,o);dl.className='facts';for(const[a,b]of[['Nutri-Score',/^[a-e]$/.test(p.nutriscore_grade||'')?p.nutriscore_grade.toUpperCase():null],['Ingredients',p.ingredients_n],['Additives',p.additives_n],['Sugar per 100 g',g(n.sugars_100g)],['Protein per 100 g',g(n.proteins_100g)],['Salt per 100 g',g(n.salt_100g)]])if(b!=null){const x=el('div',null,dl);el('dt',a,x);el('dd',b,x)}
   el('small','Product data from Open Food Facts, which volunteers fill in.',o)});status.textContent='Found it.'
 }catch(err){if(r===tearRun){state.scanning=false;status.textContent='That lookup didn’t work. Check your connection, or try the sample.'}}}

/* start */
const start=document.body.dataset.start
function begin(){measure(true);if(start&&!location.hash&&!performance.getEntriesByType('navigation').some(n=>n.type==='back_forward'||n.type==='reload')){document.getElementById(start)?.scrollIntoView({behavior:'instant'})}else if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});sy=scrollY}
begin();document.body.classList.add('ready');addEventListener('resize',()=>measure());new ResizeObserver(()=>measure()).observe($('main'));document.fonts?.ready.then(()=>measure(true))
if(stage){canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.add('no-gl');canvas.style.display='none'})
 stage.load('house').then(()=>{requestAnimationFrame(frame);return stage.load('anat')}).then(()=>stage.load('arm')).then(()=>stage.load('plates')).then(()=>innerWidth<820&&stage.load('house','/media/house.webp')).catch(e=>{console.error(e);document.body.classList.add('no-gl')})}
else{const io=new IntersectionObserver(l=>l.forEach(x=>x.isIntersecting&&arrive(scenes.indexOf(x.target))),{threshold:.3});scenes.forEach(s=>io.observe(s))}
