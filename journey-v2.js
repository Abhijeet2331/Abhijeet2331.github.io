import{createStage}from'/journey-gl.js?v=3'
import{command,readBarcode,encode}from'/journey-demos.js?v=2'
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,canvas=$('#stage'),root=document.documentElement
const ids=['top','brainlab','fibers','screws','emg','implants','zone-mode','teardown'],scenes=ids.map(id=>document.getElementById(id)),bye=$('#contact'),rest=$('.rest')
/* the rooms, top floor down. Coordinates are pixels in each 1536 x 864 painting */
const small=innerWidth<820||innerWidth/innerHeight<.9
const ROOMS=[
 {k:'or',from:1,to:3,f:[963,355],zoom:[1.01,1.42],pz:[1.06,1.34],cut:[588,1388],rect:[587,156,754,394],floor:'#16302a'},
 {k:'shop',from:4,to:4,f:[905,372],zoom:[1.01,1.14],pz:[1.02,1.14],cut:[470,1370],rect:[497,555,110,87],floor:'#24120f'},
 {k:'mill',from:5,to:5,f:[1052,430],zoom:[1.01,1.16],pz:[1.02,1.16],cut:[620,1480],rect:[0,0,0,0],floor:'#0d1a1c'},
 {k:'gym',from:6,to:6,f:[991,270],zoom:[1.01,1.24],pz:[1,1.03],cut:[560,1420],rect:[668,104,646,316],floor:'#2a120d'},
 {k:'kitchen',from:7,to:7,f:[963,440],zoom:[1.01,1.12],pz:[1.02,1.42],cut:[560,1400],rect:[832,168,262,557],floor:'#3a1b10'}].map(r=>({...r,floor:hex(r.floor)}))
const AQUA=hex('#7fe9d8'),LIME=hex('#c8f54a'),INK=hex('#1d1722'),CORAL=hex('#ff8f7a'),PALE=hex('#f4fbf6'),BRASS=['#2a1510','#8a5426','#e8b063','#6b3c1c','#1a0d0c'].map(hex)
let stage=null;const srcs={house:small?'/media/house-s.webp':'/media/house.webp','house-d':'/media/house-d.webp',night:'/media/house-night.webp',anat:'/anatomy.webp',arm:'/media/arm.webp',implant:'/media/rooms/implant.webp'}
for(const{k}of ROOMS){srcs[k]='/media/rooms/'+k+(small?'-s':'')+'.webp';srcs[k+'-d']='/media/rooms/'+k+(small?'-ds':'-d')+'.webp'}
try{stage=createStage(canvas,srcs)}catch(e){console.error(e)}
if(!stage)document.body.classList.add('no-gl');root.classList.add('js')

/* layout: measured once, not on every scroll */
let W=0,H=0,C=[0,0],phone=false,tops=[],ends=[],byeTop=0,restTop=0,dpr=1,cap=2,low=0
const says=scenes.map(e=>e.querySelector('.say'))
function measure(force){
 const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
 if(force||w!==W||Math.abs(h-H)>130){W=w;H=h;phone=W<820||W/H<.9
  dpr=Math.min(devicePixelRatio||1,cap,Math.sqrt(2.6e6/(W*H)));stage?.size(W,H,Math.max(.7,dpr))
  /* art fills what the card leaves free: to its right, or on a phone above the tallest card */
  const at=e=>{const c=e.getBoundingClientRect(),p=e.closest('.pin').getBoundingClientRect();return[c.right,c.top-p.top]}
  if(phone){low=Math.max(H*.36,Math.min(...says.filter(Boolean).map(e=>at(e)[1])))+26;C=[W/2,(62+low-26)/2]}
  else{low=H;const right=Math.max(...says.filter(Boolean).map(e=>at(e)[0]));C=[(right+W-46)/2,H*.47]}}
 tops=scenes.map(e=>e.getBoundingClientRect().top+scrollY);ends=scenes.map((e,i)=>tops[i]+e.offsetHeight-(i?e.querySelector('.pin').offsetHeight:0));byeTop=bye.getBoundingClientRect().top+scrollY;restTop=rest.getBoundingClientRect().top+scrollY
}
/* pointer: the room leans with the cursor or finger, then settles into its own slow sway */
let px=0,py=0,mx=0,my=0,touched=-9
const aim=e=>{const p=e.touches?e.touches[0]:e;px=clamp((p.clientX-W/2)/(W*.5),-1,1);py=clamp((p.clientY-H/2)/(H*.5),-1,1);touched=performance.now()/1000}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim(e)},{passive:true});addEventListener('touchmove',aim,{passive:true})
/* timed moments: each starts itself when its scene arrives */
const played={};const play=(k,on,secs,dt)=>{let v=played[k]||0;v=calm?(on?1:0):clamp(v+(on?dt/secs:-dt/.7));return played[k]=v}
const RUNS=(()=>{const c=encode('5901234123457'),r=[];let i=0;while(i<95){let n=1;while(c[i+n]===c[i])n++;if(c[i]==='1')r.push([i+n/2,n]);i+=n}return r})()
const env=new Float32Array(64);let envAt=0,voice=0,scanT=0
export const state={voice:0,scanning:false,hideBars:0}

