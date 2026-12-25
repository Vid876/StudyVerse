'use strict'
const intros=[
  ['How does a Java array differ from a list?','An array has a fixed length. An ArrayList can grow as we add items.'],
  ['How do I solve a linear equation?','Undo one operation at a time. Do the same thing on both sides.'],
  ['How do speed and velocity differ?','Velocity includes direction. Speed only tells us how fast something moves.'],
  ['What does a mitochondrion do?','It helps turn energy from food into ATP for the cell.'],
  ['When did India become a republic?','On 26 January 1950, when the Constitution came into force.'],
  ['How can we study together?','Let’s take turns explaining one idea and asking a follow-up question.'],
  ['What does a Python function do?','It groups reusable instructions under a name. Call it with parentheses.'],
  ['How does a covalent bond form?','Two atoms share one or more pairs of electrons.'],
  ['What is an adverb?','An adverb can describe how an action happens, as in “walk slowly”.'],
  ['How do I find the sine of an acute angle?','Divide the opposite side by the hypotenuse in a right triangle.'],
  ['Why do we have seasons?','Earth’s tilted axis changes the angle and duration of sunlight during its orbit.'],
  ['How do I spot a number pattern?','Compare consecutive terms. Check differences, then ratios.'],
  ['What does a model learn from?','It uses examples in training data to learn patterns.']
]
function peerReply(text,topic){
  const q=text.toLowerCase()
  for(const [pattern,reply] of [
    [/^(hi|hello|hey)\b/,'Hi! What should we study together?'],[/thank|got it/,'You’re welcome. Want to try a question on the table?'],
    [/array.*list|list.*array/,intros[0][1]],
    [/index|array/,'A Java array stores elements of one type. The first index is 0, so a[1] is the second element.'],
    [/loop/,'A loop repeats a block of code. Use a for loop to visit each item.'],
    [/string/,'A string is a sequence of characters. In Java, use equals() to compare contents.'],
    [/variable/,'A variable gives a value a name. For example, int score = 10; stores a score.'],
    [/python|function/,intros[6][1]],[/java|coding|programming/,'Java is a programming language. We can define classes and write reusable methods.'],
    [/photosynthesis/,'Plants use light to turn carbon dioxide and water into sugars, releasing oxygen.'],
    [/mitosis|meiosis/,'Mitosis usually gives two similar cells. Meiosis produces four cells with half the chromosome number.'],
    [/gravity/,'Gravity attracts masses. It keeps us on Earth and the Moon in orbit.'],
    [/speed|velocity/,intros[2][1]],[/equation/,intros[1][1]],[/atom|bond/,intros[7][1]],[/mitochond|cell/,intros[3][1]],
    [/republic/,intros[4][1]],[/sine|trigonom/,intros[9][1]],[/adverb/,intros[8][1]],[/season/,intros[10][1]],[/pattern/,intros[11][1]],
    [/example|explain|why|how/,topics[topic][2][0][5]]
  ])if(pattern.test(q))return reply
  return 'Can you give us an example? Let’s break it down together.'
}
// Only the answer controls receive a turn. A previous form, key repeat or
// delayed demo answer cannot submit for the next seat or question.
function createBuzzer(correctIndex,started){
  const used=new Set(),deadline=started+45000
  let active=null,closed=false
  function eligible(seat){
    return !closed&&!active&&Number.isInteger(seat)&&seat>=0&&seat<4&&!used.has(seat)
  }
  return {
    eligible,
    get active(){return active},
    get remaining(){return 4-used.size},
    get deadline(){return active?.end??deadline},
    claim(seat,now){
      if(!eligible(seat)||now>=deadline)return null
      used.add(seat)
      active={seat,end:Math.min(deadline,now+8000)}
      return active
    },
    submit(turn,index,now){
      if(!active||active!==turn||now>=active.end||!Number.isInteger(index)||index<0||index>3)return null
      active=null
      closed=index===correctIndex||used.size===4
      return index===correctIndex?'correct':'wrong'
    },
    expire(now){
      if(closed)return
      if(now>=deadline){closed=true;active=null;return 'end'}
      if(active&&now>=active.end){
        active=null
        closed=used.size===4
        return closed?'end':'timeout'
      }
    }
  }
}
function answerIndex(value){
  const letter=value.trim().match(/^(?:option\s+)?([a-d])$/i)?.[1]
  return letter?'ABCD'.indexOf(letter.toUpperCase()):-1
}
function answerControls(i,name,options,choose){
  const bot=!choose
  const pad=$('answerPad')
  pad.innerHTML=`<div class="turnHead" role="status">${avatar(i)}
    <strong>${name}’s turn</strong><small>SEAT ${i+1}</small></div>
    <div class="answers">${options.map((v,j)=>`<button type="button" ${bot?'disabled':''}><b>${'ABCD'[j]}</b>${esc(v)}</button>`).join('')}</div>
    ${bot?`<p class="thinking">${name} is choosing an answer…</p>`:
    `<form id="submitChoice">
      <label for="choiceLetter">Tap an option or type</label>
      <input id="choiceLetter" aria-label="Answer for ${name}" autocomplete="off" spellcheck="false" autocapitalize="characters" maxlength="8" placeholder="A–D">
      <button class="primary" disabled>Submit</button>
    </form>`}`
  if(bot)return
  const buttons=pad.querySelectorAll('.answers button')
  const form=$('submitChoice'),letter=$('choiceLetter')
  buttons.forEach((button,j)=>button.onclick=()=>choose(j))
  letter.oninput=()=>{
    const choice=answerIndex(letter.value)
    buttons.forEach((button,j)=>button.classList.toggle('picked',j===choice))
    form.querySelector('button').disabled=choice<0
  }
  form.onsubmit=e=>{
    e.preventDefault()
    choose(answerIndex(letter.value))
  }
  // Keep the on-screen keyboard closed until a mobile player asks to type.
  if(matchMedia('(pointer:fine)').matches)letter.focus({preventScroll:true})
  else $('board').focus({preventScroll:true})
}
// Practice always reserves seat 4 for this device. The other three seats are scripted.
function desk(h,t){
  const hall=halls[h], seats=[120,95,80,65],scores=[0,0,0,0],messages=[]
  let topic=t,tab=0,round=-1,phase='lounge',q,buzzer,winner=-1,started=0,botAt=0
  let level=defaultLevel(h),count=3,tasks=[]
  let turn=0,speechTimer,replyTimer,botTimer,respond=true
  const who=i=>i===3?`You (${esc(learners[i])})`:learners[i]
  const seatHTML=i=>`<div class="seat seat${i}" id="seat${i}" style="--suit:${clothes[i===3?profile.shirt:i]}">
    <div class="bubble" hidden></div>
    <button class="actor" data-seat="${i}" aria-label="${i===3?'Discuss as yourself':'Sample question from '+who(i)}">${student(i,'seat')}</button>
    <span class="nameTag">${who(i)}<span>${art('coin',15)}<b id="pts${i}">${seats[i]}</b></span></span>
    <button class="buzzer" data-buzz="${i}" aria-label="Red buzzer for ${who(i)}, key ${i+1}">${i+1}</button></div>`
  app.innerHTML=`<main id="content" tabindex="-1" class="playScene" style="--hue:${hall[4]}">
    <div class="nightBar">${logo()}${btn('go:rooms',icon('back',18)+'Live Room','nightBack')}<span class="barLabel">${hall[0]}</span>
    <span class="demo">Practice · 4</span>${btn('go:live-'+h+'-'+t,'Play online','nightBack')}${btn('go:rooms','Leave Room','leave')}</div>
    <div class="roomLayout"><div class="deskArea">
    <div class="scene"><div class="scenery" style="${scenery(h)}"></div>
    <div class="sceneTitle"><strong id="topicName"></strong><small id="unitName"></small></div>
    <div class="wood"><div class="grooves"></div></div>
    ${[0,1,2,3].map(seatHTML).join('')}
    <div class="arriving" aria-hidden="true"><div class="walking">${student(3,'walk')}</div></div>
    <button id="centre" aria-label="Open shared desk activity"><span>${icon('book',38)}</span><b id="centreLabel">Open activity</b></button>
    </div><section id="board" tabindex="-1" aria-label="Shared activity screen"></section></div>
    <aside class="conversation">
      <div class="tabs"><button id="chatTab">Chat</button><button id="scoreTab">Leaderboard</button></div>
      <p id="chatHint">Discussion only · Submit answers at the desk.</p>
      <div id="feed" role="log" aria-label="Study room conversation"></div>
      <div id="composer"><div class="chatTools">
      <span>Seat 4 · You</span>
      <label><input type="checkbox" id="autoPeer" checked> Demo replies</label></div>
      <button id="suggest"></button>
      <form id="sendMsg"><input maxlength="160" autocomplete="off" required placeholder="Discuss in English..." aria-label="Message in English"><button aria-label="Send message">${icon('send',18)}</button></form></div>
    </aside></div></main>`
  const screen=$('board'),feed=$('feed')
  function showTopic(){
    $('topicName').textContent=topics[topic][0]
    $('unitName').textContent=Curriculum.levelName(level)+' · '+topicName(topic,level)
    $('suggest').hidden=false
    $('suggest').textContent=intros[topic][0]
  }
  function showTab(n){
    tab=n
    $('composer').hidden=!!n
    $('chatHint').hidden=!!n
    $('chatTab').setAttribute('aria-pressed',String(!n))
    $('scoreTab').setAttribute('aria-pressed',String(!!n))
    feed.innerHTML=n?`<p>Room points · Local demo</p>${[0,1,2,3].sort((a,b)=>seats[b]-seats[a]).map((i,j)=>`<div class="rankRow">${j+1}${avatar(i)}<b>${who(i)}</b>${money(seats[i])}</div>`).join('')}`:messages.map(([i,text])=>`<div class="post">${avatar(i)}<div><b>${who(i)}</b><p>${esc(text)}</p></div></div>`).join('')
    if(!n)feed.scrollTop=feed.scrollHeight
  }
  function quiet(){
    clearTimeout(speechTimer)
    for(let i=0;i<4;i++){
      const seat=$('seat'+i)
      seat.classList.remove('speaking','listening')
      seat.querySelector('.bubble').hidden=true
    }
  }
  function speak(i,text,ms=4400){
    quiet()
    const seat=$('seat'+i), bubble=seat.querySelector('.bubble')
    seat.classList.add('speaking');bubble.textContent=text;bubble.hidden=false
    for(let j=0;j<4;j++)if(i!==j)$('seat'+j).classList.add('listening')
    speechTimer=setTimeout(quiet,ms)
  }
  function post(i,text,ms){
    speak(i,text,ms)
    messages.push([i,text])
    if(messages.length>60)messages.shift()
    if(!tab)showTab(0)
  }
  function ask(i,text,provided){
    if(!text)return
    clearTimeout(replyTimer)
    showTab(0)
    post(i,text)
    // Let the four learners discuss freely without a scripted hint mid-round.
    if(respond&&phase!=='playing'&&answerIndex(text)<0){
      const classmates=[0,1,2].filter(j=>j!==i)
      const explain=phase==='resolved'&&!provided&&/explain|why|how|reason|samjha/i.test(text)
      const other=explain&&classmates.includes(winner)?winner:classmates[turn++%classmates.length]
      const reply=explain?q.why:provided||peerReply(text,topic)
      replyTimer=setTimeout(()=>post(other,reply,5800),Math.min(4500,1700+text.length*17))
    }
  }
  function intro(){
    showTopic()
    if(respond)ask(0,...intros[topic])
  }
  function buzzers(){
    for(let i=0;i<4;i++){
      const seat=$('seat'+i)
      const ready=phase==='playing'&&buzzer.eligible(i)&&i===3
      seat.querySelector('.buzzer').disabled=!ready
      seat.classList.toggle('pressed',phase==='playing'&&buzzer.active?.seat===i)
      seat.classList.toggle('locked',phase==='playing'&&!ready&&buzzer.active?.seat!==i)
      seat.classList.toggle('ready',ready)
    }
  }
  function lounge(){
    phase='lounge';buzzers()
    showTopic()
    $('centreLabel').textContent='Open activity'
    screen.innerHTML=`<div class="brief"><div><small>PRACTICE · YOU + 3 DEMO PLAYERS</small><h2>Learn together</h2><p>Your buzzer is 4. Choose Play online for a room with friends on other devices.</p></div><button class="primary" id="openDesk">${icon('book')}Open activity</button></div>`
    $('openDesk').onclick=setup
  }
  function setup(){
    if(!['lounge','setup','complete'].includes(phase)){
      screen.scrollIntoView({block:'nearest'});screen.focus();return
    }
    phase='setup';scores.fill(0);round=-1;showTopic()
    $('centreLabel').textContent='Shared screen'
    screen.innerHTML=`<div class="config"><div class="row"><h2>Shared activity</h2><button id="discuss">Back to discussion</button></div>
    <div class="row wrap">${levelControl(level,h)}${lengthControl(count)}<label>Topic<select id="topic">${hall[5].map(k=>`<option value="${k}" ${k===topic?'selected':''}>${topicName(k,level)}</option>`).join('')}</select></label>
    ${btn('go:live-'+h+'-'+topic,'Play online','nightBack','Play online on separate devices','id="switchLive"')}
    <button id="startRound" class="primary">Start round ${icon('play',16)}</button></div>
    <p>Practice against three demo players. Press your red buzzer (4). You have 8 seconds to tap an option or type A–D and submit. Each correct answer earns 20 points.</p></div>`
    $('topic').onchange=e=>{topic=+e.target.value;$('switchLive').dataset.action='go:live-'+h+'-'+topic;intro()}
    $('board').querySelector('[name="length"]').value=count
    $('studyLevel').onchange=e=>{
      level=+e.target.value
      for(const option of $('topic').options)option.textContent=topicName(+option.value,level)
    }
    $('startRound').onclick=()=>{
      count=+$('board').querySelector('[name="length"]').value
      tasks=takeQuestions(topic,level,count)
      next()
    }
    $('discuss').onclick=lounge
    screen.focus({preventScroll:true})
    frameDesk()
    buzzers()
  }
  function frameDesk(){
    if(innerWidth<=850){
      const height=screen.parentNode.offsetHeight
      window.scrollTo(0,screen.parentNode.offsetTop+Math.max(0,height-innerHeight))
    }else screen.scrollIntoView({block:'nearest'})
  }
  function next(){
    clearTimeout(replyTimer);clearTimeout(botTimer);quiet()
    for(const seat of document.querySelectorAll('.winner'))seat.classList.remove('winner')
    if(++round===tasks.length)return finish()
    q=tasks[round]
    started=performance.now()
    buzzer=createBuzzer(q.options.indexOf(q.answer),started)
    phase='playing'
    $('suggest').hidden=true
    screen.innerHTML=`<div class="questionBox">
      <div class="prompt"><div class="row"><small>QUESTION ${round+1} / ${tasks.length}</small>
      <div class="clock">${icon('focus',17)}<strong id="time">00:45</strong></div></div>
      <h3>${esc(q.text)}</h3>${q.code?`<pre>${esc(q.code)}</pre>`:''}</div>
      <div id="answerPad" role="region" aria-label="Desk answers"></div></div>`
    openFloor()
    frameDesk()
  }
  function openFloor(reason=''){
    clearTimeout(botTimer)
    if(!buzzer.remaining||performance.now()>=buzzer.deadline)return resolve(-1)
    $('centreLabel').textContent='Buzz in!'
    $('answerPad').innerHTML=`<div class="waiting" role="status">
      <div class="signal">${icon('lock',22)}</div>
      <div><strong>${esc(reason||'Know the answer? Buzz in!')}</strong>
      <p>Your red buzzer is 4. Only the first player to buzz gets the options.</p></div></div>`
    buzzers()
    botAt=performance.now()+3300+Math.random()*3400
    updateTime()
  }
  function updateTime(){
    const left=Math.max(0,Math.ceil((buzzer.deadline-performance.now())/1000))
    $('time').textContent='00:'+String(left).padStart(2,'0')
  }
  function buzz(i){
    if(phase!=='playing')return
    const claim=buzzer.claim(i,performance.now())
    if(!claim)return
    clearTimeout(replyTimer)
    speak(i,'I’ve got this one!',1600)
    buzzers()
    updateTime()
    const bot=i!==3
    const name=esc(learners[i])
    $('centreLabel').textContent=learners[i]+'’s turn'
    answerControls(i,name,q.options,bot?null:j=>answer(claim,j))
    if(bot){
      botTimer=setTimeout(()=>answer(claim,Math.random()<.66?q.options.indexOf(q.answer):q.options.findIndex(v=>v!==q.answer)),1450)
      return
    }
    frameDesk()
  }
  function answer(claim,index){
    if(phase!=='playing')return
    const result=buzzer.submit(claim,index,performance.now())
    if(!result)return
    const i=claim.seat
    if(result==='correct')return resolve(i)
    speak(i,`I chose ${'ABCD'[index]}. Someone else try!`,2400)
    if(i===3)award('Tried '+topics[topic][0],0,topic)
    openFloor('Incorrect. Next player, buzz in!')
  }
  function resolve(i){
    clearTimeout(botTimer)
    phase='resolved';winner=i;buzzers()
    const letter='ABCD'[q.options.indexOf(q.answer)]
    const seconds=((performance.now()-started)/1000).toFixed(1)
    if(i!==-1){
      seats[i]+=20;scores[i]+=20
      $('pts'+i).textContent=seats[i]
      $('seat'+i).classList.add('winner')
      if(i===3)award('Won a '+topics[topic][0]+' buzzer question',20,topic)
      speak(i,`I chose ${letter} — ${q.answer}!`,3000)
      if(tab)showTab(1)
    }
    $('centreLabel').textContent=i<0?'Time to review':'Correct answer!'
    $('suggest').hidden=false
    $('suggest').textContent=`Can you explain why ${letter} is correct?`
    screen.innerHTML=`<div class="brief result"><div role="status"><small>QUESTION ${round+1} / ${tasks.length}</small>
      <h2>${i===-1?'No correct answer':`${i===3?'You win':who(i)+' wins'}! +20 points · ${seconds}s`}</h2>
      <p><strong>${letter} · ${esc(q.answer)}</strong> — ${esc(q.why)}</p></div>
      <div class="resultActions"><button class="primary" id="nextQuestion">${round+1===tasks.length?'Show winner':'Next question'} ${icon('arrow',16)}</button>
      <button id="explainAnswer">${icon('chat',17)}Explain in chat</button></div></div>`
    $('nextQuestion').onclick=next
    $('explainAnswer').onclick=()=>{
      showTab(0)
      $('sendMsg').elements[0].focus()
    }
  }
  function finish(){
    phase='complete'
    showTopic()
    const best=Math.max(...scores),winners=learners.filter((_,j)=>scores[j]===best)
    $('centreLabel').textContent='Play again'
    for(let j=0;j<4;j++)$('seat'+j).classList.toggle('winner',!!best&&scores[j]===best)
    screen.innerHTML=`<div class="brief">${art('gold',60)}<div><small>ROUND COMPLETE</small><h2>${best?esc(winners.join(' & '))+(winners.length>1?' tie!':' wins!'):'Let’s try again'}</h2><p>${learners.map((name,i)=>`${esc(name)} +${scores[i]}`).join(' · ')}</p></div><div class="stack"><button id="again" class="primary">Play again</button><button id="returnChat">Discussion</button></div></div>`
    $('again').onclick=setup
    $('returnChat').onclick=()=>{document.querySelectorAll('.winner').forEach(s=>s.classList.remove('winner'));lounge()}
  }
  function tick(){
    if(phase!=='playing')return
    const now=performance.now(),status=buzzer.expire(now)
    if(status==='end')return resolve(-1)
    if(status==='timeout')return openFloor('Time’s up. Another player can buzz in!')
    updateTime()
    if(!buzzer.active&&now>=botAt){
      const i=mixed([0,1,2]).find(k=>buzzer.eligible(k))
      if(i===undefined)botAt=Infinity
      else buzz(i)
    }
  }
  function manualBuzz(i){
    if(i===3)buzz(i)
  }
  function keydown(e){
    if(phase!=='playing'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(e.target.id==='choiceLetter'&&/^[1-4]$/.test(e.key))e.preventDefault()
    if(e.repeat)return
    if(e.target.isContentEditable||e.target.matches('input,select,textarea'))return
    if(/^[1-4]$/.test(e.key))return manualBuzz(+e.key-1)
    const input=$('choiceLetter')
    if(input&&/^[a-d]$/i.test(e.key)&&!e.target.closest('.conversation')){
      e.preventDefault()
      input.value=e.key.toUpperCase()
      input.oninput()
      input.focus({preventScroll:true})
      input.select()
    }
  }
  function click(e){
    const target=e.target.closest('button')
    if(!target||target.disabled)return
    const {seat,buzz:key}=target.dataset
    if(key!==undefined){
      // Claim on contact. Click also supports keyboard and assistive activation.
      if(e.type==='pointerdown'){
        if(e.button!==0)return
        e.preventDefault()
      }
      return manualBuzz(+key)
    }
    if(e.type==='click'&&seat!==undefined){
      if(+seat===3||!respond||phase==='playing'||phase==='resolved'){
        showTab(0)
        $('sendMsg').elements[0].focus()
        return
      }
      const example=Curriculum.get(topic,level,turn++%Curriculum.size)
      ask(+seat,[example.text,example.code].filter(Boolean).join(' '),example.answer+'. '+example.why)
    }
  }
  $('centre').onclick=setup
  $('chatTab').onclick=()=>showTab(0);$('scoreTab').onclick=()=>showTab(1)
  $('suggest').onclick=()=>{
    const i=3
    if(phase==='resolved')ask(i,$('suggest').textContent)
    else ask(i,...intros[topic])
  }
  $('autoPeer').onchange=e=>{respond=e.target.checked;clearTimeout(replyTimer)}
  $('sendMsg').onsubmit=e=>{
    e.preventDefault()
    const input=e.target.elements[0],text=input.value.trim()
    if(!text)return
    if(/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text)){toast('Use English for this study room.');return}
    ask(3,text)
    input.value=''
    if(innerWidth<=850){input.blur();window.scrollTo(0,0)}
  }
  app.addEventListener('pointerdown',click)
  app.addEventListener('click',click)
  window.addEventListener('keydown',keydown)
  const timer=setInterval(tick,120)
  lounge();showTopic();showTab(0)
  replyTimer=setTimeout(intro,1400)
  return ()=>{
    clearInterval(timer);[speechTimer,replyTimer,botTimer].forEach(clearTimeout)
    app.removeEventListener('pointerdown',click)
    app.removeEventListener('click',click);window.removeEventListener('keydown',keydown)
  }
}
