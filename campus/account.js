'use strict'

let account=null,mailConnected=false
const levels=['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12','College','Graduate','Other']
async function requestStudy(body){
  const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
  const data=await response.json()
  if(!response.ok){
    if(data.error==='Sign in to continue.'&&account){clearStudent();render()}
    throw Error(data.error||'Could not reach StudyVerse.')
  }
  return data
}
const portal=(op,fields={})=>requestStudy({action:'portal',op,...fields})
function studyFields(p={}){
  return `<label>Class or level<select name="grade" required><option value="">Choose a level</option>${levels.map(level=>`<option ${p.grade===level?'selected':''}>${level}</option>`).join('')}</select></label>
    <label>Study goal<input name="goal" maxlength="120" minlength="2" required placeholder="Coding, maths, NEET…" value="${esc(p.goal||'')}"></label>`
}
function personalFields(){
  return `<label>Full name<input name="full" required minlength="2" maxlength="70" autocomplete="name" placeholder="Your full name"></label>
    <label>Email address<input name="email" type="email" required maxlength="160" autocomplete="email" placeholder="you@example.com"></label>
    <label>Mobile number <small>(optional)</small><input name="phone" type="tel" autocomplete="tel" maxlength="22" placeholder="+91 98765 43210"></label>
    <label>Age<input name="age" type="number" inputmode="numeric" min="8" max="100" required placeholder="Age in years"></label>`
}
function permissionField(){
  return `<label class="permission"><input type="checkbox" name="consent" required>
  <span>I agree to the <a href="/privacy.html" target="_blank" rel="noopener">privacy notice</a>. If I’m under 18, my parent or guardian has approved this account.</span></label>`
}
function gate(){
  const hash=location.hash.slice(1)
  const mode=hash.startsWith('reset-')?'reset':['login','forgot','signup'].includes(hash)?hash:'signup'
  const signup=mode==='signup',login=mode==='login',forgot=mode==='forgot'
  const title=signup?'Create your account':login?'Welcome back':forgot?'Forgot your password?':'Choose a new password'
  const intro=signup?'Only your username and avatar are visible to classmates.':login?'Use your email or existing StudyVerse username.':forgot?'We’ll send a private link to your account email.':'Use a new password with at least 8 characters.'
  const action=signup?'Create account':login?'Sign in':forgot?'Send reset link':'Update password'
  document.title=title+' | StudyVerse'
  const intent=sessionStorage.getItem('studyReturn')?.split('-')[0]
  const reason=({live:'join the live room',solo:'start the quiz',room:'enter the study room',practice:'start maths practice',plans:'continue to your pass'})[intent]
  app.innerHTML=`<main class="gate" id="content" tabindex="-1">
    <section class="welcome"><div class="brand">${art('logo',43)}StudyVerse</div><a class="gateBack" href="#home">${icon('back',16)} Back to home</a>
      <div><small>YOUR VIRTUAL CAMPUS</small><h1>Study together. <br>Learn by playing.</h1>
      <p>Join friends at a four-player quiz table, practise coding and maths, or explore Class 6–12 and exam study guides.</p></div>
      <div class="gateArt"></div>
    </section>
    <section class="gateMain">
      <div class="gateForm">${reason&&(login||signup)?`<div class="gateContext">${login?'Sign in':'Sign up or sign in'} to ${reason}.</div>`:''}<div class="row"><h2>${title}</h2>${signup?'<a class="quickLogin" href="#login">Sign in</a>':''}</div>
      <p>${intro}</p>
      <form id="entryForm" method="post" class="${signup?'entryGrid':'stack'}">
      ${signup?personalFields()+studyFields():''}
      ${login||signup?`<label>${signup?'Public username':'Email or username'}<input name="name" autocomplete="username" required ${signup?'pattern="[a-zA-Z0-9_]{3,18}" maxlength="18" title="3–18 letters, digits or underscores" placeholder="Pick a nickname"':'maxlength="160"'}></label>`:''}
      ${forgot?'<label>Email<input type="email" name="email" autocomplete="email" required></label>':`<label>Password<input type="password" name="password" minlength="8" maxlength="100" required autocomplete="${login?'current':'new'}-password" placeholder="At least 8 characters"></label>`}
      ${signup?permissionField():''}
      ${login?'<a class="forgotLink" href="#forgot">Forgot password?</a>':''}
      <div id="entryAlert" role="alert">${forgot&&!mailConnected?'Email delivery is not connected yet. Password reset is unavailable.':''}</div>
      <button class="primary wide" ${forgot&&!mailConnected?'disabled':''}>${action}${icon('arrow',17)}</button>
      </form>
      <div class="gateSwitch">${login?'New to StudyVerse? <a href="#signup">Create an account</a>':`${signup?'Already registered?':'Back to'} <a href="#login">Sign in</a>`}</div>
      </div>
    </section></main>`
  const form=$('entryForm')
  form.onsubmit=async e=>{
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(form)),submit=form.querySelector('button')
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
    }catch(err){if($('entryAlert'))$('entryAlert').textContent=err.message}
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
    app.innerHTML='<main class="panel">Start StudyVerse.cmd to open the homepage on the local server.</main>'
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
    app.innerHTML='<main class="panel"><h1>StudyVerse</h1><p>The account service could not be reached.</p><button class="primary" id="retry">Try again</button></main>'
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
