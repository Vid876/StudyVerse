'use strict'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const games=[
  ['Bridge Builder','Math','bridge'],['Code Rover','Coding','rover'],['Robot Trainer','AI & ML','robot'],['Rocket Lab','Physics','rocket'],['Eco House','Environment','eco']
]
const rooms={game:'Game Room', library:'Library', study:'Study Room', lounge:'Lounge', cafe:'Café', bedroom:'Bedroom'}
const purposes=['Play and build with friends','Read notes and PDFs','Focus on your own','Relax and chat','Take a drink break','Rest and recharge']
const levels=['Class 6–8','Class 9–12','College']
const cost=[0,0,0,0,40,70,100,150]
const dialog=$('dialog')
let classicStudent,lockedRun=false
function classicLimit(){
  openDialog('plus','Continue with Step By Step Study Plus',`<p>You've used your ${freeEntries} free entries. Choose a Plus pass to play another game.</p>
    <a class="primary big" href="/#plans">View Plus plans</a>${btn('close','Keep browsing','link block')}`)
}
let state,space='game',team=false,muted=false,chatOpen=false,unread=0,focusMode=false,modal='',toastId,audio,look,history=[],materials=[],collection='All',query='',color=0
const host=()=>state.members[0].id===state.me.id
const privateRoom=()=>space==='study'||space==='library'
const btn=(doIt,body,cls='soft',label='')=>`<button type="button" class="${cls}" data-do="${doIt}" ${label?`title="${label}" aria-label="${label}"`:''}>${body}</button>`
const options=(list,val)=>list.map((v,i)=>`<option value="${i}" ${i===val?'selected':''}>${v}</option>`).join('')
const money=n=>`<span class="coins">${art('coin',23)}${n}</span>`
const head=(title,ico)=>`<div class="title"><h2>${title}</h2>${ico?icon(ico,24):''}</div>`
function notify(s){
  if(dialog.open){
    let note=dialog.querySelector('.feedback')
    if(!note){note=document.createElement('p');note.className='feedback';dialog.prepend(note)}
    note.textContent=s
    clearTimeout(toastId)
    toastId=setTimeout(()=>note.remove(),3300)
    return
  }
  $('notice').textContent=s
  $('notice').classList.add('show')
  clearTimeout(toastId)
  toastId=setTimeout(()=>$('notice').classList.remove('show'),3300)
}
function beep(hz=540){
  if(muted||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
    osc.frequency.value=hz;g.gain.setValueAtTime(.044,t);g.gain.exponentialRampToValueAtTime(.001,t+.22)
    osc.connect(g).connect(audio.destination)
    osc.start();osc.stop(t+.23)
  }catch{}
}
// Apply responses in request order so polling cannot replace a newer save or
// rotate a cookie while a sign-in is in flight.
let queue=Promise.resolve(),lastActivity=Date.now(),nextPoll
function api(action,fields={}){
  if(action!=='hello')lastActivity=Date.now()
  const request=queue.then(async()=>{
    const res=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(25000)})
    const result=await res.json()
    if(action==='logout'||result.error==='Sign in to continue.'){
      location.replace(action==='logout'?'/':'/#login')
      throw Error('Sign in to continue.')
    }
    if(!res.ok)throw Error(result.error||'Could not reach Step By Step Study.')
    if(result.me&&JSON.stringify(result)!==JSON.stringify(state)){
      const expired=state?.me.registered&&!result.me.registered&&action==='hello'
      if(expired&&dialog.open)closeDialog()
      await update(result)
      if(expired)notify('Session ended or moved to another device. Log in to resume.')
    }
    return result
  })
  queue=request.catch(()=>{})
  return request
}
function watchRoom(){
  let pending=false,misses=0
  const activeTeam=()=>state.members.length>1||modal==='invite'||state.waiting.length||state.requests.length
  function schedule(ms){
    clearTimeout(nextPoll)
    nextPoll=setTimeout(poll,ms)
  }
  async function poll(){
    if(pending)return
    pending=true
    try{
      if(!document.hidden&&Date.now()-lastActivity<(activeTeam()?600000:180000)){
        await api('hello')
        if(misses)notify('Reconnected to Step By Step Study.')
        misses=0
      }
    }catch{
      if(!misses++)notify('Reconnecting to the room…')
    }finally{
      pending=false
      schedule(misses?Math.min(30000,2000*2**misses):activeTeam()?2000:18000)
    }
  }
  function wake(){
    const idle=Date.now()-lastActivity>170000
    lastActivity=Date.now()
    if(idle)schedule(0)
  }
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,wake)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){wake();schedule(0)}})
  window.addEventListener('online',()=>{wake();schedule(0)})
  window.addEventListener('team-open',()=>schedule(0))
  schedule(activeTeam()?2000:12000)
}
async function update(next){
  const old=state
  if(!next.run)lockedRun=false
  else if(next.run.id!==old?.run?.id){
    lockedRun=next.run.step<3&&!await enterTrial(classicStudent,'classic',next.run.id)
    if(lockedRun)classicLimit()
  }
  state=next
  const changedRoom=old&&old.code!==next.code
  if(changedRoom){
    team=state.members.length>1
    chatOpen=false;unread=0;space='game';focusMode=false
    if(modal==='invite')closeDialog()
  }
  if(state.members.length>1)team=true
  if(state.run&&(!old?.run||old.run.step!==state.run.step)){
    color=state.run.step%5;space='game';focusMode=false
    if(!old?.run||state.run.step===3)window.scrollTo(0,0)
    if(state.run.step)beep(state.run.step===3?980:735)
  }
  const last=state.chat.at(-1)
  if(!changedRoom&&last&&last.at!==old?.chat.at(-1)?.at&&last.id!==state.me.id&&!chatOpen)unread++
  if(old&&(old.requests.length<state.requests.length||old.invites.length<state.invites.length)){
    notify('New team request. Open Invites to respond.');beep(680)
  }
  if(!old||changedRoom||['members','me','game','level','run'].some(k=>JSON.stringify(old[k])!==JSON.stringify(state[k])))render()
  else {renderControls();renderChat()}
  if(modal==='invite'&&(!old||['requests','invites','waiting','members'].some(k=>JSON.stringify(old[k])!==JSON.stringify(state[k]))))invite()
}
function render(){
  document.body.classList.toggle('wide',focusMode)
  const {me,members,run}=state
  $('nav').innerHTML=[['spaces','rooms','Rooms'],['projects','box','My builds'],['rewards','gift','Rewards']].map(([d,i,name],k)=>btn(d,icon(i)+`<span>${name}</span>`,k?'navbtn':'navbtn active',name)).join('')
  $('account').innerHTML=btn('rewards',money(me.coins),'wallet','Coin balance')+'<i></i>'+(me.registered?
    btn('profile',`<span class="face">${portrait(me.look,39)}</span><span class="profileName">${me.name}</span>`+icon('down',16),'name'):
    btn('login','Log in','plain')+btn('register','Sign up','primary small'))
  $('rooms').innerHTML=Object.keys(rooms).map((k,i)=>btn('room:'+k,`<span>${icon(k==='library'?'book':k,23)}</span>${['Game','Library','Study','Lounge','Café','Bedroom'][i]}`,'roomlink '+(space===k?'chosen':''),rooms[k])).join('')
  const people=(privateRoom()?[me]:members).map(p=>({...p,self:p.id===me.id}))
  $('room-art').innerHTML=roomArt(space,people,state.game,run)
  animateInterior(space,state.game)
  if(run)showModel(document.querySelector('.model'),state.game,run.colors)
  renderControls();renderPanel();renderChat()
}
function renderControls(){
  const n=state.requests.length+state.invites.length
  const badge=n=>n?`<b class="badge">${n}</b>`:''
  $('where').innerHTML=`<h1>${state.run?games[state.game][0]:rooms[space]}</h1><span class="count"><i></i>${privateRoom()?'Private':`${state.members.length}/5 players`}</span>`+
    (!privateRoom()?`<div class="actions">${!state.run&&state.members.length===1?btn('join','Join','simple'):''}${btn('invite',icon('invite')+(n?'Invites':state.members.length>1?'Team':'Invite')+badge(n),'soft invite')}</div>`:'')
  $('controls').innerHTML=`<div>${privateRoom()?'':btn('chat',icon('chat')+'Chat'+badge(unread),'soft')}${btn('profile',icon('user')+'Avatar','soft')}</div><div>${btn('sound',icon(muted?'mute':'sound'),'soft square',muted?'Sound on':'Sound off')}${!state.run?btn('wide',icon(focusMode?'shrink':'full'),'soft square',focusMode?'Show panel':'Expand room'):''}</div>`
}
function renderChat(){
  const el=$('chat')
  el.hidden=!chatOpen||privateRoom()
  if(el.hidden)return
  if(!$('messages'))el.innerHTML=`<div class="row"><strong>Room chat</strong>${btn('chat',icon('close'),'plain','Close chat')}</div><div id="messages"></div><form id="say"><input name="text" placeholder="Type a message…" required maxlength="220" autocomplete="off" aria-label="Message">${btn('send',icon('send'),'primary square','Send')}</form>`
  const log=$('messages')
  log.innerHTML=`<p>Only share study ideas. Keep personal information private.</p>`+state.chat.map(m=>`<p class="msg ${m.id===state.me.id?'mine':''}"><b>${m.id===state.me.id?'You':esc(m.name)}</b>${esc(m.text)}</p>`).join('')
  log.scrollTop=log.scrollHeight
}
function renderPanel(){
  const {me,game,level,run,members}=state,el=$('panel')
  if(lockedRun){
    el.innerHTML=head('Step By Step Study Plus','game')+'<p>All '+freeEntries+' free entries used.</p><a href="/#plans">View Plus plans</a>'+btn(host()?'stop':'leave',host()?'End challenge':'Leave team')
    return
  }
  if(run){
    const {step,task}=run
    el.innerHTML=head(step===3?'Build complete!':`Step ${step+1} of 3`,step===3?'trophy':'box')+
      `<div class="steps">${run.parts.map((_,i)=>`<i class="${i<step?'pass':i===step?'now':''}"></i>`).join('')}</div>`+
      (task?`<div class="scroll quiz"><h3>${task.part}</h3><p>${esc(task.question)}</p>${task.options.map((s,i)=>btn('answer:'+i,`<b>${'ABC'[i]}</b>${esc(s)}`,'answer')).join('')}
        ${task.hint?`<p class="hint">Try again. ${esc(task.hint)}</p>`:''}</div><strong>Part colour</strong>${swatches('color',palette,color)}<p>Choose a colour, then answer to build this part.</p>`:
      `<div class="finish">${art(games[game][2],98)}<h2>${games[game][0]}</h2><p>All 3 parts assembled</p>${money('+'+(run.reward||0))}<p>${me.registered?'Saved to My builds.':'Guest builds last for this session.'}</p></div>`) +
      (host()?btn(step===3?'done':'stop',step===3?'Back to room':'End challenge',step===3?'primary big':'soft'):btn('leave','Leave team'))
    return
  }
  if(space==='game'){
    el.innerHTML=head('Game setup','game')+
      `<div class="tabs">${btn('solo',icon('user',18)+'Solo',team?'':'on')}${btn('team',icon('users',19)+'Team',team?'on':'')}</div>`+
      `<div class="row subhead"><b>Choose a game</b><select id="level" aria-label="Difficulty" ${host()?'':'disabled'}>${options(levels,level)}</select></div>`+
      `<div class="scroll cards">${games.map(([title,topic,key],i)=>{
        const locked=!me.registered&&i>1,sel=game===i
        return btn('pick:'+i,`<span class="thumb ${key}">${icon(key,26)}</span><span class="cardText">${title}<small>${topic}</small></span>${locked?icon('lock',17):sel?`<i>${icon('check',14)}</i>`:'<i></i>'}`,'card '+(sel?'selected':''))
      }).join('')}</div>`+
      `<div class="panelFoot">${btn('start',icon(team&&members.length===1?'invite':'play',22)+(team&&members.length===1?'Invite friends':!host()?'Waiting for host':'Start game'),'primary big')}${!me.registered?btn('register',icon('lock',14)+'<span><em>Sign up</em> to unlock all games</span>','unlock'):''}</div>`
  }else if(space==='library'){
    const list=['All',...new Set(materials.map(m=>m.level))]
    el.innerHTML=head('Study materials','book')+`<input type="search" id="search" value="${esc(query)}" placeholder="Search the library" aria-label="Search materials"><select id="collection" aria-label="Collection">${options(list,list.indexOf(collection))}</select><div class="scroll" id="books"></div>`
    books()
  }else {
    const focus=space==='study',rest=space==='bedroom'
    el.innerHTML=head(focus?'Focus timer':rest?'Rest timer':cafeTitle(), 'focus')+
    `<div class="finish">${art(space,88)}<h2 id="clock"></h2><p>${focus?'Your private desk. Set a time to study without interruptions.':rest?'Set a break and rest your eyes.':'Take a short break or chat with your group.'}</p><div class="tabs">${[5,15,25,45].map(n=>btn('time:'+n,n+'m',timer.minutes===n?'on':'')).join('')}</div></div>`+
    `<div class="row">${btn('timer','Start','primary big')}${btn('reset',icon('reset'),'soft square','Reset timer')}</div>`+
    (focus?btn('room:library',icon('book')+'Open library'):!rest?btn('chat',icon('chat')+'Room chat'):'')
    tick()
  }
}
function cafeTitle(){return space==='cafe'?'Coffee break':'Lounge break'}
const timer={minutes:25,left:1500,end:0}
function setTime(m){
  Object.assign(timer,{minutes:m,left:m*60,end:0});renderPanel()
}
function tick(){
  if(timer.end){
    timer.left=Math.max(0,Math.ceil((timer.end-Date.now())/1000))
    if(!timer.left){timer.end=0;beep(830);notify('Time is up!')}
  }
  if($('clock')){
    $('clock').textContent=[Math.floor(timer.left/60),timer.left%60].map(v=>String(v).padStart(2,'0')).join(':')
    const toggle=document.querySelector('[data-do="timer"]')
    toggle.innerHTML=timer.end?icon('pause')+'Pause':icon('play')+(timer.left&&timer.left<timer.minutes*60?'Resume':'Start')
  }
}
setInterval(tick,500)
function books(){
  $('books').innerHTML=materials.map((m,i)=>(collection==='All'||m.level===collection)&&(m.title+m.tag+m.level).toLowerCase().includes(query.toLowerCase())?
    btn('read:'+i,`<i class="file">${m.file?'PDF':icon('book')}</i><span>${esc(m.title)}<small>${esc(m.level)} · ${m.file?m.pages+' pages':esc(m.tag)}</small></span>`,'book'):'').join('')||'<p>No matching material.</p>'
}
let currentBook=0, page=1, zoom=1
function pageView(){
  const m=materials[currentBook]
  page=Math.min(m.pages,Math.max(1,Math.round(page)||1))
  const src='materials/pages/a'+m.file.match(/\d+/)[0]+'-'+String(page).padStart(String(m.pages).length,'0')+'.jpg'
  $('sheet').src=src
  $('sheet').alt=m.title+' · Page '+page
  $('sheet').style.width=zoom*100+'%'
  $('paper').scrollTo(0,0)
  $('page').value=page
  $('prev').disabled=page<=1
  $('next').disabled=page>=m.pages
}
function openDialog(id,title,html,cls=''){
  modal=id;dialog.className=cls
  dialog.innerHTML=`<div class="row"><h2>${esc(title)}</h2>${btn('close',icon('close'),'plain square','Close')}</div>`+html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function closeDialog(){modal='';dialog.close()}
function spaces(){
  openDialog('spaces','What would you like to do?',`<div class="choices">${Object.keys(rooms).map((k,i)=>btn('room:'+k,art(k,54)+`<b>${rooms[k]}</b><small>${purposes[i]}</small>`,'choice')).join('')}</div>${btn('profile',icon('edit')+'Customise my avatar','soft block')}`,'large')
}
function auth(mode){
  const login=mode==='login'
  openDialog('auth',login?'Welcome back':'Create your account',`<p>${state.hosted?(login?'Continue on this device with your saved avatar, coins and builds. This moves your active session here.':'Save your avatar, coins and game progress across devices. Choose a nickname and a unique password.'):login?'Log in to continue learning.':'Unlock all five games, save your builds and earn outfits.'}</p><form id="auth" data-mode="${mode}">
    <label>Username<input name="name" autocomplete="username" placeholder="Choose a nickname" pattern="[a-zA-Z0-9_]{3,18}" required maxlength="18"></label>
    <label>Password<input type="password" name="password" autocomplete="${login?'current':'new'}-password" minlength="8" required maxlength="100" placeholder="At least 8 characters"></label>
    <div class="error" role="alert"></div><button class="primary big">${login?'Log in':'Sign up'}</button></form>`+btn(login?'register':'login',login?'New here? Sign up':'Already registered? Log in','link block'))
}
function invite(){
  const {code,me,members,requests,invites,waiting,run}=state
  const response=(p,type)=>`<div class="friend">${type==='in'?p.host+' invited you':p.name+' wants to join'}${btn('yes:'+type+':'+(p.code||p.id),'Accept','primary small')}${btn('no:'+type+':'+(p.code||p.id),icon('close'),'plain','Decline')}</div>`
  const codeForm=(act,txt,submit)=>`<form class="join" data-act="${act}"><input name="id" required minlength="6" maxlength="6" placeholder="${txt}" aria-label="${txt}"><button class="soft">${submit}</button></form>`
  openDialog('invite','Team room',`${state.hosted?'<p>Play together on up to five devices. Each player needs a separate account or guest session.</p>':''}<div class="codes">${[['Room code',code],['Your player ID',me.id]].map(([name,id])=>btn('copy:'+id,`<small>${name}</small><b>${id} ${icon('copy',15)}</b>`,'code')).join('')}</div>
    ${requests.map(p=>response(p,'out')).join('')}${invites.map(p=>response(p,'in')).join('')}
    ${members.map((p,i)=>`<div class="friend">${portrait(p.look,35)}<b>${p.name}${me.id===p.id?' (you)':''}</b><small>${i?'Player':'Host'}</small>${i&&host()?btn('remove:'+p.id,'Remove','link'):''}</div>`).join('')}
    ${!run&&host()&&members.length<5?`<p>Share your room code with friends, or invite them using their player ID.</p>${codeForm('invite','Friend’s player ID','Invite')}`:''}
    ${members.length===1&&!run?`<p>Have a room code?</p>${codeForm('request','Room code','Request to join')}`:''}
    ${waiting.map(id=>btn('cancel:'+id,'Request pending · Cancel '+id,'link')).join('')}
    ${members.length>1?btn('leave','Leave team','soft block'):''}`)
}
function swatches(action,colors,val){
  return `<div class="swatch">${colors.map((c,i)=>btn(action+':'+i,i===val?icon('check',16):'','dot',action+' '+(i+1)).replace('class="dot"',`class="dot" style="background:${c}"`)).join('')}</div>`
}
function profile(){
  const me=state.me
  openDialog('profile',me.name+' · Avatar',`<div class="portrait">${portrait(look,142,true)}</div>
    <strong>Skin tone</strong>${swatches('skin',tones,look[0])}
    <strong>Hair</strong>${swatches('hair',hairs,look[1])}
    <strong>Outfit · ${outfits[look[2]]}</strong>
    <div class="swatch">${shirts.map((c,i)=>btn('shirt:'+i,!cost[i]||me.owned&(1<<i)?(i===look[2]?icon('check',16):''):icon('lock',15),'dot',outfits[i]).replace('class="dot"',`class="dot" style="background:${c}"`)).join('')}</div>
    ${state.hosted&&me.registered?'<p>Your avatar, coins and progress are saved to your cloud account.</p>':''}
    ${btn('save','Save avatar','primary big')}${me.registered?btn('logout','Log out','link block'):'<p>Sign up to keep your custom avatar.</p>'}`)
}
function rewards(){
  const me=state.me
  openDialog('rewards','Rewards',`<div class="row">${money(me.coins)}${btn('leaders',icon('trophy',17)+'Leaderboard','link')}</div>
    <p>Finish a build for 10 coins. Each part you solve earns 5 more. Solve at least one part with no mistakes for a 5 coin bonus. Coins are for outfits only.</p>
    <div class="choices">${cost.map((n,i)=>n?btn('buy:'+i,portrait([me.look[0],me.look[1],i],92,true)+`<b>${outfits[i]}</b>`+(me.owned&(1<<i)?'Wear outfit':money(n)),'choice'):'').join('')}</div>`)
}
function confirmAction(title,act,caption){
  openDialog('confirm',title,`<p>${caption}</p>`+btn(act,'Continue','primary big')+btn('close','Cancel','link block'))
}
async function changeSpace(key){
  if(state.run?.step===3){
    if(host())await api('end')
    else return confirmAction('Return to your own room?','private:'+key,'Your completed build will stay in My builds. This leaves the team.')
  }else if(state.run){
    if(host())return confirmAction('End this challenge?','switch:'+key,'Unfinished work will be lost for everyone in the room.')
    return confirmAction('Leave this challenge?','private:'+key,'Your teammates can keep building.')
  }
  if(['study','library'].includes(key)&&state.members.length>1){confirmAction('Enter private space?','private:'+key,'Entering this space leaves your current team.');return}
  if(key!==space&&!timer.end&&timer.left===timer.minutes*60){
    timer.minutes=key==='study'?25:key==='bedroom'?15:5;timer.left=timer.minutes*60
  }
  space=key;chatOpen=false;focusMode=false;closeDialog();render()
  if(privateRoom())api('private').catch(e=>notify(e.message))
  window.scrollTo(0,0)
}

async function act(data){
  const [d,key,id]=data.split(':'),n=Number(key),me=state.me
  switch(d){
    case 'close':closeDialog();break
    case 'spaces':spaces();break
    case 'room':await changeSpace(key);break
    case 'private':await api('leave');await changeSpace(key);break
    case 'switch':await api('end');await changeSpace(key);break
    case 'sound':muted=!muted;beep();renderControls();break
    case 'wide':focusMode=!focusMode;render();break
    case 'profile':look=me.look.slice();profile();break
    case 'skin':case 'hair':case 'shirt':
      if(d==='shirt'&&cost[n]&&!(me.owned&(1<<n))){rewards();return}
      look[['skin','hair','shirt'].indexOf(d)]=n;profile();break
    case 'save':await api('look',{look});closeDialog();notify('Avatar updated');break
    case 'login':case 'register':auth(d);break
    case 'logout':await api('logout');closeDialog();break
    case 'chat':chatOpen=!chatOpen;unread=0;renderControls();renderChat();if(chatOpen)$('say').elements.text.focus();break
    case 'send':$('say').requestSubmit();break
    case 'team':team=true;renderPanel();break
    case 'solo':if(state.members.length>1){act('leave');return}team=false;renderPanel();break
    case 'leave':confirmAction('Leave this team?','leaveok','You will return to a solo room.');break
    case 'leaveok':await api('leave');closeDialog();break
    case 'invite':case 'join':invite();window.dispatchEvent(new Event('team-open'));if(d==='join')dialog.querySelector('[data-act="request"] input')?.focus();break
    case 'copy':try{await navigator.clipboard.writeText(key);notify('Copied '+key)}catch{notify('Code '+key)}break
    case 'yes':case 'no':await api('respond',{id,invite:key==='in',accept:d==='yes'});if(d==='yes')closeDialog();else invite();break
    case 'remove':case 'cancel':await api(d,{id:key});invite();break
    case 'pick':
      if(n>1&&!me.registered){auth('register');return}
      await api('select',{game:n,level:state.level});break
    case 'start':
      if(!host()){notify('The room host starts the game.');return}
      if(team&&state.members.length===1)return act('invite')
      if(!(classicStudent.premium>Date.now())&&!entriesLeft(classicStudent))return classicLimit()
      beep(460);await api('start');break
    case 'stop':confirmAction('End the challenge?','done','Unfinished work will be lost for everyone in the room.');break
    case 'done':await api('end');closeDialog();window.scrollTo(0,0);break
    case 'answer':{
      if(lockedRun)return classicLimit()
      const {id,step}=state.run
      const result=await api('answer',{run:id,step,answer:n,color})
      if(result.run?.step===step){notify('Try again. Check the hint.');beep(220)}
      break
    }
    case 'color':color=n;renderPanel();break
    case 'timer':
      if(timer.end){tick();timer.end=0}
      else timer.end=Date.now()+(timer.left||timer.minutes*60)*1000
      tick();break
    case 'reset':setTime(timer.minutes);break
    case 'time':setTime(n);break
    case 'page':page+=n;pageView();break
    case 'zoom':zoom=zoom===1?1.5:zoom===1.5?2:1;pageView();break
    case 'read':{
      const m=materials[n]
      if(m.file&&/^accenture\d+\.pdf$/.test(m.file)){
        currentBook=n;page=1;zoom=1
        openDialog('reader',m.title,`<div class="paging">
          <button class="soft" id="prev" data-do="page:-1" aria-label="Previous page">←</button>
          <input id="page" type="number" aria-label="Page" min="1" max="${m.pages}"> / ${m.pages}
          <button class="soft" id="next" data-do="page:1" aria-label="Next page">→</button>
          ${btn('zoom',icon('search',18),'soft square','Zoom')}
          <a href="materials/${m.file}" target="_blank" rel="noopener">PDF ↗</a></div>
          <div id="paper"><img id="sheet"></div>`,'reader')
        pageView()
      }else openDialog('reader',m.title,m.file?`<a href="materials/${m.file}" target="_blank" rel="noopener">Open PDF in a new tab ↗</a><iframe title="${esc(m.title)}" src="materials/${m.file}"></iframe>`:`<article>${esc(m.text)}</article>`,'reader')
      break
    }
    case 'projects':
      history=(await api('library')).builds
      openDialog('projects','My builds',`<p>${me.registered?'Your 50 most recent builds.':'Guest projects last for this session.'}</p>`+(history.map((b,i)=>btn('review:'+i,art(games[b.game][2],48)+`<span>${games[b.game][0]}<small>${levels[b.level]} · ${new Date(b.created).toLocaleDateString()}</small></span>`+money('+'+b.reward),'book')).join('')||'<p>Complete your first game to save a 3D model here.</p>')+btn('room:game','Game Room','primary big'))
      break
    case 'review':{
      const b=history[n]
      openDialog('review',games[b.game][0],'<canvas id="review" width="800" height="650" tabindex="0"></canvas><p>Drag to rotate your model.</p>'+btn('projects','Back to builds'),'large')
      showModel($('review'),b.game,b.colors);break
    }
    case 'rewards':rewards();break
    case 'buy':
      if(!me.registered){auth('register');return}
      if(!(me.owned&(1<<n))){
        if(cost[n]>me.coins){notify(`Earn ${cost[n]-me.coins} more coins to unlock this outfit.`);return}
        confirmAction('Unlock '+outfits[n]+'?','buyok:'+n,'Spend '+cost[n]+' virtual coins on this outfit.');return
      }
      look=me.look.slice();look[2]=n;profile();break
    case 'buyok':await api('buy',{item:n});await act('buy:'+n);break
    case 'ranking':
      await api('ranking',{listed:!me.listed})
      return act('leaders')
    case 'leaders':{
      const {leaders}=await api('ranks')
      const visibility=state.hosted&&me.registered?
        `<p>${me.listed?'Your nickname, avatar and score can appear in the public top 10.':'Your score is private. Join to show your nickname, avatar and score in the public top 10.'}</p>`+
          btn('ranking',me.listed?'Hide my score':'Join leaderboard','soft block'):''
      openDialog('leaders','Leaderboard','<p>Top builders by total coins earned</p>'+
        (leaders.map((u,i)=>`<div class="friend">${i+1}${portrait(u.look)}<b>${esc(u.name)}</b>${money(Number(u.earned))}</div>`).join('')||
          '<p>No scores on the board yet.</p>')+visibility+btn('rewards','Back to rewards','link block'))
      break
    }
  }
}
dialog.addEventListener('close',()=>{modal='';dialog.innerHTML=''})
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-do]')
  if(target&&state)act(target.dataset.do).catch(err=>notify(err.message))
})
document.addEventListener('change',async e=>{
  if(e.target.id==='page'){page=Number(e.target.value);pageView()}
  if(e.target.id==='level'){
    try{await api('select',{game:state.game,level:Number(e.target.value)})}catch(err){notify(err.message);renderPanel()}
  }
  if(e.target.id==='collection'){collection=e.target.selectedOptions[0].textContent;books()}
})
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;books()}})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const f=e.target,fields=Object.fromEntries(new FormData(f))
  try{
    if(f.id==='auth'){
      f.querySelector('button').disabled=true
      await api(f.dataset.mode,fields)
      if(state.run||state.members.length>1)closeDialog();else spaces()
    }else if(f.id==='say'){
      if(!fields.text.trim())return
      await api('chat',fields);f.reset();f.elements.text.focus()
    }else if(f.dataset.act){
      await api(f.dataset.act,fields)
      notify(f.dataset.act==='invite'?'Invitation sent':'Request sent');f.reset()
    }
  }catch(err){
    if(f.id==='auth'){f.querySelector('button').disabled=false;f.querySelector('.error').textContent=err.message}
    else notify(err.message)
  }
})
async function init(){
  $('logo').innerHTML=brandMark()
  if(location.protocol==='file:'){
    $('panel').innerHTML='<h2>Start Step By Step Study</h2><p>Use the launcher in this folder to start the local server.</p><a href="http://127.0.0.1:3210/">Open Step By Step Study</a>'
    return
  }
  $('panel').innerHTML='<h2>Opening your room…</h2>'
  classicStudent=(await api('portal',{op:'me'})).profile
  if(!classicStudent){location.replace('/#login');return}
  await api('hello')
  if(state.hosted)watchRoom()
  else{
    const stream=new EventSource('/events')
    stream.onmessage=e=>{queue=queue.then(()=>update(JSON.parse(e.data))).catch(err=>notify(err.message))}
    stream.onerror=()=>notify('Reconnecting to the room…')
  }
  materials=await fetch('/materials/catalog.json').then(r=>r.json())
  if(space==='library')renderPanel()
}
init().catch(e=>{
  if(state)return notify(e.message)
  $('panel').innerHTML='<h2>Connection interrupted</h2><p>Reconnect to open your saved room.</p><button id="retry" class="primary big">Try again</button>'
  $('retry').onclick=()=>location.reload()
})
