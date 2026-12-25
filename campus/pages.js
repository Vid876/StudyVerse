'use strict'
let category=0,progressTab=0,tutorTopic=9,tutorLevel=1
const filters=(items,action,index)=>`<div class="tabs">${items.map((label,i)=>btn(action+':'+i,label,'','',`aria-pressed="${index===i}"`)).join('')}</div>`
function gamesPage(){
  return `<h1>Game Modes</h1><p class="sub">Play solo or share the desk with friends.</p>
  ${trialNote()}
  <div class="modeGrid">${modes.map(([name,desc,glyph],i)=>btn(i===1?'go:live-0-0':'go:solo-'+i,`${icon(glyph,44)}<h3>${name}</h3><small>${desc}</small><b>Play</b>`,'mode')).join('')}</div>
  <h2 class="sectionTitle">Subject Master</h2><div class="subjects">${subjectList.map(([name,,t])=>btn('go:solo-5-'+t,icon('medal',25)+name,'subject')).join('')}</div>
  <h2 class="sectionTitle">Group study</h2><div class="previews">${[0,1,2,3].map(preview).join('')}</div>`
}
function solo(mode,t){
  const daily=Math.floor(Date.now()/86400000)
  let bank=mode===3?[0,6]:mode===4?[daily%topics.length]:t!==null?[t]:mixed(topics.map((_,i)=>i))
  const tasks=bank.flatMap(i=>[0,1,2].map(n=>question(i,n))).slice(0,mode===0?10:mode===2?15:6)
  let pos=0,lives=3,points=0,end=performance.now()+60000,active=true,answered=false,correct=0
  app.innerHTML=`<main id="content" tabindex="-1" class="playScene solo"><div class="nightBar">${logo()}${btn('go:games',icon('back')+'Solo Play','nightBack')}${demo()}<span id="wallet">${money(profile.points)}</span></div>
  <div class="soloLayout"><nav>${modes.map(([name,,glyph],i)=>btn(i===1?'go:live-0-0':'go:solo-'+i,icon(glyph)+name,i===mode?'selected':'')).join('')}</nav><section id="quiz"></section></div></main>`
  const quiz=$('quiz')
  function finish(){
    active=false
    history.replaceState(null,'')
    quiz.innerHTML=`<div class="centered">${art('gold',80)}<h1>${mode===2&&!lives?'Out of lives':mode===0&&performance.now()>=end?'Time’s up':'Session complete!'}</h1><p>${correct} correct · +${points} points</p>${btn('go:'+location.hash.slice(1),'Play again','primary')}${btn('go:progress','My Progress','soft')}</div>`
  }
  function askNext(){
    if(pos>=tasks.length||!lives)return finish()
    answered=false
    const q=tasks[pos]
    quiz.innerHTML=`<div class="row"><h2>${modes[mode]?.[0]||topics[t][0]}</h2><span id="timer">${mode===2?'♥ '+lives:mode===0?'01:00':''}</span><b>${pos+1} / ${tasks.length}</b></div><progress max="${tasks.length}" value="${pos+1}"></progress>
      <h2>${esc(q.text)}</h2>${q.code?`<pre>${esc(q.code)}</pre>`:''}
      <div class="answers">${q.options.map((s,i)=>`<button><b>${'ABCD'[i]}</b>${esc(s)}</button>`).join('')}</div>
      <p id="feedback" role="status"></p><button class="primary" id="advance" disabled>Next ${icon('arrow')}</button>`
    const options=quiz.querySelectorAll('.answers button')
    options.forEach((button,i)=>button.onclick=()=>{
      if(answered||!active)return
      if(mode===0&&performance.now()>=end)return finish()
      answered=true
      const ok=q.options[i]===q.answer
      if(!ok)lives-=Number(mode===2)
      else correct++
      const earned=ok?10:0
      points+=earned
      award((ok?'Solved ':'Practised ')+topics[q.topic][0],earned,q.topic)
      $('wallet').innerHTML=money(profile.points)
      options.forEach((b,n)=>{b.disabled=true;if(q.options[n]===q.answer)b.classList.add('correct')})
      if(!ok)button.classList.add('incorrect')
      $('feedback').textContent=(ok?'Correct! +10 points. ':'Try this next time. ')+q.why
      $('advance').disabled=false
      if(pos+1===tasks.length||!lives)$('advance').textContent='See result'
    })
    $('advance').onclick=()=>{pos++;askNext()}
  }
  askNext()
  const timer=setInterval(()=>{
    if(mode!==0||!active)return
    const left=Math.ceil((end-performance.now())/1000)
    if(left<=0)finish()
    else $('timer').textContent=left===60?'01:00':'00:'+String(left).padStart(2,'0')
  },200)
  return ()=>clearInterval(timer)
}
function tutorPage(){
  return `<div class="tutorTitle"><div><h1>${icon('robot',32)} AI Tutor</h1><h3>Ask anything, learn everything!</h3><p>Local demo with sample explanations and practice questions.</p></div>${art('robot',108)}</div>
  <div class="tutorGrid"><form class="panel stack" id="tutorConfig"><label>Subject<select id="subject">${selectOptions(topics.map(row=>row[0]+' · '+row[1]),tutorTopic)}</select></label>
    <label>Practice level<select id="level">${selectOptions(['Easy','Medium','Hard'],tutorLevel)}</select></label>
    <button class="primary">Generate Questions</button><p>Choose a level for one, two or three questions.</p></form>
    <section class="panel"><h3>Generated Questions</h3><div id="practice"></div></section>
    <section class="panel"><h3>${icon('robot')} AI Explanation</h3><div id="explain" aria-live="polite"></div>
    <form class="stack" id="askTutor"><input required aria-label="Ask the demo tutor" maxlength="140" placeholder="Ask about this topic"><button class="primary">Ask Another Question</button></form></section></div>`
}
function initTutor(){
  const practice=$('practice'),explain=$('explain')
  function show(){
    const list=Array.from({length:tutorLevel+1},(_,i)=>question(tutorTopic,i,false))
    practice.innerHTML=list.map((q,k)=>`<div class="practice"><b>${k+1}. ${esc(q.text)}</b>${q.code?`<pre>${esc(q.code)}</pre>`:''}${q.options.map((v,i)=>`<button data-q="${k}" data-i="${i}">${'ABCD'[i]}) ${esc(v)}</button>`).join('')}</div>`).join('')
    explain.innerHTML=`<p>${intros[tutorTopic].join(' ')}</p><p>Choose an answer to see the reasoning.</p>`
    practice.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const q=list[+b.dataset.q],ok=q.answer===q.options[+b.dataset.i]
      b.parentElement.querySelectorAll('button').forEach(el=>el.className='')
      b.className=ok?'correct':'incorrect'
      explain.innerHTML=`<p><b>${ok?'Correct!':'The answer is '+esc(q.answer)+'.'}</b></p><p>${esc(q.why)}</p>`
    }
  }
  $('tutorConfig').onsubmit=e=>{
    e.preventDefault();tutorTopic=+$('subject').value;tutorLevel=+$('level').value;show()
  }
  $('askTutor').onsubmit=e=>{
    e.preventDefault()
    const input=e.target.elements[0]
    explain.innerHTML=`<p>${esc(input.value)}</p><p>${esc(peerReply(input.value,tutorTopic))}</p>`
    input.value=''
  }
  show()
}
const historyRows=()=>profile.events.map(item=>`<div class="row event"><span>${esc(item.label)}</span><b>${item.value>0?'+':''}${item.value} pts</b></div>`).join('')||'<p>Complete a quiz or unlock a book to see activity here.</p>'
function guideAccess(i){
  if(books[i][3]===0)return 'Free'
  if(!account)return ''
  if(account.wallet?.kept.includes(i))return 'Saved to account'
  if(profile.books.includes(i))return 'On this device'
  if(hasPlus()&&account.benefits?.includes(i)&&(!account.wallet?.allBooks||account.wallet.until>Date.now()||account.guides?.includes(i)))return 'Included with Plus'
  return ''
}
function booksPage(){
  const reward=route==='rewards'
  const cats=['All','School','Competitive Exams','Programming','Study Material','Unlocked']
  const header=account?`<div class="row wrap"><h1>${reward?'Rewards Store':'E-Books'}</h1><div class="row"><b class="balance">${money(profile.points)}</b>${btn('history','History','soft')}</div></div>
    <p class="sub">Practice points unlock guides on this device. Plus book points save them to your account.</p>`:
    '<h1>E-Books</h1><p class="sub">Browse study guides. Read free titles here or sign in to unlock more with points.</p>'
  return `${header}${walletPanel()}${passBanner()}${filters(account?cats:cats.slice(0,-1),'filter',category)}
    <div class="bookGrid">${books.map(([title,cat,desc,cost,color],i)=>{
      const owned=guideAccess(i)
      if(category&&!(category===5?owned:cats[category]===cat))return ''
      const action=owned?btn('read:'+i,'Read','primary'):account?btn('redeem:'+i,'Get Now','primary'):btn('access:books','Sign in','primary')
      const keep=cost>0&&bookPoints()>=cost&&!account.wallet.kept.includes(i)
      return `<section class="panel bookCard"><div class="cover" style="--cover:${color}">${icon(i===4||i===5?'rover':'book',30)}</div><div><h3>${title}</h3><small>${desc}</small></div><b>${owned||money(cost)}</b>${action}
        ${keep?btn('keep:'+i,'Keep · '+cost+' book points','soft keepGuide'):''}</section>`
    }).join('')||'<p>No books here yet.</p>'}</div>
    ${reward?`<h2 class="sectionTitle">Your Badges</h2>${badges()}`:'<div id="libraryFiles"></div>'}`
}
async function refreshGuides(){
  const start=route
  try{
    const {profile:p}=await portal('me')
    if(!p){clearStudent();render();return}
    if(!account||account.actor!==p.actor||route!==start)return
    account=p
    $('content').innerHTML=booksPage()
    if(start==='books')localLibrary()
  }catch{/* Locally redeemed study guides are still available offline. */}
}
async function localLibrary(){
  if(location.protocol==='file:')return
  const container=$('libraryFiles')
  try{
    const catalog=await fetch('materials/catalog.json').then(r=>r.json())
    const files=catalog.filter(b=>/^[\w-]+\.pdf$/.test(b.file))
    if(files.length)container.innerHTML=`<h2 class="sectionTitle">Local study collection</h2><div class="localBooks">${files.map(b=>`<a href="materials/${b.file}" target="_blank" rel="noopener">${icon('book')}${esc(b.title)} ↗</a>`).join('')}</div>`
  }catch{/* The bundled study guides also work directly from disk. */}
}
function badges(){
  return `<div class="chips">${['Top Scorer','Streak Maintainer','Quiz Master','Learning Ninja'].map((n,i)=>`<span class="chip chip${i}">${icon('medal')}${n}</span>`).join('')}</div>`
}
function progressPage(){
  const pct=[[1,70],[2,55],[7,40],[3,60],[8,80],[0,35],[6,25]]
  const subject=`<section class="panel"><h2>Subject Progress</h2><div class="rings">${pct.map(([i,initial],j)=>{
    const stats=profile.stats[i]
    const n=Math.min(100,initial+(stats?.wins||0)*5)
    return `<div><b class="ring" style="--n:${n}%;--tone:hsl(${(218+j*52)%360} 78% 52%)">${n}%</b><small>${topics[i][0]}</small></div>`
  }).join('')}</div></section>`
  return `<h1>My Progress</h1>${filters(['Overview','Subject-wise','Tests','Achievements'],'progress',progressTab)}
    <section class="panel userSummary"><div class="row">${avatar(3)}<div><h2>${fullName()}</h2>${levelBar()}</div></div>
    <div><small>Total Points</small><b>${money(profile.points)}</b></div><div><small>Streak</small><b>7 Days</b></div><div><small>Rank</small><b>#${ranking(0).findIndex(r=>r.self)+1}</b></div></section>
    <div class="progressBlocks">${progressTab<2?subject:''}${progressTab===0||progressTab===2?`<section class="panel"><h2>Recent Activity</h2>${historyRows()}</section>`:''}${progressTab===3?badges():''}</div>
    <p class="sub">Demo profile with sample starting stats. Each correct answer adds 5% to its subject.</p>`
}
function ranking(period){
  return ['Aarav','Riya','Dev','Simran','Ankit',profile.name].map((name,i)=>({
    name,self:i===5,face:i===5?3:i%3,points:i===5?profile.earned:[2450,2320,2100,2050,1980][(i+period)%5]+period*200
  })).sort((a,b)=>b.points-a.points)
}
function leaderPage(){
  return `<h1>Leaderboard</h1><p class="sub">Sample class rankings · Your local points are included.</p>${filters(['Today','This Week','This Month'],'period',dailyTab)}
  <div class="panel leaders">${ranking(dailyTab).map((r,i)=>`<div class="rankRow ${r.self?'self':''}">${i+1}${avatar(r.face)}<b>${r.self?'You · ':''}${esc(r.name)}</b>${money(r.points)}</div>`).join('')}</div>`
}
function friendsPage(){
  return `<h1>Friends</h1><div class="sub">Invite friends with a room code. ${btn('go:live-0-0','Play online','primary')}<h2 class="sectionTitle">Practice classmates</h2></div><div class="panel">${learners.slice(0,3).map((n,i)=>`<div class="rankRow">${avatar(i)}<b>${n}</b>${btn('go:room-0-0','Study together','soft')}</div>`).join('')}</div>`
}
async function keepBook(i){
  const button=$('confirmKeep'),actor=account.actor
  if(!button||button.disabled)return
  button.disabled=true
  try{
    const {profile:p}=await portal('keepGuide',{book:i})
    if(account?.actor!==actor||p.actor!==actor)return
    account=p
    if(button.isConnected&&modal.open){
      render()
      pageAction('read',i)
    }
    toast('Book saved to your account.')
  }catch(e){
    if(button.isConnected){
      button.disabled=false
      $('keepError').textContent=e.message
    }
  }
}
function pageAction(action,key){
  const i=+key,book=books[i]
  switch(action){
    case 'filter':category=i;render();break
    case 'period':dailyTab=i;render();break
    case 'progress':progressTab=i;render();break
    case 'history':popup('Point history',historyRows());break
    case 'keep':
      if(!account||!book||bookPoints()<book[3])return
      popup(book[0],`<p>Spend ${book[3]} of your ${bookPoints()} book points? You can read this guide on any device after your pass expires. A refund removes this reward.</p>
        <p id="keepError" role="alert"></p>${btn('confirmKeep:'+i,'Save to my account','primary','','id="confirmKeep"')} ${btn('close','Cancel','soft')}`)
      break
    case 'confirmKeep':return keepBook(i)
    case 'redeem':popup(book[0],profile.points<book[3]?'<p>Earn more points to unlock this guide.</p>':`<p>Spend ${book[3]} demo points on this study guide?</p>${btn('unlock:'+i,'Unlock book','primary')}`);break
    case 'unlock':
      if(profile.books.includes(i)||profile.points<book[3])return
      profile.books.push(i);award('Unlocked '+book[0],-book[3]);render()
      pageAction('read',key);break
    case 'read':
      if(!book||!guideAccess(i))return render()
      popup(book[0],book[5].map(n=>`<h3>${topics[n][1]}</h3>${topics[n][2].map(([q,a,,, ,why,code])=>`<details open><summary>${esc(q)}</summary>${code?`<pre>${esc(code)}</pre>`:''}<p><b>${esc(a)}</b> · ${esc(why)}</p></details>`).join('')}`).join('')+btn('go:solo-5-'+book[5][0],'Practise this topic','primary'));break
  }
}