/* drop detail only when that really buys speed: a phone in Low Power Mode is held at 30 fps whatever we draw */
let spent=0,before=0,settled=false,fullCap=2,frames=0
function pace(d){if(settled||d>.25)return;spent+=d;if(++frames<90)return;const avg=spent/frames;spent=frames=0
 if(before){if(avg>before*.85){cap=fullCap;settled=true;measure(true)}before=0;return}
 if(avg>.024){if(cap<=1){settled=true;return}before=avg;fullCap=cap;cap=Math.max(1,cap*.7);measure(true)}}
let shown=false,edge='',sy=scrollY,last=0,scene=-1,vel=0
const coarse=matchMedia('(pointer: coarse)').matches
function frame(now){requestAnimationFrame(frame)
 const T=now/1000,dt=Math.min(.05,T-last||.016);if(document.hidden){last=T;return}
 if(last)pace(T-last);last=T
 const was=sy;sy=calm||coarse||Math.abs(scrollY-sy)>H*2.5?scrollY:sy+(scrollY-sy)*(1-Math.exp(-dt*16));vel+=(clamp((sy-was)/H/dt,-3,3)-vel)*(1-Math.exp(-dt*8))
 const auto=T-touched>1.6,ex=auto?Math.sin(T*.5)*.6:px,ey=auto?Math.sin(T*.37)*.35:py;mx+=((calm?0:ex)-mx)*(1-Math.exp(-dt*4));my+=((calm?0:ey)-my)*(1-Math.exp(-dt*4))
 let idx=0;tops.forEach((t,i)=>{if(sy>=t-H*.5)idx=i});if(sy>byeTop-H*.5)idx=8;else if(sy>restTop-H*.5)idx=9;if(idx!==scene){scene=idx;arrive(idx)}
 if(sy>restTop+20){for(const k in panels)hang(k,null,false);if(sy<byeTop-H-20)return}
 sy>byeTop-H-20?outside(T,sm(.1,.95,(sy-byeTop+H)/H)):draw(T,dt)
 if(!shown){shown=true;canvas.classList.add('drawn')}
}
/* the house from the street, at sunset or at night */
const homeK=()=>phone?H*(H<720?.52:.6)/941:Math.max((W*.572+12)/836,H/941)
function house(tex,K,c,a,wash,fade){stage.quad('house',c,[836*K*1.012,470.5*K*1.012],0,tex,{uA:a,uFade:fade,uWash:wash,uM:[-mx*.022,-my*.016]})}
const homeAt=k=>phone?[W*.74,H-(941-262)*k]:[W*.5+491*k+W*.072,(H-941*k)/2+262*k]
function tint(c){const t=c.map(v=>Math.round(v*51)*5).join();if(t!==edge){edge=t;root.style.backgroundColor='rgb('+t+')'}}
function outside(T,n){const k=homeK()*mix(1.12,1,n),f=homeAt(homeK()),top=hex('#1b2050'),bot=hex('#2b2c62');stage.quad('bg',[W/2,H/2],[W/2,H/2],0,null,{uTop:mix3(hex('#f39a8d'),top,n),uBot:mix3(hex('#ffcd90'),bot,n),uGlow:[0,0,0],uG:[.5,.5],uAsp:W/H})
 let x=f[0]+(836-1327)*k,y=f[1]+(470.5-262)*k;if(!phone){x=clamp(x,W-836*k,836*k);y=clamp(y,H-470.5*k,470.5*k)}
 if(n<1)house('house',k,[x,y],1,0,phone?1:0);house('night',k,[x,y],n,0,phone?1:0);tint(phone?hex('#1f2453'):top);specks(T,n*.8,[1,.8,.5])}
