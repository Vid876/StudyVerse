'use strict'

const {GameError,check}=require('../game')
const {play}=require('../cloud')
const {services}=require('../hosted')

module.exports=async function session(req,res){
  res.setHeader('Content-Type','application/json')
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  try{
    check(req.method==='POST'&&req.headers['content-type']==='application/json','Use JSON.')
    check(!req.headers.origin||req.headers.origin==='https://'+req.headers.host,'Invalid origin.')
    const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body)
    check(raw&&Buffer.byteLength(raw)<=60000,'Invalid request size.')
    let body
    try{body=JSON.parse(raw)}catch{throw new GameError('Invalid request.')}
    check(typeof body?.action==='string','Invalid request.')
    if(body.action==='chat')check(typeof body.text==='string'&&!body.text.includes('\0')&&body.text.isWellFormed(),'Invalid text.')
    const token=req.headers.cookie?.match(/(?:^|;\s*)__Host-sv=([a-f0-9]{36})(?:;|$)/)?.[1]
    const ip=req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown'
    if(body.action!=='portal')check(Buffer.byteLength(raw)<=4096,'Invalid request size.')
    const {database,campus}=services()
    const {result,cookie}=await campus.dispatch(body,token,ip,(action,key)=>play(database,action,key,ip))
    if(cookie)res.setHeader('Set-Cookie',`__Host-sv=${cookie}; HttpOnly; SameSite=Strict; Path=/; Secure`)
    res.end(JSON.stringify(result.desk?{...result,serverTime:Date.now()}:result))
  }catch(err){
    if(err instanceof GameError)return res.writeHead(400).end(JSON.stringify({error:err.message}))
    console.error('Step By Step Study storage failure',String(err.code||err.name).slice(0,25))
    res.writeHead(503).end(JSON.stringify({error:'Cloud save unavailable. Please reconnect and try again.'}))
  }
}
