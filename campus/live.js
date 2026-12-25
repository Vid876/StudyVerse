'use strict'

// Online identity and seating are supplied by the authenticated session.
function onlineDesk(h,t,race=false){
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
  const available=()=>!busy&&!offline&&desk?.phase==='playing'&&!desk.race&&!countdown()&&desk.owner===null&&left()>0&&!desk.used.includes(desk.seat)
  app.innerHTML=lobby('<h2 role="status">Connecting to StepByStepStudy…</h2>')
  function message(text){
    if($('joinError'))$('joinError').textContent=text
    else toast(text)
  }
  function entry(){
    const me=state.me
    const key=JSON.stringify([me.id,me.registered,state.waiting,state.run?.id,state.members.map(m=>m.id)])
    if(layout===key)return
    layout=key
    let form=`<div class="row"><h1>Hi, ${esc(me.name)}</h1>${control('Sign out','logout','link')}</div>`
    if(state.waiting.length)form+=state.waiting.map(code=>`<div class="stack"><h3>Request sent · ${code}</h3><p>Waiting for the host to let you in…</p>${control('Cancel request','cancel','soft',code)}</div>`).join('')
    else form+=`<form class="stack" id="createRoom"><label>Activity<select name="activity"><option value="quiz">Buzzer quiz</option><option value="race" ${race?'selected':''}>Python code race</option></select></label>
        ${levelControl(defaultLevel(h))}
        <div id="quizFields" class="stack"><label>Room &amp; subject<select name="topic"></select></label>${lengthControl(3)}</div>
        <p id="codeRules">Three challenges · 4 minutes each. Everyone codes at once. First correct submission wins.</p>
        <button class="primary">${icon('users',18)}Create room</button></form>
      <form id="joinRoom"><label>Have a room code?<input name="room" placeholder="6-character code" pattern="[0-9A-Fa-f]{6}" required maxlength="6" autocomplete="off" autocapitalize="characters"></label>
        <button class="soft">Request to join</button></form>`
    app.innerHTML=lobby(`${form}<div id="joinError" role="alert"></div><small>${state.hosted?'Online accounts':'Local server accounts'} · Use a separate login on each device.</small>`)
    const create=$('createRoom')
    if(create){
      const {activity,topic,level}=create.elements
      const configure=()=>{
        const coding=activity.value==='race'
        $('quizFields').hidden=coding
        $('codeRules').hidden=!coding
        for(const option of level.options)option.disabled=coding&&+option.value>=14
        if(coding&&+level.value>=14)level.value=defaultLevel()
        const g=+level.value
        const prev=topic.value||h+'-'+t
        topic.innerHTML=halls.flatMap((hall,j)=>hall[5].filter(i=>g>=14?j===g-12:![2,3,4].includes(j)).map(i=>
          `<option value="${j}-${i}" ${j+'-'+i===prev?'selected':''}>${hall[0]} · ${topicName(i,g)}</option>`)).join('')
      }
      activity.onchange=level.onchange=configure
      configure()
    }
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
          <div class="sceneTitle"><strong>${desk.race?'Python code race':topicName(desk.topic,desk.level)}</strong><small>${Curriculum.levelName(desk.level)} · Your seat is ${desk.seat+1}</small></div>
          <div class="wood"><div class="grooves"></div></div><div id="liveSeats"></div>
          <button id="centre" data-live="view"><span>${icon('book',38)}</span><b id="centreLabel">View desk</b></button>
        </div><section id="board" tabindex="-1" aria-label="Shared activity screen"></section>
      </div>
      <aside class="conversation">
        <div id="admit" aria-live="polite"></div>
        <div class="tabs">${control('Chat','chatTab','')}${control('Leaderboard','scoreTab','')}</div>
        <p id="chatHint">${desk.race?'Discuss here. Submit code in your editor.':'Discussion only · Use your own red buzzer.'}</p>
        <div id="feed" role="log" aria-label="Study room conversation"></div>
        <form id="sendMsg"><input aria-label="Message in English" placeholder="Discuss in English..." maxlength="160" required autocomplete="off"><button aria-label="Send message">${icon('send',18)}</button></form>
      </aside></div></main>`
  }
  function paintSeats(){
    const key=JSON.stringify(state.members)
    if(seating!==key){
      seating=key
      $('liveSeats').innerHTML=desk.seats.map((id,i)=>{
        const mine=i===desk.seat
        return `<div id="seat${i}" class="seat seat${i} ${mine?'mine':''} ${id?'':'empty'}" style="--suit:${clothes[i]}">
          <div class="bubble" hidden></div>
          ${id?`<div class="actor">${student(i,'seat',member(i)?.shirt)}</div>`:''}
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
    app.querySelector('.online').classList.toggle('codingNow',d.race&&d.phase==='playing'&&!preparing)
    if(d.phase==='lobby'||d.phase==='finished'){
      const best=Math.max(...d.scores)
      const winners=d.scores.map((pts,i)=>pts===best&&member(i)?name(i):'').filter(Boolean)
      centre.textContent=`Your seat · ${number}`
      const title=d.phase==='lobby'?`Room code · ${state.code}`:!best?'No winner this round':winners.join(' & ')+(winners.length===1?' wins!':' tie!')
      const text=d.phase==='lobby'?(d.race?'Three coding tasks. Everyone can type. First to pass all six tests wins each task.':`${d.length} questions. Share the room code. Buzz first for ${d.seconds} seconds to answer.`):d.seats.map((id,i)=>id?`${name(i)} +${d.scores[i]}`:'').filter(Boolean).join(' · ')
      screen.innerHTML=`<div class="brief"><div><small>${state.members.length} / 4 PLAYERS · ${host()?'HOST':'SEAT '+number}</small><h2>${title}</h2><p>${text}</p></div>
        <div class="resultActions">${host()?(state.members.length>1?control(d.phase==='lobby'?'Start round':'Play again','deskStart'):'<span>Waiting for a player…</span>'):'<span>Waiting for host…</span>'}
        ${control('Copy room code','copy','nightBack')}</div></div>`
      return
    }
    const count=`${d.race?'CHALLENGE':'QUESTION'} ${d.step+1} / ${d.length}`
    if(preparing){
      centre.textContent='Get ready'
      screen.innerHTML=`<div class="brief" role="status"><div><small>${count}</small><h2>Get ready · Seat ${number}</h2>
        <p>${d.race?'Get your editor ready. You have four minutes.':'Wait for the question, then buzz in. The first player gets up to '+d.seconds+' seconds to answer.'}</p></div>
        <strong class="startCount" id="startCount">${countdown()}</strong></div>`
      if(!app.querySelector('#sendMsg :focus'))screen.scrollIntoView({block:'nearest'})
      return
    }
    if(d.phase==='result'){
      const won=d.winner!==null
      centre.textContent=won?'Correct answer!':'Review'
      screen.innerHTML=`<div class="brief result"><div role="status"><small>${count}</small>
        <h2>${won?(d.winner===d.seat?'You win':name(d.winner)+' wins')+'! +'+d.points+' points · '+(d.elapsed/1000).toFixed(1)+'s':'No correct answer'}</h2>
        <p><strong>${d.race?esc(codeTasks[d.exercise].title):d.letter+' · '+esc(d.answer)}</strong> — ${esc(d.why)}</p></div>
        <div class="resultActions">${host()?control(d.step+1===d.length?'Show winner':d.race?'Next challenge':'Next question','deskNext'):'Waiting for host…'}
        ${control('Explain in chat','explain','nightBack')}</div></div>`
      if(won)say(d.winner,d.race?'All six tests passed!':`I chose ${d.letter} — ${d.answer}!`)
      return
    }
    if(d.race){
      centre.textContent='Open editor'
      screen.innerHTML=`<div class="row"><small>${count} · FIRST TO PASS +${d.points}</small><b id="time"></b></div>${codeEditor(d.exercise,true)}`
      wireEditor(d.exercise,source=>send('deskCode',{source}),d.id)
      if(!app.querySelector('#sendMsg :focus'))screen.scrollIntoView({block:'nearest'})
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
    if($('time')){
      const seconds=Math.max(0,Math.ceil(left()/1000))
      $('time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
    }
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
    if(!next.desk){
      forgetLiveSeat(account)
      if(!state&&!hasPlus()&&!entriesLeft(account))return showEntryLimit()
    }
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
    if(busy||closed){if(action==='deskCode')throw Error('Wait for the room to reconnect.');return}
    const poll=action==='hello',seq=++epoch
    clearTimeout(pollTimer)
    if(action==='logout')return logoutStudy().catch(e=>toast(e.message))
    const data={action:'portal',op:'room',command:action,...fields}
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
        if(next.error==='Sign in to continue.'){clearStudent();render();return}
        if(next.error?.startsWith('Free entries used'))return showEntryLimit()
        if(poll||response.status>=500)throw Error('Unavailable')
        if(action==='deskCode'&&$('codeResult')){
          $('codeResult').textContent=next.error||'Try again.'
          $('codeResult').className='failed'
        }else message(next.error||'Try again.')
        retry=true
        return
      }
      // Only reserve an entry once a seat has actually been confirmed.
      if(next.desk&&next.code!==state?.code){
        const allowed=await enterTrial(account,'live',next.code)
        if(closed||seq!==epoch)return
        if(!allowed)return showEntryLimit()
      }
      offline=false
      busy=false
      update(next)
      if(action==='chat'&&$('sendMsg')?.elements[0].value.trim()===fields.text)$('sendMsg').elements[0].value=''
    }catch{
      if(closed||seq!==epoch)return
      offline=true
      if(action==='deskCode'&&$('codeResult'))$('codeResult').textContent='Connection interrupted. Check the round before retrying.'
      if(!state)app.innerHTML=lobby('<h2>Connecting…</h2><p>Cannot reach StepByStepStudy. Retrying automatically.</p>')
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
    if(!['joinRoom','createRoom','sendMsg'].includes(form.id))return
    e.preventDefault()
    if(form.id!=='sendMsg'&&!hasPlus()&&!entriesLeft(account))return showEntryLimit()
    if(form.id==='createRoom'){
      const race=form.elements.activity.value==='race'
      const [hall,topic]=race?[0,6]:form.elements.topic.value.split('-').map(Number)
      send('deskOpen',{hall,topic,level:+form.elements.level.value,length:+form.elements.namedItem('length').value,race})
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
    app.innerHTML=lobby('<h2>Online room</h2><p>Open StepByStepStudy through the server or use Practice on this device.</p>')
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
