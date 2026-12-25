'use strict'
const selectOptions=(list,i)=>list.map((v,n)=>`<option value="${n}" ${i===n?'selected':''}>${v}</option>`).join('')
const menu=[
  ['home','Home','home'],['campus','Virtual Campus','map'],['rooms','Live Rooms','door'],['games','Games','game'],['tutor','AI Tutor','robot'],['books','E-Books','book'],['rewards','Rewards','gift'],['progress','My Progress','bars'],['leaders','Leaderboard','trophy'],['friends','Friends','users'],['plans','Plus plans','star'],['settings','Settings','gear']
]
const publicPages=['home','campus','rooms','games','tutor','books','plans']
const navigation=()=>account?menu:menu.filter(([id])=>publicPages.includes(id))
const money=n=>`${art('coin',21)} ${n.toLocaleString('en-IN')}`
let localKey=''
function initialProfile(){return {points:1240,earned:1240,shirt:3,books:[],events:[],stats:{},name:'Vidya',motion:true}}
let profile=initialProfile()
learners[3]=profile.name
const fullName=()=>esc(account?.full||profile.name)
const avatar=i=>`<span class="avatar av${i}">${student(i)}</span>`
const logo=()=>btn('go:home',brandMark(),'brand','StepByStepStudy home')
let cleanup=()=>{},route='home',dailyTab=0
function save(){
  try{localStorage.setItem(localKey,JSON.stringify(profile))}catch{toast('This browser can only keep progress until you close the page.')}
}
function award(label,value,topic){
  profile.points+=value
  profile.earned+=Math.max(0,value)
  profile.events.unshift({label,value,at:Date.now()})
  profile.events=profile.events.slice(0,40)
  if(topic!==undefined){
    const record=profile.stats[topic]??={attempts:0,wins:0}
    record.attempts++
    if(value>0)record.wins++
  }
  save()
}
function go(key){
  modal.close()
  if(location.hash==='#'+key)render()
  else location.hash=key
}
function demo(){return '<span class="demo">Local demo</span>'}
function shell(body){
  const side=`<aside id="sidebar">${logo()}<nav aria-label="StepByStepStudy">${navigation().map(([id,name,glyph],i)=>`${i===9?'<hr>':''}${btn('go:'+id,icon(glyph)+name,route===id?'active':'','',route===id?'aria-current="page"':'')}`).join('')}</nav>
    ${account?btn('go:progress',`${avatar(3)}<span><b>${esc(profile.name)}</b><small>Level ${level()} · ${profile.points.toLocaleString()} pts</small></span>`,'sideUser'):''}</aside>`
  const tools=account?btn('alerts',icon('bell',22),'square bell','Notifications')+btn('go:progress',avatar(3)+`<b>${esc(profile.name)}</b>`+icon('down',16),'userBtn','View profile'):
    '<a href="#login">Sign in</a><a href="#signup" class="primary">Sign up</a>'
  const bar=`<div class="topbar">${btn('menu',icon('menu'),'square mobile','Open navigation')}${logo()}
  <form id="searchForm">${icon('search',19)}<input type="search" id="search" placeholder="Search for topics, exams, or subjects..." autocomplete="off" aria-label="Search StepByStepStudy"><div id="results" hidden></div></form>
  <div class="tools${account?'':' guestTools'}">${tools}</div></div>`
  app.innerHTML=side+btn('menu','','scrim','Close navigation')+`<div class="mainCol">${bar}<main tabindex="-1" id="content">${account?.notice?`<p class="announcement">${esc(account.notice)}</p>`:''}${body}</main></div>`
}
function levelProgress(){return 760+profile.earned-1240}
function level(){return 5+Math.floor(levelProgress()/2000)}
function levelBar(){
  const points=levelProgress()%2000
  return `<div class="row"><small>Level ${level()} · Learner</small><small>${points.toLocaleString()} / 2,000</small></div><progress max="2000" value="${points}" aria-label="Level progress"></progress>`
}
const shortcuts=[
  ['users','Live Multiplayer','Play with friends at a four-seat table','go:live-0-0','violet'],
  ['game','Solo Play','Try a quiz at your own pace','go:games','ocean'],
  ['robot','AI Tutor','Review answers and examples','go:tutor','jade'],
  ['book','E-Books','Browse study guides by subject','go:books','amber'],
  ['calendar','Daily Challenge','Take on today’s questions','go:solo-4','berry']
]
const subjectList=[['Mathematics',1,1],['Physics',2,2],['Chemistry',2,7],['Biology',3,3],['English',1,8],['Geography',4,10],['Computer Science',0,0],['Python',0,6]]
const exams=[['JEE',2,2],['NEET',3,3],['UPSC',4,4],['SSC',4,11],['Railway',4,10],['Banking',4,11]]
function home(){
  const chips=(list)=>list.map(([label,h,t],i)=>btn(`go:room-${h}-${t}`,label,'chip chip'+i)).join('')
  const greeting=account?`Hello, ${esc(profile.name)}!`:'StepByStepStudy'
  return `<div class="heroRow">
    <section class="hero"><div>
      <span class="eyebrow"><span>${greeting}</span></span>
      <h1>Learn together.<br>Grow <em>step by step.</em></h1>
      <p>${account?'Pick up a quiz, join a room or check your rewards.':'Join online study rooms and play maths and coding quizzes with friends.'}</p>
      ${btn('go:campus','Explore Campus'+icon('arrow',18),'primary')}
    </div></section>
    ${account?`<section class="scoreBox"><div class="stat">${art('gold',48)}<span><small>Total Points</small><strong>${profile.points.toLocaleString()}</strong></span></div>${levelBar()}${btn('go:rewards','View Rewards '+icon('arrow',16),'soft')}</section>`:
      `<section class="quickStart"><div class="stat"><span class="timerMark">${icon('focus',32)}</span><div><small>60 SECONDS</small><h2>Quick Quiz</h2></div></div><p>How many questions can you solve in a minute?</p>${btn('go:solo-0','Play now '+icon('arrow',17),'primary')}</section>`}</div>
    <div class="shortcutGrid">${shortcuts.map(([glyph,title,desc,action,cls])=>
      btn(action,`<span class="shortcutIcon">${icon(glyph,25)}</span>${icon('arrow',17)}<strong>${title}</strong><span>${desc}</span>`,'shortcut '+cls)
    ).join('')}</div>
    <div class="row sectionTitle"><h2>Explore Study Rooms</h2>${btn('go:rooms','View all '+icon('arrow',16),'link')}</div>
    <div class="previews">${[1,2,3,0].map(i=>preview(i)).join('')}</div>
    ${passBanner()}<div class="interest"><section><h2>Trending Subjects</h2><div class="chips">${chips(subjectList)}</div></section>
    <section><h2>Popular Exams</h2><div class="chips examChips">${chips(exams)}${btn('go:rooms','More '+icon('arrow',14),'chip')}</div></section></div>`
}
function scenery(index){return `background-position:${index%2*100}% ${Math.floor(index/2)*50}%`}
function preview(i){
  return btn(`go:room-${i}-${halls[i][5][0]}`,`<div class="scenery" style="${scenery(i)}"></div><span>${icon(halls[i][3])}${halls[i][0]} ${icon('arrow',17)}</span>`,'preview')
}
function roomsPage(){
  return `<div class="row wrap"><h1>Choose Your Room</h1>${btn('go:campus',icon('map')+'Walk around campus','primary')}</div>
    <p class="sub">Select a stream or subject to start a four-seat study session.</p>
    ${trialNote()}
    <div class="halls">${[1,2,3,4,0,5].map(i=>{
      const [name,tag,desc,glyph,color]=halls[i]
      return btn(`go:room-${i}-${halls[i][5][0]}`,`<span style="color:${color}">${icon(glyph,29)}${name}</span><b>${tag}</b><small>${desc}</small>`,'hall','',`style="--color:${color}"`)
    }).join('')}</div>
    <h2 class="sectionTitle">Popular Subjects</h2><div class="subjects">${subjectList.map(([name,h,t],i)=>btn(`go:room-${h}-${t}`,`<span class="symbol chip${i}">${['√x','⚡','H₂','DNA','Aa','◎','&lt;/&gt;','Py'][i]}</span>${name}`,'subject')).join('')}</div>
    <h2 class="sectionTitle">Recommended for You</h2><div class="previews">${[2,3,4,0].map(preview).join('')}</div>
    <div class="panel simple row wrap"><div><h3>Play on separate devices</h3><p>Sign in and join a room. Each player controls one buzzer.</p></div>${btn('go:live-0-0','Play online '+icon('arrow',17),'primary')}</div>`
}
function settingsPage(){
  return `<h1>Settings</h1><section class="panel simple"><h2>My avatar</h2>
  <form id="prefs"><div class="userPreview">${avatar(3)}<strong>${esc(profile.name)}</strong></div>
  <div class="entryGrid">${account.email?'':personalFields()}${studyFields(account)}${account.email?'':permissionField()}</div>
  <fieldset><legend>Outfit colour</legend>${clothes.map((c,i)=>`<label class="swatch" style="--shade:${c}"><input type="radio" name="shirt" value="${i}" ${profile.shirt===i?'checked':''} aria-label="${['Blue','Pink','Teal','Golden','Purple','Red'][i]}"><span></span></label>`).join('')}</fieldset>
  <label class="check"><input name="motion" type="checkbox" ${profile.motion?'checked':''}> Animate campus and classmates</label>
  <button class="primary">Save changes</button></form></section>
  <section class="panel simple"><h2>Account</h2><p>${esc(account.email||'Complete your profile above.')} · ${account.benefits.length?'Book plan active until '+new Date(account.premium).toLocaleDateString():'Free plan'}</p><p>Practice points stay on this device. Your avatar settings and book plan follow your account.</p><div class="row wrap">${btn('signOut','Sign out','leave')}</div>
  <div class="row wrap">${btn('go:plans','My orders & plans','soft')}<a href="classic.html">Open StepByStepStudy Classic for accounts and teams</a>${btn('resetDemo','Reset demo profile','soft')}</div></section>`
}
function search(q){
  const items=[...navigation(),...subjectList.map(([name,h,t])=>[`room-${h}-${t}`,name,'book']),...exams.map(([n,h,t])=>[`room-${h}-${t}`,n,'school']),...halls.map((h,i)=>[`room-${i}-${h[5][0]}`,h[0],h[3]]),...books.map(([name],i)=>['books',name,'book']),['room-0-0','Java Programming','rover'],['room-1-9','Trigonometry','school']]
  return items.filter(([,name])=>name.toLowerCase().includes(q.trim().toLowerCase())).slice(0,7)
}
async function render(resuming=false){
  cleanup();cleanup=()=>{}
  modal.close()
  app.classList.remove('expanded')
  document.documentElement.classList.toggle('still',!profile.motion)
  const [key,a,b,g,n]=location.hash.slice(1).split('-')
  route=key||'home'
  if(route==='admin'){location.replace('/admin');return}
  const authPage=['signup','login','forgot','reset'].includes(route)
  const privatePage=['solo','room','live','practice','progress','friends','leaders','rewards','settings'].includes(route)
  if(route==='reset'||(!account&&(authPage||privatePage))){
    if(privatePage)sessionStorage.setItem('studyReturn',location.hash.slice(1))
    gate()
    window.scrollTo(0,0)
    $('content').focus({preventScroll:true})
    return
  }
  if(!account)sessionStorage.removeItem('studyReturn')
  if(!account&&!publicPages.includes(route))route='home'
  const views={home,plans:plansPage,practice:practicePage,rooms:roomsPage,settings:settingsPage,campus:campusPage,games:gamesPage,tutor:tutorPage,progress:progressPage,books:booksPage,rewards:booksPage,leaders:leaderPage,friends:friendsPage}
  document.title=!account&&route==='home'?'StepByStepStudy | Online Study Rooms and Maths Quizzes':`StepByStepStudy • ${menu.find(m=>m[0]===route)?.[1]||'Study session'}`
  const validRoom=Array.isArray(halls[a])&&halls[a][5].includes(+b)
  const validSolo=/^[0-4]$/.test(a)||(a==='5'&&Array.isArray(topics[b]))
  if((route==='room'&&validRoom)||(route==='solo'&&validSolo)){
    // A reload resumes the current entry. Replays and hash navigation start new visits.
    const entry=account.actor+location.hash
    if(!hasPlus()&&!(resuming===true&&history.state?.freeEntry===entry)){
      const ticket=resuming===true&&history.state?.pending===entry?history.state.ticket:trialTicket()
      history.replaceState({pending:entry,ticket},'')
      let cancelled=false
      cleanup=()=>{cancelled=true}
      app.innerHTML='<main class="centered" role="status">Checking your entry…</main>'
      try{
        const allowed=await enterTrial(account,'visit',ticket)
        if(cancelled)return
        if(!allowed)return showEntryLimit()
        history.replaceState({freeEntry:entry},'')
      }catch(e){
        if(!cancelled)app.innerHTML=`<main class="centered"><p role="alert">${esc(e.message)}</p>${btn('retryEntry','Retry','primary')} ${btn('go:home','Home','soft')}</main>`
        return
      }
    }
    const level=Curriculum.valid(+g)?+g:defaultLevel()
    cleanup=route==='room'?desk(+a,+b):a==='3'?codeSolo(/^\d+$/.test(b)?+b:null,level,resuming===true):
      solo(+a,Array.isArray(topics[b])?+b:null,level,Curriculum.lengths.includes(+n)?+n:10)
  }
  else if(route==='live'&&validRoom){
    if(!hasPlus()&&!entriesLeft(account)&&!readTrial(account).live)return showEntryLimit()
    cleanup=onlineDesk(+a,+b,g==='race')
  }
  else{
    if(!Object.hasOwn(views,route))route='home'
    shell(views[route]())
    if(route==='plans'||route==='practice')cleanup=membershipView(route)
    if(route==='games')bindQuestionPanel()
    if(route==='campus')cleanup=walk()
    if(route==='tutor')initTutor()
    if(account&&(route==='books'||route==='rewards'))refreshGuides()
  }
  window.scrollTo(0,0)
  $('content')?.focus({preventScroll:true})
}
document.addEventListener('input',e=>{
  if(e.target.id==='search'){
    const q=e.target.value
    $('results').hidden=!q.trim()
    $('results').innerHTML=search(q).map(([id,name,glyph])=>btn('go:'+id,icon(glyph)+name)).join('')||'<p>No matching topics.</p>'
  }
  if(e.target.name==='shirt'){
    const prev=profile.shirt
    profile.shirt=+e.target.value
    document.querySelector('.userPreview .avatar').outerHTML=avatar(3)
    profile.shirt=prev
  }
})
document.addEventListener('submit',e=>{
  if(e.target.id==='prefs'){
    e.preventDefault()
    savePrefs(e.target)
  }
  if(e.target.id==='searchForm'){
    e.preventDefault()
    if($('search').value.trim())$('results').querySelector('button')?.click()
  }
})
document.addEventListener('click',e=>{
  if(!account&&e.target.closest('.guestTools a')&&route!=='home')sessionStorage.setItem('studyReturn',route)
  if(e.target.closest('.skip')){e.preventDefault();$('content').focus();return}
  if(!e.target.closest('#searchForm')&&$('results'))$('results').hidden=true
  const button=e.target.closest('[data-action]')
  if(!button)return
  const [action,key]=button.dataset.action.split(':')
  switch(action){
    case 'go':go(key);break
    case 'retryEntry':render(true);break
    case 'access':sessionStorage.setItem('studyReturn',key);go('login');break
    case 'close':modal.close();break
    case 'resetDemo':popup('Reset local demo?',`<p>This clears this browser’s demo purchases, points, preferences and progress. The original accounts and study files stay untouched.</p>${btn('resetConfirmed','Reset this demo','primary')} ${btn('close','Cancel','soft')}`);break
    case 'resetConfirmed':localStorage.removeItem(localKey);useProfile(account);render();toast('Demo profile reset.');break
    case 'signOut':logoutStudy().catch(e=>toast(e.message));break
    case 'menu':app.classList.toggle('expanded');break
    case 'alerts':popup('Notifications',`<p>Today’s challenge is ready. Solve three questions to collect points.</p>${btn('go:solo-4','Play daily challenge','primary')}`);break
    default:pageAction(action,key)
  }
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if($('results'))$('results').hidden=true
    app.classList.remove('expanded')
  }
})
window.addEventListener('hashchange',()=>render())
bootCampus()
