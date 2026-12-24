'use strict'

const login=$('adminLogin'),entry=$('entry'),errorBox=$('adminError'),submitButton=$('officeSubmit')
const logo=()=>btn('go:home',brandMark(),'brand','Step By Step Study home')
let account,closeOffice,timeout,expires=0
Object.assign(lines,{
  officeUser:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 5 0 0 1 16 0v2',
  officeLock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  eyeOpen:'M2 12Q12 -3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  eyeClosed:'M3 3l18 18M6 6q-3 2-4 6 7 10 15 6M10 5q7-1 12 7l-2 3'
})
$('adminMark').innerHTML=brandMark()
$('adminShield').innerHTML=icon('shield',29)
$('idGlyph').innerHTML=icon('officeUser')
$('lockGlyph').innerHTML=icon('officeLock')
submitButton.innerHTML+=icon('arrow',19)
function reveal(show){
  $('officePassword').type=show?'text':'password'
  $('reveal').innerHTML=icon(show?'eyeClosed':'eyeOpen')
  $('reveal').setAttribute('aria-label',show?'Hide password':'Show password')
}
reveal(false)
$('reveal').onclick=()=>reveal($('officePassword').type==='password')
function lockOffice(message=''){
  clearTimeout(timeout)
  closeOffice?.()
  closeOffice=account=null
  expires=0
  modal.close()
  modal.replaceChildren()
  app.hidden=true
  app.replaceChildren()
  entry.hidden=false
  $('adminLogin').parentElement.id='content'
  document.title='Step By Step Study Admin Login | Campus Dashboard'
  login.reset()
  reveal(false)
  errorBox.textContent=message
  submitButton.disabled=false
  $('notice').textContent=''
}
async function portal(op,fields={}){
  const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...fields,op}),signal:AbortSignal.timeout(25000),cache:'no-store'})
  if(response.status===401)lockOffice('Session ended. Please sign in again.')
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Please try again.')
  return result
}
function openOffice(session){
  if(!session.actor)return
  login.reset()
  reveal(false)
  errorBox.textContent=''
  entry.hidden=true
  login.parentElement.removeAttribute('id')
  app.hidden=false
  document.title='Step By Step Study | Admin dashboard'
  app.innerHTML='<main class="centered"><p id="loadError" role="status">Opening your dashboard…</p><button id="retryAdmin" class="soft" hidden>Retry</button><button data-action="signOut" class="soft">Sign out</button></main>'
  $('retryAdmin').onclick=()=>location.reload()
  account={actor:session.actor}
  expires=+session.expires
  timeout=setTimeout(()=>lockOffice('Session ended. Please sign in again.'),Math.max(0,expires-Date.now()))
  closeOffice=adminConsole()
}
async function resumeOffice(){
  try{
    const session=await portal('session')
    if(session.actor)openOffice(session)
  }catch{errorBox.textContent='Could not check your session. Try signing in again.'}
  finally{submitButton.disabled=false}
}
login.onsubmit=async e=>{
  e.preventDefault()
  if(submitButton.disabled)return
  submitButton.disabled=true
  errorBox.textContent=''
  try{openOffice(await portal('login',Object.fromEntries(new FormData(login))))}
  catch(err){errorBox.textContent=err.message;$('officePassword').value='';$('officePassword').focus()}
  finally{submitButton.disabled=false}
}
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-action]')
  if(!button)return
  const action=button.dataset.action
  if(action==='go:home')location.assign('/')
  if(action==='close')modal.close()
  if(action==='signOut'){
    button.disabled=true
    try{await portal('logout');lockOffice();toast('Signed out of the admin dashboard.')}
    catch{button.disabled=false;toast('Sign out failed. Please retry.')}
  }
  if(action==='password'){
    popup('Change admin password',`<form class="stack" id="changeAdminPassword" method="post">
      <input type="hidden" name="id" autocomplete="username" value="${esc(account.actor)}">
      <label>Current password<input required type="password" name="password" autocomplete="current-password" maxlength="128"></label>
      <label>New password · 15–128 characters<input required type="password" name="next" autocomplete="new-password" minlength="15" maxlength="128"></label>
      <label>Confirm new password<input required type="password" name="confirm" autocomplete="new-password" minlength="15" maxlength="128"></label>
      <p>Save the new password before continuing. You’ll need it to sign in again.</p>
      <p id="passwordError" role="alert"></p><button class="primary">Save and sign out</button></form>`)
    $('changeAdminPassword').onsubmit=async event=>{
      event.preventDefault()
      const {password,next,confirm}=Object.fromEntries(new FormData(event.target))
      const message=$('passwordError')
      if(next!==confirm){message.textContent='New passwords do not match.';return}
      event.submitter.disabled=true
      try{await portal('password',{password,next});lockOffice();toast('Password changed. Sign in again.')}
      catch(err){message.textContent=err.message;event.submitter.disabled=false}
    }
  }
})
window.addEventListener('pagehide',()=>lockOffice())
window.addEventListener('pageshow',e=>{if(e.persisted){submitButton.disabled=true;resumeOffice()}})
document.addEventListener('visibilitychange',async()=>{
  if(!account||document.hidden)return
  const current=account
  try{
    const session=await portal('session')
    if(current===account&&(!session.actor||expires!==session.expires))lockOffice('Session changed. Sign in again.')
  }catch{if(current===account)lockOffice('Please reconnect to continue.')}
})
resumeOffice()
