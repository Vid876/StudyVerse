'use strict'
const crypto=require('node:crypto')
const scrypt=require('node:util').promisify(crypto.scrypt)
const {check,GameError}=require('./game')
const seed=require('./owner-config')
const lifetime=30*60000
const digest=value=>crypto.createHash('sha256').update(value).digest('hex')
const derive=(password,salt)=>scrypt(password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
async function matches(password,record){
  check(typeof password==='string'&&password.length>0&&password.length<=128,'Invalid admin ID or password.')
  const key=await derive(password,record.salt)
  return crypto.timingSafeEqual(key,Buffer.from(record.verifier,'hex'))
}

// No student cookie, email or profile claim can supply this identity.
function adminAuth({hosted,one,limit,manage,audit}){
  const actor=seed.id
  const initial=hosted?seed.live:seed.local
  return async function admin(b,token,ip){
    const op=b.op
    if(op==='login'){
      await limit('office/login/'+ip,8,900000)
      const stored=await one('SELECT salt,verifier FROM sv_admin WHERE actor=?',[actor])
      const credentials=stored||initial
      const valid=await matches(b.password,credentials)
      check(valid&&String(b.id).trim().toLowerCase()===actor,'Invalid admin ID or password.')
      const cookie=crypto.randomBytes(32).toString('hex')
      const expires=Date.now()+lifetime
      const saved=await one(`INSERT INTO sv_admin(actor,salt,verifier,sid,expires) VALUES(?,?,?,?,?)
        ON CONFLICT(actor) DO UPDATE SET sid=excluded.sid,expires=excluded.expires
        WHERE sv_admin.verifier=excluded.verifier RETURNING actor`,
        [actor,credentials.salt,credentials.verifier,digest(cookie),expires])
      check(saved,'Password changed. Sign in again.')
      await audit(actor,'admin_login')
      return {cookie,result:{actor,expires}}
    }
    const sid=token&&digest(token)
    if(op==='logout'){
      if(sid&&await one('UPDATE sv_admin SET sid=NULL,expires=0 WHERE sid=? RETURNING actor',[sid]))await audit(actor,'admin_logout')
      return {cookie:'',result:{signedOut:true}}
    }
    const user=sid&&await one('SELECT actor,expires FROM sv_admin WHERE actor=? AND sid=? AND expires>?',[actor,sid,Date.now()])
    if(op==='session')return {result:{actor:user?.actor||null,expires:Number(user?.expires)||0}}
    check(user,'Admin sign-in required.')
    if(op==='password'){
      await limit('office/password/'+ip,6,900000)
      const current=await one('SELECT salt,verifier FROM sv_admin WHERE sid=?',[sid])
      check(current&&await matches(b.password,current),'Current password is incorrect.')
      check(typeof b.next==='string'&&b.next.length>=15&&b.next.length<=128&&b.next!==b.password,'Choose a different password of 15–128 characters.')
      const salt=crypto.randomBytes(24).toString('hex')
      const verifier=(await derive(b.next,salt)).toString('hex')
      check(await one('UPDATE sv_admin SET salt=?,verifier=?,sid=NULL,expires=0 WHERE sid=? AND expires>? RETURNING actor',
        [salt,verifier,sid,Date.now()]),'Admin sign-in required.')
      await audit(actor,'admin_password_changed')
      return {cookie:'',result:{signedOut:true}}
    }
    return {result:await manage(user,b)}
  }
}
async function adminRequest(req,res,body,service,hosted){
  const key=hosted?'__Host-sv-admin':'sv-admin'
  res.setHeader('Content-Type','application/json')
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  try{
    check(req.method==='POST'&&req.headers['content-type']==='application/json','Use JSON.')
    const origin=req.headers.origin
    check(!origin||origin===(hosted?'https://':'http://')+req.headers.host,'Invalid origin.')
    const raw=typeof body==='string'?body:JSON.stringify(body)
    check(raw&&Buffer.byteLength(raw)<=60000,'Invalid request size.')
    const b=JSON.parse(raw)
    check(typeof b?.op==='string','Invalid request.')
    const cookiePattern=new RegExp('(?:^|;\\s*)'+key+'=([a-f0-9]{64})(?:;|$)')
    const token=req.headers.cookie?.match(cookiePattern)?.[1]
    const ip=(hosted&&req.headers['x-real-ip'])||req.socket.remoteAddress||'unknown'
    const {cookie,result}=await service.admin(b,token,ip)
    if(cookie!==undefined)res.setHeader('Set-Cookie',key+'='+cookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(cookie?lifetime/1000:0)+(hosted?'; Secure':''))
    res.end(JSON.stringify(result??null))
  }catch(err){
    if(err instanceof GameError){
      const status=err.message==='Admin sign-in required.'?401:err.message.startsWith('Too many')?429:400
      return res.writeHead(status).end(JSON.stringify({error:err.message}))
    }
    if(err instanceof SyntaxError)return res.writeHead(400).end(JSON.stringify({error:'Invalid request.'}))
    res.writeHead(503).end(JSON.stringify({error:'Admin service unavailable. Please try again.'}))
  }
}
module.exports={adminAuth,adminRequest}
