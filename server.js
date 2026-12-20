'use strict'

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const {promisify} = require('node:util')
const {DatabaseSync} = require('node:sqlite')
const challenges = require('./challenges')
const derive = promisify(crypto.scrypt)
const data = path.join(__dirname,'data')
if(require.main===module)fs.mkdirSync(data,{recursive:true})
const db = new DatabaseSync(require.main===module?path.join(data,'studyverse.db'):':memory:')
db.exec(`PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, salt TEXT, hash BLOB,
    look TEXT, coins INTEGER DEFAULT 0, earned INTEGER DEFAULT 0, owned INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS builds (
    id INTEGER PRIMARY KEY, owner INTEGER, game INTEGER, level INTEGER, colors TEXT, reward INTEGER, created INTEGER
  );
  CREATE INDEX IF NOT EXISTS personal ON builds(owner,id);`)
const sql = s=>db.prepare(s)
const lookup=sql('SELECT * FROM users WHERE name=?')
const getUser=sql('SELECT * FROM users WHERE id=?')
const prices=[0,0,0,0,40,70,100,150]
const random=()=>crypto.randomBytes(18).toString('hex')
const code=()=>crypto.randomBytes(3).toString('hex').toUpperCase()
const rooms=new Map(), sessions=new Map(), players=new Map(), limits=new Map()
const check=(condition,message)=>{if(!condition)throw Error(message)}
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
const hasProfile=p=>!!(p.uid||p.deviceProfile)
const person=p=>({id:p.id, name:p.name, look:p.look, registered:hasProfile(p)})
const takeCode=()=>{let id=code();while(players.has(id)||rooms.has(id))id=code();return id}

