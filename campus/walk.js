'use strict'
const doors=[
  [1,19.5,35],[2,50,33],[3,81.6,35],[4,17.5,91],[0,50,92],[5,82,91]
]
function campusPage(){
  return `<div class="row wrap"><h1>Virtual Campus</h1>${btn('go:rooms',icon('door')+'Room list','soft')}</div>
  <p class="sub">Tap a building to walk in. Use the arrow keys or WASD to move, then Enter at a door.</p>
  <div id="quad" tabindex="0" aria-label="Campus courtyard. Walk with arrow keys, or choose a destination below.">
    ${doors.map(([i,x,y])=>`<button class="door" data-hall="${i}" style="left:${x}%;top:${y}%;--color:${halls[i][4]}">${icon(halls[i][3],16)}${halls[i][0]}</button>`).join('')}
    <div id="walker"><div class="walkerBody">${student(3,'walk')}</div><b>You</b></div>
    <div id="campusActors" aria-hidden="true"></div>
  </div>
  <div class="row walkBar"><div id="walkStatus" role="status">Choose your destination</div>
  <div class="directions">${['←','↑','↓','→'].map((label,i)=>btn('move:'+i,label,'soft',['Walk left','Walk up','Walk down','Walk right'][i])).join('')}</div></div>
  <div class="destinations">${doors.map(([i])=>`<button data-hall="${i}">${icon(halls[i][3])}${halls[i][0]}</button>`).join('')}</div>`
}
function walk(){
  const stage=$('quad'),actor=$('walker'),status=$('walkStatus')
  const reduced=()=>!profile.motion||matchMedia('(prefers-reduced-motion: reduce)').matches
  let x=50,y=57,frame,last,path=[],destination=null,enterTimer,near
  const held=new Set(),taps=new Set()
  const distances=(a,b)=>Math.hypot((a-x)*1.6,b-y)
  const keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','a','w','s','d']
  function place(walking){
    actor.style.left=x+'%';actor.style.top=y+'%'
    actor.style.setProperty('--depth',.78+y/245)
    actor.classList.toggle('walking',walking)
    near=doors.find(([,a,b])=>distances(a,b)<8)
    const msg=near?'Enter '+halls[near[0]][0]:destination!==null?'Walking to '+halls[destination][0]+'…':'Choose your destination'
    if(status.textContent!==msg)status.textContent=msg
  }
  function cancel(){
    clearTimeout(enterTimer);destination=null;path=[]
    actor.classList.remove('arrived')
  }
  function arrive(i){
    actor.classList.add('arrived')
    status.textContent='Entering '+halls[i][0]+'…'
    enterTimer=setTimeout(()=>go(`room-${i}-${halls[i][5][0]}`),reduced()?0:320)
  }
  function navigate(i){
    cancel();held.clear()
    const [,a,b]=doors.find(d=>d[0]===i)
    destination=i
    // Reach the front row along the side paths instead of walking through roofs.
    const lane=a<50?3:a>50?97:x<50?33:67
    const exitLane=x<32?3:x>68?97:x<50?33:67
    if(y>69)path.push([x,95],[exitLane,95],[exitLane,57])
    if(b>65)path.push([lane,57],[lane,95],[a,95])
    path.push([a,b])
    if(reduced()){x=a;y=b;path=[];place(false);arrive(i)}
    else start()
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
    x=Math.min(98,Math.max(2,x+dx));y=Math.min(96,Math.max(33,y+dy))
    const moving=!!(path.length||held.size)
    place(moving)
    if(moving)frame=requestAnimationFrame(tick)
    else if(destination!==null)arrive(destination)
  }
  function start(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
  function key(e){
    if(modal.open||e.target.matches('input,select,textarea'))return
    const index=keys.indexOf(e.key.length===1?e.key.toLowerCase():e.key)
    if(index!==-1){
      e.preventDefault()
      if(e.type==='keydown'){cancel();if(!e.repeat)taps.add(index%4);held.add(index%4);start()}
      else held.delete(index%4)
    }else if(e.type==='keydown'&&e.key==='Enter'&&near&&!e.target.closest('button,a'))navigate(near[0])
  }
  function click(e){
    const door=e.target.closest('[data-hall]'),move=e.target.closest('[data-action^="move:"]')
    if(door)return navigate(+door.dataset.hall)
    if(move){
      const i=+move.dataset.action.split(':')[1]
      cancel()
      path=[[Math.max(2,Math.min(98,x+[-6,0,0,6][i])),Math.max(33,Math.min(96,y+[0,-9,9,0][i]))]]
      start()
    }else if(stage.contains(e.target)){
      const r=stage.getBoundingClientRect(),a=100*(e.clientX-r.left)/r.width,b=100*(e.clientY-r.top)/r.height
      if(b<37||b>69)return navigate(doors[(b>69?3:0)+Math.min(2,Math.floor(a*3))][0])
      cancel();path=[[a,b]];start()
    }else if(status.contains(e.target)&&near)navigate(near[0])
  }
  const blur=()=>held.clear()
  place(false)
  app.addEventListener('click',click)
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',blur)
  return ()=>{
    cancelAnimationFrame(frame);clearTimeout(enterTimer)
    app.removeEventListener('click',click)
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',blur)
  }
}