function specks(T,a,c){if(calm||a<.02)return;const l=[];for(let i=0;i<16;i++){const r=i*.618%1,q=i*.377%1,x=((r+T*.006*(1+q))%1)*W,y=((q-T*.012*(1+r))%1+1)%1*H;l.push({x:x-mx*20*r,y,w:2.2,h:2.2,c,a:a*.5*Math.abs(Math.sin(T*.6+i*2))})}stage.bars(l)}
/* where a room's painting sits on screen; the point r.f is kept at C unless that would show an edge */
const travel=(r,s)=>{const a=tops[r.from],b=ends[r.to];return r.from===1?(s>b?b-s:0):s<a?a-s:s>b?b-s:0}
function camera(r){const[a,b]=small&&phone?r.cut:[0,1536],p=clamp((sy-tops[r.from]+H*.7)/(ends[r.to]-tops[r.from]+H*.7)),z=phone?r.pz:r.zoom,base=Math.max(W/(b-a),(phone?low:H)/864),k=Math.min(base*(calm?z[1]:mix(z[0],z[1],p*p*(3-2*p))),phone&&r.k==='kitchen'?Math.max(base,(low-96)/600):9),oy=travel(r,sy)
 return r.cam={k,x:clamp(C[0]-r.f[0]*k,W-b*k,-a*k),y:clamp(C[1]-r.f[1]*k,(phone?low:H)-864*k,0)+oy,oy,a,b}}
const at=(c,x,y)=>[c.x+x*c.k,c.y+y*c.k]
function paintRoom(r,a,T){const c=camera(r),lit=calm?1:sm(1,.25,Math.abs(c.oy)/H),mid=(c.a+c.b)/2
 const box=[W/2,c.oy+H/2];stage.clip(0,c.oy,W,H);if(phone)stage.quad('bg',box,[W/2,H/2],0,null,{uTop:r.floor,uBot:r.floor.map(v=>v*.6),uGlow:[0,0,0],uG:[.5,.5],uAsp:1})
 const sw=1536/(c.b-c.a);stage.quad('room',[c.x+mid*c.k,c.y+432*c.k],[(c.b-c.a)/2*c.k,432*c.k],0,r.k,{uA:a,uLit:lit,uFade:phone?1:0,uFloor:r.floor,uM:[-mx*.02*sw,-my*.018-c.oy/H*.05],uScan:r.k==='mill'&&!calm?(T*.3)%2.4-.1:-9,uSpot:[(1052-c.a)/(c.b-c.a),415/864,.125*sw,.165]});stage.clip();return c}
const screen=(r,c)=>{const[x,y,w,h]=r.rect,p=at(c,x,y);return[p[0],p[1],w*c.k,h*c.k]}
const panels={gym:$('#wall'),kitchen:$('#handset')}
function hang(k,box,show){const e=panels[k];if(!show){if(e.dataset.on){delete e.dataset.on;e.style.visibility='hidden'}return}
 let[x,y,w,h]=box;if(k==='gym'&&w>W-20){x=10;w=W-20}
 if(!e.dataset.on){e.dataset.on=1;e.style.visibility='visible'}e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;const s=Math.round(w)+'x'+Math.round(h);if(e.dataset.s!==s){e.dataset.s=s;e.style.width=w.toFixed(1)+'px';e.style.height=h.toFixed(1)+'px';e.style.setProperty('--u',(k==='gym'?Math.min(w/646,h/316):w/262).toFixed(3))}}
