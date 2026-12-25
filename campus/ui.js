'use strict'
const $=id=>document.getElementById(id), app=$('app'), modal=$('modal')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(action,html,cls='',label='',attrs='')=>`<button type="button" data-action="${action}" class="${cls}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''} ${attrs}>${html}</button>`
function passTerm(item,plans=[]){
  const months=item.months||plans.find(p=>p.id===item.plan)?.months
  if(!months)return item.days+' days'
  return months===12?'1 year':months===24?'2 years':months+' months'
}
let toastTimer
function toast(text){
  $('notice').textContent=text
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('notice').textContent='',3300)
}
function popup(title,html){
  modal.innerHTML=`<div class="row"><h2 id="modalTitle">${esc(title)}</h2>${btn('close',icon('close'),'square','Close')}</div>${html}`
  if(!modal.open)modal.showModal()
}
// maxlength truncates pasted bank references before input fires. Keep every digit,
// including leading zeroes, and let the pattern reject extra digits or text.
document.addEventListener('input',({target})=>{
  if(!target.matches('input[data-utr]'))return
  const clean=target.value.replace(/\s/g,'')
  if(clean!==target.value)target.value=clean
  const error=!clean||/^\d{12}$/.test(clean)?'':
    /^\d+$/.test(clean)?`Enter all 12 UTR digits. You entered ${clean.length}.`:
    'Enter only the 12 digits of the UTR from the completed payment.'
  target.setCustomValidity(error)
  target.nextElementSibling.textContent=error
})
