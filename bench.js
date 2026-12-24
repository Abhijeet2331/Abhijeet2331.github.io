import {landmarks,alignPoints,signalSample,trailingRms,sensorShares,stationsBy,capacity} from './lab-math.js'

const fmt = n=>n.toLocaleString('en-US')
const grid = (width,height,space=20)=>{
 let p=''
 for(let x=0;x<=width;x+=space)p+='M'+x+' 0v'+height
 for(let y=0;y<=height;y+=space)p+='M0 '+y+'h'+width
 return '<path d="'+p+'" stroke="currentColor" opacity=".09" fill="none"/>'
}
const stages = {
 registration:{
  tag:'Geometry',name:'Can you match all three points?',
  ask:'The blue points stay fixed. Move the orange frame, then turn it until both sets of marks agree.',
  surface:`<svg class="plate" viewBox="0 0 400 278" role="img" aria-label="Two triangular frames with a line joining each corresponding pair">
    ${grid(400,278)}<g transform="translate(200 138)">
    <path d="M-180 0H180 M0 -122V122" stroke="#c6d5e1" opacity=".34" stroke-dasharray="2 6"/>
    <g stroke="#68daef" stroke-width="2" fill="#68daef14"><polygon points="${landmarks.join(' ')}"/>
    ${landmarks.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#13232e"/><circle cx="${x}" cy="${y}" r="2.5" fill="#68daef"/>`).join('')}</g>
    ${landmarks.map(([x,y])=>`<line class="gap" x1="${x}" y1="${y}" stroke="#fff6e4" stroke-width="1.5" stroke-dasharray="2 3"/>`).join('')}
    <g class="moving" stroke="#ffad73" stroke-width="2.2" fill="#ffad7314">
      <polygon stroke-dasharray="7 5" points="${landmarks.join(' ')}"/>
      ${landmarks.map(([x,y])=>`<rect x="${x-6}" y="${y-6}" width="12" height="12" fill="#271b19"/>`).join('')}</g></g>
    <g class="plot-label"><text x="14" y="20" fill="#68daef">○ Fixed</text><text x="386" y="20" text-anchor="end" fill="#ffad73">□ Moving</text></g></svg>`,
  controls:[['Horizontal',-64,64,44,' units'],['Vertical',-34,34,-22,' units'],['Rotation',-30,30,19,'°']],
  presets:[['Center',0,0,null],['Remove rotation',null,null,0]],
  explain:'The root mean square (RMS) gap combines three distances into one number. These are drawing units in a flat model. No scan or patient data is involved.',
  render(root,x,y,a){
    let {positions,rms}=alignPoints(x,y,a)
    root.querySelector('.moving').setAttribute('transform','translate('+x+' '+y+') rotate('+a+')')
    root.querySelectorAll('.gap').forEach((line,i)=>{
      line.setAttribute('x2',positions[i][0]);line.setAttribute('y2',positions[i][1])
    })
    return [rms.toFixed(1)+' units',rms===0?'All three pairs coincide.':x===0&&y===0?'Centers match. Rotation still separates the points.':a===0?'Angles match. The remaining gap is the same for each pair.':'RMS gap across all three pairs. Try centering first.']
  }
 },
 emg:{
  tag:'Signal processing',name:'Where did the short burst go?',
  ask:'The input has three bursts. Increase the averaging window and watch the short middle burst get harder to distinguish.',
  surface:`<svg class="plate" viewBox="0 0 400 252" role="img" aria-label="Synthetic signal and a rolling root mean square trace for the same second">
  ${grid(400,252)}
  <g class="plot-label"><text x="12" y="21" fill="#81def1">Input</text><text x="388" y="21" fill="#c3c9cd" text-anchor="end">1,000 samples</text><text x="12" y="137" fill="#ffb17d">Rolling RMS</text><text x="12" y="240">0</text><text x="200" y="240" text-anchor="middle">0.5 s</text><text x="388" y="240" text-anchor="end">1 s</text></g>
  <rect x="211.28" y="27" width="26.32" height="191" fill="#fff" opacity=".09"/>
  <path d="M12 68H388M12 218H388" stroke="#ffffff5e"/><path class="raw-signal" fill="none" stroke="#6fd2ed" stroke-width="1.1"/>
  <path class="rms-signal" fill="none" stroke="#ffb17d" stroke-width="2.2"/></svg>`,
  controls:[['Window',10,250,40,' ms',10],['Signal level',10,100,65,'%'],['Added noise',0,35,12,'%']],
  presets:[['Short window',20,null,null],['Long window',200,null,null]],
  explain:'The lower line is the square root of the average squared amplitude in the trailing window. The shaded burst lasts 70 ms. This signal is generated for the demo and uses relative units.',
  render(root,windowMs,level,noise){
    const samples=signalSample(level,noise), rms=trailingRms(samples,windowMs)
    const line=(series,y,scale)=>Array.from(series,(v,i)=>(i?'L':'M')+(12+376*i/999).toFixed(1)+' '+(y-v*scale).toFixed(2)).join('')
    root.querySelector('.raw-signal').setAttribute('d',line(samples,68,25))
    root.querySelector('.rms-signal').setAttribute('d',line(rms,218,105))
    const peak=Math.max(...rms.slice(530,600))
    return [peak.toFixed(3)+' RMS',windowMs>70?'Peak inside the short burst. This window includes quieter samples before it.':'Peak inside the short burst. Compare it with a 200 ms window.']
  }
 },
 brace:{
  tag:'Sensor design',name:'One total, three readings',
  ask:'Shift a fixed load between three sensors. Can you put half on the heel and split the rest evenly?',
  surface:`<svg class="plate" viewBox="0 0 400 286" role="img" aria-label="Simplified insole with two forefoot sensors and one heel sensor">
  ${grid(400,286)}
  <defs><radialGradient id="padglow"><stop stop-color="#ffba78" stop-opacity=".86"/><stop offset=".49" stop-color="#ff8d50" stop-opacity=".43"/><stop offset="1" stop-color="#ff7e45" stop-opacity="0"/></radialGradient></defs>
  <path fill="#a4d5ed10" stroke="#aec7d8" stroke-width="1.5" d="M209 13C151 10 123 47 134 101C140 134 151 157 150 194S156 275 202 274C245 274 255 247 247 211S224 175 246 131S295 23 209 13Z"/>
  <path stroke="#a4d5ed66" stroke-dasharray="3 5" fill="none" d="M204 25V267M154 152H231"/>
  ${[[168,82,'Inner',12,100],[231,72,'Outer',388,307],[200,220,'Heel',388,310]].map(([x,y,l,t,tx],i)=>`<g transform="translate(${x} ${y})">
  <circle class="sensor" r="32" fill="url(#padglow)"/><circle r="9" stroke="#ffdfb7" stroke-width="2" fill="none"/><circle r="3" fill="#ffe8c8"/>
  <path d="M${i===0?-12:12} 0H${tx-x}" stroke="#ffd3ae" fill="none"/></g>
  <g text-anchor="${i===0?'start':'end'}"><text class="plot-label" x="${t}" y="${y-7}">${l}</text><text class="sensor-value" x="${t}" y="${y+18}"></text></g>`).join('')}</svg>`,
  controls:[['Forefoot share',0,100,70,'%'],['Inner share of forefoot',0,100,60,'%']],
  presets:[['Even forefoot split',null,50],['Half on heel',50,null]],
  explain:'This simplified insole divides 100 arbitrary units of load among three points. It illustrates a sensing question from the prototype. It does not reproduce a fitting or measure pressure on a person.',
  render(root,front,inner){
    const v=sensorShares(front,inner)
    root.querySelectorAll('.sensor').forEach((el,i)=>{el.setAttribute('r',Math.sqrt(v[i])*7.5);el.setAttribute('opacity',v[i]?1:0)})
    root.querySelectorAll('.sensor-value').forEach((el,i)=>el.textContent=v[i]+'%')
    return [v.join(' / '),v[0]===25&&v[1]===25?'The heel carries half. Each front sensor carries a quarter.':'Inner, outer and heel readings. Their sum stays at 100.']
  }
 },
 scrap:{
  tag:'Factory analytics',name:'Which station needs attention?',
  ask:'The station that scraps the most parts can still have the lowest loss rate. Switch the measure to see how the ranking changes.',
  surface:`<div class="sort-key" role="group" aria-label="Sort stations"><button type="button" aria-pressed="true">Scrap count</button><button type="button" aria-pressed="false">Scrap rate</button></div><div class="station-chart">${[0,1,2].map(i=>`<div class="station-row"><div><strong></strong><span></span></div><div class="bar"><i></i></div><div class="station-desc"></div></div>`).join('')}</div>`,
  controls:[['Parts made at Forming',200,1200,900,'',20]],
  presets:[['Equal rates',360],['Higher volume',1120]],
  explain:'These fictional batches illustrate how I think about reporting. Rate is scrap count divided by units produced. A ranking can guide investigation, but it cannot identify a cause.',
  render(root,qty){
    const metric=root.dataset.metric||'lost',byRate=metric==='rate'
    const list=stationsBy(metric,qty),top=list[0],tie=top[metric]===list[1][metric]
    root.querySelectorAll('.sort-key button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(byRate))))
    root.querySelectorAll('.station-row').forEach((row,i)=>{
      const r=list[i]
      row.querySelector('strong').textContent=r.name
      row.querySelector('span').textContent=byRate?r.rate.toFixed(2)+'%':r.lost+' parts'
      row.querySelector('i').style.width=(100*r[metric]/top[metric])+'%'
      row.querySelector('.station-desc').textContent=r.lost+' of '+fmt(r.made)+' parts · '+r.rate.toFixed(2)+'%'
    })
    return [tie?'A tie':top.name,tie?'Forming and Finishing both lose 5% of output.':byRate?'Highest share lost. Look at the denominator before drawing a conclusion.':'Most parts lost. Would you pick the same station by rate?']
  }
 },
 capacity:{
  tag:'Manufacturing',name:'How much capacity can you use?',
  ask:'My team freed capacity for 5,500 parts a year. Change the orders and the next operation’s capacity to see how many additional parts could ship.',
  surface:`<div class="station-chart">${['Recovered capacity','Additional orders','Next operation','Possible shipments'].map(title=>`<div class="station-row"><div><strong>${title}</strong><span></span></div><div class="bar"><i></i></div></div>`).join('')}</div>`,
  controls:[['Additional orders',0,7500,4500,'',100],['Next operation',0,7500,3200,'',100]],
  presets:[['Low demand',1500,6400],['Room to grow',6700,7000]],
  explain:'Annual parts in a simplified scenario. Supply and staffing are held constant. Recovered capacity does not establish actual shipments, revenue or further savings.',
  render(root,demand,downstream){
    const {parts,spare,bounds}=capacity(demand,downstream)
    root.querySelectorAll('.station-row').forEach((row,i)=>{
      const n=[5500,demand,downstream,parts][i]
      row.querySelector('span').textContent=fmt(n)
      row.querySelector('i').style.width=100*n/7500+'%'
    })
    return [fmt(parts)+' parts',spare?bounds.join(' and ')+' limit'+(bounds.length===1?'s':'')+' output. '+fmt(spare)+' units of recovered capacity remain.':'The full 5,500 parts fit within both limits.']
  }
 }
}

export function mount(root,id){
 const item=stages[id]
 if(!root?.isConnected||!item||root.dataset.ready)return
 root.dataset.ready='true'
 root.classList.add('bench')
 root.innerHTML=`<div class="bench-head"><span>${item.tag}</span><button type="button" class="reset-view">Reset</button></div>
  <h3>${item.name}</h3><p>${item.ask}</p>
  <div class="instrument">${item.surface}</div>
  <div class="bench-readout" role="status" aria-atomic="true"><strong></strong><span></span></div>
  <div class="bench-controls">${item.controls.map(([name,min,max,value,unit,step=1])=>`<label><span>${name}</span><span class="dial-value"></span><input type="range" aria-label="${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}</div>
  <div class="presets">${item.presets.map(([label])=>`<button type="button">${label}</button>`).join('')}</div>
  <p class="bench-note"><b>Simulation</b> · ${item.explain}</p>`
 const sliders=[...root.querySelectorAll('input')], values=root.querySelectorAll('.dial-value')
 function update(){
  const v=sliders.map((slider,i)=>{
    const value=fmt(slider.valueAsNumber)+item.controls[i][4]
    values[i].textContent=value
    slider.setAttribute('aria-valuetext',value)
    return slider.valueAsNumber
  })
  const [title,note]=item.render(root,...v)
  root.querySelector('.bench-readout strong').textContent=title
  root.querySelector('.bench-readout span').textContent=note
 }
 function set(preset){
   sliders.forEach((s,i)=>{if(preset[i]!=null)s.value=preset[i]})
   update()
 }
 sliders.forEach(slider=>slider.oninput=update)
 root.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>set(item.presets[i].slice(1)))
 root.querySelectorAll('.sort-key button').forEach((b,i)=>b.onclick=()=>{root.dataset.metric=i?'rate':'lost';update()})
 root.querySelector('.reset-view').onclick=()=>{delete root.dataset.metric;set(item.controls.map(r=>r[3]))}
 update()
}