function draw(T,dt){
 const z=clamp(sy/Math.max(1,tops[1]-H*.35)),inside=calm?(z>.5?1:0):sm(.62,.86,z),up=sm(.9,.15,(tops[3]-sy)/H),fib=sm(.9,.15,(tops[2]-sy)/H)
 const on=ROOMS.map(r=>{const y=travel(r,sy);return Math.abs(y)<H&&(r.from!==1||inside>0)&&stage.ready[r.k]});let tone=hex('#f3a58c')
 if(inside<1||!on.some(Boolean))stage.quad('bg',[W/2,H/2],[W/2,H/2],0,null,{uTop:hex('#f39a8d'),uBot:hex('#ffcd90'),uGlow:[0,0,0],uG:[.5,.5],uAsp:W/H})
 let or=null;if(on[0]&&inside>0)or=paintRoom(ROOMS[0],1,T)
 /* fly at the brain on the operating room monitor until the real room takes over */
 if(inside<1){const k0=homeK(),e=calm?0:z*z*(3-2*z)*.45+z*.55,K=k0*Math.pow(5.2,e),f0=homeAt(k0),goal=or?at(or,963,355):C,pt=sm(.05,.85,z)
  let fx=mix(f0[0],goal[0],pt),fy=mix(f0[1],goal[1],pt);if(!phone){fx=clamp(fx,W-345*K,1327*K-2);fy=clamp(fy,H-679*K,262*K)}else fx=clamp(fx,W-345*K,1327*K)
  house('house',K,[fx+(836-1327)*K,fy+(470.5-262)*K],1-inside,phone?0:1-sm(.1,.4,z),phone?1-sm(0,.35,z):0)}
 if(or){operating(or,T,dt,inside,fib,up);tone=mix3(tone,phone?ROOMS[0].floor:hex('#1f3a2e'),inside)}
 ROOMS.forEach((r,i)=>{if(!i)return;if(!on[i]){if(panels[r.k])hang(r.k,null,false);return}const c=paintRoom(r,1,T);if(Math.abs(c.oy)<H*.5)tone=r.floor
  if(r.k==='shop')workshop(r,c,T,dt);if(r.k==='mill')line(r,c,T);if(r.k==='gym')gym(r,c,T,dt);if(r.k==='kitchen')kitchen(r,c,T,dt)})
 /* the floor between two rooms */
 ROOMS.forEach((r,i)=>{if(!i)return;const y=travel(r,sy);if(y<=-20||y>=H+20||Math.abs(y)<1)return;const t=phone?16:24;stage.bars([[0,t*1.5,4,.55],[0,t,1,1],[-t*.34,t*.16,2,1],[t*.3,t*.34,3,1],[t*.62,t*.3,0,1]].map(([o,h,c,a])=>({x:W/2,y:y+o,w:W,h,c:BRASS[c],a})))
  if(i===1&&!calm){const l=[],x=ROOMS[1].cam?at(ROOMS[1].cam,760,0)[0]:C[0];for(let j=0;j<30;j++){const p=((j/30*2-T*1.3)%1+1)%1,q=Math.exp(-Math.pow((p-.5)*7,2));l.push({x,y:y-H*.22+j*H*.0155,w:2.5+q*3,h:H*.0165,c:AQUA,a:(.16+q*.84)*Math.sin(clamp(1-y/H)*3.14)})}stage.bars(l)}})
 tint(tone);specks(T,inside*.55,[1,.86,.6])
}
/* operating room: everything plays on the wall screen */
function operating(c,T,dt,ina,fib,up){const r=ROOMS[0],[x,y,w,h]=screen(r,c);if(y+h<0)return
 const z=c.k,cx=x+w/2,cy=y+h/2,S=h*.47,ba=ina*(1-sm(.45,.95,up)),by=cy-up*h*1.1
 const reg=play('reg',ina>.9,2.8,dt),re=reg*reg*(3-2*reg),grow=play('grow',fib>.55,2.8,dt);stage.clip(x,y,w,h)
 if(ba>.01){const A={uUV:[0,0,.5,1],uM:[mx,my],uScan:reg>.86&&reg<1?mix(-.2,1.2,(reg-.86)/.14):-1,uGhost:0,uA:ba*mix(1,.62,grow),uLo:hex('#123f42'),uHi:mix3(PALE,hex('#a9d8cf'),grow)}
  stage.quad('anat',[cx,by],[S,S],mx*.03,'anat',A)
  const g=ba*(1-sm(.9,1,reg));if(g>.01){const o=1-re,gx=cx+o*S*.8,gy=by-o*S*.12,rr=o*.5
   stage.quad('anat',[gx,gy],[S,S],rr,'anat',{...A,uScan:-1,uGhost:1,uA:g*.8,uLo:CORAL,uHi:CORAL})
   const pts=[[-.62,-.42],[.62,-.42],[0,.62]],m=[];pts.forEach(([a,b])=>{const q=Math.cos(rr),s=Math.sin(rr);for(const[X,Y,col]of[[cx+a*S,by+b*S,AQUA],[gx+(a*q-b*s)*S,gy+(a*s+b*q)*S,CORAL]])m.push({x:X,y:Y,w:16,h:2,c:col,a:g},{x:X,y:Y,w:2,h:16,c:col,a:g})});stage.bars(m)}
  if(grow>.01)stage.fibers({uC:[cx,by-S*.02],uS:S*.96,uYaw:mx*.5,uW:phone?.7:1,uGrow:grow,uT:T,uA:ba,uC0:CORAL,uC1:AQUA,uC2:hex('#ffc56b')})}
 const va=sm(.15,.7,up);if(va>.01){const vy=cy+(1-up)*h*1.1,V={uUV:[.5,0,.5,1],uM:[mx,my],uScan:-1,uGhost:0,uLo:hex('#1b3550'),uHi:hex('#e6f0ff')},vs=S*1.02
  stage.quad('anat',[cx,vy],[vs,vs],mx*.02,'anat',{...V,uA:va})
  ;[[-1,'s1',hex('#6fdcf0')],[1,'s2',hex('#f2a65a')]].forEach(([d,k,col])=>{const p0=play(k,up>.75&&(d<0||(played.s1||0)>.55),1.9,dt),p=1-Math.pow(1-p0,3);if(p0<=0)return
   const hx=cx+d*vs*(.45+mx*.03),hy=vy+vs*.33,tx=cx+d*vs*.2+mx*vs*.13,ty=vy-vs*.5+my*vs*.05,a=Math.atan2(ty-hy,tx-hx),L=Math.hypot(tx-hx,ty-hy),o=(1-p)*S*.95
   stage.quad('screw',[(hx+tx)/2-Math.cos(a)*o,(hy+ty)/2-Math.sin(a)*o],[vs*.078,L/2],a+Math.PI/2+Math.PI,null,{uSpin:p*9,uCol:col,uA:va*sm(0,.2,p0)})})
  stage.quad('anat',[cx,vy],[vs,vs],mx*.02,'anat',{...V,uA:va*.34})}
 stage.clip()}
