'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const {sqliteAdapter}=require('./school-db')
const {school}=require('./school')
const {paymentLink,plans,calendarEnd}=require('./sales')
const hash=v=>crypto.createHash('sha256').update(v).digest('hex')
function setup(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE users(name TEXT)')
  const query=sqliteAdapter(db),api=school(query)
  for(const actor of ['alice','bob']){
    db.prepare('INSERT INTO sv_profiles(actor,email,sid,expires) VALUES(?,?,?,?)').run(actor,actor+'@example.org',hash(actor),Date.now()+900000)
  }
  db.prepare('INSERT INTO sv_admin VALUES(?,?,?,?,?)').run(require('./owner-config').id,'unused','unused',hash('staff'),Date.now()+900000)
  const as=actor=>async(op,fields={})=>(await api.dispatch({action:'portal',op,...fields},actor,'local')).result
  const staff=async(op,fields={})=>(await api.admin({op,...fields},'staff','local')).result
  return {db,query,alice:as('alice'),bob:as('bob'),staff}
}
test('calendar terms keep India time and clamp month-end and leap dates',()=>{
  const at=s=>Date.parse(s+'T00:05:30.000+05:30')
  for(const [start,months,end] of [
    ['2026-12-01',3,'2027-03-01'],['2026-11-30',3,'2027-02-28'],
    ['2023-08-31',6,'2024-02-29'],['2024-02-29',12,'2025-02-28'],
    ['2023-04-19',24,'2025-04-19']
  ])assert.equal(calendarEnd(at(start),months),at(end))
})
test('all four UPI passes agree on price and grant the full term from verification',async t=>{
  const {alice,staff,db}=setup(t)
  for(const [months,amount] of [[3,1100],[6,4900],[12,9900],[24,14900]]){
    const plan='plus'+months+'m'
    const {order}=await alice('order',{plan,consent:true,amount:1,months:100,days:1})
    assert.equal(order.amount,amount)
    assert.equal(new URL(order.upi).searchParams.get('am'),(amount/100).toFixed(2))
    const details={id:order.id,reference:String(100000000000+months),amount,confirmed:true}
    await alice('reportPayment',details)
    db.prepare('UPDATE sv_orders SET created=1 WHERE id=?').run(order.id)
    const verified=await staff('verifyOrder',details)
    assert.equal(verified.sales[plan],1)
    assert.equal(verified.sales[plan+'_net'],amount)
    const {wallet,benefits}=await alice('me').then(r=>r.profile)
    assert.equal(wallet.points,({3:750,6:1500,12:2500,24:4000})[months])
    assert.equal(wallet.allBooks,months===24)
    assert.equal(benefits.length,months===24?10:3)
    assert.deepEqual((await alice('shop')).wallet,wallet)
    const row=db.prepare('SELECT * FROM sv_orders WHERE id=?').get(order.id)
    assert.equal(row.expires,calendarEnd(row.paid,months))
    assert.equal(row.expires-row.paid,row.days*86400000)
    assert.equal((await alice('me')).profile.premium,row.expires)
    assert.equal((await staff('refund',details)).sales[plan+'_net'],0)
    assert.equal((await alice('shop')).wallet.points,0)
  }
})
test('a grant during UPI review extends access without blocking or duplicating the receipt',async t=>{
  const {alice,staff,db}=setup(t)
  const {order}=await alice('order',{plan:'plus3m',consent:true})
  const details={id:order.id,reference:'\t0011 2233 4455 ',amount:1100,confirmed:true}
  await alice('reportPayment',details)
  const before=await staff('grant',{actor:'alice',days:30})
  const until=before.orders[0].existing_end
  assert.ok(until>Date.now())
  assert.equal(before.total.gross,0)
  await staff('suspend',{actor:'alice',blocked:true})
  await assert.rejects(staff('verifyOrder',details),/suspended/)
  await staff('suspend',{actor:'alice',blocked:false})
  const paid=await staff('verifyOrder',details)
  const end=calendarEnd(until,3)
  assert.deepEqual(paid.verifiedOrder,{id:order.id,amount:1100,expires:end})
  assert.equal(paid.orders.length,0)
  assert.equal(paid.total.gross,1100)
  assert.equal(paid.sales.pass_net,1100)
  assert.equal(paid.receipts.length,1)
  assert.equal(paid.receipts[0].reference,'001122334455')
  assert.equal(db.prepare('SELECT access_end FROM sv_access WHERE actor=?').get('alice').access_end,end)
  await assert.rejects(staff('verifyOrder',details),/already handled/)
  const result=await staff('refund',{reference:'001122334455'})
  assert.equal(result.sales.pass_net,0)
  assert.equal(db.prepare('SELECT access_end FROM sv_access WHERE actor=?').get('alice').access_end,until)
})
test('book points belong to a verified receipt, persist across visits, and cannot be double spent',async t=>{
  const {alice,bob,staff,db}=setup(t)
  const buy=async(plan,reference)=>{
    const {order}=await alice('order',{plan,consent:true})
    const details={id:order.id,reference,amount:order.amount,confirmed:true}
    await alice('reportPayment',details)
    await staff('verifyOrder',details)
    return order.id
  }
  const keep=book=>alice('keepGuide',{book,cost:0,points:9999})
  await assert.rejects(keep(2),/Not enough/)
  const id=await buy('plus3m','000000000001')
  await assert.rejects(bob('keepGuide',{book:2,id,actor:'alice'}),/Not enough/)
  for(const book of [8,-1,10,1.5,'0'])await assert.rejects(keep(book),/valid reward/)
  const race=await Promise.allSettled([keep(1),keep(2)])
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
  const {wallet}=await alice('shop')
  assert.equal(wallet.kept.length,1)
  assert.equal(wallet.points,wallet.kept[0]===1?250:150)
  await keep(wallet.kept[0])
  assert.deepEqual((await alice('me')).profile.wallet,wallet)
  await assert.rejects(keep(3),/Not enough/)
  db.prepare('UPDATE sv_orders SET expires=1 WHERE id=?').run(id)
  const expired=await alice('shop')
  assert.equal(expired.wallet.points,0)
  assert.deepEqual(expired.wallet.kept,wallet.kept)
  assert.deepEqual(expired.benefits,[])
  await buy('plus24m','000000000002')
  await keep(0)
  assert.equal((await alice('shop')).wallet.points,3500)
  await staff('refund',{reference:'000000000002'})
  assert.deepEqual((await alice('shop')).wallet,expired.wallet)
  assert.equal((await staff('dashboard')).total.gross,16000)
  await staff('refund',{reference:'000000000001'})
  assert.deepEqual((await alice('shop')).wallet.kept,[])
})
test('retired day passes cannot be purchased but existing orders keep their original terms',async t=>{
  const {alice,staff,db}=setup(t)
  for(const [plan,days,amount] of [['plus30',30,9900],['plus90',90,24900]]){
    await assert.rejects(alice('order',{plan,consent:true}),/Choose/)
    const id='old'+days
    db.prepare("INSERT INTO sv_orders(id,actor,plan,amount,days,created,state) VALUES(?,'alice',?,?,?,1,'pending')").run(id,plan,amount,days)
    const details={id,reference:String(200000000000+days),amount,confirmed:true}
    await alice('reportPayment',details)
    await staff('verifyOrder',details)
    const row=db.prepare('SELECT * FROM sv_orders WHERE id=?').get(id)
    assert.equal(row.expires-row.paid,days*86400000)
    await staff('refund',details)
  }
})
test('UPI requests, review, matched bank credit, one grant, refund and independent free access',async t=>{
  const {alice,bob,staff}=setup(t)
  const buy={plan:'plus12m',consent:true,amount:1,days:500}
  await assert.rejects(alice('order',{plan:'plus12m'}),/adult/)
  await assert.rejects(alice('order',{plan:'invalid',consent:true}),/Choose/)
  const {order}=await alice('order',buy)
  assert.equal(order.amount,9900)
  assert([365,366].includes(order.days))
  const link=new URL(order.upi)
  assert.equal(link.protocol,'upi:')
  assert.equal(link.searchParams.get('am'),'99.00')
  assert.equal(link.searchParams.get('cu'),'INR')
  assert.equal(link.searchParams.get('pa'),'9305993685@ptsbi')
  assert.equal(link.searchParams.get('pn'),'Vidya Chauahn')
  assert.match(link.searchParams.get('tn'),new RegExp(order.id))
  await assert.rejects(alice('order',buy),/open order/)
  await assert.rejects(bob('cancelOrder',{id:order.id}),/cannot/)
  assert.equal((await bob('shop')).order,undefined)
  const details={id:order.id,reference:'123456789012',amount:9900,confirmed:true}
  await assert.rejects(bob('reportPayment',details),/Refresh/)
  await assert.rejects(alice('reportPayment',{...details,reference:'1234'}),/12-digit/)
  await alice('reportPayment',details)
  await assert.rejects(alice('verifyOrder',details),/admin/)
  assert.equal((await alice('me')).profile.premium,0)
  const pending=await staff('dashboard')
  assert.equal(pending.total.gross,0)
  assert.equal(pending.sales.waiting,1)
  await staff('returnOrder',details)
  assert.equal((await alice('shop')).order.state,'correct')
  await alice('reportPayment',details)
  for(const bad of [{reference:'999999999999'},{amount:1},{confirmed:false}]){
    await assert.rejects(staff('verifyOrder',{...details,...bad}),/Match/)
  }
  const results=await Promise.allSettled([staff('verifyOrder',details),staff('verifyOrder',details)])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  const paid=await staff('dashboard')
  assert.equal(paid.total.gross,9900)
  assert.equal(paid.sales.active_paid,1)
  assert.equal(paid.sales.plus12m,1)
  assert.equal(paid.sales.waiting,0)
  const {profile}=await alice('me')
  assert(profile.premium>Date.now()+364*86400000)
  assert(profile.benefits.length)
  await assert.rejects(alice('order',buy),/active pass/)
  const other=(await bob('order',buy)).order
  await bob('reportPayment',{...details,id:other.id})
  await assert.rejects(staff('verifyOrder',{...details,id:other.id}),/duplicate/)
  await staff('declineOrder',{id:other.id})
  assert.equal((await bob('shop')).history[0].state,'declined')
  await staff('grant',{actor:'alice',days:2})
  const refund=await staff('refund',details)
  assert.equal(refund.total.refunds,-9900)
  assert.equal(refund.sales.pass_net,0)
  assert.equal(refund.sales.active_paid,0)
  const grant=(await alice('me')).profile.premium
  assert(grant>Date.now()&&grant<Date.now()+3*86400000)
  await staff('grant',{actor:'alice',days:0})
  assert.equal((await alice('me')).profile.premium,0)
  await assert.rejects(staff('refund',details),/refunded/)
})
test('server-marked maths checks, rolling reports and access expiry',async t=>{
  const {alice,bob,staff,query}=setup(t)
  const full={size:10,level:1}
  await assert.rejects(alice('startPractice',full),/active Plus/)
  await assert.rejects(alice('report'),/active Plus/)
  const short=await alice('startPractice',{size:3,level:0})
  assert.equal(short.questions.length,3)
  assert(!JSON.stringify(short.questions).includes('"answer"'))
  const attempt={id:short.id,answers:[0,1,2],score:3}
  await assert.rejects(bob('finishPractice',attempt),/expired/)
  await assert.rejects(alice('finishPractice',{...attempt,answers:[4,0,1]}),/Pick/)
  const result=await alice('finishPractice',attempt)
  assert.equal(result.score,result.paper.filter((q,i)=>q.answer===attempt.answers[i]).length)
  await assert.rejects(alice('finishPractice',attempt),/already scored/)
  const buy={plan:'plus24m',consent:true}
  const initial=(await alice('order',buy)).order
  await alice('cancelOrder',{id:initial.id})
  const order=(await alice('order',buy)).order
  assert.equal(order.amount,14900)
  const data={id:order.id,reference:'001122334455',amount:14900,confirmed:true}
  await alice('reportPayment',data)
  await staff('verifyOrder',data)
  for(let level=0;level<=2;level++){
    const run=await alice('startPractice',{...full,level})
    assert.equal(new Set(run.questions.map(q=>q.prompt)).size,10)
    assert(run.questions.every(q=>new Set(q.choices).size===4))
    await alice('finishPractice',{id:run.id,answers:Array(10).fill(0)})
  }
  assert.equal((await alice('report')).count,33)
  await query('UPDATE sv_maths SET finished=1 WHERE id=?',[short.id])
  assert.equal((await alice('report')).count,30)
  await query('UPDATE sv_orders SET expires=1 WHERE id=?',[order.id])
  await assert.rejects(alice('report'),/active Plus/)
  assert.equal((await alice('me')).profile.benefits.length,0)
})
test('previous receipts and refunds import once with unchanged balances',async t=>{
  const {db,staff}=setup(t)
  db.exec("INSERT INTO sv_ledger VALUES('ref','alice',1234,NULL,10),('old','bob',500,NULL,15),('return','bob',-500,'old',20)")
  sqliteAdapter(db);sqliteAdapter(db)
  const result=await staff('dashboard')
  assert.equal(result.total.gross,1734)
  assert.equal(result.total.refunds,-500)
  assert.equal(result.receipts.length,3)
  assert.equal(result.sales.pass_net,0)
})
test('payment QR matrix uses the expected byte-mode encoding and fits all passes',()=>{
  const qr=require('node:vm').runInNewContext(require('node:fs').readFileSync('campus/upi-qr.js','utf8')+';paymentMatrix')
  assert.equal(hash(JSON.stringify(qr('upi://pay?pa=test%40bank&pn=Demo&am=99.00&cu=INR'))),'c9a59bfe7b1a171a57def13988fac77534f80573857e9032ff8849120e0b1fc8')
  for(const p of plans){
    const link=paymentLink({...p,id:'SV123456789012'})
    assert.equal(new URL(link).searchParams.get('tn'),'StepByStepStudy SV123456789012')
    assert.equal(qr(link).length,37)
  }
})
