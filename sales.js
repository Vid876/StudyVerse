'use strict'
const crypto=require('node:crypto')
const {check}=require('./game')
const day=86400000
const plans=[
  {id:'plus3m',months:3,amount:1100},
  {id:'plus6m',months:6,amount:4900},
  {id:'plus12m',months:12,amount:9900},
  {id:'plus24m',months:24,amount:14900}
]
// Preserve the local time in India and clamp dates such as 31 August to
// February's last day. The existing days column stores the actual interval.
function calendarEnd(start,months){
  const ist=330*60000
  const end=new Date(start+ist)
  const date=end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth()+months+1,0)
  end.setUTCDate(Math.min(date,end.getUTCDate()))
  return end.getTime()-ist
}
const payee={address:'9305993685@ptsbi',name:'Vidya Chauahn'}
const newID=()=>'SV'+crypto.randomBytes(6).toString('hex').toUpperCase()
const fields='id,actor,plan,days,amount,state,created,paid,expires,refunded'
// Compact the brand spaces to keep the full order ID within the 106-byte QR limit.
function paymentLink(order){
  const params={pa:payee.address,pn:payee.name,am:(order.amount/100).toFixed(2),cu:'INR',tn:'StepByStepStudy '+order.id}
  return 'upi://pay?'+Object.entries(params).map(([key,value])=>key+'='+encodeURIComponent(value)).join('&')
}
function createSales({db,one,audit,limit}){
  async function access(actor){
    return Number((await one('SELECT access_end FROM sv_access WHERE actor=?',[actor]))?.access_end||0)
  }
  const open=actor=>one(`SELECT ${fields},submitted FROM sv_orders WHERE actor=? AND state IN ('pending','review','correct')`,[actor])
  async function shop(p,b){
    const actor=p.actor,now=Date.now()
    if(b.op==='order'){
      check(p.email,'Complete your profile in Settings first.')
      const plan=plans.find(item=>item.id===b.plan)
      check(plan,'Choose a valid pass.')
      check(b.consent===true,'An adult must review the price and confirm.')
      await limit('order/'+actor,12,3600000)
      const saved=await one(`INSERT INTO sv_orders(id,actor,plan,days,amount,state,created)
        SELECT ?,?,?,?,?,'pending',? FROM sv_access WHERE actor=? AND access_end<=?
        ON CONFLICT DO NOTHING RETURNING id`,[newID(),actor,plan.id,(calendarEnd(now,plan.months)-now)/day,plan.amount,now,actor,now])
      check(saved,'You have an active pass or an open order. Refresh to see it.')
      await audit(actor,'pass_requested',saved.id)
    }
    if(b.op==='cancelOrder'){
      check(await one("UPDATE sv_orders SET state='closed' WHERE id=? AND actor=? AND state='pending' RETURNING id",[b.id,actor]),'This order cannot be cancelled. Refresh its status.')
      await audit(actor,'order_cancelled',b.id)
    }
    if(b.op==='reportPayment'){
      const ref=String(b.reference||'').trim()
      check(/^\d{12}$/.test(ref),'Use the 12-digit UPI reference (UTR) from the completed transfer.')
      await limit('report/'+actor,12,3600000)
      check(await one(`UPDATE sv_orders SET state='review',submitted=? WHERE id=? AND actor=? AND state IN ('pending','correct') RETURNING id`,
        [ref,b.id,actor]),'Refresh your order status before trying again.')
      await audit(actor,'payment_reported',b.id)
    }
    const [order,history,until]=await Promise.all([
      open(actor),db(`SELECT ${fields} FROM sv_orders WHERE actor=? AND days>0 AND state IN ('paid','refunded','declined') ORDER BY created DESC LIMIT 8`,[actor]),access(actor)
    ])
    if(order?.state==='pending')order.upi=paymentLink(order)
    return {plans,order,history,until,payee:order?payee:null}
  }
  async function manage(actor,b){
    const now=Date.now()
    if(b.op==='verifyOrder'){
      const order=await one("SELECT * FROM sv_orders WHERE id=? AND state='review'",[b.id])
      check(order,'Order already handled. Refresh the queue.')
      check(b.confirmed===true&&b.reference===order.submitted&&b.amount===+order.amount,'Match the reference and exact amount in your bank first.')
      // Orders created before the calendar passes retain their agreed day count.
      const plan=plans.find(p=>p.id===order.plan)
      const expires=plan?calendarEnd(now,plan.months):now+order.days*day
      const saved=await one(`UPDATE sv_orders SET state='paid',receipt=submitted,paid=?,expires=?,days=?
        WHERE id=? AND state='review' AND submitted=? AND NOT EXISTS(SELECT 1 FROM sv_orders WHERE receipt=?)
        AND EXISTS(SELECT 1 FROM sv_profiles WHERE actor=? AND blocked=0)
        AND EXISTS(SELECT 1 FROM sv_access WHERE actor=? AND access_end<=?) RETURNING actor`,
        [now,expires,(expires-now)/day,order.id,order.submitted,order.submitted,order.actor,order.actor,now])
      check(saved,'Check for a duplicate payment reference, an active pass or a suspended account.')
      await audit(actor,'payment_verified',order.id)
    }
    if(b.op==='returnOrder'||b.op==='declineOrder'){
      const state=b.op==='returnOrder'?'correct':'declined'
      check(await one("UPDATE sv_orders SET state=? WHERE id=? AND state='review' RETURNING actor",[state,b.id]),'Order no longer awaiting review.')
      await audit(actor,'order_'+state,b.id)
    }
  }
  async function report(){
    const [totals,queue,receipts]=await Promise.all([
      one(`SELECT COUNT(*) AS requests,
        COUNT(CASE WHEN state='review' THEN 1 END) AS waiting,
        COUNT(CASE WHEN paid IS NOT NULL THEN 1 END) AS verified,
        COUNT(CASE WHEN state='paid' AND expires>? THEN 1 END) AS active_paid,
        COALESCE(SUM(CASE WHEN state='paid' THEN amount ELSE 0 END),0) AS pass_net,
        COUNT(CASE WHEN state='paid' AND plan='plus3m' THEN 1 END) AS plus3m,
        COUNT(CASE WHEN state='paid' AND plan='plus6m' THEN 1 END) AS plus6m,
        COUNT(CASE WHEN state='paid' AND plan='plus12m' THEN 1 END) AS plus12m,
        COUNT(CASE WHEN state='paid' AND plan='plus24m' THEN 1 END) AS plus24m,
        COALESCE(SUM(CASE WHEN state='paid' AND plan='plus30' THEN 1 ELSE 0 END),0) AS monthly,
        COALESCE(SUM(CASE WHEN state='paid' AND plan='plus90' THEN 1 ELSE 0 END),0) AS quarterly
        FROM sv_orders WHERE days>0`,[Date.now()]),
      db(`SELECT ${fields},submitted FROM sv_orders WHERE state IN ('review','pending','correct')
        ORDER BY CASE WHEN state='review' THEN 0 ELSE 1 END,created ASC LIMIT 50`),
      db('SELECT * FROM sv_income ORDER BY created DESC LIMIT 50')
    ])
    return {totals,queue,receipts,plans}
  }
  return {access,shop,manage,report}
}
module.exports={createSales,newID,paymentLink,plans,calendarEnd}