/* workshop: the signal lands, the muscle fires, the oscilloscope shows it */
function workshop(r,c,T,dt){const ph=T%3.1,free=T-touched>1.2,fire=calm?.6:sm(.55,1,ph)*(1-sm(1.55,2.3,ph)),con=free?fire:clamp((1-py)*.5)
 envAt+=dt*30;while(envAt>=1){envAt--;env.copyWithin(1,0,63);env[0]=con}
 const p=at(c,930,318),s=(phone?300:318)*c.k*1.3;stage.quad('arm',[p[0]+mx*10*c.k,p[1]+my*6*c.k],[s,s],0,'arm',{uC1:con,uA:1,uPulse:free&&!calm?ph/1.1*1.2-.1:-2})
 const wave=(x,y,w,h,n)=>{const l=[];for(let i=0;i<n;i++)l.push({x:x+w*(i+.5)/n,y:y+h/2,w:w/n*.55,h:Math.max(1.5,(.05+env[Math.floor(i*62/n)]*(.3+.7*Math.abs(Math.sin(i*12.9+Math.floor(T*24)*1.7))))*h),c:AQUA,a:.95});stage.bars(l)}
 const[x,y,w,h]=screen(r,c);wave(x+4*c.k,y+4*c.k,w-8*c.k,h-8*c.k,30);if(phone){const q=at(c,0,612);wave(W*.14,q[1]-15,W*.72,34,46)}}
