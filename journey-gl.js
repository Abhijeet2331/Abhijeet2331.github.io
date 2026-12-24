// One drawing surface for the whole journey. The page itself scrolls natively.
const VS_Q=`attribute vec2 a;uniform vec2 uC,uH,uRes;uniform float uR;varying vec2 v;
void main(){v=a;vec2 p=(a*2.-1.)*uH;float c=cos(uR),s=sin(uR);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uC;
gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}`
const P='precision highp float;'
const FS={
bg:P+`varying vec2 v;uniform vec3 uTop,uBot,uGlow;uniform vec2 uG;uniform float uAsp;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec3 c=mix(uTop,uBot,smoothstep(0.,1.,v.y));vec2 d=v-uG;d.x*=uAsp;
c+=uGlow*exp(-dot(d,d)*5.);c+=(h(gl_FragCoord.xy*.01)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
/* flat paintings with a depth map: near things slide further than far ones, the .5 plane never moves */
house:P+`varying vec2 v;uniform sampler2D uT,uD;uniform vec2 uM;uniform float uA,uFade,uWash;
void main(){float d=texture2D(uD,v).r-.5;vec3 c=texture2D(uT,v+uM*d).rgb;c=mix(c,mix(vec3(.965,.66,.56),vec3(1.,.80,.57),v.y),uWash*(1.-smoothstep(.16,.44,v.x))*.8);float a=uA*mix(1.,smoothstep(0.,.2,v.y),uFade);gl_FragColor=vec4(c*a,a);}`,
room:P+`varying vec2 v;uniform sampler2D uT,uD;uniform vec2 uM;uniform vec3 uFloor;uniform vec4 uSpot;uniform float uA,uLit,uFade,uScan;
void main(){float d=texture2D(uD,v).r-.5;vec3 c=texture2D(uT,v+uM*d).rgb;float l=dot(c,vec3(.3,.59,.11));
c*=mix(vec3(.30,.30,.46)+l*.5,vec3(1.),uLit);
vec2 q=(v-uSpot.xy)/uSpot.zw;c+=exp(-pow((v.x+v.y*.35-uScan)*24.,2.))*(1.-smoothstep(.7,1.,length(q)))*l*vec3(.75,.66,.5);
c=mix(c,uFloor,smoothstep(.80,.985,v.y)*uFade);gl_FragColor=vec4(c*uA,uA);}`,
sprite:P+`varying vec2 v;uniform sampler2D uT;uniform float uA,uDim;void main(){vec4 t=texture2D(uT,v);float a=t.a*uA;gl_FragColor=vec4(t.rgb*uDim*a,a);}`,
anat:P+`varying vec2 v;uniform sampler2D uT;uniform vec4 uUV;uniform vec2 uM;uniform vec3 uLo,uHi;uniform float uA,uScan,uGhost;
float L(vec2 p){return texture2D(uT,uUV.xy+clamp(p,.003,.997)*uUV.zw).r;}
void main(){float l=L(v);vec2 q=v-uM*(l-.4)*.05;l=L(q);
float e=smoothstep(.03,.45,l);vec3 c=mix(uLo,uHi,smoothstep(.1,.85,l));
float b=exp(-pow((v.y-uScan)*22.,2.));c+=uHi*b*.8;
float a=(uGhost>.5?smoothstep(.12,.6,l)*.75:e*.95+b*e*.3)*uA;gl_FragColor=vec4(c*a,a);}`,
arm:P+`varying vec2 v;uniform sampler2D uT;uniform float uC1,uA,uPulse;
void main(){vec2 E=vec2(.335,.47),D=vec2(.777,.629);vec2 p=(v-.5)*1.3+.5;
float w=smoothstep(-.05,.17,dot(p-E,D));float th=.30*uC1*w;float c=cos(th),s=sin(th);
vec2 q=p-E;q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+E;
vec2 B=vec2(.235,.295),d=q-B;vec2 r=vec2(dot(d,vec2(.5,.866)),dot(d,vec2(-.866,.5)));
float g=exp(-(r.x*r.x/.016+r.y*r.y/.0075));q=B+d*(1.-.30*uC1*g);
vec2 F=vec2(.43,.545),f=q-F;float g2=exp(-dot(f,f)/.009);q=F+f*(1.-.14*uC1*g2);
if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)discard;
vec3 t=texture2D(uT,q).rgb;float l=max(t.r,max(t.g,t.b));float a=smoothstep(.05,.3,l);
a*=smoothstep(0.,.13,p.x)*smoothstep(0.,.10,p.y);
float al=dot(q-vec2(.1,.1),normalize(vec2(.7,.75)));
float ps=exp(-pow((al-uPulse)*13.,2.));
t+=vec3(1.,.42,.16)*uC1*l*(g*.75+g2*.4);t+=vec3(.35,1.,.86)*ps*l*.9;
a*=uA;gl_FragColor=vec4(t*a,a);}`,
screw:P+`varying vec2 v;uniform float uSpin,uA;uniform vec3 uCol;
void main(){float x=v.x*2.-1.,y=v.y;float th=abs(fract(y*17.+x*.42-uSpin)-.5)*2.;
float r=y<.13?.96:.50+.2*th;if(y>.8)r*=1.-smoothstep(.8,1.,y);if(y<.02)r*=.85;
float n=x/max(r,.01);if(abs(n)>1.)discard;
float li=sqrt(1.-n*n);float sp=pow(max(0.,1.-abs(n+.35)*1.6),3.);
vec3 c=uCol*(.22+.75*li)*(y<.13?1.:.62+.5*th)+sp*.55;
if(y<.13&&abs(y-.065)<.022&&abs(n)<.55)c*=.28;
float a=smoothstep(1.,.9,abs(n))*uA;gl_FragColor=vec4(c*a,a);}`
}
const VS_F=`attribute vec3 p;attribute vec2 n;attribute vec4 d;uniform vec2 uC,uRes;uniform float uS,uYaw,uW;varying vec4 k;
void main(){k=d;float c=cos(uYaw),s=sin(uYaw);vec2 q=vec2(p.x*c+p.z*s,p.y)*uS+uC+n*uW;
gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);}`
const FS_F=P+`varying vec4 k;uniform float uGrow,uT,uA;uniform vec3 uC0,uC1,uC2;
void main(){float g=uGrow*1.35-k.z*.3;if(k.x>g)discard;vec3 c=k.y<.5?uC0:k.y<1.5?uC1:uC2;
float f=fract(uT*.22+k.z);float p=exp(-pow((k.x-f*1.3)*9.,2.));float tip=exp(-pow((k.x-g)*14.,2.))*step(uGrow,.99);
float a=(.30+.35*fract(k.z*7.3)+p*.6+tip)*uA;c+=(p*.5+tip)*vec3(.8);gl_FragColor=vec4(c*a,a);}`
const VS_B=`attribute vec2 p;attribute vec2 u;attribute vec4 c;uniform vec2 uRes;varying vec2 v;varying vec4 k;
void main(){v=u;k=c;gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}`
const FS_B=P+`varying vec2 v;varying vec4 k;void main(){gl_FragColor=vec4(k.rgb*k.a,k.a);}`

function fibers(){
 let seed=77;const R=()=>(seed=seed*16807%2147483647)/2147483647, N=26,V=[],I=[];let base=0
 const add=(pts,g)=>{const s=R(),z0=(R()-.5)*.5
  const at=t=>{const a=1-t,[p0,p1,p2,p3]=pts;return[0,1].map(i=>a*a*a*p0[i]+3*a*a*t*p1[i]+3*a*t*t*p2[i]+t*t*t*p3[i])}
  for(let i=0;i<N;i++){const t=i/(N-1),[x,y]=at(t),[a,b]=at(Math.min(1,t+.01)),[c,d]=at(Math.max(0,t-.01));let dx=a-c,dy=b-d,l=Math.hypot(dx,dy)||1
   for(const k of[1,-1])V.push(x,y,z0*Math.sin(t*3.14)+z0*.4,-dy/l*k,dx/l*k,t,g,s,0)
   if(i<N-1){const j=base+i*2;I.push(j,j+1,j+2,j+1,j+3,j+2)}}base+=N*2}
 for(let i=0;i<70;i++){const u=.28+R()*.5,v=R()*.16,w=R()*.12;add([[-u,-.42-v-R()*.2],[-.3,-.08+w],[.3,-.08+w],[u,-.42-v-R()*.2]],0)}
 for(let i=0;i<150;i++){const m=i%2?1:-1,u=.08+R()*.62,j=R();add([[m*u,-.8+u*.55+j*.12],[m*(.2+u*.35),-.2+j*.1],[m*(.10+j*.05),.25],[m*(.012+j*.05),.95]],1)}
 for(let i=0;i<90;i++){const m=i%2?1:-1,j=R()*.13,k=R()*.1;add([[m*(.3+j),-.02+k],[m*(.62+j),-.62+j],[m*(.95-k),.3+j],[m*(.32+k),.36+j]],2)}
 return{V:new Float32Array(V),I:new Uint16Array(I)}
}
export function createStage(canvas,srcs){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)return null
 const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);const U={},A={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;U[n]=gl.getUniformLocation(p,n)}for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const n=gl.getActiveAttrib(p,i).name;A[n]=gl.getAttribLocation(p,n)}return{p,U,A}}
 const Q={};for(const k in FS){Q[k]=prog(VS_Q,FS[k]);if(Q[k].U.uD){gl.useProgram(Q[k].p);gl.uniform1i(Q[k].U.uD,1)}}const F=prog(VS_F,FS_F),B=prog(VS_B,FS_B)
 const buf=(t,d,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b}
 const quad=buf(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1])),fb=fibers(),fv=buf(gl.ARRAY_BUFFER,fb.V),fi=buf(gl.ELEMENT_ARRAY_BUFFER,fb.I),MAX=160,bd=new Float32Array(MAX*6*8),bv=buf(gl.ARRAY_BUFFER,bd.byteLength,gl.DYNAMIC_DRAW)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const tex={},ready={};{const t=tex.flat=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}let W=1,H=1,on=[]
 const load=async(k,src=srcs[k])=>{const im=new Image;im.src=src;await im.decode();gl.activeTexture(gl.TEXTURE0);if(tex[k])gl.deleteTexture(tex[k]);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const f=k==='implant'?gl.RGBA:gl.RGB;gl.texImage2D(gl.TEXTURE_2D,0,f,f,gl.UNSIGNED_BYTE,im);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);tex[k]=t;ready[k]=[im.naturalWidth,im.naturalHeight]}
 const attrs=l=>{on.forEach(i=>gl.disableVertexAttribArray(i));on=[];for(const[i,n,s,o]of l){if(i<0||i==null)continue;gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,s,o);on.push(i)}}
 const set=(U,o)=>{for(const k in o){const u=U[k],x=o[k];if(!u)continue;typeof x==='number'?gl.uniform1f(u,x):x.length===2?gl.uniform2fv(u,x):x.length===3?gl.uniform3fv(u,x):gl.uniform4fv(u,x)}}
 return{gl,load,ready,
  clip(x,y,w,h){if(x==null)return gl.disable(gl.SCISSOR_TEST);const d=canvas.width/W;gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.round(x*d),Math.round((H-y-h)*d),Math.max(0,Math.round(w*d)),Math.max(0,Math.round(h*d)))},
  size(w,h,d){W=w;H=h;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);gl.viewport(0,0,canvas.width,canvas.height)},
  quad(k,c,half,rot,t,u){const{p,U,A}=Q[k];if(t&&!tex[t])return;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attrs([[A.a,2,8,0]]);if(t){if(U.uD){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[t+'-d']||tex.flat);gl.activeTexture(gl.TEXTURE0)}gl.bindTexture(gl.TEXTURE_2D,tex[t])}set(U,{uC:c,uH:half,uR:rot,uRes:[W,H],...u});gl.drawArrays(gl.TRIANGLE_STRIP,0,4)},
  fibers(u){gl.useProgram(F.p);gl.bindBuffer(gl.ARRAY_BUFFER,fv);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,fi);attrs([[F.A.p,3,36,0],[F.A.n,2,36,12],[F.A.d,4,36,20]]);set(F.U,{uRes:[W,H],...u});gl.drawElements(gl.TRIANGLES,fb.I.length,gl.UNSIGNED_SHORT,0)},
  bars(list){let j=0;const n=Math.min(MAX,list.length);for(let i=0;i<n;i++){const{x,y,w,h,c,a}=list[i];for(const[p,q]of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){bd[j++]=x+(p-.5)*w;bd[j++]=y+(q-.5)*h;bd[j++]=p;bd[j++]=q;bd[j++]=c[0];bd[j++]=c[1];bd[j++]=c[2];bd[j++]=a}}
   gl.useProgram(B.p);gl.bindBuffer(gl.ARRAY_BUFFER,bv);gl.bufferSubData(gl.ARRAY_BUFFER,0,bd.subarray(0,j));attrs([[B.A.p,2,32,0],[B.A.u,2,32,8],[B.A.c,4,32,16]]);set(B.U,{uRes:[W,H]});gl.drawArrays(gl.TRIANGLES,0,n*6)}
 }
}
