'use strict'
const doors=[
  [1,19.5,35],[2,50,33],[3,81.6,35],[4,17.5,91],[0,50,92],[5,82,91]
]
function campusPage(){
  const light=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <path class="moon" d="M20.8 14A9.5 9.5 0 0 1 10 3a9 9 0 1 0 10.8 11Z"/>
    <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></g>
  </svg>`
  return `<section id="campusView">
  <div class="row wrap campusHeader"><h1>Virtual Campus</h1>
    <div class="row">
      <button type="button" class="square" id="campusMotion" aria-label="Pause campus animation" title="Pause campus animation">${icon('pause',18)}</button>
      <button type="button" class="soft" id="campusLight">${light}<span>Night view</span></button>
      ${btn('go:rooms',icon('door',17)+'Room list','primary')}
    </div>
  </div>
  <p class="sub">Choose a building to walk in. Tap the courtyard to move, or use WASD or the arrow keys.</p>
  <div id="quad" tabindex="0" aria-label="Campus courtyard. Walk with arrow keys, then press Enter at a door.">
    <div id="quadArt" aria-hidden="true"></div>
    <svg class="walkRoute" viewBox="0 0 1200 750" preserveAspectRatio="none" aria-hidden="true"><path id="walkPath"/></svg>
    ${doors.map(([i,x,y])=>`<button type="button" class="door" data-hall="${i}" aria-label="${halls[i][0]}" style="left:${x}%;top:${y}%;--color:${halls[i][4]}">
      <span>${icon(halls[i][3],15)}${i===4?'<span class="longHall">Government Exams</span><span class="shortHall">Govt Exams</span>':halls[i][0]}</span>
    </button>`).join('')}
    <div id="walker"><div class="walkerBody">${student(3,'walk')}</div><b>You</b></div>
    <div id="campusActors" aria-hidden="true"></div>
  </div>
  <div class="row walkBar"><div id="walkStatus" role="status">Choose your destination</div>
  <div class="directions">${['←','↑','↓','→'].map((label,i)=>btn('move:'+i,label,'soft',['Walk left','Walk up','Walk down','Walk right'][i])).join('')}</div></div>
  <div class="destinations">${doors.map(([i])=>`<button data-hall="${i}"><span style="color:${halls[i][4]}">${icon(halls[i][3],18)}</span>${halls[i][0]}</button>`).join('')}</div></section>`
}

// The scene module is requested only on this route. Keep the doors usable
// even if the user briefly loses connectivity while walking around campus.
async function drawQuad(stage){
  try{
    const {courtyard}=await import('./courtyard.mjs')
    if(!stage.isConnected)return
    stage.querySelector('#quadArt').innerHTML=courtyard(doors)
    stage.classList.add('ready')
  }catch{
    if(stage.isConnected)stage.classList.add('mapOnly')
  }
}
function walk(){
  const stage=$('quad'),actor=$('walker'),status=$('walkStatus')
  const light=$('campusLight'),motion=$('campusMotion'),trail=$('walkPath')
  let paused=false,clock
  const reduced=()=>paused||!profile.motion||matchMedia('(prefers-reduced-motion: reduce)').matches
  function updateClock(){
    if(document.hidden||paused)return
    const now=new Date()
    $('quadHour')?.setAttribute('transform',`rotate(${now.getHours()*30+now.getMinutes()/2})`)
    $('quadMinute')?.setAttribute('transform',`rotate(${now.getMinutes()*6})`)
  }
  if(stage.isConnected){
    drawQuad(stage)
    clock=setInterval(updateClock,30000)
  }
  light.onclick=()=>{
    const night=stage.classList.toggle('night')
    light.classList.toggle('night',night)
    light.querySelector('span').textContent=night?'Day view':'Night view'
  }
  motion.onclick=()=>{
    paused=!paused
    if(paused)stopWalking()
    else updateClock()
    stage.classList.toggle('paused',paused)
    motion.innerHTML=icon(paused?'play':'pause',18)
    motion.title=paused?'Resume campus animation':'Pause campus animation'
    motion.setAttribute('aria-label',motion.title)
  }
  let x=50,y=57,frame,last,path=[],destination=null,enterTimer,near
  const held=new Set(),taps=new Set()
  const distances=(a,b)=>Math.hypot((a-x)*1.6,b-y)
  const keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','a','w','s','d']
  function place(walking){
    actor.style.left=x+'%';actor.style.top=y+'%'
    actor.style.setProperty('--depth',.78+y/245)
    actor.classList.toggle('walking',walking)
    near=doors.find(([,a,b])=>distances(a,b)<8)
    const msg=destination!==null?'Walking to '+halls[destination][0]+'…':near?'Enter '+halls[near[0]][0]:'Choose your destination'
    if(status.textContent!==msg)status.textContent=msg
  }
  function cancel(){
    clearTimeout(enterTimer);destination=null;path=[]
    actor.classList.remove('arrived')
    trail.removeAttribute('d')
    stage.querySelector('.target')?.classList.remove('target')
  }
  function stopWalking(){
    cancelAnimationFrame(frame);frame=0
    cancel();held.clear();taps.clear();place(false)
  }
  function arrive(i){
    actor.classList.add('arrived')
    status.textContent='Entering '+halls[i][0]+'…'
    enterTimer=setTimeout(()=>go(`room-${i}-${halls[i][5][0]}`),reduced()?0:320)
  }
  function navigate(i){
    cancel();held.clear();taps.clear()
    const [,a,b]=doors.find(d=>d[0]===i)
    destination=i
    stage.querySelector('[data-hall="'+i+'"]').classList.add('target')
    // Use the two paths between the lower buildings and stay clear of the fountains.
    const lane=a<50?33:a>50?67:x<50?33:67
    const exitLane=x<50?33:67
    if(y>=91&&b>65)path.push([x,95],[a,95])
    else if(distances(a,b)>=8){
      if(y>67){
        if(Math.abs(x-exitLane)>2)path.push([x,95],[exitLane,95])
        path.push([exitLane,63])
      }else if(x<27||x>73){
        const cross=y<53?40:66
        path.push([x,cross],[exitLane,cross])
      }
      if(b>65)path.push([lane,63],[lane,95],[a,95])
      else{
        if(a!==50)path.push([lane,40])
        path.push([a,40])
      }
    }
    path.push([a,b])
    if(reduced()){
      cancelAnimationFrame(frame);frame=0
      x=a;y=b;path=[];place(false);arrive(i)
    }else{
      trail.setAttribute('d','M'+[[x,y],...path].map(([u,v])=>[u*12,v*7.5].join(' ')).join('L'))
      start()
    }
  }
  function tick(now){
    frame=0
    const dt=Math.min(45,now-last)/1000;last=now
    let dx=0,dy=0
    if(held.size||taps.size){
      const pressed=k=>Number(held.has(k)||taps.has(k))
      dx=pressed(3)-pressed(0);dy=pressed(2)-pressed(1)
      const speed=(taps.size?3:dt*54)/Math.max(1,Math.hypot(dx,dy))
      taps.clear()
      dx*=speed/1.6;dy*=speed
    }else if(path.length){
      const [a,b]=path[0],distance=distances(a,b),amount=Math.min(1,dt*100/(distance||1))
      dx=(a-x)*amount;dy=(b-y)*amount
      if(amount===1||distance<.02)path.shift()
    }
    if(dx)actor.classList.toggle('left',dx<0)
    ;[x,y]=campusPoint(x+dx,y+dy)
    const moving=!!(path.length||held.size)
    place(moving)
    if(moving)frame=requestAnimationFrame(tick)
    else if(destination!==null)arrive(destination)
  }
  function start(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
  function moveTo(a,b){
    cancel();held.clear();taps.clear()
    const [u,v]=campusPoint(a,b)
    if(reduced()){
      cancelAnimationFrame(frame);frame=0
      x=u;y=v;place(false)
    }else{
      path=[[u,v]];start()
    }
  }
  function key(e){
    if(modal.open||e.target.matches('input,select,textarea'))return
    const index=keys.indexOf(e.key.length===1?e.key.toLowerCase():e.key)
    if(index!==-1){
      e.preventDefault()
      if(e.type==='keydown'){cancel();if(!e.repeat)taps.add(index%4);held.add(index%4);start()}
      else held.delete(index%4)
    }else if(e.type==='keydown'&&e.key==='Enter'&&!e.repeat&&near&&!e.target.closest('button,a'))navigate(near[0])
    else if(e.type==='keydown'&&e.key==='Escape')stopWalking()
  }
  function click(e){
    const door=e.target.closest('[data-hall]'),move=e.target.closest('[data-action^="move:"]')
    if(door)return navigate(+door.dataset.hall)
    if(move){
      const i=+move.dataset.action.split(':')[1]
      moveTo(x+[-6,0,0,6][i],y+[0,-9,9,0][i])
    }else if(stage.contains(e.target)){
      const r=stage.getBoundingClientRect(),a=100*(e.clientX-r.left)/r.width,b=100*(e.clientY-r.top)/r.height
      moveTo(a,b)
    }else if(status.contains(e.target)&&near)navigate(near[0])
  }
  const blur=()=>held.clear()
  place(false)
  app.addEventListener('click',click)
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',blur)
  return ()=>{
    cancelAnimationFrame(frame);clearTimeout(enterTimer)
    if(clock)clearInterval(clock)
    app.removeEventListener('click',click)
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',blur)
  }
}
// The destination and each frame must use the same bounds, including edge taps.
function campusPoint(x,y){
  return [Math.min(94,Math.max(6,x)),Math.min(96,Math.max(33,y))]
}
