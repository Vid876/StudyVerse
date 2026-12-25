'use strict'
function adminConsole(){
  let data,tab=0,page=0,query='',closed=false,requestNo=0
  const labels=['Overview','Students','Games & rooms','Subscriptions','Revenue','Blog','Activity']
  const glyphs=['bars','users','game','book','gift','edit','focus']
  const date=n=>n?new Date(+n).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'—'
  const rupees=n=>Number(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'})
  const action=(key,label,id='',style='soft')=>`<button class="${style}" type="button" data-op="${key}" data-id="${esc(id)}">${label}</button>`
  const empty=label=>`<p class="noData">${label}</p>`
  const stat=(label,value,sub)=>`<div class="panel figure"><small>${label}</small><strong>${value}</strong><p>${sub}</p></div>`
  const card=(title,body)=>`<section class="panel block"><h2>${title}</h2>${body}</section>`
  const table=(head,rows,none='No records yet.')=>rows.length?`<div class="scrollWrap"><table><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(cols=>`<tr>${cols.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty(none)
  function recent(limit){
    return table(['Account','Action','Details','Date'],data.events.slice(0,limit).map(e=>[esc(e.actor),esc(e.kind.replaceAll('_',' ')),esc(e.info),date(e.created)]))
  }
  function overview(){
    const {total,series}=data,top=Math.max(1,...series.flatMap(s=>[s.visits,s.signups]))
    const graph=`<div class="legend"><span>Page opens</span><span>Sign-ups</span></div><div class="barChart">${series.map(s=>`<div class="barDay"><div class="dayBars">${[s.visits,s.signups].map(n=>`<b style="height:${Number(n)/top*100}%"><i>${n}</i></b>`).join('')}</div><small>${new Date(s.date).toLocaleString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})}</small></div>`).join('')}</div>`
    return `<div class="figures">${stat('Students',total.users,(total.logins||0)+' signed in over 24h')}${stat('Active rooms',total.tables,total.rounds+' rounds completed')}${stat('Active plans',total.plans||0,'Includes complimentary access')}${stat('Net receipts',rupees(+total.gross + +total.refunds),'All time · Verified & manual')}</div>
      <div class="officeGrid">${card('Campus activity · 7 days (UTC)',graph)}
      ${card('Services',`<dl class="services"><dt>Database</dt><dd>${data.hosted?'Neon':'SQLite'}</dd><dt>Active sessions</dt><dd>${total.signed_in}</dd><dt>UPI reviews</dt><dd>${action('tab',data.sales.waiting+' pending','3')}</dd><dt>Online rounds</dt><dd>${data.rules.paused?'Paused':'Enabled'}</dd><dt>Email</dt><dd>${data.mail?'Configured':'Not connected'}</dd><dt>Payments</dt><dd>UPI · Manual verification</dd><dt>Scoring</dt><dd>+${data.rules.points} / win</dd></dl>`)}</div>${card('Recent activity',recent(6))}`
  }
  function students(plans=false){
    const results=table(['Username',...(plans?['Plan ends','Access']:['Email','Mobile','Class','Last sign-in','Status']),'Manage'],data.students.map(s=>[
      `<b>${esc(s.actor)}</b>`,...plans?[date(s.premium),s.premium>Date.now()?'Active':'Free']:[esc(s.email||'—'),esc(s.phone||'—'),esc(s.grade||'—'),date(s.last_login),s.blocked?'Suspended':'Active'],
      action('inspect',plans?'Manage plan':'View profile',s.actor)
    ]),'No matching students.')
    const search=`<form id="findStudent" class="row finder"><input name="query" aria-label="Search students" placeholder="Search by name, email, phone or class" value="${esc(query)}"><button class="primary">Search</button></form>`
    return `${plans?orderQueue()+card('Included study guides',`<p>${data.rules.books.map(i=>esc(books[i][0])).join(' · ')||'No benefits selected.'}</p>
      ${table(['Pass','Price','Book points','Reading access'],data.plans.map(p=>[passTerm(p),rupees(p.amount),p.reward,p.allBooks?'All guides':'Selected guides']))}
      <p>Book points are granted once per verified order. Saved guides stay on the account unless the payment is refunded.</p>${action('tab','Edit book benefits','2')}`):''}
      ${card(plans?'Plan access':'Student directory',search+results+`<div class="row pager">${page?action('prev','Previous'):''}<small>Page ${page+1}</small>${data.more?action('next','Next'):''}</div>`)}`
  }
  function orderQueue(){
    const receipt=data.verifiedOrder
    const success=receipt?`<section class="panel block" role="status"><h2>Payment verified · ${rupees(receipt.amount)}</h2>
      <p>Order ${esc(receipt.id)} added to Revenue. Plus access ends ${date(receipt.expires)}.</p>${action('tab','View Revenue','4','primary')}</section>`:''
    return success+card('UPI orders · '+data.sales.waiting+' awaiting verification',
      '<p>Match the UTR and amount in your own bank or UPI history before activation. Review requests are shown first, up to 50 at a time.</p>'+
      table(['Order','Student','Pass','Amount','UTR','Status','Action'],data.orders.map(o=>[
        esc(o.id)+'<br><small>'+date(o.created)+'</small>',esc(o.actor),passTerm(o,data.plans),rupees(o.amount),esc(o.submitted||'—'),
        ({review:'Needs review',pending:'Awaiting UTR',correct:'Correction requested'})[o.state],
        o.state==='review'?action('review', 'Review',o.id,'primary'):action('inspect','Profile',o.actor)
      ]),'No open orders.'))
  }
  function reviewOrder(id){
    const order=data.orders.find(o=>o.id===id)
    popup('Verify UPI transfer',`<p><b>${esc(order.actor)} · ${passTerm(order,data.plans)} · ${rupees(order.amount)}</b><br>Order ${esc(id)}<br>Reported UTR ${esc(order.submitted)}</p>
      ${order.existing_end>Date.now()?`<p>Current access ends ${date(order.existing_end)}. Verification adds the full paid term after that date.</p>`:''}
      <form id="verifyOrder" method="post" class="stack"><input type="hidden" name="orderId" value="${esc(id)}">
      <label>UTR from the bank credit<input required name="reference" autocomplete="off" inputmode="numeric" data-utr pattern="[0-9]{12}" placeholder="12 digits from your bank" aria-describedby="utrHint"><small id="utrHint" aria-live="polite"></small></label>
      <label>Amount received in rupees<input required name="amount" type="number" min="0.01" step=".01"></label>
      <label class="permission"><input type="checkbox" required name="confirmed">I verified the completed credit in my receiving account. This will record revenue and activate the pass.</label>
      <p id="verifyError" role="alert"></p><button class="primary">Record receipt &amp; activate</button></form>
      <p>Can’t match the transfer? Ask the student to correct the UTR or decline an unpaid order.</p>
      <div class="row wrap">${action('returnOrder','Request correction',id)}${action('declineOrder','Decline unpaid order',id,'leave')}</div>`)
  }
  function games(){
    const r=data.rules
    return card('Active tables',table(['Code','Players','Topic','Phase','Action'],data.rooms.map(room=>[room.id,room.members.map(esc).join(', '),esc(topics[room.topic][0]),room.phase,action('closeRoom','Close room',room.id)]),'No active rooms in the past five minutes.'))+
      card('Buzzer settings',`<form class="stack" id="rules">
      <label class="permission"><input type="checkbox" name="paused" ${r.paused?'checked':''}> Pause new rooms and rounds</label>
      <div class="entryGrid"><label>Points per correct answer<input name="points" type="number" min="1" max="100" value="${r.points}" required></label>
      <label>Seconds to answer<input name="seconds" type="number" min="4" max="30" value="${r.seconds}" required></label></div>
      <label>Campus announcement<input maxlength="180" name="notice" value="${esc(r.notice)}" placeholder="Optional message for signed-in students"></label>
      <fieldset><legend>Books included with every pass · 2-year passes always include all guides</legend><div class="bookChoices">${books.map((book,i)=>`<label><input type="checkbox" name="books" value="${i}" ${r.books.includes(i)?'checked':''}> ${esc(book[0])}</label>`).join('')}</div></fieldset>
      <p>New timing and points apply from the next round. Changes to book benefits appear when students reopen the library.</p><button class="primary">Save settings</button></form>`)
  }
  function revenue(){
    const {gross,refunds}=data.total
    return `<div class="figures">${stat('Gross receipts',rupees(gross),'All time')}${stat('Refunds',rupees(Math.abs(refunds)),'All time')}${stat('Net receipts',rupees(+gross + +refunds),'Before costs and taxes')}</div>`+
      card('StepByStepStudy Plus · All time',`<div class="figures">${stat('Pass orders',data.sales.requests,'Includes cancelled orders')}${stat('Verified payments',data.sales.verified,'Includes later refunds')}${stat('Active paid passes',data.sales.active_paid,'Excludes free grants')}${stat('Net pass receipts',rupees(data.sales.pass_net),'After recorded refunds')}</div>
      ${table(['Term','Price','Paid orders','Net receipts'],data.plans.map(p=>[passTerm(p),rupees(p.amount),data.sales[p.id],rupees(data.sales[p.id+'_net'])]))}
      <p>Verified orders only. Pending transfers and free access are excluded. Refunded orders are removed from these totals.</p>
      ${data.sales.monthly||data.sales.quarterly?`<p>Previous offers · 30 days × ${data.sales.monthly} · 90 days × ${data.sales.quarterly}</p>`:''}
      ${action('tab','Review UPI orders ('+data.sales.waiting+')','3')}`)+
      card('Record other income',`<p>Record non-pass payments only. Verify Plus payments in Subscriptions. Recording a refund ends the paid pass. Transfer the money back through your payment provider first.</p>
      <form class="row wrap" id="payment"><label>Username<input required name="actor"></label><label>Receipt reference<input required name="reference" minlength="3" maxlength="80"></label>
      <label>Amount in rupees<input required type="number" min="0.01" max="1000000" step=".01" name="amount"></label><button class="primary">Record payment</button></form>`)+
      card('Latest 50 transactions',table(['Reference','Username','Type','Date','Amount','Status'],data.receipts.map(r=>[esc(r.refund_of||r.reference),esc(r.actor),esc(r.plan),date(r.created),rupees(r.amount),r.refund_of?'Refund':r.refunded?'Refunded':action('refund','Record refund',r.reference)])))+
      card('Plan a month · Example only',`<p>Ten free entries → Parent chooses Plus → UPI credit → Verify in Subscriptions → Pass starts</p>
        <p>Try different numbers of new or renewed passes. This estimate is separate from recorded sales. Each pass counts once, when paid.</p>
        <div class="forecast" id="forecast">${data.plans.map((p,i)=>`<label>${passTerm(p)} · ${rupees(p.amount)}<input type="number" step="1" min="0" max="1000000" value="${i?20:50}" required></label>`).join('')}
          <label>Refunds in ₹<input type="number" min="0" step="0.01" value="0" required></label>
          <label>Other costs in ₹<input type="number" min="0" step="0.01" value="0" required></label></div>
        <output id="forecastResult" aria-live="polite"></output>`)
  }
  function estimate(){
    if(!$('forecast'))return
    const inputs=[...$('forecast').querySelectorAll('input')]
    const valid=inputs.every(i=>i.validity.valid&&i.valueAsNumber<1e10)
    const gross=data.plans.reduce((sum,p,i)=>sum+p.amount*inputs[i].valueAsNumber,0)
    const deductions=inputs.slice(data.plans.length).reduce((sum,i)=>sum+Math.round(i.valueAsNumber*100),0)
    $('forecastResult').textContent=valid?'Estimated receipts '+rupees(gross)+' · After refunds and costs '+rupees(gross-deductions)+' before tax':'Enter valid non-negative values.'
  }
  function blog(){
    return card('Study blog',`<div class="row wrap">${action('write','New article','','primary')}<a href="/blog" target="_blank" rel="noopener">Open public blog ↗</a></div>`+
      table(['Title','URL','Updated','Status',''],data.posts.map(p=>[esc(p.title),esc(p.slug),date(p.updated),+p.published?'Published':'Draft',action('edit','Edit',p.slug)]),'Create your first study article.'))
  }
  function draw(){
    if(closed)return
    app.innerHTML=`<main class="office" id="content" tabindex="-1">
      <aside class="ownerSide">${logo()}<small>OWNER CONSOLE</small><nav>${labels.map((s,i)=>action('tab',icon(glyphs[i],18)+s,i,i===tab?'selected':'')).join('')}</nav>
      ${btn('go:home',icon('back',17)+'Campus','backCampus')}</aside>
      <div class="officeMain"><header class="row wrap"><div><small>StepByStepStudy / Administration</small><h1>${labels[tab]}</h1></div>
      <div class="row">${action('refresh','Refresh')}<b>${esc(account.full||account.actor)}</b>${btn('password','Change password','soft')+btn('signOut','Sign out','leave')}</div></header>
      ${[overview,()=>students(),games,()=>students(true),revenue,blog,()=>card('Latest 60 account and owner events',recent(60))][tab]()}</div></main>`
    if(tab===4){$('forecast').oninput=estimate;estimate()}
  }
  async function reload(op='dashboard',fields={}){
    const id=++requestNo
    try{
      const result=await portal(op,{...fields,page,query})
      if(closed||id!==requestNo)return
      data=result
      modal.close()
      draw()
      if(result.verifiedOrder)toast('Payment verified and added to Revenue.')
      else if(op!=='dashboard')toast('Changes saved.')
    }catch(e){
      if(closed)return
      if(modal.open&&$('verifyError'))$('verifyError').textContent=e.message
      else if(!data&&$('loadError')){$('loadError').textContent=e.message;$('retryAdmin').hidden=false}
      else toast(e.message)
    }
  }
  async function inspect(actor){
    const s=await portal('inspect',{actor})
    if(closed)return
    popup('Student · '+actor,`<dl class="services">${[['Name',s.full],['Email',s.email],['Phone',s.phone],['Age',s.age],['Class',s.grade],['Study goal',s.goal],['Registered',date(s.joined)],['Last login',date(s.last_login)],['Book access until',date(s.premium)]].map(([key,val])=>`<dt>${key}</dt><dd>${esc(val||'—')}</dd>`).join('')}</dl>
      <form id="grant" class="row wrap"><input type="hidden" name="actor" value="${esc(actor)}"><label>Book access in days, from today<input name="days" type="number" min="0" max="366" required value="30"></label><button class="primary">Set access</button></form>
      <p>Complimentary access only. Choose 0 to end a grant. Paid passes and revenue stay unchanged.</p>
      ${actor===account.actor?'':action(s.blocked?'restore':'suspend',s.blocked?'Restore account':'Suspend account',actor)}
      <h3>Account history</h3>${table(['Action','Date'],s.events.map(e=>[esc(e.kind),date(e.created)]))}`)
  }
  function edit(p={}){
    popup(p.slug?'Edit article':'New article',`<form id="post" class="stack">
      <label>Title<input name="title" required maxlength="100" value="${esc(p.title||'')}"></label>
      <label>URL slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" ${p.slug?'readonly':''} placeholder="learn-java-arrays" value="${esc(p.slug||'')}"></label>
      <label>Search description<textarea name="excerpt" required maxlength="180">${esc(p.excerpt||'')}</textarea></label>
      <label>Article text<small>Separate paragraphs with a blank line. Start a heading with ## and a space. Start a question with ? and a space, then put the answer on the next line.</small><textarea name="body" rows="9" required maxlength="12000">${esc(p.body||'')}</textarea></label>
      <div class="row wrap"><button class="soft" value="draft">${+p.published?'Unpublish to draft':'Save draft'}</button><button value="publish" class="primary">Publish</button></div></form>`)
  }
  async function handleClick(e){
    const control=e.target.closest('[data-op]')
    if(!control)return
    const {op,id}=control.dataset
    try{
      if(op==='tab'){tab=+id;page=0;query='';draw();return reload()}
      if(op==='refresh'||op==='next'||op==='prev'){page+=op==='next'?1:op==='prev'?-1:0;return reload()}
      if(op==='inspect')return await inspect(id)
      if(op==='review')return reviewOrder(id)
      if(op==='write')return edit()
      if(op==='edit'){const p=await portal('article',{slug:id});if(!closed)edit(p);return}
      if(!confirm(op==='refund'?'Have you already returned the money? This records a full refund and ends any linked pass. Reference '+id:control.textContent+' · '+id+'?'))return
      if(op==='returnOrder'||op==='declineOrder')return reload(op,{id})
      if(op==='closeRoom')return reload(op,{id})
      if(op==='refund')return reload(op,{reference:id})
      if(op==='restore'||op==='suspend')return reload('suspend',{actor:id,blocked:op==='suspend'})
    }catch(e){toast(e.message)}
  }
  async function submit(e){
    const form=e.target,formId=form.getAttribute('id')
    if(!['findStudent','grant','payment','rules','post','verifyOrder'].includes(formId))return
    e.preventDefault()
    const fields=new FormData(form),values=Object.fromEntries(fields)
    if(formId==='findStudent'){query=values.query;page=0;return reload()}
    if(formId==='post')values.publish=e.submitter.value==='publish'
    if(formId==='verifyOrder'){
      values.id=fields.get('orderId')
      values.amount=Math.round(Number(values.amount)*100)
      values.confirmed=fields.has('confirmed')
    }
    if(formId==='rules'){values.books=fields.getAll('books');values.paused=fields.has('paused')}
    if(formId==='payment'){
      if(!confirm('Record a payment of ₹'+values.amount+' for '+values.actor+'?'))return
      values.amount=Math.round(Number(values.amount)*100)
    }
    const button=e.submitter
    if(button)button.disabled=true
    await reload(formId,values)
    if(button)button.disabled=false
  }
  app.addEventListener('click',handleClick)
  modal.addEventListener('click',handleClick)
  document.addEventListener('submit',submit)
  reload()
  return ()=>{
    closed=true
    app.removeEventListener('click',handleClick)
    modal.removeEventListener('click',handleClick)
    document.removeEventListener('submit',submit)
  }
}
