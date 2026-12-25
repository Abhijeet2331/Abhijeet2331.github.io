const rows=[...document.querySelectorAll('.collection details')]
const controls=[...document.querySelectorAll('.categories button')]
const toolbar=document.querySelector('.toolbar')
const count=document.querySelector('#count')
toolbar.hidden=false
let filter='all'
function choose(next){
 filter=next
 let n=0
 rows.forEach(el=>{
   el.hidden=filter!=='all'&&el.dataset.section!==filter
   if(!el.hidden)n++
 })
 controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===filter)))
 count.textContent=n+(n===1?' project':' projects')
}
function ensure(row){
 const el=row.querySelector('[data-experiment]')
 if(!el||el.dataset.ready||el.dataset.pending)return
 el.dataset.pending='1'
 el.innerHTML='<p role="status">Loading experiment…</p>'
 import('/bench.js?v=14').then(m=>m.mount(el,el.dataset.experiment)).catch(()=>{
   el.innerHTML='<p role="status">The experiment is offline. You can still read the project notes.</p>'
 }).finally(()=>delete el.dataset.pending)
}
function setLink(row){
 const url='/work/'+(row?'#'+row.id:'')
 if(location.pathname+location.hash!==url)history.replaceState(null,'',url)
}
controls.forEach(b=>b.addEventListener('click',()=>{
 choose(b.dataset.cat)
 const current=rows.find(r=>r.id===location.hash.slice(1))
 if(current?.hidden)setLink(null)
}))
function follow(){
 const row=rows.find(r=>r.id===location.hash.slice(1))
 if(!row)return
 if(row.hidden)choose('all')
 row.open=true
 ensure(row)
 requestAnimationFrame(()=>row.scrollIntoView({block:'start',behavior:'instant'}))
}
rows.forEach(row=>{
 row.addEventListener('toggle',()=>{
  if(row.open){
   ensure(row)
   if(!row.hidden)setLink(row)
  }else if(location.hash==='#'+row.id)setLink(null)
 })
 const study=row.querySelector('[data-experiment]')
 if(study){
   const jump=document.createElement('button')
   jump.className='experiment-jump'
   jump.type='button'
   jump.textContent='Try the experiment'
   study.tabIndex=-1
   jump.onclick=()=>{
     ensure(row)
     study.focus({preventScroll:true})
     study.scrollIntoView({block:'start',behavior:'instant'})
   }
   row.querySelector('.notes').prepend(jump)
 }
 const link=row.querySelector('.permalink')
 link.textContent='Copy project link'
 link.setAttribute('role','button')
 link.setAttribute('aria-live','polite')
 link.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();link.click()}})
 let timer
 link.onclick=async e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey)return
   e.preventDefault()
   setLink(row)
   try{
    await navigator.clipboard.writeText(link.href)
    link.textContent='Project link copied ✓'
    clearTimeout(timer)
    timer=setTimeout(()=>{link.textContent='Copy project link'},2400)
   }catch{
    const manual=document.createElement('input')
    manual.value=link.href;manual.readOnly=true;manual.setAttribute('aria-label','Project link to copy')
    manual.style.cssText='width:100%;font-size:16px;margin:1rem 0;padding:.6em'
    link.replaceWith(manual);manual.select()
   }
 }
})
window.addEventListener('hashchange',follow)
document.querySelectorAll('.action span').forEach(el=>el.setAttribute('aria-hidden','true'))
follow()