function createRoom(p) {
  const room={id:takeCode(),members:[p],pending:new Set(),messages:[],game:0,level:0,run:null}
  p.room=room
  rooms.set(room.id,room)
}
function createSession(res,hosted=false) {
  const token=random()
  const p={id:takeCode(),name:'Guest',uid:null,look:[0,0,0],coins:0,earned:0,owned:0,token,hosted,
    streams:new Set(),last:Date.now(),requests:new Set(),invites:new Set(),builds:[]}
  players.set(p.id,p)
  sessions.set(token,p)
  createRoom(p)
  res.setHeader('Set-Cookie',`sv=${token}; HttpOnly; SameSite=Strict; Path=/${hosted?'; Secure':''}`)
  return p
}
function snapshot(p){
  const r=p.room, run=r.run, task=run?.tasks[run.step]
  return {hosted:p.hosted,me:{...person(p),coins:p.coins,earned:p.earned,owned:p.owned},code:r.id,
    members:r.members.map(person), game:r.game,level:r.level,chat:r.messages,
    requests:p===r.members[0]?[...r.pending].map(person):[],
    invites:[...p.invites].map(t=>({code:t.id,host:t.members[0].name})),
    waiting:[...p.requests].map(t=>t.id),
    run:run&&{id:run.id,step:run.step,colors:run.colors,parts:run.tasks.map(t=>t.part),
      completedBy:run.by, reward:run.rewards[p.id],task:task&&{
        part:task.part,question:task.question,options:task.options,hint:run.wrong.has(p.id)?task.hint:null}}
  }
}
function emit(p) {
  if(!p?.streams.size)return
  const update=`data: ${JSON.stringify(snapshot(p))}\n\n`
  for(const stream of p.streams)stream.write(update)
}
function publish(room){room.members.forEach(emit)}
function cancelRequests(p){
  for(const r of p.requests){
    r.pending.delete(p)
    emit(r.members[0])
  }
  p.requests.clear()
  p.invites.clear()
}
function exit(p){
  const old=p.room
  cancelRequests(p)
  old.members=old.members.filter(m=>m!==p)
  if(!old.members.length){
    rooms.delete(old.id)
    for(const q of old.pending){q.requests.delete(old);emit(q)}
    for(const q of players.values())if(q.invites.delete(old))emit(q)
  }else{
    if(!hasProfile(old.members[0])&&old.game>1&&!old.run)old.game=0
    publish(old)
  }
}
function join(p,r){
  check(r&&r!==p.room&&rooms.has(r.id),'Room no longer available.')
  check(r.members.length<5,'Room is full.')
  check(!r.run&&!p.room.run,'Finish the current build before joining.')
  check(p.room.members.length===1,'Leave your current team first.')
  check(r.members.every(q=>!p.uid||p.uid!==q.uid),'This account is already in the room.')
  exit(p)
  r.members.push(p)
  p.room=r
  if(!hasProfile(p)&&r.game>1)r.game=0
  publish(r)
}
function applyUser(p,u){
  p.uid=u.id;p.name=u.name;p.coins=u.coins;p.earned=u.earned;p.owned=u.owned;p.look=JSON.parse(u.look)
}
function refreshUser(uid){
  const u=getUser.get(uid)
  for(const p of players.values())if(p.uid===uid){applyUser(p,u);publish(p.room)}
}
function throttle(key,max,period){
  const now=Date.now()
  let bucket=limits.get(key)
  if(!bucket||now>=bucket.until){bucket={count:0,until:now+period};limits.set(key,bucket)}
  check(++bucket.count<=max,'Please slow down and try again in a moment.')
}
async function auth(p,body,ip){
  check(!p.uid&&!p.auth,'You are already signed in or signing in.')
  throttle(ip+'/login',20,60000)
  const {name,password}=body
  check(typeof name==='string'&&/^[a-z0-9_]{3,18}$/i.test(name),'Choose 3–18 letters, digits or underscores.')
  check(typeof password==='string'&&password.length>=8&&password.length<=100,'Use 8–100 characters for your password.')
  p.auth=true
  try {
    let user=lookup.get(name)
    const salt=user?.salt||random()
    const hash=await derive(password,salt,64)
    if(body.action==='register'){
      check(!lookup.get(name),'Username taken. Choose another one.')
      sql('INSERT INTO users(name,salt,hash,look) VALUES (?,?,?,?)').run(name,salt,hash,JSON.stringify(p.look))
      user=lookup.get(name)
    }else check(user&&crypto.timingSafeEqual(hash,user.hash),'Check your username and password.')
    check(!p.room.members.some(m=>m.uid===user.id),'This account is already in this room.')
    if(body.action==='register'&&p.builds.length){
      sql('UPDATE users SET earned=?,coins=? WHERE id=?').run(p.earned,p.coins,user.id)
      for(const v of p.builds.slice().reverse()){
        sql('INSERT INTO builds(owner,game,level,colors,reward,created) VALUES (?,?,?,?,?,?)')
          .run(user.id,v.game,v.level,JSON.stringify(v.colors),v.reward,v.created)
      }
      user=getUser.get(user.id)
    }
    p.builds=[]
    applyUser(p,user)
    publish(p.room)
  } finally {p.auth=false}
}
function finish(r){
  const run=r.run
  for(const q of r.members){
    const reward=10+run.by.filter(id=>id===q.id).length*5+(!run.mistakes.has(q.id)&&run.by.includes(q.id)?5:0)
    run.rewards[q.id]=reward
    const record={game:r.game,level:r.level,colors:run.colors,reward,created:Date.now()}
    if(q.uid){
      sql('UPDATE users SET coins=coins+?,earned=earned+? WHERE id=?').run(reward,reward,q.uid)
      sql('INSERT INTO builds(owner,game,level,colors,reward,created) VALUES (?,?,?,?,?,?)')
        .run(q.uid,r.game,r.level,JSON.stringify(run.colors),reward,record.created)
      refreshUser(q.uid)
    }else{
      q.earned+=reward;q.coins+=reward;q.builds.unshift(record);q.builds.length=Math.min(q.builds.length,30)
    }
  }
}
async function action(p,b,ip){
  const r=p.room, host=r.members[0]===p
  const requireHost=()=>check(host,'Only the host can do this.')
  const id=String(b.id||'').trim().toUpperCase()
  switch(b.action){
    case 'hello':break
    case 'register': case 'login':
      check(!p.hosted,'Online demo profiles are local to your browser.')
      await auth(p,b,ip);break
    case 'device':{
      // Device-only profiles grant no server identity or access to another user's records.
      check(p.hosted&&!hasProfile(p),'Start with a guest session.')
      const {name,look,coins,earned,owned}=b
      check(typeof name==='string'&&/^[a-z0-9_]{3,18}$/i.test(name),'Use 3–18 letters, numbers or underscores.')
      check(Array.isArray(look)&&look.length===3&&valid(look[0],5)&&valid(look[1],5)&&valid(look[2],8),'Invalid avatar.')
      check(valid(coins,100000000)&&valid(earned,100000000)&&coins<=earned&&valid(owned,256),'Invalid device progress.')
      Object.assign(p,{name,look,coins,earned,owned,deviceProfile:true,builds:[]})
      break
    }
    case 'logout':
      exit(p);createRoom(p)
      Object.assign(p,{uid:null,deviceProfile:false,name:'Guest',look:[0,0,0],coins:0,earned:0,owned:0,builds:[]})
      break
    case 'look':
      check(Array.isArray(b.look)&&b.look.length===3&&valid(b.look[0],5)&&valid(b.look[1],5)&&valid(b.look[2],8),'Invalid look.')
      check(!prices[b.look[2]]||p.owned&(1<<b.look[2]),'Unlock this outfit in Rewards first.')
      p.look=b.look
      if(p.uid){sql('UPDATE users SET look=? WHERE id=?').run(JSON.stringify(p.look),p.uid);refreshUser(p.uid)}
      break
    case 'buy':{
      check(hasProfile(p)&&valid(b.item,8)&&prices[b.item],'Sign up to unlock outfits.')
      const bit=1<<b.item, price=prices[b.item]
      check(!(p.owned&bit)&&p.coins>=price,'You need more coins or already own this outfit.')
      if(p.uid){
        sql('UPDATE users SET coins=coins-?,owned=owned|? WHERE id=?').run(price,bit,p.uid)
        refreshUser(p.uid)
      }else{p.coins-=price;p.owned|=bit}
      break
    }
    case 'library':
      return {builds:p.uid?sql('SELECT game,level,colors,reward,created FROM builds WHERE owner=? ORDER BY id DESC LIMIT 50').all(p.uid).map(b=>({...b,colors:JSON.parse(b.colors)})):p.builds}
    case 'ranks':
      return {leaders:sql('SELECT name,earned,look FROM users WHERE earned>0 ORDER BY earned DESC,id LIMIT 10').all().map(u=>({...u,look:JSON.parse(u.look)}))}
    case 'request':{
      throttle(p.id+'/join',10,60000)
      const to=rooms.get(id)
      check(to&&to!==r,'Enter a different, active room code.')
      check(r.members.length===1&&!r.run,'Leave your current game or team first.')
      check(to.members.length<5&&!to.run,'This room is playing or full.')
      check(to.pending.size<10&&p.requests.size<4,'Too many pending requests.')
      p.requests.add(to);to.pending.add(p);emit(to.members[0])
      break
    }
    case 'cancel':{
      const target=rooms.get(id)
      if(target){target.pending.delete(p);p.requests.delete(target);emit(target.members[0])}
      break
    }
    case 'invite':{
      requireHost()
      throttle(p.id+'/join',10,60000)
      const target=players.get(id)
      check(target&&target.room!==r,'Enter a friend’s player ID.')
      check(!r.run&&r.members.length<5&&!target.room.run&&target.room.members.length===1,'Room or player is busy.')
      check(target.invites.size<6,'Too many pending invitations.')
      target.invites.add(r);emit(target)
      break
    }
    case 'respond':{
      const target=players.get(id)
      if(b.invite){
        const to=rooms.get(id)
        check(p.invites.delete(to),'Invitation expired.')
        if(b.accept)join(p,to)
      }else{
        requireHost()
        check(r.pending.has(target),'Request expired.')
        if(b.accept)join(target,r)
        else {r.pending.delete(target);target.requests.delete(r);emit(target)}
      }
      break
    }
    case 'leave':exit(p);createRoom(p);break
    case 'private':
      check(r.members.length===1&&!r.run,'Leave the team first.')
      cancelRequests(p)
      break
    case 'remove':{
      requireHost()
      const target=r.members.find(m=>m.id===id&&m!==p)
      check(target,'Player left.')
      exit(target);createRoom(target);emit(target)
      break
    }
    case 'chat':{
      throttle(p.id+'/chat',8,10000)
      const message=String(b.text||'').trim().replace(/\s+/g,' ')
      check(message.length>0&&message.length<=220,'Messages can have up to 220 characters.')
      check(!/(https?:|www\.|@|(?:\d[\s.-]*){7})/i.test(message),'Keep links and contact details out of room chat.')
      r.messages.push({id:p.id,name:p.name,text:message,at:Date.now()})
      if(r.messages.length>50)r.messages.shift()
      break
    }
    case 'select':
      requireHost()
      check(!r.run&&valid(b.game,5)&&valid(b.level,3),'Cannot change the current game.')
      check(b.game<2||r.members.every(hasProfile),'Everyone needs an account to play this game.')
      r.game=b.game;r.level=b.level
      break
    case 'start':
      requireHost()
      check(!r.run,'A build is already in progress.')
      check(r.game<2||r.members.every(hasProfile),'Everyone needs an account for this game.')
      r.run={id:random(),step:0,tasks:challenges(r.game,r.level),wrong:new Set(),mistakes:new Set(),rewards:{},colors:[],by:[]}
      break
    case 'answer':{
      const run=r.run
      check(run&&b.run===run.id&&run.step===b.step&&run.step<3,'Your teammate already answered this step.')
      check(valid(b.answer,3)&&valid(b.color,5),'Choose an answer and colour.')
      if(b.answer!==run.tasks[run.step].answer){
        run.wrong.add(p.id);run.mistakes.add(p.id)
      }else{
        run.colors.push(b.color);run.by.push(p.id);run.step++
        run.wrong.clear()
        if(run.step===3)finish(r)
      }
      break
    }
    case 'end':requireHost();r.run=null;break
    default:throw Error('Action unavailable.')
  }
  if(b.action!=='hello')publish(p.room)
  return snapshot(p)
}
const assets=['index.html','style.css','app.js','icons.js','room.js','build.js','device.js','materials/catalog.json']
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',pdf:'application/pdf',jpg:'image/jpeg',txt:'text/plain; charset=utf-8'}
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
  res.setHeader('Cache-Control','no-store')
  const url=req.url.split('?')[0]
  if(url!=='/api'&&url!=='/api/session'&&url!=='/events'){
    const file=url==='/'?'index.html':url.slice(1)
    if(!assets.includes(file)&&!/^scenes\/(game|cafe|bedroom|library|study|lounge)\.jpg$/.test(file)&&!/^materials\/[\w-]+\.(pdf|txt)$/.test(file)&&!/^materials\/pages\/a\d+-\d+\.jpg$/.test(file)){res.writeHead(404).end();return}
    if(file.endsWith('.pdf')){
      res.setHeader('Content-Security-Policy',"frame-ancestors 'self'")
      res.setHeader('Content-Disposition','inline')
    }
    let source=path.join(__dirname,file)
    if(file==='materials/catalog.json'&&!fs.existsSync(source))source=path.join(__dirname,'lessons.json')
    const stream=fs.createReadStream(source)
    stream.on('error',()=>res.writeHead(404).end())
    stream.on('open',()=>{res.setHeader('Content-Type',mime[file.split('.').pop()]);stream.pipe(res)})
    return
  }
  const token=req.headers.cookie?.match(/(?:^|; )sv=([a-f0-9]+)/)?.[1]
  let p=sessions.get(token)
  if(url==='/events'){
    if(!p||p.streams.size>=6){res.writeHead(403).end();return}
    res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
    p.streams.add(res);emit(p)
    res.on('close',()=>{p.streams.delete(res);p.last=Date.now()})
    return
  }
  res.setHeader('Content-Type','application/json')
  try{
    check(req.method==='POST'&&req.headers['content-type']==='application/json','Use JSON.')
    check(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host,'Invalid origin.')
    const ip=req.studyverseHosted?req.headers['x-real-ip']||req.socket?.remoteAddress:req.socket.remoteAddress
    let raw=req.body?(typeof req.body==='string'?req.body:JSON.stringify(req.body)):''
    if(!raw)for await (const chunk of req){raw+=chunk;check(raw.length<=4096,'Request too large.')}
    check(raw.length<=4096,'Request too large.')
    const b=JSON.parse(raw)
    if(!p){
      check(b.action==='hello','Session ended. Reload this page.')
      throttle(ip+'/hello',100,60000)
      p=createSession(res,!!req.studyverseHosted)
    }
    throttle(p.id,100,10000)
    p.last=Date.now()
    res.end(JSON.stringify(await action(p,b,ip)))
  }catch(e){
    res.writeHead(400).end(JSON.stringify({error:e.code||e instanceof SyntaxError?'Could not process that request.':e.message}))
  }
})
setInterval(()=>{
  const now=Date.now()
  for(const [k,v] of limits)if(v.until<now)limits.delete(k)
  for(const p of players.values()){
    if(p.streams.size){for(const s of p.streams)s.write(': alive\n\n')}
    else if(now-p.last>(p.room.members.length>1?120000:1800000)){
      exit(p);sessions.delete(p.token);players.delete(p.id)
    }
  }
},20000).unref()
const port=Number(process.env.PORT||3210)
const host=process.env.HOST||'127.0.0.1'
if(require.main===module){
  const open=process.argv.includes('--open')&&process.platform==='win32'&&host==='127.0.0.1'
  function launch(){
    const url=`http://${host}:${port}`
    console.log('Open '+url+' in your browser. Press Ctrl+C here to stop the server.')
    if(open)require('node:child_process').execFile('explorer.exe',[url],()=>{})
  }
  server.on('error',err=>{
    if(err.code==='EADDRINUSE'&&open){launch();return}
    throw err
  })
  server.listen(port,host,()=>{
    launch()
    // This checkout's owner can opt into private code sync. Clones are offline by default.
    if(fs.existsSync(path.join(__dirname,'.git','studyverse-sync.json'))){
      require('node:child_process').fork(path.join(__dirname,'tools','github-sync.js'),['--watch'],{windowsHide:true})
    }
  })
}else module.exports=server
