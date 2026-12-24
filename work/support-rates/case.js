(()=>{
 const get=id=>document.getElementById(id)
 const controls=Array.from(document.querySelectorAll('[data-share]'))
 const slider=get('portion')
 function compare(){
  const a=Number(slider.value),b=100-a
  const requests=Math.round((a*7+b*22)/10)
  const rate=requests/10, change=+(rate-17).toFixed(1), points=Math.abs(change)
  get('ta').textContent='Team A · '+a+'%'
  get('tb').textContent='Team B · '+b+'%'
  slider.setAttribute('aria-valuetext',a+' percent')
  document.querySelector('.mix').style.setProperty('--a',a+'%')
  get('number').textContent=get('rate').textContent=rate+'%'
  get('change').textContent=change===0?'Same as before':points+' percentage point'+(points===1?'':'s')+(change>0?' higher':' lower')
  get('total').textContent=requests+' of 1,000 cases'
  get('after').style.width=(rate*4)+'%'
  get('axis').textContent=a===80?'After':'Model'
  get('explanation').textContent=a===20?'At the original mix, both teams’ increases show up in the overall rate.':a===80?'Team A’s larger share hides the increase within each team.':a===50?'Even with equal volumes, the combined rate looks better than before.':a===0||b===0?'All 1,000 cases now use Team '+(a?'A':'B')+'’s rate.':a*10+' cases at 7% and '+b*10+' cases at 22% give a combined rate of '+rate+'%.'
  controls.forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.share)===a)))
 }
 controls.forEach(el=>el.addEventListener('click',()=>{slider.value=el.dataset.share;compare()}))
 slider.addEventListener('input',compare)
 get('buttons').hidden=false
 document.querySelector('.slider').hidden=false
 compare()
})()
