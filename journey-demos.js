// Pure helpers for the two app demos: understanding a spoken set, and reading a barcode from a photo.
const ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90}
const val=w=>ones.indexOf(w)>=0?ones.indexOf(w):tens[w]??null
export function digits(text){ // "one fifty for five" -> "150 for 5"
 const out=[];let g=[]
 const flush=()=>{if(!g.length)return;let n=0,cur=0;g.forEach((w,i)=>{const v=val(w);if(w==='hundred')cur=(cur||1)*100;else if(cur&&cur<10&&v>=10&&g[i-1]!=='hundred')cur=cur*100+v;else cur+=v});n+=cur;out.push(String(n));g=[]}
 for(const w of text.toLowerCase().replace(/(\w)-(\w)/g,'$1 $2').replace(/[,!?]|\.(?!\d)/g,' ').split(/\s+/).filter(Boolean)){
  if(val(w)!==null||(w==='hundred'))g.push(w);else if(w==='and'&&g.includes('hundred'))continue;else{flush();out.push(w)}}
 flush();return out.join(' ')
}
export function command(raw,sets){
 const t=digits(raw).replace(/\b(pounds?|lbs?|reps?)\b/g,'').replace(/\s+/g,' ').trim(),last=sets[sets.length-1]
 if(/^(undo|delete( that)?|remove( that)?|scratch that)$/.test(t))return last?{sets:sets.slice(0,-1),say:'Removed the last set'}:null
 if(/^(again|repeat|same( again)?|same thing|one more|repeat (that|it))$/.test(t))return last?{sets:[...sets,{...last}],say:'Same again'}:null
 let m=t.match(/^(?:make (?:it|that)|change (?:it|that)?\s?to|actually)\s+(\d+(?:\.\d)?)$/)
 if(m)return last?{sets:[...sets.slice(0,-1),{...last,lb:+m[1]}],say:'Changed to '+m[1]+' lb'}:null
 m=t.match(/^(?:log |add |i did |did )?(.*?)\s*(?:\b(?:at|with) )?(\d+(?:\.\d)?)\s*(?:for|x|×|by|times)\s*(\d+)$/)
 if(!m||+m[2]>1500||+m[3]>100||+m[3]<1)return null
 let name=m[1].trim()||last?.name;if(!name)return null
 name={rdl:'RDL','r d l':'RDL',bench:'Bench press',squats:'Squat',deadlifts:'Deadlift'}[name]||name[0].toUpperCase()+name.slice(1)
 return{sets:[...sets,{name:name.slice(0,28),lb:+m[2],reps:+m[3]}],say:'Logged'}
}
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
const inv=s=>s.replace(/./g,c=>c==='1'?'0':'1'),rev=s=>[...s].reverse().join(''),RR=L.map(inv),G=RR.map(rev)
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
const wid=s=>s.match(/0+|1+/g).map(x=>x.length),WL=L.map(wid),WG=G.map(wid),WR=RR.map(wid)
export const checksum=c=>/^\d{13}$/.test(c)&&[...c].reduce((s,d,i)=>s+d*(i%2?3:1),0)%10===0
export function encode(code){return'101'+[...PAR[code[0]]].map((p,i)=>(p==='L'?L:G)[code[i+1]]).join('')+'01010'+[...code.slice(7)].map(d=>RR[d]).join('')+'101'}
const near=(r,i,tables)=>{const s=r[i]+r[i+1]+r[i+2]+r[i+3];let b=[9,0,0];tables.forEach((T,k)=>T.forEach((w,d)=>{let e=0;for(let j=0;j<4;j++)e+=Math.abs(r[i+j]*7/s-w[j]);if(e<b[0])b=[e,d,k]}));return b[0]<1.9?b:null}
function runsToCode(r,dark){ // r: run lengths, dark: first run is dark
 for(let i=dark?0:1;i+59<=r.length;i+=2){const u=(r[i]+r[i+1]+r[i+2])/3;if([0,1,2].some(k=>Math.abs(r[i+k]-u)>u*.6))continue
  let par='',c='',j=i+3,ok=true,e
  for(let k=0;k<6&&ok;k++,j+=4){e=near(r,j,[WL,WG]);if(!e)ok=false;else{c+=e[1];par+=e[2]?'G':'L'}}
  if(!ok)continue;const f=PAR.indexOf(par);if(f<0)continue;j+=5
  for(let k=0;k<6&&ok;k++,j+=4){e=near(r,j,[WR]);if(!e)ok=false;else c+=e[1]}
  c=f+c;if(ok&&checksum(c))return c}
 return null
}
export function readBarcode({data,width:w,height:h}){
 const votes={},line=(n,at)=>{const v=new Float32Array(n);for(let i=0;i<n;i++){const o=at(i)*4;v[i]=data[o]*.3+data[o+1]*.59+data[o+2]*.11}
  const R=Math.max(12,n/28|0),S=new Float32Array(n+1);for(let i=0;i<n;i++)S[i+1]=S[i]+v[i]
  const r=[];let d=null,first,len=0;for(let i=0;i<n;i++){const a=Math.max(0,i-R),b=Math.min(n,i+R+1),k=v[i]<(S[b]-S[a])/(b-a)-4;if(d===null){d=first=k}if(k===d)len++;else{r.push(len);len=1;d=k}}r.push(len)
  for(const c of[runsToCode(r,first),runsToCode([...r].reverse(),r.length%2?first:!first)])if(c){votes[c]=(votes[c]||0)+1;if(votes[c]>1)return c}return null}
 for(const[n,m,f]of[[w,h,y=>i=>y*w+i],[h,w,x=>i=>i*w+x]])for(let k=0;k<80;k++){const q=Math.floor(m*(.5+(k%2?-1:1)*Math.ceil(k/2)/82));if(q<0||q>=m)continue;const c=line(n,f(q));if(c)return c}
 return null
}
