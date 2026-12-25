'use strict'

let account=null,mailConnected=false
const schoolLevels=['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12']
const higherLevels=['College','Diploma','Graduate','Postgraduate','Other']
const studyGoals=['Maths','Science','English','Hindi','Social Studies','Coding','AI & Machine Learning',
  'Computer Science','General Knowledge','Arts','Algebra','Physics','Chemistry','Biology','Commerce',
  'History','Geography','JEE','NEET','UPSC','SSC','Banking','Railway exams','Still exploring']
function suggestNickname(){
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  const color=pick(['Blue','Gold','Mint','Ruby','Aqua','Coral','Sunny','Silver','Green','Orange'])
  const animal=pick(['Fox','Panda','Tiger','Koala','Owl','Otter','Robin','Falcon','Lynx','Dolphin'])
  return color+animal+Math.floor(10000+Math.random()*90000)
}
async function requestStudy(body){
  const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
  const data=await response.json()
  if(!response.ok){
    if(data.error==='Sign in to continue.'&&account){clearStudent();render()}
    throw Error(data.error||'Could not reach Step By Step Study.')
  }
  return data
}
const portal=(op,fields={})=>requestStudy({action:'portal',op,...fields})
function studyFields(p={},signup=false){
  const levels=list=>list.map(level=>`<option value="${esc(level)}" ${p.grade===level?'selected':''}>${level==='Graduate'?'Graduation':esc(level)}</option>`).join('')
  const extra=p.grade&&![...schoolLevels,...higherLevels].includes(p.grade)?[p.grade]:[]
  const grade=`<label class="schoolLevel">Class or level<select name="grade" required><option value="">Select</option>
    <optgroup label="School">${levels(schoolLevels)}</optgroup>
    <optgroup label="College and beyond">${levels([...higherLevels,...extra])}</optgroup></select></label>`
  if(!signup)return grade+`<label>Study goal<input name="goal" maxlength="120" minlength="2" list="goalList" required placeholder="Choose or type a subject" value="${esc(p.goal||'')}"></label>
    <datalist id="goalList">${studyGoals.map(s=>`<option value="${s}">`).join('')}</datalist>`
  return grade+`<div class="studyPicker">
    <label for="studyGoal">What do you want to study?</label>
    <input id="studyGoal" name="goal" role="combobox" aria-autocomplete="list" aria-controls="goalList" aria-expanded="false"
      autocomplete="off" placeholder="Choose or type a subject" required minlength="2" maxlength="120">
    <div id="goalList" role="listbox" aria-label="Study choices" hidden></div>
  </div>`
}
function personalFields(){
  return `<label>Full name<input name="full" required minlength="2" maxlength="70" autocomplete="name" placeholder="Your full name"></label>
    <label>Email address<input name="email" type="email" required maxlength="160" autocomplete="email" placeholder="you@example.com" list="emailChoices">
    <datalist id="emailChoices"></datalist></label>
    <label>Mobile number <small>(optional)</small><input name="phone" type="tel" autocomplete="tel" maxlength="22" placeholder="Mobile number"></label>
    <label class="studentAge">Age<select name="age" required><option value="">Age</option>${Array.from({length:93},(_,i)=>`<option>${i+8}</option>`).join('')}</select></label>`
}
function permissionField(){
  return `<label class="permission"><input type="checkbox" name="consent" required>
  <span>I agree to the <a href="/privacy.html" target="_blank" rel="noopener">privacy notice</a>. If I’m under 18, I have my parent’s or guardian’s permission.</span></label>`
}
function passwordField(login){
  return `<div class="studentPassword">
    <label for="studentPassword">Password</label>
    <div class="passwordBox"><input id="studentPassword" type="password" name="password" minlength="8" maxlength="100" required
      autocomplete="${login?'current':'new'}-password" placeholder="${login?'Enter your password':'At least 8 characters'}" ${login?'':'aria-describedby="passwordHint"'}>
      <button type="button" id="togglePassword" class="link" aria-controls="studentPassword" aria-label="Show password">Show</button>
    </div>
    ${login?'':'<small id="passwordHint" role="status"></small>'}
  </div>`
}
function gameNameField(){
  const name=suggestNickname()
  return `<div class="gameName wide">
    <div class="row">${icon('game',21)}<span>Friends will see you as <strong id="gameNamePreview">${name}</strong></span>
      <button type="button" class="link" id="changeName" aria-expanded="false" aria-controls="nameEditor">Change</button></div>
    <div id="nameEditor" hidden>
      <label for="gameName">Game name</label>
      <div class="row"><input id="gameName" name="name" autocomplete="off" value="${name}" pattern="[a-zA-Z0-9_]{3,18}" maxlength="18" required aria-describedby="nameHint">
        <button type="button" class="soft" id="suggestName">Suggest one</button></div>
      <small id="nameHint">Use 3–18 letters, numbers or underscores. Keep your real name private.</small>
    </div></div>`
}
function goalSuggestions(value){
  const q=value.trim().toLowerCase()
  const matches=studyGoals.filter(s=>s.toLowerCase().includes(q))
  const first=s=>s.toLowerCase().startsWith(q)
  return [...matches.filter(first),...matches.filter(s=>!first(s))]
}
function setupGoalPicker(){
  const input=$('studyGoal'),list=$('goalList')
  let choices=[],active=-1
  function close(){
    list.hidden=true
    active=-1
    input.setAttribute('aria-expanded','false')
    input.removeAttribute('aria-activedescendant')
  }
  function open(editing=false){
    close()
    choices=!editing&&studyGoals.includes(input.value)?studyGoals:goalSuggestions(input.value)
    if(!choices.length)return // A learner can also enter a custom goal.
    list.innerHTML=choices.map((s,i)=>`<div id="goal${i}" data-index="${i}" role="option" aria-selected="false">${esc(s)}</div>`).join('')
    list.hidden=false
    list.scrollTop=0
    input.setAttribute('aria-expanded','true')
  }
  function select(index){
    input.value=choices[index]
    input.setCustomValidity('')
    close()
  }
  input.onfocus=input.onclick=()=>open()
  input.oninput=()=>open(true)
  input.onblur=close
  list.onmousedown=e=>e.preventDefault()
  list.onclick=e=>{
    const option=e.target.closest('[role=option]')
    if(option)select(+option.dataset.index)
  }
  input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.key==='Escape'&&!list.hidden){e.preventDefault();close();return}
    if(e.key==='Enter'&&active>=0){e.preventDefault();select(active);return}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    if(list.hidden)open()
    if(!choices.length)return
    if(active>=0)list.children[active].setAttribute('aria-selected','false')
    active=e.key==='ArrowDown'?(active+1)%choices.length:active<=0?choices.length-1:active-1
    const option=list.children[active]
    option.setAttribute('aria-selected','true')
    input.setAttribute('aria-activedescendant',option.id)
    option.scrollIntoView({block:'nearest'})
  }
}
function setupSignup(){
  setupGoalPicker()
  const change=$('changeName'),editor=$('nameEditor'),name=$('gameName')
  function preview(){
    $('gameNamePreview').textContent=name.value
    name.setCustomValidity(name.validity.patternMismatch?'Use 3–18 English letters, numbers or underscores.':'')
  }
  name.oninput=preview
  change.onclick=()=>{
    if(editor.hidden){
      editor.hidden=false
      change.textContent='Done'
      name.select()
    }else{
      if(!name.reportValidity())return
      editor.hidden=true
      change.textContent='Change'
    }
    change.setAttribute('aria-expanded',String(!editor.hidden))
  }
  $('suggestName').onclick=()=>{name.value=suggestNickname();preview()}
}
function emailSuggestions(value){
  const [local,domain,...rest]=value.toLowerCase().split('@')
  if(!local||domain===undefined||rest.length)return []
  return ['gmail.com','outlook.com','yahoo.com','hotmail.com'].filter(d=>d.startsWith(domain)&&d!==domain)
    .map(d=>local+'@'+d)
}
function setupPassword(login){
  const input=$('studentPassword'),toggle=$('togglePassword')
  toggle.onclick=()=>{
    const visible=input.type==='password'
    input.type=visible?'text':'password'
    toggle.textContent=visible?'Hide':'Show'
    toggle.setAttribute('aria-label',toggle.textContent+' password')
  }
  if(login)return
  input.oninput=()=>{
    const hint=$('passwordHint'),length=input.value.length,left=8-length
    hint.textContent=!length?'':left>0?`Add ${left} more character${left===1?'':'s'}`:'✓ Long enough'
    hint.classList.toggle('ready',left<=0)
  }
}
function gate(){
  const hash=location.hash.slice(1)
  const mode=hash.startsWith('reset-')?'reset':['login','forgot','signup'].includes(hash)?hash:'signup'
  const signup=mode==='signup',login=mode==='login',forgot=mode==='forgot'
  const title=signup?'Create your account':login?'Welcome back':forgot?'Forgot your password?':'Choose a new password'
  const intro=signup?'Use your email to sign in next time.':login?'Sign in with your email or game name.':forgot?'We’ll send a private link to your account email.':'Use a new password with at least 8 characters.'
  const action=signup?'Create account':login?'Sign in':forgot?'Send reset link':'Update password'
  document.title=title+' | Step By Step Study'
  const intent=sessionStorage.getItem('studyReturn')?.split('-')[0]
  const reason=({live:'join the live room',solo:'start the quiz',room:'enter the study room',practice:'start maths practice',plans:'continue to your pass'})[intent]
  app.innerHTML=`<main class="gate" id="content" tabindex="-1">
    <section class="welcome"><a class="brand" href="#home" aria-label="Step By Step Study home">${brandMark()}</a><a class="gateBack" href="#home">${icon('back',16)} Back to home</a>
      <div><small>YOUR VIRTUAL CAMPUS</small><h1>Study together. <br>Learn by playing.</h1>
      <p>Join friends at a four-player quiz table, practise coding and maths, or explore Class 6–12 and exam study guides.</p></div>
      <div class="gateArt"></div>
    </section>
    <section class="gateMain">
      <div class="gateForm">${reason&&(login||signup)?`<div class="gateContext">${login?'Sign in':'Sign up or sign in'} to ${reason}.</div>`:''}<div class="row"><h2>${title}</h2>${signup?'<a class="quickLogin" href="#login">Sign in</a>':''}</div>
      <p>${intro}</p>
      <form id="entryForm" method="post" class="${signup?'entryGrid studentSignup':'stack'}">
      ${signup?personalFields()+studyFields({},true):''}
      ${login?'<label>Email or username<input name="name" autocomplete="username" required maxlength="160" placeholder="Email or game name"></label>':''}
      ${forgot?'<label>Email<input type="email" name="email" autocomplete="email" required></label>':passwordField(login)}
      ${signup?gameNameField()+permissionField():''}
      ${login?'<a class="forgotLink" href="#forgot">Forgot password?</a>':''}
      <div id="entryAlert" role="alert">${forgot&&!mailConnected?'Email delivery is not connected yet. Password reset is unavailable.':''}</div>
      <button type="submit" class="primary wide" ${forgot&&!mailConnected?'disabled':''}>${action}${icon('arrow',17)}</button>
      </form>
      <div class="gateSwitch">${login?'New to Step By Step Study? <a href="#signup">Create an account</a>':`${signup?'Already registered?':'Back to'} <a href="#login">Sign in</a>`}</div>
      </div>
    </section></main>`
  const form=$('entryForm')
  if(signup)setupSignup()
  if(!forgot)setupPassword(login)
  form.oninput=e=>{
    const field=e.target
    if(!['email','phone','goal','full'].includes(field.name))return
    const value=field.value.trim()
    if(signup&&field.name==='email'){
      $('emailChoices').innerHTML=emailSuggestions(value).map(s=>`<option value="${esc(s)}"></option>`).join('')
      field.setCustomValidity(value&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)?'Enter your full email, like you@example.com.':'')
    }
    if(field.name==='phone')field.setCustomValidity(value&&!/^\+?\d{8,15}$/.test(value.replace(/[\s()-]/g,''))?'Use 8 to 15 digits, with an optional country code.':'')
    if(field.name==='goal'||field.name==='full')field.setCustomValidity(value.length<2?'Please enter at least two characters.':'')
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(form)),submit=form.querySelector('button[type=submit]')
    if(submit.disabled)return
    submit.disabled=true
    $('entryAlert').textContent=''
    try{
      if(forgot||mode==='reset'){
        const data=await portal(mode,{...fields,token:mode==='reset'?hash.slice(6):undefined})
        if(forgot)$('entryAlert').textContent=data.message
        else{history.replaceState(null,'','#login');render();toast(data.message)}
      }else{
        await requestStudy({...fields,consent:!!fields.consent,action:signup?'register':'login'})
        const dest=sessionStorage.getItem('studyReturn')||'home'
        sessionStorage.removeItem('studyReturn')
        history.replaceState(null,'','#'+dest)
        await bootCampus(false)
      }
    }catch(err){
      if(form===$('entryForm')){
        $('entryAlert').textContent=err.message
        if(signup&&err.message.startsWith('This mobile number'))form.elements.phone.focus()
        if(signup&&err.message.startsWith('This email'))form.elements.email.focus()
      }
    }
    finally{submit.disabled=false}
  }
}
function clearStudent(){
  if(account)forgetLiveSeat(account)
  account=null
  localKey=''
  profile=initialProfile()
  learners[3]=profile.name
  category=progressTab=dailyTab=0
  sessionStorage.removeItem('studyReturn')
  modal.replaceChildren()
  $('notice').textContent=''
}
async function logoutStudy(){
  await requestStudy({action:'logout'})
  clearStudent()
  history.replaceState(null,'','/')
  render()
}
function useProfile(p){
  account=p
  localKey='studyverse.frontend.v2.'+account.actor
  profile=initialProfile()
  try{Object.assign(profile,JSON.parse(localStorage.getItem(localKey)||'{}'))}catch{}
  learners[3]=profile.name=account.nickname||account.actor
  profile.shirt=account.shirt??3
  profile.motion=account.motion??true
}
async function bootCampus(visit=true){
  if(location.protocol==='file:'){
    app.innerHTML='<main class="panel">Start the local server to open the homepage on the local server.</main>'
    return
  }
  const landing=visit&&!account&&['','#home'].includes(location.hash)
  if(landing)render()
  try{
    const data=await portal('me')
    mailConnected=data.mail
    if(data.profile)useProfile(data.profile)
    if(data.profile||!landing)render(visit)
    if(visit)portal('visit').catch(()=>{})
  }catch{
    if(landing&&!account)return
    app.innerHTML='<main class="panel"><h1>Step By Step Study</h1><p>The account service could not be reached.</p><button class="primary" id="retry">Try again</button></main>'
    $('retry').onclick=()=>bootCampus()
  }
}
async function savePrefs(form){
  const fields=Object.fromEntries(new FormData(form))
  try{
    const result=await portal('preferences',{...fields,motion:!!fields.motion,consent:!!fields.consent})
    useProfile(result.profile)
    save();render();toast('Settings saved to your account.')
  }catch(e){toast(e.message)}
}
