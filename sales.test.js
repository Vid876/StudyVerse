'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const {sqliteAdapter}=require('./school-db')
const {school}=require('./school')
const {paymentLink,plans}=require('./sales')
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
test('UPI requests, review, matched bank credit, one grant, refund and independent free access',async t=>{
  const {alice,bob,staff}=setup(t)
  const buy={plan:'plus30',consent:true,amount:1,days:500}
  await assert.rejects(alice('order',{plan:'plus30'}),/adult/)
  await assert.rejects(alice('order',{plan:'invalid',consent:true}),/Choose/)
  const {order}=await alice('order',buy)
  assert.equal(order.amount,9900)
  assert.equal(order.days,30)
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
  assert.equal(paid.sales.monthly,1)
  assert.equal(paid.sales.waiting,0)
  const {profile}=await alice('me')
  assert(profile.premium>Date.now()+29*86400000)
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
  const buy={plan:'plus90',consent:true}
  const initial=(await alice('order',buy)).order
  await alice('cancelOrder',{id:initial.id})
  const order=(await alice('order',buy)).order
  assert.equal(order.amount,24900)
  const data={id:order.id,reference:'001122334455',amount:24900,confirmed:true}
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
test('payment QR matrix uses the expected byte-mode encoding and fits both passes',()=>{
  const qr=require('node:vm').runInNewContext(require('node:fs').readFileSync('campus/upi-qr.js','utf8')+';paymentMatrix')
  assert.equal(hash(JSON.stringify(qr('upi://pay?pa=test%40bank&pn=Demo&am=99.00&cu=INR'))),'c9a59bfe7b1a171a57def13988fac77534f80573857e9032ff8849120e0b1fc8')
  for(const p of plans)assert.equal(qr(paymentLink({...p,id:'SV123456789012'})).length,37)
})
