/* Cards that fall, tumble and stack. A small rigid-body solver for boxes, after Erin Catto's Box2D Lite. Units are pixels and seconds. */
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const box=(x,y,w,h,fixed)=>{const m=fixed?0:w*h/8000;return{x,y,a:0,vx:0,vy:0,w:0,hx:w/2,hy:h/2,im:m?1/m:0,ii:m?12/(m*(w*w+h*h)):0}}
/* contact points between two boxes: find the face with the least overlap, then clip the other box's nearest face against it */
function touch(A,B){
 const ca=Math.cos(A.a),sa=Math.sin(A.a),cb=Math.cos(B.a),sb=Math.sin(B.a),dx=B.x-A.x,dy=B.y-A.y
 const la=[ca*dx+sa*dy,-sa*dx+ca*dy],lb=[cb*dx+sb*dy,-sb*dx+cb*dy],c=Math.abs(ca*cb+sa*sb),s=Math.abs(-ca*sb+sa*cb)
 const f=[Math.abs(la[0])-A.hx-c*B.hx-s*B.hy,Math.abs(la[1])-A.hy-s*B.hx-c*B.hy,Math.abs(lb[0])-B.hx-c*A.hx-s*A.hy,Math.abs(lb[1])-B.hy-s*A.hx-c*A.hy]
 if(f.some(v=>v>0))return[]
 let k=0;for(let i=1;i<4;i++)if(f[i]>.95*f[k]+.4)k=i
 const R=k<2?A:B,I=k<2?B:A,cr=k<2?ca:cb,sr=k<2?sa:sb,ci=k<2?cb:ca,si=k<2?sb:sa,l=k<2?la:lb,sign=(l[k%2]>0?1:-1)*(k<2?1:-1)
 const n=k%2?[-sr*sign,cr*sign]:[cr*sign,sr*sign],t=[-n[1],n[0]],hn=k%2?R.hy:R.hx,ht=k%2?R.hx:R.hy
 const q=[-(ci*n[0]+si*n[1]),-(-si*n[0]+ci*n[1])];let e
 if(Math.abs(q[0])>Math.abs(q[1]))e=q[0]>0?[[I.hx,-I.hy,1],[I.hx,I.hy,2]]:[[-I.hx,I.hy,3],[-I.hx,-I.hy,4]];else e=q[1]>0?[[I.hx,I.hy,2],[-I.hx,I.hy,3]]:[[-I.hx,-I.hy,4],[I.hx,-I.hy,1]]
 e=e.map(v=>[I.x+ci*v[0]-si*v[1],I.y+si*v[0]+ci*v[1],v[2]])
 const o=R.x*t[0]+R.y*t[1]
 for(const d of[1,-1]){const D=e.map(v=>d*(v[0]*t[0]+v[1]*t[1]-o)-ht),z=[];D.forEach((v,i)=>v<=0&&z.push(e[i]));if(D[0]*D[1]<0){const u=D[0]/(D[0]-D[1]);z.push([e[0][0]+u*(e[1][0]-e[0][0]),e[0][1]+u*(e[1][1]-e[0][1]),(D[0]>0?e[0][2]:e[1][2])*10+d+5])}if(z.length<2)return[];e=z}
 const front=R.x*n[0]+R.y*n[1]+hn,N=k<2?n:[-n[0],-n[1]]
 return e.map(v=>({x:v[0],y:v[1],nx:N[0],ny:N[1],sep:v[0]*n[0]+v[1]*n[1]-front,id:v[2]*10+k,pn:0,pt:0})).filter(v=>v.sep<=0)
}
const STEP=1/120
export function createPit(el){
 let W=1,H=1,bodies=[],walls=[],pairs=new Map,left=0,still=0,uid=0,grab=null,wall=false
 /* like the app: every card rests at its own lean, and corners may tuck under a neighbour */
 const tilt=()=>(uid%2?1:-1)*(.04+Math.random()*.15),solid=n=>({w:n.offsetWidth*.95,h:n.offsetHeight*.93})
 const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||(w===W&&h===H))return;const kx=w/W,ky=h/H;W=w;H=h;walls=[box(W/2,H+197,W+900,400,true),box(-197,H/2-1500,400,H+4200,true),box(W+197,H/2-1500,400,H+4200,true)];walls.forEach((b,i)=>b.id=-1-i)
  for(const b of bodies){const s=solid(b.el),n=box(0,0,s.w,s.h);b.ox=b.el.offsetWidth/2;b.oy=b.el.offsetHeight/2;b.hx=n.hx;b.hy=n.hy;b.im=n.im;b.ii=n.ii;b.x*=kx;b.y*=ky;b.a=clamp(b.a,-.3,.3);b.vx=b.vy=b.w=0;b.x=clamp(b.x,b.hx,Math.max(b.hx,W-b.hx));b.y=Math.min(b.y,H-b.hy)}still=0;if(wall)requestAnimationFrame(()=>wall&&api.wall(true))}
 size();new ResizeObserver(size).observe(el)
 const g=()=>clamp(W*3,800,2100),leap=k=>Math.sqrt(2*g()*H*k)
 function step(){
  for(const b of bodies){b.vy+=g()*STEP;b.a=Math.atan2(Math.sin(b.a),Math.cos(b.a));b.w=b.w*.972-clamp(b.a*3,-1.6,1.6)*110*STEP}/* a pull upright, the short way round, keeps the words readable */
  if(grab){const b=grab.b,k=14;b.vx=clamp((grab.x-b.x)*k,-1800,1800);b.vy=clamp((grab.y-b.y)*k,-1800,1800);b.w*=.94}
  const all=[...walls,...bodies],next=new Map
  for(let i=0;i<all.length;i++)for(let j=Math.max(i+1,walls.length);j<all.length;j++){const A=all[i],B=all[j];if(i>=walls.length&&Math.hypot(A.x-B.x,A.y-B.y)>Math.hypot(A.hx,A.hy)+Math.hypot(B.hx,B.hy))continue
   const c=touch(A,B);if(!c.length)continue;const key=A.id+'|'+B.id,old=pairs.get(key);for(const p of c){const o=old?.c.find(v=>v.id===p.id);if(o){p.pn=o.pn;p.pt=o.pt}}next.set(key,{A,B,c})}
  pairs=next
  for(const{A,B,c}of pairs.values())for(const p of c){const a=[p.x-A.x,p.y-A.y],b=[p.x-B.x,p.y-B.y],n=[p.nx,p.ny],t=[-p.ny,p.nx],im=A.im+B.im;p.a=a;p.b=b;p.t=t
   p.mn=1/(im+A.ii*cross(a,n)**2+B.ii*cross(b,n)**2);p.mt=1/(im+A.ii*cross(a,t)**2+B.ii*cross(b,t)**2)
   const v=(B.vx-B.w*b[1]-A.vx+A.w*a[1])*n[0]+(B.vy+B.w*b[0]-A.vy-A.w*a[0])*n[1];p.push=Math.min(400,.14/STEP*Math.max(0,-p.sep-.6))+(v<-260?-.24*v:0)
   hit(A,B,p,p.pn*n[0]+p.pt*t[0],p.pn*n[1]+p.pt*t[1])}
  for(let k=0;k<10;k++)for(const{A,B,c}of pairs.values())for(const p of c){let v=rel(A,B,p),d=p.mn*(-(v[0]*p.nx+v[1]*p.ny)+p.push),was=p.pn;p.pn=Math.max(0,was+d);d=p.pn-was;hit(A,B,p,d*p.nx,d*p.ny)
   v=rel(A,B,p);d=p.mt*-(v[0]*p.t[0]+v[1]*p.t[1]);was=p.pt;p.pt=clamp(was+d,-.45*p.pn,.45*p.pn);d=p.pt-was;hit(A,B,p,d*p.t[0],d*p.t[1])}
  let most=0;for(const b of bodies){b.x+=b.vx*STEP;b.y+=b.vy*STEP;b.a+=b.w*STEP;/* the lid: once a card is in, nothing can throw it out of sight */const tall=Math.abs(Math.sin(b.a))*b.hx+Math.abs(Math.cos(b.a))*b.hy;if(b.y>tall+2)b.in=true;else if(b.in&&b.y<tall){b.y=tall;if(b.vy<0)b.vy*=-.35}b.x=clamp(b.x,b.hy,W-b.hy);most=Math.max(most,Math.hypot(b.vx,b.vy)+Math.abs(b.w)*40)}
  still=most<16&&!grab?still+STEP:0
 }
 const rel=(A,B,p)=>[B.vx-B.w*p.b[1]-A.vx+A.w*p.a[1],B.vy+B.w*p.b[0]-A.vy-A.w*p.a[0]]
 const hit=(A,B,p,x,y)=>{A.vx-=x*A.im;A.vy-=y*A.im;A.w-=A.ii*(p.a[0]*y-p.a[1]*x);B.vx+=x*B.im;B.vy+=y*B.im;B.w+=B.ii*(p.b[0]*y-p.b[1]*x)}
 const paint=()=>{for(const b of bodies)b.el.style.transform=`translate3d(${(b.x-b.ox).toFixed(1)}px,${(b.y-b.oy).toFixed(1)}px,0) rotate(${(b.a+b.lean).toFixed(4)}rad)`}
 const of=n=>bodies.find(b=>b.el===n),wake=()=>still=0
 /* a mouse can pick a card up and throw it; a tap on a phone knocks it upward, so swiping still scrolls */
 const at=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
 el.addEventListener('pointerdown',e=>{const b=of(e.target.closest('.card'));if(!b||wall||e.pointerType!=='mouse')return;const[x,y]=at(e);grab={b,x:b.x,y:b.y,dx:b.x-x,dy:b.y-y,id:e.pointerId};el.setPointerCapture(e.pointerId);el.classList.add('held');wake()})
 el.addEventListener('pointermove',e=>{if(!grab||e.pointerId!==grab.id)return;const[x,y]=at(e);grab.x=clamp(x+grab.dx,0,W);grab.y=clamp(y+grab.dy,0,H);wake()})
 for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{grab=null;el.classList.remove('held')})
 el.addEventListener('click',e=>{if(e.pointerType==='mouse')return;const b=of(e.target.closest('.card'));if(b)api.bump(b.el)})
 const api={
  add(node,x=.5,spin=0){if(wall)api.wall(false);const{w,h}=solid(node),b=box(clamp(x*W,w/2+2,Math.max(w/2+2,W-w/2-2)),-h,w,h);for(const o of bodies)if(o.y-o.hy<b.y+b.hy+8&&Math.abs(o.x-b.x)<o.hx+b.hx)b.y=Math.min(b.y,o.y-o.hy-b.hy-10);b.id=++uid;b.el=node;b.ox=node.offsetWidth/2;b.oy=node.offsetHeight/2;b.lean=tilt();b.a=spin*.3;b.w=spin*2.4;b.vy=200;bodies.push(b);wake();paint()},
  resize(node){const b=of(node);if(!b)return;const s=solid(node),n=box(0,0,s.w,s.h);b.ox=node.offsetWidth/2;b.oy=node.offsetHeight/2;b.hx=n.hx;b.hy=n.hy;b.im=n.im;b.ii=n.ii;wake()},
  drop(node){bodies=bodies.filter(b=>b.el!==node);if(grab?.b.el===node)grab=null;wake()},
  bump(node){const b=of(node);if(!b||wall)return;b.vy-=leap(.35);b.vx+=(Math.random()-.5)*W*.4;b.w+=(Math.random()-.5)*7;wake()},
  scatter(){if(wall)api.wall(false);for(const b of bodies){b.vy=-leap(.36+Math.random()*.5);b.vx+=(Math.random()-.5)*W*1.3;b.w+=(Math.random()-.5)*16}wake()},
  /* the other button: every card in its own place, side by side. Off again, they all drop. */
  wall(on=!wall){wall=on;grab=null;el.classList.toggle('wall',on);if(on){const n=bodies.length,w=Math.max(...bodies.map(b=>b.ox*2)),h=Math.max(...bodies.map(b=>b.oy*2));let best=null
    for(let c=1;c<=n;c++){const r=Math.ceil(n/c),k=Math.min(1,(W/c-6)/w,(H/r-6)/h);if(!best||k>best.k+.001)best={c,r,k}}
    ;[...bodies].sort((a,b)=>b.id-a.id).forEach((b,i)=>{const row=i/best.c|0,inRow=row===best.r-1?n-row*best.c:best.c;b.x=(i%best.c+.5+(best.c-inRow)/2)*W/best.c;b.y=(row+.5)*H/best.r;b.a=0;b.vx=b.vy=b.w=0;b.in=true;b.el.style.transform=`translate3d(${(b.x-b.ox).toFixed(1)}px,${(b.y-b.oy).toFixed(1)}px,0) scale(${best.k.toFixed(3)})`})}
   else{for(const b of bodies){b.vx=(Math.random()-.5)*W*.3;b.vy=0;b.w=(Math.random()-.5)*4}wake()}return on},
  letIn(){for(const b of bodies)b.in=true;wake()},get walled(){return wall},get blocked(){return!wall&&!grab&&bodies.some(b=>!b.in)},
  draw(T,dt){if(wall||still>.6||!bodies.length)return;left=Math.min(left+dt,STEP*7);while(left>=STEP){step();left-=STEP}paint()},
  settle(){if(wall)return;for(let i=0;i<900&&still<.6;i++)step();paint()},
  get full(){return bodies.reduce((n,b)=>n+4*b.hx*b.hy,0)/(W*H)},get bodies(){return bodies},get still(){return still>.6},get top(){return Math.min(H,...bodies.map(b=>b.y-b.hy))}}
 return api
}
