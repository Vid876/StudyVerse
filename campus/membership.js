'use strict'
const passDate=value=>new Date(+value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
const passCost=amount=>'₹'+(+amount/100).toLocaleString('en-IN')
const hasPlus=()=>account?.premium>Date.now()

// The original browser trial is read only until the first account entry.
const freeEntries=10
function readTrial(user){
  if(user.trial)return user.trial
  try{
    const saved=JSON.parse(localStorage.getItem('studyverse.trial.v1.'+user.actor))
    if(Number.isInteger(saved?.used))return {used:Math.min(3,Math.max(0,saved.used))}
  }catch{}
  return {used:0}
}
function entriesLeft(user){
  return user?Math.max(0,freeEntries-readTrial(user).used):freeEntries
}
const trialTicket=()=>crypto.getRandomValues(new Uint32Array(4)).join('-')
async function enterTrial(user,kind='visit',id=trialTicket()){
  if(!user)return false
  if(user.premium>Date.now())return true
  const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'portal',op:'enter',kind,id,prior:user.trial?0:readTrial(user).used}),
    signal:AbortSignal.timeout(15000)})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Unable to check your free entries.')
  if(result.trial)user.trial=result.trial
  user.premium=result.premium
  return result.allowed
}
function forgetLiveSeat(user){
  if(user.trial)user.trial.live=null
}
function trialLabel(){
  const left=entriesLeft(account)
  return !account?`${freeEntries} free entries after sign-in`:left?`${left} of ${freeEntries} free entries left`:`All ${freeEntries} free entries used`
}
function trialNote(){
  return hasPlus()?'':`<div class="trialNote">${icon('game',18)}<strong>${trialLabel()}</strong>${btn('go:plans','View Plus','link')}</div>`
}
function showEntryLimit(){
  const back=route==='solo'?'games':'rooms'
  history.replaceState(null,'','#'+back)
  render()
  popup('Continue with Step By Step Study Plus',`<div class="trialDialog">
    <div class="trialBadge">${icon('check',18)} ${freeEntries} of ${freeEntries} free entries used</div>
    <p>You've used all ${freeEntries} free entries. You need an active Plus pass to start another game or join a study room.</p>
    <div class="row wrap">${btn('go:plans','View Plus plans '+icon('arrow',17),'primary')}${btn('close','Keep browsing','soft')}</div></div>`)
}
function passBanner(){
  const active=hasPlus()
  return `<section class="plusBand"><div class="passSymbol">${icon('star',24)}</div>
    <div><h3>${active?'Step By Step Study Plus · Active':trialLabel()}</h3>
      <p>${active?'Practise ten questions and review your last seven days.':'Use your free entries for solo games or study rooms. Continue with Plus after your tenth entry.'}</p></div>
    <div class="row wrap">${btn('go:practice',active?'Start practice':'Free maths check',active?'primary':'soft')}${btn('go:plans',active?'My pass':'View Plus',active?'soft':'primary')}</div></section>`
}
const plansPage=()=>'<section id="passView"><p role="status">Checking your pass…</p></section>'
const practicePage=plansPage
const passButton=(key,label,style='primary')=>`<button type="button" data-pass="${key}" class="${style}">${label}</button>`
function rewardLabel(plan){
  return plan.reward?'+'+plan.reward.toLocaleString('en-IN')+' book points':''
}
function bookPoints(){
  return account?.wallet?.until>Date.now()?account.wallet.points:0
}
function walletPanel(){
  const wallet=account?.wallet
  if(!wallet||(!wallet.kept.length&&!(wallet.until>Date.now())))return ''
  const active=wallet.until>Date.now()
  return `<section class="panel bookWallet">
    <div><h2>${icon('gift',21)} ${active?bookPoints().toLocaleString('en-IN')+' book points':'Your saved books'}</h2>
    ${active?`<p>${wallet.allBooks?'Read every guide during your pass. ':''}Use points by ${passDate(wallet.until)} to keep books after your pass ends.</p>`:''}
    ${wallet.kept.length?`<p>Saved to your account · ${wallet.kept.map(i=>esc(books[i][0])).join(', ')}</p>`:''}</div>
    ${route==='plans'?btn('go:rewards','Choose books','primary'):''}</section>`
}
function priceCards(state){
  const {plans,order,history,until}=state
  const active=until>Date.now()
  const guides=(state.guides||account?.guides||[]).map(i=>esc(books[i][0])).join(', ')
  const left=entriesLeft(account)
  const paid=plans.map((p,index)=>{
    const term=passTerm(p)
    return `<article class="panel priceCard ${p.months===12?'termCard':''}">
      <h3><span class="termIcon">${icon(['rocket','book','star','trophy'][index],21)}</span>${term}</h3>
      <div class="bigPrice">${passCost(p.amount)}</div><p>One-time payment</p>
      <div class="passBonus"><strong>${rewardLabel(p)}</strong><span>${p.allBooks?'All '+books.length+' guides included':'Selected guides included'}</span></div>
      ${active?'<small>Available after your pass ends</small>':order?'<small>Finish your current order first</small>':passButton('choose-'+p.id,'Choose '+term,p.months===12?'primary':'soft')}</article>`
  }).join('')
  const orders=history.map(item=>`<div class="pastOrder"><div><b>${passTerm(item,plans)} · ${passCost(item.amount)}</b><p>${esc(item.id)} · ${passDate(item.created)}</p></div>
    <b>${item.state==='refunded'?'Refund recorded':item.state==='declined'?'Not verified · contact support':item.expires>Date.now()?'Active until '+passDate(item.expires):'Ended '+passDate(item.expires)}</b></div>`).join('')
  return `<div class="row wrap"><h1>Step By Step Study Plus</h1>${account?passButton('refresh',icon('calendar',16)+'Refresh status','soft'):''}</div>
    <p class="sub">One payment for the full period. No automatic renewals.</p>
    ${order?checkoutCard(order,state.payee,plans):''}
    ${active?`<div class="plusBand"><div class="passSymbol">${icon('check')}</div><div><h3>${order?'Existing access':'Plus is active'}</h3><p>Access ends ${new Date(+until).toLocaleString('en-IN')}.${order?' Your new pass will extend this period once payment is verified.':''}</p></div>${btn('go:games','Play games','primary')}</div>`:
      `<section class="panel freePass"><div><h2>Free <span>₹0</span></h2>
        <p>Try any mix of solo games and study rooms. You'll need Plus for your eleventh entry.</p></div>
        <div><strong>${trialLabel()}</strong><div class="trialMeter" aria-hidden="true">${Array.from({length:freeEntries},(_,i)=>'<i class="'+(i<left?'left':'')+'"></i>').join('')}</div></div>
        ${left?btn('go:games','Browse games','soft'):btn('go:practice','Free maths check','soft')}</section>`}
    ${walletPanel()}<h2>Choose your Plus pass</h2>
    <div class="prices">${paid}</div>
    <div class="plusPerks">${['Unlimited games & room entries','10-question maths tests','7-day report & mistake review'].map(label=>`<span>${icon('check',18)}${label}</span>`).join('')}</div>
    <div class="panel passGuides">${icon('book',24)}<div><h3>Read now or keep a book</h3>
      ${guides?`<p>Included with every pass · ${guides}. The 2-year pass opens every guide.</p>`:''}
      <p>Use book points during your pass to keep guides on your account. Unused points expire with the pass. Refunding a pass removes its rewards.</p></div>${btn('go:books','Explore guides','soft')}</div>
    <section class="panel passInfo"><h2>How payment works</h2>
    <p>An adult chooses a pass, pays the exact amount via UPI and submits the 12-digit UPI reference. Your pass starts after the owner matches the payment in the bank account. Check this page for the result.</p>
    <p>For a missing payment or refund request, email <a href="mailto:vidyachauhan687@gmail.com">Vidya Chauhan</a> with your order ID. Do not send a PIN, OTP or bank statement.</p></section>
    ${orders?'<section class="panel passInfo"><h2>Order history</h2>'+orders+'</section>':''}`
}
function checkoutCard(order,payee,plans){
  const waiting=order.state==='review',correct=order.state==='correct',amount=passCost(order.amount)
  const title=waiting?'Awaiting payment verification':correct?'Check your payment reference':'Pay '+amount+' by UPI'
  return `<section class="panel payBox"><div class="row wrap"><h2>${title}</h2><b class="passTag">${passTerm(order,plans)} · ${amount}</b></div>
    <p>Order <b>${esc(order.id)}</b> · Keep this ID for support.</p>
    ${waiting?`<p>Reference ending in ${esc(order.submitted.slice(-4))} received. Refresh after the owner verifies your transfer. Please do not pay again.</p>`:
      `${correct?'<p>The owner could not match your UTR. Recheck the completed transfer and correct the reference below. Do not pay twice.</p>':
        `<div class="upiDetails">${paymentQR(order.upi)}<div><h3>Payee · ${esc(payee.name)}</h3>
        <div class="row wrap"><b>${esc(payee.address)}</b>${passButton('copy','Copy UPI ID','soft')}</div>
        <p>Scan with your UPI app or enter the ID manually. Check the name and amount before paying. If either differs, stop and contact us.</p>
        <a class="primary upiLink" href="${esc(order.upi)}">Open UPI app · ${amount} ↗</a></div></div>`}
      <form id="reportPayment" method="post"><label>12-digit UPI reference (UTR)<input name="reference" required autocomplete="off" inputmode="numeric" pattern="[0-9]{12}" data-utr placeholder="From your completed payment" aria-describedby="utrHint"><small id="utrHint" aria-live="polite"></small></label>
      <button class="primary">Submit for verification</button></form>
      <p>Enter the UTR only after paying. Never enter a PIN or OTP here.</p>
      ${correct?'':passButton('cancel','Cancel unpaid order','link')}`}</section>`
}
function practiceHome(){
  const grade=Number(account.grade?.split(' ')[1])
  const level=grade<=8?0:grade<=10?1:2
  return `<div class="row wrap"><h1>Maths practice</h1>${btn('go:plans',hasPlus()?'My pass':'View Plus plans','soft')}</div>
    <p class="sub">Choose a level. Complete the set to see your score and an explanation for every question.</p>
    <div class="panel testPick"><label>Study level<select id="mathLevel">${selectOptions(['Classes 6–8 · Foundations','Classes 9–10 · Core maths','Classes 11–12 · Advanced maths'],level)}</select></label>
    <div class="row wrap">${passButton('short','Start 3 questions · Free')}${hasPlus()?passButton('long','Start 10 questions · Plus','soft'):btn('go:plans','10 questions with Plus','soft')}</div></div>
    ${hasPlus()?'<section id="weekReport" class="panel passInfo"><p role="status">Loading report…</p></section>':`<div class="plusBand"><div><h3>Review your week with Plus</h3><p>See mistakes and accuracy by skill from completed maths checks.</p></div>${btn('go:plans','View Plus','soft')}</div>`}`
}
function solutions(items){
  return items.map(q=>`<details class="worked"><summary>${q.given===q.answer?'✓ Correct':'Review'} · ${esc(q.prompt)}</summary>
    <p>You chose ${q.choices[q.given]}. Correct answer <b>${q.choices[q.answer]}</b>.</p><p>${esc(q.why)}</p></details>`).join('')
}
function weeklyReport(report){
  const skills=Object.entries(report.skills).sort((a,b)=>a[1].right/a[1].total-b[1].right/b[1].total)
  return `<div class="row wrap"><h2>Last 7 days · Maths</h2>${report.tests?passButton('print','Print report','soft'):''}</div>
    <p>${esc(account.nickname||account.actor)} · ${passDate(Date.now())} · Completed maths sets only</p>
    ${report.tests?`<div class="weekStats"><b>${report.tests} sets</b><b>${report.correct} / ${report.count} correct</b><b>${Math.round(100*report.correct/report.count)}% accuracy</b></div>
    ${skills.map(([key,value])=>`<div class="skillLine"><span>${esc(key)}</span><progress value="${value.right}" max="${value.total}" aria-label="${esc(key)}"></progress><b>${value.right}/${value.total}</b></div>`).join('')}
    <h3>${report.mistakes.length?'Review your mistakes · latest '+report.mistakes.length:'All answers correct this week'}</h3>${solutions(report.mistakes)}`:'<p>Finish your first maths set to build a report.</p>'}`
}
function membershipView(view){
  const root=$('passView')
  let state,run,closed=false,busy=false,reviewTimer
  function refreshReview(){
    if(!closed&&!document.hidden&&state?.order?.state==='review')guard(()=>load())
  }
  const show=html=>{if(!closed){root.innerHTML=html+'<p id="passAlert" role="alert"></p>'}}
  async function guard(fn){
    if(busy||closed)return
    busy=true
    root.setAttribute('aria-busy','true')
    if($('passAlert'))$('passAlert').textContent=''
    try{await fn()}catch(e){
      if(closed)return
      if(modal.open&&$('passDialogError'))$('passDialogError').textContent=e.message
      else{
        if(!$('passAlert'))show(passButton('refresh','Try again','soft'))
        $('passAlert').textContent=e.message
        $('passAlert').scrollIntoView({block:'nearest'})
      }
    }finally{busy=false;root.removeAttribute('aria-busy')}
  }
  async function load(op='shop',fields={}){
    if(!account&&view==='plans'){
      const catalog=await portal('catalog')
      if(closed)return
      state={...catalog,order:null,history:[],until:0}
      show(priceCards(state))
      return
    }
    if(view==='practice'){
      const {profile:p}=await portal('me')
      if(closed)return
      if(!p||p.actor!==account.actor){location.reload();return}
      account=p
      show(practiceHome())
      if(hasPlus()){
        const report=await portal('report')
        if(!closed&&$('weekReport'))$('weekReport').innerHTML=weeklyReport(report)
      }
    }else{
      const data=await portal(op,fields)
      if(closed)return
      const awaiting=state?.order?.state==='review'
      if(awaiting&&op==='shop'&&data.order?.state==='review'&&data.order.id===state.order.id&&data.until===state.until)return
      if(reviewTimer)clearInterval(reviewTimer)
      if(data.order?.state==='review')reviewTimer=setInterval(refreshReview,30000)
      if(awaiting&&data.history.some(o=>o.id===state.order.id&&o.state==='paid'))toast('Payment verified. Your book points are ready.')
      state=data
      account.premium=state.until
      account.guides=state.guides||account.guides
      account.benefits=state.benefits||[]
      account.wallet=state.wallet
      modal.close()
      show(priceCards(state))
      const requested=location.hash.match(/^#plans-(plus\d+m)$/)
      if(requested&&op==='shop'){
        history.replaceState(null,'','#plans')
        choose(requested[1])
      }
      if(op!=='shop')root.scrollIntoView({block:'start'})
    }
  }
  function choose(id){
    const plan=state.plans.find(p=>p.id===id)
    if(!plan||state.order||hasPlus())return
    if(!account){
      sessionStorage.setItem('studyReturn','plans-'+id)
      go('signup')
      return
    }
    popup('Step By Step Study Plus · '+passTerm(plan),`<form method="post" id="passConsent" class="stack">
      <p>Pay <b>${passCost(plan.amount)}</b> once by UPI for <b>${passTerm(plan)}</b>. Access starts after manual verification. No auto-renewal.</p>
      <p>${rewardLabel(plan)} · ${plan.allBooks?'Read every guide.':'Read selected guides.'} Spend book points before your pass ends to keep titles on your account.</p>
      <p>Under 18? Ask a parent or guardian to review this order and handle payment.</p>
      <input type="hidden" name="plan" value="${id}">
      <label class="permission"><input type="checkbox" required name="adult"> I am 18 or older and purchasing for myself or as a parent or guardian.</label>
      <p id="passDialogError" role="alert"></p><button class="primary">Continue to UPI · ${passCost(plan.amount)}</button></form>`)
  }
  function paper(){
    show(`<h1>Maths practice</h1><p class="sub">Select one answer per question.</p><form id="paper" method="post">
    ${run.questions.map((q,i)=>`<fieldset class="panel mathQuestion"><legend>Question ${i+1} · ${esc(q.skill)}</legend><h3>${esc(q.prompt)}</h3>
      <div>${q.choices.map((n,j)=>`<label><input type="radio" name="q${i}" required value="${j}"> ${n}</label>`).join('')}</div></fieldset>`).join('')}
    <div class="row wrap"><button class="primary">Check answers</button>${passButton('restart','Exit practice','soft')}</div></form>`)
    window.scrollTo(0,0)
  }
  function click(e){
    const key=e.target.closest('[data-pass]')?.dataset.pass
    if(!key||busy)return
    if(key.startsWith('choose-'))return choose(key.slice(7))
    if(key==='refresh'||key==='restart')return guard(()=>load())
    if(key==='print')return window.print()
    if(key==='copy')return guard(async()=>{await navigator.clipboard.writeText(state.payee.address);toast('UPI ID copied.')})
    if(key==='cancel'&&confirm('Cancel only if you have not paid. Cancel this order?'))return guard(()=>load('cancelOrder',{id:state.order.id}))
    if(key==='short'||key==='long')guard(async()=>{
      run=await portal('startPractice',{size:key==='short'?3:10,level:+$('mathLevel').value})
      if(!closed)paper()
    })
  }
  function submit(e){
    if(!['reportPayment','passConsent','paper'].includes(e.target.id))return
    e.preventDefault()
    const f=new FormData(e.target)
    if(e.target.id==='passConsent')return guard(()=>load('order',{plan:f.get('plan'),consent:f.has('adult')}))
    if(e.target.id==='reportPayment')return guard(()=>load('reportPayment',{id:state.order.id,reference:f.get('reference')}))
    guard(async()=>{
      const answers=run.questions.map((_,i)=>Number(f.get('q'+i)))
      const result=await portal('finishPractice',{id:run.id,answers})
      if(closed)return
      show(`<section class="panel passInfo"><h1>Score · ${result.score} / ${answers.length}</h1><p>Open an answer to see how it works.</p>
        ${solutions(result.paper.map((q,i)=>({...q,given:answers[i]})))}
        <div class="row wrap">${passButton('restart',hasPlus()?'See my week & practise again':'Try another set')}${hasPlus()?'':btn('go:plans','Explore Plus','soft')}</div></section>`)
      window.scrollTo(0,0)
    })
  }
  root.addEventListener('click',click)
  document.addEventListener('submit',submit)
  document.addEventListener('visibilitychange',refreshReview)
  guard(()=>load())
  return ()=>{
    closed=true
    if(reviewTimer)clearInterval(reviewTimer)
    root.removeEventListener('click',click)
    document.removeEventListener('submit',submit)
    document.removeEventListener('visibilitychange',refreshReview)
  }
}