/* production: finished parts ride the belt past the inspection lamp */
function line(r,c,T){const gap=236,n=8,o=calm?0:(T*46)%gap;stage.clip(0,c.oy,W,H);for(let i=-1;i<n;i++){const X=i*gap+o,[x,y]=at(c,X,687);if(x<-90||x>W+90)continue;const lit=Math.exp(-Math.pow((X-1050)/260,2));stage.bars([{x,y:y+44*c.k,w:120*c.k,h:7*c.k,c:[0,0,0],a:.35}]);stage.quad('sprite',[x,y],[70*c.k,51*c.k],0,'implant',{uA:1,uDim:.55+lit*.55})}stage.clip()}
function gym(r,c,T,dt){const b=screen(r,c);voice+=(state.voice-voice)*(1-Math.exp(-dt*8));hang('gym',b,true);let[x,y,w,h]=b;if(w>W-20){x=10;w=W-20}const l=[],n=phone?46:84;for(let i=0;i<n;i++){const q=i/(n-1),e=Math.pow(Math.sin(q*3.14),1.4),v=Math.abs(Math.sin(T*(7+i*.618%1*9)+i*1.7));l.push({x:x+w*(.06+q*.88),y:y+h*.17,w:w*.88/n*.5,h:3+e*h*(.05*(.4+.6*Math.sin(T*2+i*.22))*(calm?.4:1)+voice*.24*v),c:LIME,a:1})}stage.bars(l)}
function kitchen(r,c,T,dt){const b=screen(r,c),[x,y,w,h]=b;hang('kitchen',b,true);if(state.hideBars)return;const l=[],bw=w*.76;for(const[q,n]of RUNS)l.push({x:x+w/2-bw/2+q/95*bw,y:y+h*.5,w:n/95*bw+.3,h:h*.3,c:INK,a:1})
 if(state.scanning){scanT+=dt;l.push({x:x+w/2,y:y+h*.5+Math.sin(scanT*4)*h*.17,w:w*.88,h:3,c:hex('#e2432a'),a:1})}stage.bars(l)}
/* which floor you're on */
const inks=['#f39a8d','#1f3a2e','#1f3a2e','#1f3a2e','#24120f','#0d1a1c','#2a120d','#3a1b10','#1b2050','#fbead2'],floorOf=[0,1,1,1,2,3,4,5,6,-1],floors=[...document.querySelectorAll('.lift a')],lift=$('.lift'),liftBtn=$('#rooms')
function arrive(i){$('meta[name=theme-color]').content=inks[i];floors.forEach((a,k)=>floorOf[i]===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));document.body.dataset.at=i===9?'paper':'house';if(i===6)zoneIntro();if(i===7)tearIntro();if(i!==6)hush()}
const openLift=v=>{lift.classList.toggle('open',v);liftBtn.setAttribute('aria-expanded',v)}
liftBtn.onclick=()=>openLift(!lift.classList.contains('open'));lift.onclick=e=>{if(e.target.closest('a'))openLift(false)};addEventListener('keydown',e=>{if(e.key==='Escape'&&lift.classList.contains('open')){openLift(false);liftBtn.focus()}});document.addEventListener('click',e=>{if(!e.target.closest('.lift,#rooms'))openLift(false)})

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
const sample=el=>{const i=new Image;i.src='/media/rooms/teardown-screen.webp';i.alt='Teardown’s result for a plain nonfat Greek yogurt: a score of 100, with ingredients, nutrition, allergens and claims';el.append(i)}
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
 const get=(...k)=>Promise.all(k.map(n=>stage.load(n))),steps=[['house','house-d'],['or','or-d','anat'],['shop','shop-d','arm'],['mill','mill-d','implant'],['gym','gym-d'],['kitchen','kitchen-d'],['night']]
 /* a direct link gets its own room first */
 const first={brainlab:1,fibers:1,screws:1,emg:2,implants:3,'zone-mode':4,teardown:5,contact:6}[location.hash.slice(1)||start]||0,order=[steps[first],...steps.filter((_,i)=>i!==first)]
 get(...order.shift()).then(()=>{requestAnimationFrame(frame);return order.reduce((p,g)=>p.then(()=>get(...g)),Promise.resolve())}).then(()=>small&&stage.load('house','/media/house.webp')).catch(e=>{console.error(e);document.body.classList.add('no-gl')})}
else{const io=new IntersectionObserver(l=>l.forEach(x=>x.isIntersecting&&arrive(scenes.indexOf(x.target))),{threshold:.3});scenes.forEach(s=>io.observe(s))}
