/* A real MRI brain (surface + the whole scan inside it), fibre bundles, a tracked pointer and a lumbar spine, in one small WebGL1 renderer.
   Everything is in millimetres: x right, y front, z up. The page moves the canvas; this file never looks at the scroll position. */
const P='precision highp float;'
const CAM=`uniform mat3 uR;uniform vec4 uV;uniform vec3 uO;/* uV: sx,sy,ox,oy  uO: centre */
vec4 cam(vec3 p,out vec3 v){v=uR*(p-uO);float w=1.-v.z/560.;return vec4(v.x*uV.x+uV.z*w,v.y*uV.y+uV.w*w,1.7917*w-1.5216,w);}`
const LIT=`vec3 lit(vec3 n,vec3 v,vec3 base,float ao,float gloss){vec3 L=normalize(vec3(-.45,.75,.62)),F=normalize(vec3(.9,.1,.25));float d=max(dot(n,L),0.),f=max(dot(n,F),0.),r=pow(1.-max(n.z,0.),3.);
 vec3 h=normalize(L+vec3(0.,0.,1.));float s=pow(max(dot(n,h),0.),48.)*gloss;return base*(ao*(.20+.95*d)+.16*f*ao)+vec3(.50,.66,.95)*r*.42*(.35+.65*ao)+s*ao;}`
