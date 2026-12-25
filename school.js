'use strict'
const crypto=require('node:crypto')
const derive=require('node:util').promisify(crypto.scrypt)
const {GameError,check,random}=require('./game')
const {roomAction}=require('./study-rooms')
const {adminAuth}=require('./admin-auth')
const {createSales,newID,plans}=require('./sales')
const {practice}=require('./practice')
const day=86400000
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
const emailOf=s=>String(s||'').trim().toLowerCase()
const validEmail=s=>s.length<=160&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s)
const digits=s=>String(s||'').replace(/[\s()-]/g,'')
function text(value,min,max,field){
  const clean=String(value??'').trim()
  check(clean.length>=min&&clean.length<=max&&!clean.includes('\0')&&clean.isWellFormed(),'Check '+field+'.')
  return clean
}
function integer(value,min,max){
  check(Number.isInteger(+value)&&+value>=min&&+value<=max,'Enter a number between '+min+' and '+max+'.')
  return +value
}
function enrollment(b){
  const email=emailOf(b.email),phone=digits(b.phone)
  check(validEmail(email),'Enter a valid email address.')
  check(!phone||/^\+?[0-9]{8,15}$/.test(phone),'Enter a valid mobile number.')
  const age=integer(b.age,8,100)
  check(b.consent===true,'Confirm the privacy notice and permission to sign up.')
  const details={nickname:b.name,full:text(b.full,2,70,'your name'),phone,age,
    grade:text(b.grade,1,45,'your class'),goal:text(b.goal,2,120,'your study goal'),consentAt:Date.now()}
  const mobileKey=phone.replace(/^(?:\+|00)/,'').replace(/^(?:91|0)(?=\d{10}$)/,'')||null
  return {email,details,joined:Date.now(),mobileKey}
}
function masked(p){
  const details=JSON.parse(p.details)
  return {actor:p.actor,email:p.email?p.email[0]+'•••@'+p.email.split('@')[1]:'',phone:details.phone?'•••• '+details.phone.slice(-3):'',
    grade:details.grade,age:details.age,joined:p.joined,last_login:p.last_login,blocked:!!+p.blocked,premium:+p.premium,verified:!!+p.verified}
}
const defaults={points:20,seconds:8,paused:false,books:[0,1,4],notice:''}
const origin='https://stepbystepstudy.vercel.app'
const mailReady=()=>!!(process.env.RESEND_API_KEY&&process.env.STUDYVERSE_FROM)
async function emailReset(address,token){
  const url=(process.env.STUDYVERSE_ORIGIN||origin)+'/#reset-'+token
  const response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.RESEND_API_KEY},
    body:JSON.stringify({from:process.env.STUDYVERSE_FROM,to:[address],subject:'Reset your StepByStepStudy password',
      text:'Use this private link within 15 minutes to reset your password. If you did not request this, ignore the message.\n\n'+url})})
  if(!response.ok)throw Error('Email unavailable')
}
function school(db,{hosted=false,delivery,resetLocal}={}){
  const one=async(q,args)=>(await db(q,args))[0]
  const audit=(actor,kind,info='')=>db('INSERT INTO sv_activity VALUES(?,?,?,?,?)',[random(),actor,kind,info,Date.now()])
  const settings=async()=>({...defaults,...JSON.parse((await one("SELECT value FROM sv_control WHERE setting='rules'"))?.value||'{}')})
  const enabled=()=>!!delivery||mailReady()
  async function limit(key,max,period){
    const now=Date.now()
    const bucket=digest(key)
    const row=await one(`INSERT INTO sv_buckets VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET
      hits=CASE WHEN sv_buckets.until_ms<=? THEN 1 ELSE sv_buckets.hits+1 END,
      until_ms=CASE WHEN sv_buckets.until_ms<=? THEN excluded.until_ms ELSE sv_buckets.until_ms END RETURNING hits`,
      [bucket,now+period,now,now])
    check(row.hits<=max,'Too many attempts. Please wait and try again.')
  }
  const sales=createSales({db,one,audit,limit,settings})
  const maths=practice({db,one,access:sales.access,limit})
  async function profile(p){
    const [{account,notice},trial]=await Promise.all([
      sales.bookAccess(p),one('SELECT used,live,classic FROM sv_trials WHERE actor=?',[p.actor])
    ])
    if(trial&&trial.live!==p.room)trial.live=null
    return {actor:p.actor,email:p.email,...JSON.parse(p.details),verified:!!+p.verified,
      ...account,notice,hosted,trial:trial||null}
  }
  async function enter(p,b){
    const {kind,id}=b
    check(['live','classic','visit'].includes(kind)&&typeof id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(id),'Invalid game entry.')
    if(kind==='live'){
      check(p.room===id&&p.snapshot&&JSON.parse(p.snapshot).members.some(m=>m.id===p.actor),'Join this room first.')
    }
    const premium=await sales.access(p.actor)
    if(premium>Date.now())return {allowed:true,premium}
    // Import at most the three entries allowed by the old browser trial once.
    // The upsert serializes simultaneous admissions. Retrying a visit, game
    // or confirmed live seat does not charge a second entry.
    const prior=integer(b.prior||0,0,3)
    const trial=await one(`INSERT INTO sv_trials(actor,used,${kind}) VALUES(?,?,?)
      ON CONFLICT(actor) DO UPDATE SET
        used=CASE WHEN sv_trials.${kind}=excluded.${kind} THEN sv_trials.used ELSE sv_trials.used+1 END,
        ${kind}=excluded.${kind}
      WHERE sv_trials.used<10 OR sv_trials.${kind}=excluded.${kind}
      RETURNING used,live,classic`,[p.actor,prior+1,id])
    if(trial&&trial.live!==p.room)trial.live=null
    return {allowed:!!trial,trial:trial||{used:10},premium}
  }
  async function recovery(b,ip){
    check(enabled(),'Email delivery is not connected yet. Password recovery is unavailable.')
    await limit('mail/'+ip,10,600000)
    if(b.op==='forgot'){
      const email=emailOf(b.email)
      check(validEmail(email),'Enter your email address.')
      await limit('recipient/'+email,3,900000)
      const token=crypto.randomBytes(32).toString('hex')
      const found=await one('UPDATE sv_profiles SET reset_hash=?,reset_until=? WHERE email=? AND blocked=0 RETURNING actor',
        [digest(token),Date.now()+900000,email])
      if(found){
        try{await (delivery||emailReset)(email,token)}catch{
          await audit(found.actor,'delivery_failed')
        }
      }
      return {message:'If an account matches, check your email for a reset link.'}
    }
    check(/^[a-f0-9]{64}$/.test(b.token),'Link invalid or expired.')
    const password=b.password
    check(typeof password==='string'&&password.length>=8&&password.length<=100,'Use 8–100 characters.')
    const salt=random(),hash=await derive(password,salt,64,hosted?{N:32768,r:8,p:3,maxmem:67108864}:{})
    const args=[digest(b.token),Date.now()]
    const invalidate='UPDATE sv_profiles SET reset_hash=NULL,reset_until=NULL,sid=NULL,expires=0,verified=1 WHERE reset_hash=? AND reset_until>? AND blocked=0 RETURNING actor'
    const who=hosted?await one(`WITH changed AS (${invalidate}) UPDATE sv_accounts SET salt=?,verifier=? FROM changed WHERE sv_accounts.id=changed.actor RETURNING changed.actor`,[...args,salt,hash.toString('base64')]):resetLocal(invalidate,args,salt,hash)
    check(who,'Link invalid or expired.')
    await audit(who.actor,'password_reset')
    return {message:'Password updated. Sign in again.'}
  }
  async function identity(token,withRoom=false){
    if(!token)return
    const extra=withRoom?',d.revision,d.snapshot,c.value AS rules':''
    const joins=withRoom?"LEFT JOIN sv_desks d ON d.code=p.room LEFT JOIN sv_control c ON c.setting='rules'":''
    const now=Date.now()
    const p=await one(`SELECT p.*${extra} FROM sv_profiles p ${joins} WHERE p.sid=? AND p.expires>? AND p.blocked=0`,[digest(token),now])
    if(p&&+p.expires-now<900000)await db('UPDATE sv_profiles SET expires=? WHERE sid=?',[now+1800000,p.sid])
    return p
  }
  async function saveEnrollment(data,write){
    async function checkContacts(){
      const matches=await db('SELECT email,mobile_key FROM sv_profiles WHERE email=? OR mobile_key=?',[data.email,data.mobileKey])
      check(!matches.some(row=>row.email===data.email),'This email is already in use. Sign in with your existing account.')
      check(!matches.length,'This mobile number is already in use. Sign in or enter another number.')
    }
    await checkContacts()
    try{return await write()}
    catch(err){
      // Two simultaneous signups can pass the first check. The unique indexes
      // decide the winner in the same transaction as the account write.
      if(err.code==='23505'||err.errcode===2067)await checkContacts()
      throw err
    }
  }
  async function authenticate(b,ip,run,token){
    await limit('signin/'+ip,30,60000)
    const registering=b.action==='register'
    let name=text(b.name,3,160,'username or email')
    const record=await one('SELECT actor,blocked,details FROM sv_profiles WHERE '+(name.includes('@')?'email':'actor')+'=?',[emailOf(name)])
    check(!Number(record?.blocked),'This account is suspended.')
    if(!registering&&record)name=JSON.parse(record.details).nickname||record.actor
    const input={action:b.action,name,password:b.password}
    if(registering){
      check(/^[a-zA-Z0-9_]{3,18}$/.test(name),'Use 3–18 letters, digits or underscores for your username.')
      input.enrollment=enrollment(b)
      check(!record,'This game name is already in use. Choose another name or sign in.')
    }
    // A new guest token preserves Classic login semantics and rotates at sign-in.
    const sign=async()=>{
      const fresh=await run({action:'hello'},undefined)
      return run(input,fresh.cookie)
    }
    const signed=registering?await saveEnrollment(input.enrollment,sign):await sign()
    const actor=signed.result.me.name.toLowerCase(),now=Date.now()
    const saved=await one(`INSERT INTO sv_profiles(actor,sid,expires,last_login) VALUES(?,?,?,?)
      ON CONFLICT(actor) DO UPDATE SET sid=excluded.sid,expires=excluded.expires,last_login=excluded.last_login
      WHERE sv_profiles.blocked=0 RETURNING actor`,[actor,digest(signed.cookie||token),now+1800000,now])
    check(saved,'Account unavailable.')
    await audit(actor,registering?'signup':'login')
    return signed
  }
  async function dispatch(b,token,ip,run){
    if(['register','login'].includes(b.action))return authenticate(b,ip,run,token)
    if(b.action==='portal'&&b.op==='visit'){
      await db('INSERT INTO sv_visits VALUES(?,1) ON CONFLICT(day) DO UPDATE SET hits=sv_visits.hits+1',[new Date().toISOString().slice(0,10)])
      return {result:{ok:true}}
    }
    if(b.action==='portal'&&['forgot','reset'].includes(b.op))return {result:await recovery(b,ip)}
    if(b.action==='portal'&&b.op==='catalog')return {result:{plans,guides:(await settings()).books}}
    const p=await identity(token,b.action==='portal'&&(b.op==='room'||(b.op==='enter'&&b.kind==='live')))
    if(b.action==='portal'&&b.op==='me')return {result:{profile:p?await profile(p):null,mail:enabled()}}
    check(p,'Sign in to continue.')
    if(b.action==='logout'){
      if(p.room)await roomAction(db,p,{command:'leave'},hosted,audit,{})
      await db('UPDATE sv_profiles SET sid=NULL,expires=0 WHERE actor=? AND sid=?',[p.actor,p.sid])
      return {result:{signedOut:true},cookie:random()}
    }
    if(b.action!=='portal'){
      check(!b.action.startsWith('desk'),'Use Play online to open a study desk.')
      const classic=await run(b,token)
      if(b.action==='hello')check(classic.result.me?.registered,'Sign in to continue.')
      return classic
    }
    if(b.op==='enter')return {result:await enter(p,b)}
    if(b.op==='solve'||(b.op==='room'&&b.command==='deskCode')){
      await limit(p.actor+'/code',40,60000)
      if(b.op==='solve')return {result:require('./code-judge').judge(b.exercise,b.source)}
    }
    if(b.op==='room'){
      const rules={...defaults,...JSON.parse(p.rules||'{}')}
      if(b.command==='request')await limit(p.actor+'/join',10,60000)
      if(b.command==='request'||b.command==='deskOpen'){
        const trial=await one('SELECT used FROM sv_trials WHERE actor=?',[p.actor])
        check(!trial||trial.used<10||await sales.access(p.actor)>Date.now(),'Free entries used. Choose Plus to play again.')
        if(trial&&!p.room)await db('UPDATE sv_trials SET live=NULL WHERE actor=? AND live IS NOT NULL',[p.actor])
      }
      return {result:await roomAction(db,p,b,hosted,audit,rules)}
    }
    if(['shop','order','cancelOrder','reportPayment'].includes(b.op))return {result:await sales.shop(p,b)}
    if(b.op==='keepGuide'){
      await sales.keepGuide(p,b.book)
      return {result:{profile:await profile(p)}}
    }
    if(['startPractice','finishPractice','report'].includes(b.op))return {result:await maths(p,b)}
    if(b.op==='preferences'){
      const details=JSON.parse(p.details)
      let data
      if(!p.email){
        b.name=p.actor
        data=enrollment(b)
        Object.assign(details,data.details)
        p.email=data.email
      }
      details.shirt=integer(b.shirt,0,5)
      details.motion=!!b.motion
      details.grade=text(b.grade,1,45,'class')
      details.goal=text(b.goal,2,120,'goal')
      p.details=JSON.stringify(details)
      if(data){
        const saved=await saveEnrollment(data,()=>one(`UPDATE sv_profiles SET email=?,mobile_key=?,details=?
          WHERE actor=? AND sid=? AND email IS NULL RETURNING actor`,[data.email,data.mobileKey,p.details,p.actor,p.sid]))
        check(saved,'Profile changed. Reload and try again.')
      }else await db('UPDATE sv_profiles SET details=? WHERE actor=? AND sid=?',[p.details,p.actor,p.sid])
      return {result:{profile:await profile(p)}}
    }
    throw new GameError('Use the separate admin sign-in.')
  }
  async function manage(admin,b){
    const actor=admin.actor,now=Date.now()
    let verifiedOrder
    const subject=emailOf(b.actor)
    if(['inspect','suspend','grant','payment'].includes(b.op)){
      const p=await one('SELECT * FROM sv_profiles WHERE actor=?',[subject])
      check(p,'Choose an existing student.')
      if(b.op==='inspect'){
        await audit(actor,'view_contact',subject)
        const events=await db('SELECT kind,created FROM sv_activity WHERE actor=? ORDER BY created DESC LIMIT 12',[subject])
        return {...masked(p),...JSON.parse(p.details),email:p.email,events,premium:await sales.access(subject),grantUntil:+p.premium}
      }
      if(b.op==='suspend'){
        check(subject!==actor,'The owner cannot be suspended.')
        await db('UPDATE sv_profiles SET blocked=?,sid=NULL,expires=0 WHERE actor=?',[b.blocked?1:0,subject])
        if(p.room)await roomAction(db,p,{command:'leave'},hosted,audit,{})
      }
      if(b.op==='grant'){
        const days=integer(b.days,0,366)
        await db('UPDATE sv_profiles SET premium=? WHERE actor=?',[days?now+days*day:0,subject])
        await audit(subject,days?'access_'+days+'_days':'access_ended',actor)
      }
      if(b.op==='payment'){
        const ref=text(b.reference,3,80,'receipt ID')
        const amount=integer(b.amount,1,100000000)
        check(await one(`INSERT INTO sv_orders(id,actor,plan,days,amount,state,receipt,paid,created)
          VALUES(?,?,'manual',0,?,'paid',?,?,?) ON CONFLICT DO NOTHING RETURNING id`,[newID(),subject,amount,ref,now,now]),'Duplicate receipt ID.')
      }
      await audit(actor,b.op,subject)
    }else if(['verifyOrder','returnOrder','declineOrder'].includes(b.op)){
      verifiedOrder=await sales.manage(actor,b)
    }else if(b.op==='refund'){
      const original=text(b.reference,3,80,'receipt ID')
      check(await one("UPDATE sv_orders SET state='refunded',refunded=? WHERE receipt=? AND state='paid' RETURNING id",[now,original]),'Receipt unavailable or already refunded.')
      await audit(actor,'refund',original)
    }else if(b.op==='rules'){
      check(Array.isArray(b.books)&&b.books.length<=10,'Check the selected guides.')
      const rules={paused:!!b.paused,points:integer(b.points,1,100),seconds:integer(b.seconds,4,30),
        books:[...new Set(b.books.map(i=>integer(i,0,9)))],notice:text(b.notice||'',0,180,'announcement')}
      await db("INSERT INTO sv_control VALUES ('rules',?) ON CONFLICT(setting) DO UPDATE SET value=excluded.value",[JSON.stringify(rules)])
      await audit(actor,'rules')
    }else if(b.op==='closeRoom'){
      await db('DELETE FROM sv_desks WHERE code=?',[b.id])
      await db('UPDATE sv_profiles SET room=NULL WHERE room=?',[b.id])
      await audit(actor,'close_room',b.id)
    }else if(b.op==='post'){
      check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug)&&b.slug.length<=80,'Use lowercase words and hyphens in the URL.')
      await db(`INSERT INTO sv_posts VALUES(?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,
        excerpt=excluded.excerpt,body=excluded.body,published=excluded.published,updated=excluded.updated`,
        [b.slug,text(b.title,3,100,'title'),text(b.excerpt,5,180,'description'),text(b.body,10,12000,'article'),b.publish?1:0,now])
      await audit(actor,b.publish?'publish':'draft',b.slug)
    }else if(b.op==='article'){
      return await one('SELECT * FROM sv_posts WHERE slug=?',[b.slug])
    }else check(b.op==='dashboard','Unknown control.')
    const q=text(b.query||'',0,100,'search').toLowerCase(),pattern='%'+q.replace(/[%_]/g,'')+'%'
    const page=integer(b.page||0,0,100000)
    const today=new Date(now).toISOString().slice(0,10)
    const [total,students,rules,orders,posts,events,rooms,visits,trend]=await Promise.all([
      one(`SELECT COUNT(*) AS users, SUM(CASE WHEN access_end>? THEN 1 ELSE 0 END) AS plans,
        SUM(CASE WHEN last_login>? THEN 1 ELSE 0 END) AS logins,
        (SELECT COUNT(*) FROM sv_activity WHERE kind='round') AS rounds,
        (SELECT COUNT(*) FROM sv_profiles WHERE sid IS NOT NULL AND expires>?) AS signed_in,
        (SELECT COALESCE(SUM(amount),0) FROM sv_income WHERE amount>0) AS gross,
        (SELECT COALESCE(SUM(amount),0) FROM sv_income WHERE amount<0) AS refunds,
        (SELECT COUNT(*) FROM sv_desks WHERE touched>?) AS tables FROM sv_profiles JOIN sv_access USING(actor)`,[now,now-day,now,now-300000]),
      db(`SELECT actor,email,details,joined,last_login,blocked,access_end AS premium,verified FROM sv_profiles JOIN sv_access USING(actor)
        WHERE actor LIKE ? OR email LIKE ? OR lower(details) LIKE ? ORDER BY COALESCE(last_login,0) DESC,actor LIMIT 21 OFFSET ?`,[pattern,pattern,pattern,page*20]),
      settings(),sales.report(),
      require('./publishing').adminPosts(db),
      db("SELECT actor,kind,info,created FROM sv_activity WHERE kind <> 'round' ORDER BY created DESC LIMIT 60"),
      db('SELECT code,snapshot,touched FROM sv_desks WHERE touched>? ORDER BY touched DESC LIMIT 50',[now-300000]),
      db('SELECT * FROM sv_visits WHERE day>=? ORDER BY day',[new Date(now-6*day).toISOString().slice(0,10)]),
      db('SELECT CAST(joined / 86400000 AS BIGINT) AS bucket,COUNT(*) AS hits FROM sv_profiles WHERE joined>=? GROUP BY CAST(joined / 86400000 AS BIGINT)',[now-7*day])
    ])
    const series=Array.from({length:7},(_,i)=>{
      const date=new Date(now-(6-i)*day).toISOString().slice(0,10)
      const start=Date.parse(date)
      return {date,visits:visits.find(v=>v.day===date)?.hits||0,signups:trend.find(t=>+t.bucket===start/day)?.hits||0}
    })
    return {total,series,today,verifiedOrder,students:students.slice(0,20).map(masked),more:students.length>20,page,
      rules,receipts:orders.receipts,orders:orders.queue,sales:orders.totals,plans:orders.plans,posts,events,rooms:rooms.map(row=>{
        const r=JSON.parse(row.snapshot)
        return {id:row.code,members:r.members.map(m=>m.name),phase:r.desk.phase,topic:r.desk.topic,touched:row.touched}
      }),mail:enabled(),hosted}
  }
  return {dispatch,identity,admin:adminAuth({hosted,one,limit,manage,audit})}
}
module.exports={school}
