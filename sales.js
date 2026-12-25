'use strict'
const crypto=require('node:crypto')
const {check}=require('./game')
const day=86400000
const plans=[
  {id:'plus3m',months:3,amount:1100,reward:750},
  {id:'plus6m',months:6,amount:4900,reward:1500},
  {id:'plus12m',months:12,amount:9900,reward:2500},
  {id:'plus24m',months:24,amount:14900,reward:4000,allBooks:true}
]
// The IDs match the built-in catalogue in campus/data.js. The server prices
// each redemption and never trusts a balance or price from the browser.
const guideCosts=[500,500,600,700,250,300,400,350,0,0]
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
function createSales({db,one,audit,limit,settings}){
  async function access(actor){
    return Number((await one('SELECT access_end FROM sv_access WHERE actor=?',[actor]))?.access_end||0)
  }
  const open=actor=>one(`SELECT ${fields},submitted FROM sv_orders WHERE actor=? AND state IN ('pending','review','correct')`,[actor])
  // Each paid receipt supplies exactly one allowance. Looking it up instead
  // of crediting on sign-in also covers earlier purchases and reverses refunds.
  async function bookAccess(p){
    const [rules,paid]=await Promise.all([settings(),db(`SELECT o.id,o.plan,o.expires,
        COALESCE(r.spent,0) AS spent,COALESCE(r.redeemed,0) AS redeemed
      FROM sv_orders o LEFT JOIN sv_book_rewards r ON r.order_id=o.id
      WHERE o.actor=? AND o.state='paid' AND o.days>0 ORDER BY o.expires DESC`,[p.actor])])
    const now=Date.now(),active=paid.find(o=>o.expires>now)
    const plan=plans.find(item=>item.id===active?.plan)
    const premium=Math.max(+p.premium,+(paid[0]?.expires||0))
    const mask=paid.reduce((kept,row)=>kept|row.redeemed,0)
    const ids=guideCosts.map((_,i)=>i)
    const benefits=plan?.allBooks?ids:premium>now?rules.books:[]
    const wallet={
      kept:ids.filter(i=>mask&(1<<i)),points:plan?Math.max(0,plan.reward-active.spent):0,
      until:plan?+active.expires:0,allBooks:!!plan?.allBooks
    }
    return {active,notice:rules.notice,account:{premium,benefits,guides:rules.books,wallet}}
  }
  async function keepGuide(p,book){
    check(Number.isInteger(book)&&guideCosts[book]>0,'Choose a valid reward book.')
    const {active,account:{wallet}}=await bookAccess(p)
    if(wallet.kept.includes(book))return
    const price=guideCosts[book]
    check(active&&wallet.points>=price,'Not enough active book points. Refresh Rewards to check your balance.')
    // A compare-and-swap on the previous mask serializes competing clicks.
    const saved=await one(`INSERT INTO sv_book_rewards(order_id,redeemed,spent)
      SELECT id,?,? FROM sv_orders WHERE id=? AND actor=? AND state='paid' AND expires>?
      ON CONFLICT(order_id) DO UPDATE SET redeemed=excluded.redeemed,spent=excluded.spent
        WHERE sv_book_rewards.redeemed=? RETURNING order_id`,
      [active.redeemed|(1<<book),+active.spent+price,active.id,p.actor,Date.now(),active.redeemed])
    check(saved,'Your rewards changed. Refresh Rewards and try again.')
    await audit(p.actor,'guide_kept',String(book))
  }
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
      const ref=String(b.reference||'').replace(/\s/g,'')
      check(/^\d{12}$/.test(ref),'Use the 12-digit UPI reference (UTR) from the completed transfer.')
      await limit('report/'+actor,12,3600000)
      check(await one(`UPDATE sv_orders SET state='review',submitted=? WHERE id=? AND actor=? AND state IN ('pending','correct') RETURNING id`,
        [ref,b.id,actor]),'Refresh your order status before trying again.')
      await audit(actor,'payment_reported',b.id)
    }
    const [order,history,{account}]=await Promise.all([
      open(actor),db(`SELECT ${fields} FROM sv_orders WHERE actor=? AND days>0 AND state IN ('paid','refunded','declined') ORDER BY created DESC LIMIT 8`,[actor]),bookAccess(p)
    ])
    if(order?.state==='pending')order.upi=paymentLink(order)
    return {plans,order,history,until:account.premium,...account,payee:order?payee:null}
  }
  async function manage(actor,b){
    const now=Date.now()
    if(b.op==='verifyOrder'){
      const order=await one(`SELECT o.*,p.blocked,a.access_end FROM sv_orders o
        LEFT JOIN sv_profiles p ON p.actor=o.actor LEFT JOIN sv_access a ON a.actor=o.actor
        WHERE o.id=? AND o.state='review'`,[b.id])
      check(order,'Order already handled. Refresh Subscriptions and check Revenue before retrying.')
      check(b.confirmed===true&&typeof b.reference==='string'&&/^\d{12}$/.test(order.submitted)&&
        b.reference.replace(/\s/g,'')===order.submitted&&b.amount===+order.amount,'Match the reference and exact amount in your bank first.')
      check(order.blocked!=null,'Student account missing. Check the order before proceeding.')
      check(!+order.blocked,'This account is suspended. Review the student account first.')
      // A grant can arrive after checkout. Preserve that time and add the full
      // purchased term, while keeping the receipt timestamp at verification.
      const start=Math.max(now,+order.access_end)
      // Orders created before the calendar passes retain their agreed day count.
      const plan=plans.find(p=>p.id===order.plan)
      const expires=plan?calendarEnd(start,plan.months):start+order.days*day
      const duplicate='This UTR is a duplicate. Check the existing receipt in Revenue. Do not record it twice.'
      let saved
      try{
        saved=await one(`UPDATE sv_orders SET state='paid',receipt=submitted,paid=?,expires=?,days=?
          WHERE id=? AND state='review' AND submitted=? AND NOT EXISTS(SELECT 1 FROM sv_orders WHERE receipt=?)
          AND EXISTS(SELECT 1 FROM sv_profiles WHERE actor=? AND blocked=0)
          AND EXISTS(SELECT 1 FROM sv_access WHERE actor=? AND access_end=?) RETURNING actor`,
          [now,expires,(expires-start)/day,order.id,order.submitted,order.submitted,order.actor,order.actor,order.access_end])
      }catch(e){
        if(e.code==='23505'||e.errcode===2067)check(false,duplicate)
        throw e
      }
      if(!saved){
        check(!await one('SELECT id FROM sv_orders WHERE receipt=?',[order.submitted]),duplicate)
        check(false,'The order or account changed. Refresh Subscriptions before retrying.')
      }
      await audit(actor,'payment_verified',order.id)
      return {id:order.id,amount:+order.amount,expires}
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
        ${plans.map(({id})=>`COUNT(CASE WHEN state='paid' AND plan='${id}' THEN 1 END) AS ${id},
          COALESCE(SUM(CASE WHEN state='paid' AND plan='${id}' THEN amount ELSE 0 END),0) AS ${id}_net`).join(',')},
        COALESCE(SUM(CASE WHEN state='paid' AND plan='plus30' THEN 1 ELSE 0 END),0) AS monthly,
        COALESCE(SUM(CASE WHEN state='paid' AND plan='plus90' THEN 1 ELSE 0 END),0) AS quarterly
        FROM sv_orders WHERE days>0`,[Date.now()]),
      db(`SELECT ${fields},submitted,(SELECT access_end FROM sv_access a WHERE a.actor=sv_orders.actor) AS existing_end
        FROM sv_orders WHERE state IN ('review','pending','correct')
        ORDER BY CASE WHEN state='review' THEN 0 ELSE 1 END,created ASC LIMIT 50`),
      db('SELECT * FROM sv_income ORDER BY created DESC LIMIT 50')
    ])
    return {totals,queue,receipts,plans}
  }
  return {access,shop,manage,report,bookAccess,keepGuide}
}
module.exports={createSales,newID,paymentLink,plans,calendarEnd,guideCosts}