const VS_MESH=P+CAM+`attribute vec3 p;attribute vec4 n;uniform mat4 uM;uniform float uK;varying vec3 w,N,vv;varying float a;void main(){vec4 q=uM*vec4(p*uK,1.);w=q.xyz;N=uR*mat3(uM)*n.xyz;a=n.w;gl_Position=cam(w,vv);}`
const S={
/* solid surface, with the corner in front of the pointer taken out */
mesh:[VS_MESH,P+LIT+`varying vec3 w,N,vv;varying float a;uniform vec3 uTip,uC,uD;uniform float uCut,uSweep,uGloss,uAl;void main(){
 if(uCut>.5){vec3 e=w-uTip;if(e.x>0.&&e.y>0.&&e.z>0.)discard;}if(w.z>uSweep)discard;vec3 n=normalize(N);float b=gl_FrontFacing?1.:0.;if(b<.5)n=-n;
 vec3 c=lit(n,vv,mix(uD,uC,smoothstep(.12,.92,a)),mix(.25,1.,a),uGloss);c*=mix(.35,1.,b);
 c+=vec3(1.,.42,.32)*smoothstep(2.2,0.,uSweep-w.z)*step(uSweep,88.);gl_FragColor=vec4(c,1.)*uAl;}`],
/* the same surface as glass: only its edges catch light */
glass:[VS_MESH,P+`varying vec3 w,N,vv;varying float a;uniform float uSweep,uAl;uniform vec3 uC;void main(){if(w.z<uSweep)discard;vec3 n=normalize(N);float r=1.-abs(n.z);float e=pow(r,2.4)*.62+.035;gl_FragColor=vec4(uC*e*mix(.55,1.,a),0.)*uAl;}`],
/* registration: loose surface points settle onto the head */
dots:[P+CAM+`attribute vec3 p;attribute vec4 n;uniform mat4 uM;uniform float uK,uG,uPx;varying float a;varying float q;void main(){vec3 s=p*uK;float h=fract(sin(dot(s,vec3(12.9898,78.233,37.719)))*43758.5453);
 float t=clamp(uG*1.5-h*.5,0.,1.);t=1.-pow(1.-t,3.);float g=(1.-t);vec3 o=s+n.xyz*g*70.+vec3(sin(h*40.),cos(h*31.),sin(h*17.))*g*46.;float r=g*.9;o.xy=mat2(cos(r),sin(r),-sin(r),cos(r))*o.xy;vec3 v;gl_Position=cam(o,v);float f=max((uR*n.xyz).z,0.);a=mix(.5,.15+.85*f,t);q=t;gl_PointSize=uPx*(1.+.5*g);}`,
 P+`varying float a,q;uniform float uAl;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(mix(vec3(1.,.45,.34),vec3(.92,.95,1.),q)*a*uAl,0.);}`],
/* the scan itself, on the three cut faces and in the flat views */
face:[P+CAM+`attribute vec2 c;uniform vec3 uA,uB,uE;varying vec3 w;void main(){vec3 v;w=uA+uB*c.x+uE*c.y;gl_Position=cam(w,v);}`,
 P+`varying vec3 w;uniform sampler2D uT;uniform vec3 uLo,uDim;uniform vec2 uTile;uniform vec3 uTip;uniform float uAl;
 float at(vec2 q,float k){float r=floor(k/uTile.x);vec2 o=vec2(k-r*uTile.x,r)*uDim.xy;return texture2D(uT,(o+max(vec2(.5),min(q,uDim.xy-.5)))/(uTile*uDim.xy)).r;}
 float vol(vec3 m){vec3 q=m-uLo;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,uDim-1.)))return 0.;float k=floor(q.z);return mix(at(q.xy+.5,k),at(q.xy+.5,k+1.),q.z-k);}
 void main(){float s=vol(w);if(s<.05)discard;s=(s-.08)*1.08;gl_FragColor=vec4(mix(vec3(.02,.03,.05),vec3(1.,.985,.96),s),1.)*uAl;}`],
flat:['attribute vec2 c;varying vec2 u;void main(){u=c;gl_Position=vec4(c*2.-1.,0.,1.);}',
 P+`varying vec2 u;uniform sampler2D uT;uniform vec3 uLo,uDim,uTip,uAx,uAy,uMid;uniform vec2 uTile,uPx;uniform float uAl,uSpan;
 float at(vec2 q,float k){float r=floor(k/uTile.x);vec2 o=vec2(k-r*uTile.x,r)*uDim.xy;return texture2D(uT,(o+max(vec2(.5),min(q,uDim.xy-.5)))/(uTile*uDim.xy)).r;}
 float vol(vec3 m){vec3 q=m-uLo;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,uDim-1.)))return 0.;float k=floor(q.z);return mix(at(q.xy+.5,k),at(q.xy+.5,k+1.),q.z-k);}
 void main(){vec2 s=(u-.5)*uSpan;vec3 nrm=cross(uAx,uAy);vec3 m=uMid*(1.-abs(nrm))+uTip*abs(nrm)+uAx*s.x+uAy*s.y;float g=vol(m);vec2 t=vec2(dot(uTip-uMid,uAx),dot(uTip-uMid,uAy)),d=abs(s-t)/uSpan*uPx;
 vec3 c=vec3(.028,.036,.052)+vec3(1.,.985,.96)*max(0.,g-.08)*1.05;float r=length((s-t)/uSpan*uPx),x=max(smoothstep(1.2,.4,d.x),smoothstep(1.2,.4,d.y))*smoothstep(7.,11.,r);c=mix(c,vec3(1.,.35,.27),x*.85);c=mix(c,vec3(1.,.35,.27),smoothstep(1.4,.5,abs(r-7.)));gl_FragColor=vec4(c,1.)*uAl;}`],
/* fibres, coloured the way tractography is read: red across, green front to back, blue up and down */
fib:[P+CAM+`attribute vec3 p,d;attribute vec3 k;uniform float uW,uK;uniform vec2 uRes;varying vec3 D;varying float t,s,z,e;void main(){vec3 v,g=uR*normalize(d);vec4 c=cam(p*uK,v);vec2 r=normalize(vec2(-g.y,g.x)+1e-5);c.xy+=r*k.x*uW*2./uRes*c.w;gl_Position=c;D=normalize(d);t=k.y;s=k.z;z=v.z;e=k.x;}`,
 P+`varying vec3 D;varying float t,s,z,e;uniform float uG,uT,uAl;uniform mat3 uR;void main(){float a=abs(t-.5)*2.;if(a>uG*1.25-s*.25)discard;vec3 q=abs(D);q/=max(q.x,max(q.y,q.z));q=q*q;vec3 c=vec3(1.,.27,.25)*q.x+vec3(.20,.88,.52)*q.y+vec3(.24,.52,1.)*q.z;c/=max(1.,(q.x+q.y+q.z)*.82);
 vec3 g=uR*D;float l=sqrt(max(0.,1.-g.z*g.z));float f=smoothstep(-85.,70.,z);float m=fract(t*1.-uT*.16+s*7.);float y=smoothstep(.93,1.,m)*.55;c=c*(.28+.78*l*l)*mix(.34,1.12,f)*(1.-.28*e*e)+y*f*(.25+c*.75);gl_FragColor=vec4(c,1.)*uAl;}`]
}
const I4=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
/* a transform that puts the z axis of a part along dir, at pos */
export const along=(pos,dir,spin=0)=>{const l=Math.hypot(...dir),z=dir.map(v=>v/l),a=Math.abs(z[2])>.9?[1,0,0]:[0,0,1];let x=[a[1]*z[2]-a[2]*z[1],a[2]*z[0]-a[0]*z[2],a[0]*z[1]-a[1]*z[0]];const m=Math.hypot(...x);x=x.map(v=>v/m);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],c=Math.cos(spin),s=Math.sin(spin),X=x.map((v,i)=>v*c+y[i]*s),Y=y.map((v,i)=>v*c-x[i]*s);return[...X,0,...Y,0,...z,0,...pos,1]}
export const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o.push(a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]);return o}
/* a turned part from a profile of [z,radius] */
function lathe(prof,seg=20){const V=[],I=[];prof.forEach(([z,r],i)=>{const a=prof[Math.max(0,i-1)],b=prof[Math.min(prof.length-1,i+1)],dz=b[0]-a[0],dr=b[1]-a[1],l=Math.hypot(dz,dr)||1;for(let j=0;j<=seg;j++){const t=j/seg*6.28318;V.push([Math.cos(t)*r,Math.sin(t)*r,z,Math.cos(t)*dz/l,Math.sin(t)*dz/l,-dr/l,1]);if(i&&j){const k=i*(seg+1)+j;I.push(k-seg-2,k-seg-1,k-1,k-1,k-seg-1,k)}}});return{V,I}}
export function createScan(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',stencil:false});if(!gl)return null
 const Q={};for(const k in S){const p=gl.createProgram();[[gl.VERTEX_SHADER,S[k][0]],[gl.FRAGMENT_SHADER,S[k][1]]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(k+': '+gl.getShaderInfoLog(o));gl.attachShader(p,o)});gl.linkProgram(p)
  const U={},A={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i);U[n.name]=[gl.getUniformLocation(p,n.name),n.type]}for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const n=gl.getActiveAttrib(p,i).name;A[n]=gl.getAttribLocation(p,n)}Q[k]={p,U,A}}
 const buf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b}
 const G={},quad=buf(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]));let tex=null,info=null,W=1,H=1,on=0,R=[1,0,0,0,1,0,0,0,1],V=[1,1,0,0],O=[0,0,0]
 const mesh=(ab,scale,flip)=>{const h=new Uint32Array(ab,0,2),n=h[0],m=h[1],src=new DataView(ab,8),o=new ArrayBuffer(n*12),d=new DataView(o);for(let i=0;i<n;i++){for(let j=0;j<3;j++)d.setInt16(i*12+j*2,src.getInt16(i*10+j*2,true),true);for(let j=0;j<4;j++)d.setUint8(i*12+8+j,j<3?(flip?-src.getInt8(i*10+6+j):src.getInt8(i*10+6+j)):src.getUint8(i*10+9)>>1)}const I=new Uint16Array(ab.slice(8+n*10));return{v:buf(gl.ARRAY_BUFFER,o),i:buf(gl.ELEMENT_ARRAY_BUFFER,I),n:m,count:n,k:1/scale}}
 const made=({V,I},scale=400)=>{const o=new ArrayBuffer(V.length*12),d=new DataView(o);V.forEach((q,i)=>{for(let j=0;j<3;j++){d.setInt16(i*12+j*2,Math.round(q[j]*scale),true);d.setInt8(i*12+8+j,Math.round(q[3+j]*127))}d.setInt8(i*12+11,127)});return{v:buf(gl.ARRAY_BUFFER,o),i:buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I)),n:I.length,count:V.length,k:1/scale}}
 G.probe=made(lathe([[0,0],[1,.5],[14,.9],[46,1.1],[47,2.6],[52,3],[78,3],[80,2.2],[81,0]],24));{const b=[];for(let i=0;i<=12;i++){const a=i/12*Math.PI;b.push([-Math.cos(a)*4.6,Math.sin(a)*4.6])}G.ball=made(lathe(b,18));G.rod=made(lathe([[0,0],[0,1],[80,1],[80,0]],12))}
 const attr=l=>{let want=0;for(const[i]of l)if(i>=0)want|=1<<i;for(let i=0;i<8;i++){const b=1<<i;if((want&b)&&!(on&b))gl.enableVertexAttribArray(i);if(!(want&b)&&(on&b))gl.disableVertexAttribArray(i)}on=want;for(const[i,n,t,nz,s,o]of l)if(i>=0)gl.vertexAttribPointer(i,n,t,nz,s,o)}
 const use=(k,u)=>{const q=Q[k];gl.useProgram(q.p);u={uR:R,uV:V,uO:O,uTip:[0,0,0],...u};for(const n in u){const l=q.U[n];if(!l)continue;const v=u[n];switch(l[1]){case gl.FLOAT:gl.uniform1f(l[0],v);break;case gl.FLOAT_VEC2:gl.uniform2fv(l[0],v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l[0],v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l[0],v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(l[0],false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l[0],false,v);break;default:gl.uniform1i(l[0],v)}}return q}
 const body=(k,m,u)=>{const g=G[m];if(!g)return;const q=use(k,{uM:I4,uK:g.k,uCut:0,uSweep:999,uGloss:.25,uAl:1,...u});gl.bindBuffer(gl.ARRAY_BUFFER,g.v);attr([[q.A.p,3,gl.SHORT,false,12,0],[q.A.n,4,gl.BYTE,true,12,8]]);return g}
 const solid=(k,m,u)=>{const g=body(k,m,u);if(!g)return;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.i);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)}
 const vol=()=>({uT:0,uLo:info.origin,uDim:info.dims,uTile:[info.cols,info.rows]})
 const get=(f,again=true)=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return f.endsWith('json')?r.json():f.endsWith('webp')?r.blob():r.arrayBuffer()}).catch(e=>again?new Promise(r=>setTimeout(r,700)).then(()=>get(f,false)):Promise.reject(e))
 return{gl,G,
  async brain(){const b=await get('/scan/brain.bin');G.brain=mesh(b,200,true)},
  async scan(){const[i,b]=await Promise.all([get('/scan/mri.json'),get('/scan/mri.webp')]);let im;try{im=await createImageBitmap(b)}catch{im=await new Promise((ok,no)=>{const e=new Image;e.onload=()=>ok(e);e.onerror=no;e.src=URL.createObjectURL(b)})}
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,im);for(const[a,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,v);im.close?.();tex=t;info=i},
  async fibers(share=1){const ab=await get('/scan/fibers.bin'),[N,M]=new Uint32Array(ab,0,2),s=new Int16Array(ab,8),n=Math.floor(N*share),d=new Int16Array(n*M*2*10),I=new Uint16Array(n*(M-1)*6);let j=0,q=0;for(let f=0;f<n;f++){const sd=(f*7919%997)/997;for(let i=0;i<M;i++){const o=(f*M+i)*3,a=(f*M+Math.max(0,i-1))*3,b=(f*M+Math.min(M-1,i+1))*3;for(const e of[-1,1]){for(let c=0;c<3;c++)d[j++]=s[o+c];for(let c=0;c<3;c++)d[j++]=s[b+c]-s[a+c];d[j++]=e*32767;d[j++]=i/(M-1)*32767;d[j++]=sd*32767;j++}if(i<M-1){const k=(f*M+i)*2;I[q++]=k;I[q++]=k+1;I[q++]=k+2;I[q++]=k+1;I[q++]=k+3;I[q++]=k+2}}}G.fib={v:buf(gl.ARRAY_BUFFER,d),i:buf(gl.ELEMENT_ARRAY_BUFFER,I),n:q};const sb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I.byteLength,gl.DYNAMIC_DRAW);G.sel={v:G.fib.v,i:sb,n:0,s,I,out:new Uint16Array(I.length),N:n,M}},
  /* keep only the fibres that pass through a ball, the way a region of interest works in fibre tracking */
  pick(c,rad){const g=G.sel;if(!g)return 0;const{s,M,I,out}=g,b=c.map(v=>v*200),r2=(rad*200)**2,L=(M-1)*6;let q=0,k=0;for(let f=0;f<g.N;f++)for(let i=0;i<M;i++){const o=(f*M+i)*3,x=s[o]-b[0],y=s[o+1]-b[1],z=s[o+2]-b[2];if(x*x+y*y+z*z<r2){out.set(I.subarray(f*L,f*L+L),q);q+=L;k++;break}}g.n=q;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.i);if(q)gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,out.subarray(0,q));return k},
  async spine(){const[a,b,c]=await Promise.all(['/scan/vertebra.bin','/scan/disc.bin','/scan/screw.bin'].map(f=>get(f)));G.vert=mesh(a,400);G.disc=mesh(b,400);G.screw=mesh(c,400)},
  size(w,h,d){W=w;H=h;const a=Math.round(w*d),b=Math.round(h*d);if(canvas.width!==a)canvas.width=a;if(canvas.height!==b)canvas.height=b},
  has:k=>k==='scan'?!!tex:!!G[k],
  /* azimuth from the front towards the right ear, elevation, px per mm, where the centre lands */
  view(az,el,s,cx,cy,c){const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el),z=[sa*ce,ca*ce,se],x=[-ca,sa,0],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];R=[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];V=[2*s/W,2*s/H,cx/W*2-1,1-cy/H*2];O=c},
  clear(c){gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(c[0],c[1],c[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)},
  mesh:(m,u)=>solid('mesh',m,u),
  glass(m,u){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);solid('glass',m,{uSweep:-999,...u});gl.depthMask(true);gl.disable(gl.BLEND)},
  dots(u){const g=body('dots','brain',u);if(!g)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,g.count);gl.depthMask(true);gl.disable(gl.BLEND)},
  faces(tip){if(!tex)return;const q=use('face',{...vol(),uTip:tip,uAl:1});gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr([[q.A.c,2,gl.FLOAT,false,8,0]]);const L=[150,190,160],E=[[1,0,0],[0,1,0],[0,0,1]];for(let i=0;i<3;i++){const a=E[(i+1)%3].map(v=>v*L[(i+1)%3]),b=E[(i+2)%3].map(v=>v*L[(i+2)%3]);gl.uniform3fv(q.U.uA[0],tip);gl.uniform3fv(q.U.uB[0],a);gl.uniform3fv(q.U.uE[0],b);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}},
  /* one flat view; box in CSS px from the top left */
  flat(kind,b,tip,al){if(!tex||b[2]<4)return;const d=canvas.width/W,A={axial:[[-1,0,0],[0,1,0]],coronal:[[-1,0,0],[0,0,1]],sagittal:[[0,1,0],[0,0,1]]}[kind];gl.viewport(Math.round(b[0]*d),Math.round((H-b[1]-b[3])*d),Math.round(b[2]*d),Math.round(b[3]*d));gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const q=use('flat',{...vol(),uTip:tip,uAx:A[0],uAy:A[1],uMid:[0,-17,4],uSpan:198,uPx:[b[2],b[3]],uAl:al});gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr([[q.A.c,2,gl.FLOAT,false,8,0]]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)},
  strands(u,some){const g=some?G.sel:G.fib;if(!g||!g.n)return;const faint=(u.uAl??1)<1;if(faint){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}const q=use('fib',{uK:1/200,uRes:[W,H],uAl:1,...u});gl.bindBuffer(gl.ARRAY_BUFFER,g.v);attr([[q.A.p,3,gl.SHORT,false,20,0],[q.A.d,3,gl.SHORT,false,20,6],[q.A.k,3,gl.SHORT,true,20,12]]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.i);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0);if(faint){gl.depthMask(true);gl.disable(gl.BLEND)}}
 }}
