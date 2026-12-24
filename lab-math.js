// Small deterministic teaching models. All sample measurements are invented.
export const landmarks = [[-90,-56],[98,-34],[-8,90]]
export function alignPoints(dx,dy,angle){
  const a = angle * Math.PI/180, c = Math.cos(a), s = Math.sin(a)
  const positions = landmarks.map(([x,y]) => [x*c-y*s+dx,x*s+y*c+dy])
  const squared = positions.map(([x,y],i) => (x-landmarks[i][0])**2+(y-landmarks[i][1])**2)
  return {positions, gaps:squared.map(Math.sqrt), rms:Math.sqrt(squared.reduce((a,b)=>a+b,0)/squared.length)}
}

// One synthetic second sampled at 1 kHz. Keep the same input while varying the window.
export function signalSample(strength=65, noise=12){
  let seed=34739
  const rand=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-.5 }
  return Float64Array.from({length:1000},(_,i)=>{
    const effort=i>=180 && i<380 ? .8 : i>=530 && i<600 ? .68 : i>=670 && i<850 ? 1 : 0
    const carrier=.64*Math.sin(i*.81)+.32*Math.sin(i*1.43)+.41*rand()
    return carrier*effort*strength/100+(rand()+rand())*noise/100
  })
}
export function trailingRms(samples, windowSize){
  if(!Number.isInteger(windowSize)||windowSize<1)throw new RangeError('Expected a positive window length')
  let sum=0
  return Float64Array.from(samples,(x,i)=>{
    sum+=x*x
    if(i>=windowSize)sum-=samples[i-windowSize]**2
    return Math.sqrt(Math.max(0,sum)/Math.min(i+1,windowSize))
  })
}
export function sensorShares(front,inside){
  // Two subdivisions of a fixed 100-unit load, rounded once at the split.
  const medial=Math.round(front*inside/100)
  return [medial,front-medial,100-front]
}
export function stationsBy(metric,throughput){
  const rows=[['Forming',18,throughput],['Finishing',12,240],['Packing',8,400]]
  return rows.map(([name,lost,made])=>({name,lost,made,rate:lost*100/made}))
    .sort((x,y)=>y[metric]-x[metric]||y.lost-x.lost)
}
export function capacity(demand,downstream){
  const freed=5500,parts=Math.min(freed,demand,downstream)
  return {parts,spare:freed-parts,bounds:['Recovered capacity','Demand','Downstream capacity'].filter((_,i)=>[freed,demand,downstream][i]===parts)}
}
