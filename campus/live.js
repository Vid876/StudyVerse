'use strict'

// Online identity and seating are supplied by the authenticated session.
function onlineDesk(h,t){
  let state,desk,closed=false,busy=false,epoch=0,pollTimer,bubbleTimer,offset=0,offline=false
  let boardKey='',seating='',lastMessage='',tab=0,layout=''
  const lobby=html=>`<main id="content" tabindex="-1" class="playScene online">
    <div class="nightBar">${logo()}<span class="demo">Online · 2–4 players</span>${btn('go:room-'+h+'-'+t,'Practice','nightBack')}</div>
    <div class="onlineEntry"><div class="scenery" style="${scenery(h)}"></div>
    <section class="panel joinCard">${html}</section></div></main>`
  const control=(label,action,style='primary',id='')=>`<button type="button" class="${style}" data-live="${action}" data-id="${id}">${label}</button>`
  const member=i=>state.members.find(m=>m.id===desk.seats[i])
  const name=i=>esc(member(i)?.name||'Player left')
  const host=()=>state.members[0].id===state.me.id
  const left=()=>desk?.due-Date.now()-offset
  const countdown=()=>Math.max(0,Math.ceil((desk.started-Date.now()-offset)/1000))
  const available=()=>!busy&&!offline&&desk?.phase==='playing'&&!countdown()&&desk.owner===null&&left()>0&&!desk.used.includes(desk.seat)
  app.innerHTML=lobby('<h2 role="status">Connecting to StudyVerse…</h2>')
  function message(text){
    if($('joinError'))$('joinError').textContent=text
    else toast(text)
  }
  function entry(){
    const me=state.me
    const key=JSON.stringify([me.id,me.registered,state.waiting,state.run?.id,state.members.map(m=>m.id)])
    if(layout===key)return
    layout=key
    let form
    if(!me.registered){
      form=`<h1>Play online</h1><p>One account, one buzzer. Sign in with your StudyVerse Classic account or create one.</p>
        <form id="onlineAuth" class="stack">
          <label>Username<input name="name" autocomplete="username" required pattern="[a-zA-Z0-9_]{3,18}" maxlength="18" placeholder="3–18 letters, digits or underscores"></label>
          <label>Password<input type="password" name="password" required minlength="8" maxlength="100" autocomplete="current-password" placeholder="At least 8 characters"></label>
          <div class="row wrap"><button class="primary" value="login">Sign in</button><button class="soft" value="register">Create account</button></div>
        </form>`
    }else{
      const canOpen=!state.run&&host()&&state.members.length<=4&&state.members.every(p=>p.registered)
      form=`<div class="row"><h1>Hi, ${esc(me.name)}</h1>${control('Sign out','logout','link')}</div>`
      if(state.waiting.length)form+=state.waiting.map(code=>`<div class="stack"><h3>Request sent · ${code}</h3><p>Waiting for the host to let you in…</p>${control('Cancel request','cancel','soft',code)}</div>`).join('')
      else if(state.run)form+='<p>Finish your current build in <a href="classic.html">StudyVerse Classic</a> to open a buzzer room.</p>'
      else{
        if(canOpen)form+=`<form class="stack" id="createRoom"><label>Host a buzzer room<select name="topic">
          ${halls.flatMap((hall,j)=>hall[5].map(i=>`<option value="${j}-${i}" ${j===h&&i===t?'selected':''}>${hall[0]} · ${topics[i][0]}</option>`)).join('')}</select></label>
          <button class="primary">${icon('users',18)}Create room</button></form>`
        if(state.members.length===1)form+=`<form id="joinRoom"><label>Have a room code?<input name="room" placeholder="6-character code" pattern="[0-9A-Fa-f]{6}" required maxlength="6" autocomplete="off" autocapitalize="characters"></label>
          <button class="soft">Request to join</button></form>`
        else form+=`<p>You’re already on a Classic team. The host can start with up to four signed-in players.</p>${control('Leave team','leave','soft')}`
      }
    }
    app.innerHTML=lobby(`${form}<div id="joinError" role="alert"></div><small>${state.hosted?'Online accounts':'Local server accounts'} · Use a separate login on each device.</small>`)
  }
  function room(){
    layout='room'
    boardKey=seating=lastMessage=''
    tab=0
    app.innerHTML=`<main id="content" tabindex="-1" class="playScene online">
      <div class="nightBar">${logo()}<strong class="barLabel">${halls[desk.hall][0]}</strong>
      <span class="demo" id="connection" role="status">Online</span>
      ${control('Code '+state.code+' '+icon('copy',16),'copy','nightBack')}
      ${control('Leave room','leave','leave')}</div>
      <div class="roomLayout"><div class="deskArea">
        <div class="scene"><div class="scenery" style="${scenery(desk.hall)}"></div>
          <div class="sceneTitle"><strong>${topics[desk.topic][0]}</strong><small>${esc(state.me.name)} · Your buzzer is ${desk.seat+1}</small></div>
          <div class="wood"><div class="grooves"></div></div><div id="liveSeats"></div>
          <button id="centre" data-live="view"><span>${icon('book',38)}</span><b id="centreLabel">View desk</b></button>
        </div><section id="board" tabindex="-1" aria-label="Shared activity screen"></section>
      </div>
      <aside class="conversation">
        <div id="admit" aria-live="polite"></div>
        <div class="tabs">${control('Chat','chatTab','')}${control('Leaderboard','scoreTab','')}</div>
        <p id="chatHint">Discussion only · Use your own red buzzer.</p>
        <div id="feed" role="log" aria-label="Study room conversation"></div>
        <form id="sendMsg"><input aria-label="Message in English" placeholder="Discuss in English..." maxlength="160" required autocomplete="off"><button aria-label="Send message">${icon('send',18)}</button></form>
      </aside></div></main>`
  }
  function paintSeats(){
    const key=desk.seats.join()
    if(seating!==key){
      seating=key
      $('liveSeats').innerHTML=desk.seats.map((id,i)=>{
        const mine=i===desk.seat
        return `<div id="seat${i}" class="seat seat${i} ${mine?'mine':''} ${id?'':'empty'}" style="--suit:${clothes[i]}">
          <div class="bubble" hidden></div>
          ${id?`<div class="actor">${student(i,'seat')}</div>`:''}
          <span class="nameTag"><b>${id?(mine?'You':name(i)):'Open'}</b><span>${id?art('coin',14):''}<b id="pts${i}"></b></span></span>
          <button disabled class="buzzer" ${mine?'data-live="buzz"':''} aria-label="Red buzzer for ${id?name(i):'open seat'}, key ${i+1}">${i+1}</button></div>`
      }).join('')
    }
    for(let i=0;i<4;i++){
      $('pts'+i).textContent=member(i)?desk.scores[i]:''
      $('seat'+i).classList.toggle('winner',desk.phase==='result'?desk.winner===i:desk.phase==='finished'&&desk.scores[i]>0&&desk.scores[i]===Math.max(...desk.scores))
    }
    const requests=host()&&['lobby','finished'].includes(desk.phase)?state.requests:[]
    const pane=$('admit'),ids=requests.map(p=>p.id).join()
    if(pane.dataset.ids!==ids){
      pane.dataset.ids=ids
      pane.innerHTML=requests.map(p=>`<div class="row wrap"><strong>${esc(p.name)} wants to join</strong><div class="row">
        ${control('Accept','accept','primary',p.id)}${control('Decline','decline','nightBack',p.id)}</div></div>`).join('')
    }
  }
  function say(i,text){
    if(!member(i))return
    clearTimeout(bubbleTimer)
    const seats=app.querySelectorAll('.seat')
    for(const seat of seats){
      seat.classList.remove('speaking','listening')
      seat.querySelector('.bubble').hidden=true
      if(seat.id!=='seat'+i)seat.classList.add('listening')
    }
    const seat=$('seat'+i),bubble=seat.querySelector('.bubble')
    seat.classList.add('speaking')
    bubble.textContent=text;bubble.hidden=false
    bubbleTimer=setTimeout(()=>{
      for(const s of seats)s.classList.remove('speaking','listening')
      bubble.hidden=true
    },3800)
  }
  function chat(){
    const feed=$('feed')
    $('sendMsg').hidden=$('chatHint').hidden=!!tab
    for(const [i,key] of ['chatTab','scoreTab'].entries())app.querySelector('[data-live="'+key+'"]').setAttribute('aria-pressed',String(tab===i))
    const key=JSON.stringify(tab?[desk.scores,desk.seats]:state.chat)
    if(feed.dataset.list===key)return
    feed.dataset.list=key
    if(tab){
      feed.innerHTML='<p>Round points</p>'+desk.seats.map((_,i)=>i).filter(i=>member(i)).sort((a,b)=>desk.scores[b]-desk.scores[a]).map(i=>`<div class="rankRow">${avatar(i)}<b>${name(i)}</b>${money(desk.scores[i])}</div>`).join('')
      return
    }
    feed.innerHTML=state.chat.map(m=>{
      const i=desk.seats.indexOf(m.id)
      return `<div class="post">${i<0?'':avatar(i)}<div><b>${esc(m.name)}</b><p>${esc(m.text)}</p></div></div>`
    }).join('')
    feed.scrollTop=feed.scrollHeight
  }
  function board(){
    const d=desk,screen=$('board')
    const preparing=d.phase==='playing'&&countdown()>0
    const key=JSON.stringify([d,host(),preparing])
    if(boardKey===key)return
    boardKey=key
    const centre=$('centreLabel')
    const number=d.seat+1
    if(d.phase==='lobby'||d.phase==='finished'){
      const best=Math.max(...d.scores)
      const winners=d.scores.map((pts,i)=>pts===best&&member(i)?name(i):'').filter(Boolean)
      centre.textContent=`Your seat · ${number}`
      const title=d.phase==='lobby'?`Room code · ${state.code}`:!best?'No winner this round':winners.join(' & ')+(winners.length===1?' wins!':' tie!')
      const text=d.phase==='lobby'?'Share the code with friends. Each player gets one buzzer and 8 seconds to answer.':d.seats.map((id,i)=>id?`${name(i)} +${d.scores[i]}`:'').filter(Boolean).join(' · ')
      screen.innerHTML=`<div class="brief"><div><small>${state.members.length} / 4 PLAYERS · ${host()?'HOST':'SEAT '+number}</small><h2>${title}</h2><p>${text}</p></div>
        <div class="resultActions">${host()?(state.members.length>1?control(d.phase==='lobby'?'Start round':'Play again','deskStart'):'<span>Waiting for a player…</span>'):'<span>Waiting for host…</span>'}
        ${control('Copy room code','copy','nightBack')}</div></div>`
      return
    }
    const count=`QUESTION ${d.step+1} / 3`
    if(preparing){
      centre.textContent='Get ready'
      screen.innerHTML=`<div class="brief" role="status"><div><small>${count}</small><h2>Get ready · Buzzer ${number}</h2>
        <p>Wait for the question, then buzz in. The first player gets up to 8 seconds to answer.</p></div>
        <strong class="startCount" id="startCount">${countdown()}</strong></div>`
      if(!app.querySelector('#sendMsg :focus'))screen.scrollIntoView({block:'nearest'})
      return
    }
    if(d.phase==='result'){
      const won=d.winner!==null
      centre.textContent=won?'Correct answer!':'Review'
      screen.innerHTML=`<div class="brief result"><div role="status"><small>${count}</small>
        <h2>${won?(d.winner===d.seat?'You win':name(d.winner)+' wins')+'! +20 points · '+(d.elapsed/1000).toFixed(1)+'s':'No correct answer'}</h2>
        <p><strong>${d.letter} · ${esc(d.answer)}</strong> — ${esc(d.why)}</p></div>
        <div class="resultActions">${host()?control(d.step===2?'Show winner':'Next question','deskNext'):'Waiting for host…'}
        ${control('Explain in chat','explain','nightBack')}</div></div>`
      if(won)say(d.winner,`I chose ${d.letter} — ${d.answer}!`)
      return
    }
    const mine=d.owner===d.seat,claimed=d.owner!==null,tried=d.used.includes(d.seat)
    centre.textContent=mine?'Your turn':claimed?'Seat '+(d.owner+1)+'’s turn':tried?'Waiting…':'Buzz in!'
    screen.innerHTML=`<div class="questionBox"><div class="prompt"><div class="row"><small>${count}</small>
      <div class="clock">${icon('focus',17)}<strong id="time"></strong></div></div>
      <h3>${esc(d.text)}</h3>${d.code?`<pre>${esc(d.code)}</pre>`:''}</div>
      <div id="answerPad" role="region" aria-label="Desk answers"></div></div>`
    if(claimed)say(d.owner,'I’ve got this one!')
    if(mine){
      answerControls(d.seat,name(d.seat),d.options,choice=>{
        if(desk?.id===d.id&&desk.owner===d.seat&&choice>=0&&left()>0)send('deskAnswer',{choice})
      })
    }else{
      const title=claimed?name(d.owner)+' buzzed first!':tried?'You’ve had your turn':d.reason||'Know the answer? Buzz in!'
      const hint=claimed?'Only this player can answer.':tried?'Waiting for another player to buzz.':`Tap your red buzzer or press ${number}.`
      $('answerPad').innerHTML=`<div class="waiting" role="status"><div class="signal">${icon('lock',22)}</div><div><strong>${title}</strong><p>${hint}</p></div></div>`
    }
    if(!app.querySelector('#sendMsg :focus'))screen.scrollIntoView({block:'nearest'})
  }
  function tick(){
    if(!desk||closed)return
    if($('startCount')){
      const count=countdown()
      if(count)$('startCount').textContent=count
      else board()
    }
    $('connection').textContent=offline?'Reconnecting…':state.hosted?'Online':'Local server'
    if($('time'))$('time').textContent='00:'+String(Math.max(0,Math.ceil(left()/1000))).padStart(2,'0')
    for(let i=0;i<4;i++){
      const seat=$('seat'+i),ready=i===desk.seat&&available()
      const pressed=desk.phase==='playing'&&desk.owner===i
      seat.querySelector('.buzzer').disabled=!ready
      seat.classList.toggle('ready',ready)
      seat.classList.toggle('locked',!ready&&!pressed)
      seat.classList.toggle('pressed',pressed)
    }
    if($('submitChoice')){
      const disabled=offline||busy||left()<=0
      if($('choiceLetter').disabled!==disabled){
        for(const el of $('answerPad').querySelectorAll('button,input'))el.disabled=disabled
        if(!disabled)$('choiceLetter').oninput()
      }
    }
  }
  function update(next){
    const changed=state?.code!==next.code||state?.me.id!==next.me.id
    const waiting=state?.waiting.length
    state=next
    desk=next.desk
    if(!desk){
      entry()
      if(waiting&&!state.waiting.length&&!busy)message('Request closed. Check the code and try again.')
      return
    }
    offset=next.serverTime-Date.now()
    if(layout!=='room'||changed)room()
    paintSeats()
    board()
    chat()
    const last=state.chat.at(-1)
    const key=JSON.stringify(last||null)
    if(last&&lastMessage&&lastMessage!==key)say(desk.seats.indexOf(last.id),last.text)
    lastMessage=key
    tick()
  }
  // Actions supersede outstanding polls. A slower hello must not restore
  // an old seat, round or answer form after a successful mutation.
  async function send(action='hello',fields={}){
    if(busy||closed)return
    const poll=action==='hello',seq=++epoch
    clearTimeout(pollTimer)
    const data={action,...fields}
    if(desk)Object.assign(data,{room:state.code,seat:desk.seat,question:desk.id,attempt:desk.used?.length})
    busy=!poll
    if(busy){
      tick()
      for(const button of app.querySelectorAll('.joinCard button'))button.disabled=true
    }
    let retry=false
    try{
      const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
      const next=await response.json()
      if(closed||seq!==epoch)return
      if(!response.ok){
        if(poll||response.status>=500)throw Error('Unavailable')
        message(next.error||'Try again.')
        retry=true
        return
      }
      offline=false
      busy=false
      update(next)
      if(action==='chat'&&$('sendMsg')?.elements[0].value.trim()===fields.text)$('sendMsg').elements[0].value=''
    }catch{
      if(closed||seq!==epoch)return
      offline=true
      if(!state)app.innerHTML=lobby('<h2>Connecting…</h2><p>Cannot reach StudyVerse. Retrying automatically.</p>')
      else message('Connection interrupted. Reconnecting…')
    }finally{
      if(!closed&&seq===epoch){
        busy=false
        tick()
        for(const button of app.querySelectorAll('.joinCard button'))button.disabled=false
        if(offline||retry||desk||state?.waiting.length){
          pollTimer=setTimeout(()=>send(),offline?3000:retry?50:desk?.phase==='playing'?650:1500)
        }
      }
    }
  }
  function submit(e){
    const form=e.target
    if(!['onlineAuth','joinRoom','createRoom','sendMsg'].includes(form.id))return
    e.preventDefault()
    if(form.id==='onlineAuth'){
      send(e.submitter?.value||'login',{name:form.elements.name.value.trim(),password:form.elements.password.value})
    }else if(form.id==='createRoom'){
      const [hall,topic]=form.elements.topic.value.split('-').map(Number)
      send('deskOpen',{hall,topic})
    }else if(form.id==='joinRoom')send('request',{id:form.elements.room.value.trim(),campus:true})
    else{
      const text=form.elements[0].value.trim()
      if(!text)return
      if(/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text))return toast('Use English for this study room.')
      send('chat',{text})
    }
  }
  function press(e){
    const button=e.target.closest('[data-live]')
    if(!button||button.disabled)return
    const {live:action,id}=button.dataset
    if(action==='buzz'){
      if(e.type==='pointerdown'){
        if(e.button!==0)return
        e.preventDefault()
      }
      if(available())send('deskBuzz')
      return
    }
    if(e.type!=='click')return
    if(action==='chatTab'||action==='scoreTab'||action==='explain'){
      tab=action==='scoreTab'?1:0
      chat()
      if(action==='explain')$('sendMsg').elements[0].focus()
    }else if(action==='accept'||action==='decline')send('respond',{id,accept:action==='accept'})
    else if(action==='copy'){
      const code=state.code
      if(navigator.clipboard)navigator.clipboard.writeText(code).then(()=>toast('Room code copied.'),()=>toast('Room code · '+code))
      else toast('Room code · '+code)
    }else if(action==='view')$('board').focus()
    else send(action,{id})
  }
  function keydown(e){
    if(!desk||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
    if(e.target.id==='choiceLetter'&&/^[1-4]$/.test(e.key))e.preventDefault()
    if(e.repeat||e.target.matches('input,textarea,select')||e.target.isContentEditable)return
    if(e.key===String(desk.seat+1)&&available())send('deskBuzz')
    const letter=$('choiceLetter')
    if(letter&&!letter.disabled&&/^[a-d]$/i.test(e.key)&&!e.target.closest('.conversation')){
      e.preventDefault()
      letter.value=e.key.toUpperCase()
      letter.oninput()
      letter.focus()
      letter.select()
    }
  }
  if(location.protocol==='file:'){
    app.innerHTML=lobby('<h2>Online room</h2><p>Open StudyVerse through the server or use Practice on this device.</p>')
    return ()=>{}
  }
  app.addEventListener('submit',submit)
  app.addEventListener('pointerdown',press)
  app.addEventListener('click',press)
  window.addEventListener('keydown',keydown)
  const clock=setInterval(tick,180)
  send()
  return ()=>{
    closed=true
    clearInterval(clock)
    clearTimeout(pollTimer)
    clearTimeout(bubbleTimer)
    app.removeEventListener('submit',submit)
    app.removeEventListener('pointerdown',press)
    app.removeEventListener('click',press)
    window.removeEventListener('keydown',keydown)
  }
}
