/* Isometric line figures that answer the pointer. Drawn from scratch to the Hairline rules (lucasmarkes/hairline):
   one stroke, opaque plates, one highlight, a designed rest pose, springs for where the pointer is, no words inside. */
const NS='http://www.w3.org/2000/svg',C=Math.cos(Math.PI/6),S=.5,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const iso=(x,y,z)=>[(x-y)*C,(x+y)*S-z]
const ring=(x0,y0,x1,y1,r)=>{const o=[];for(const[cx,cy,a]of[[x1-r,y1-r,0],[x0+r,y1-r,1],[x0+r,y0+r,2],[x1-r,y0+r,3]])for(let i=0;i<=5;i++){const t=(a+i/5)*Math.PI/2;o.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r])}return o}
const hull=p=>{p=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=q=>{const o=[];for(const v of q){while(o.length>1){const a=o[o.length-2],b=o[o.length-1];if((b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0])<=0)o.pop();else break}o.push(v)}o.pop();return o};return[...h(p),...h(p.reverse())]}
const path=p=>'M'+p.map(v=>v[0].toFixed(1)+' '+v[1].toFixed(1)).join('L')+'Z'
function solid(svg,x0,y0,x1,y1,r){const out=document.createElementNS(NS,'path'),lip=document.createElementNS(NS,'path');lip.setAttribute('class','in');svg.append(out,lip);const a=ring(x0,y0,x1,y1,r),b=ring(x0+2,y0+2,x1-2,y1-2,Math.max(1,r-2));let was='';return{out,lip,at(z0,z1,dx=0,dy=0){const k=[z0,z1,dx,dy].map(v=>v.toFixed(2)).join();if(k===was)return;was=k;out.setAttribute('d',path(hull([...a.map(p=>iso(p[0]+dx,p[1]+dy,z1)),...a.map(p=>iso(p[0]+dx,p[1]+dy,z0))])));lip.setAttribute('d',path(b.map(p=>iso(p[0]+dx,p[1]+dy,z1))))},hi(v){out.classList.toggle('hi',v)}}}
const spring=x=>({x,v:0,t:x,go(dt){for(let i=0;i<2;i++){const h=dt/2;this.v+=(-100*(this.x-this.t)-18*this.v)*h;this.x+=this.v*h}return this.x}})
const KIND={
 /* parts on a line; one of them comes back for a second pass */
 rework(svg){const bed=solid(svg,-108,-32,118,32,12);bed.at(-8,0);const n=6,P=[];for(let i=0;i<n;i++){const x=-88+i*35;P.push({x:x+13,a:solid(svg,x-1,-15,x+26,15,9),b:solid(svg,x+6,-8,x+19,8,6),z:spring(0)})}
  return{view:[-150,-95,300,190],rest:3,draw(dt,u){const pick=u?P.reduce((m,p,i)=>Math.abs(iso(p.x,0,8)[0]-u[0])<Math.abs(iso(P[m].x,0,8)[0]-u[0])?i:m,0):this.rest;P.forEach((p,i)=>{const d=Math.abs(i-pick);p.z.t=d===0?34:d===1?5:0;const z=p.z.go(dt);p.a.at(z,z+11);p.b.at(z+11,z+20);p.a.hi(i===pick);p.b.hi(i===pick)})}}},
 /* a week of reports: the stack opens where you point */
 reports(svg){const n=9,P=[];for(let i=0;i<n;i++)P.push({y:-56+i*14,s:solid(svg,-58,-56+i*14,58,-53+i*14,1.5),z:spring(0)});
  return{view:[-150,-110,300,190],rest:6,draw(dt,u){let pick=this.rest;if(u){const k=(u[1]*1-(u[0]))/1;pick=clamp(Math.round((k*.5+56+18)/14),0,n-1)}P.forEach((p,i)=>{const d=Math.abs(i-pick);p.z.t=[34,15,6,2][d]??0;const z=p.z.go(dt);p.s.at(z,z+46+(i%3)*3);p.s.hi(i===pick)})}}},
 /* a sealed tray: the lid settles as the pointer gets close */
 package(svg){const base=solid(svg,-64,-46,64,46,14);base.at(-34,0);const wells=[];for(const[x,y]of[[-34,-20],[0,-20],[34,-20],[-34,20],[0,20],[34,20]]){const w=solid(svg,x-13,y-13,x+13,y+13,6);w.at(0,7);wells.push(w)}const lid=solid(svg,-66,-48,66,48,15),z=spring(42);lid.hi(true);
  return{view:[-150,-118,300,206],draw(dt,u){z.t=u?clamp(Math.hypot(u[0],u[1]+10)*.62-8,3,60):40;const q=z.go(dt);lid.at(q,q+5)}}}
}
export function figure(el,kind,{calm,hovers}){const svg=document.createElementNS(NS,'svg'),f=KIND[kind](svg),v=f.view;svg.setAttribute('viewBox',v.join(' '));el.append(svg);let u=null;const host=el.closest('a')
 const at=e=>{const r=svg.getBoundingClientRect(),k=Math.min(r.width/v[2],r.height/v[3]);return[(e.clientX-r.left-r.width/2)/k+v[0]+v[2]/2,(e.clientY-r.top-r.height/2)/k+v[1]+v[3]/2]}
 if(hovers){host.addEventListener('pointermove',e=>u=at(e),{passive:true});host.addEventListener('pointerleave',()=>u=null)}
 /* on a phone there is no pointer, so an unseen one visits slowly */
 return(T,dt)=>{const g=hovers||calm?u:Math.sin(T*.5)>-.2?[Math.sin(T*.9)*70,Math.sin(T*.6)*36]:null;if(calm)dt=.05;for(let i=0;i<(calm?20:1);i++)f.draw(dt,g)}}
