'use strict'

const crypto=require('node:crypto')
const derive=require('node:util').promisify(crypto.scrypt)
const challenges=require('./challenges')
const buzzer=require('./buzzer')
class GameError extends Error {}
const check=(condition,message)=>{if(!condition)throw new GameError(message)}
const prices=[0,0,0,0,40,70,100,150]
const random=()=>crypto.randomBytes(18).toString('hex')
const code=()=>crypto.randomBytes(3).toString('hex').toUpperCase()
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
const hasProfile=p=>!!p.uid
const displayName=p=>p.hosted&&!p.uid?'Guest '+p.id.slice(-4):p.name
const person=p=>({id:p.id, name:displayName(p), look:p.look, registered:hasProfile(p)})

// Persist IDs, never objects from HTTP streams. Rebuild references for membership
// and host checks each time a different server handles an action.
const packRun=run=>run&&{...run,wrong:[...run.wrong],mistakes:[...run.mistakes]}
const unpackRun=run=>run&&{...run,wrong:new Set(run.wrong),mistakes:new Set(run.mistakes)}
const ids=items=>Array.from(items,item=>item.id)
function checkpoint(p){
  const {game,level,run,members}=p.room
  if(members.length!==1||!run||run.step===3||run.team)return null
  return {game,level,run:packRun(run)}
}
function restore(p,saved){
  const {game,level}=saved, run=unpackRun(saved.run)
  run.by=run.by.map(()=>p.id)
  if(run.wrong.size)run.wrong=new Set([p.id])
  if(run.mistakes.size)run.mistakes=new Set([p.id])
  Object.assign(p.room,{game,level,run})
}
function createGame(accounts,state){
  const hosted=!!state
  const rooms=new Map(),sessions=new Map(),players=new Map(),limits=new Map(state?.limits)
  for(const record of state?.players||[]){
    const p={...record,streams:new Set(),requests:new Set(),invites:new Set()}
    players.set(p.id,p)
    sessions.set(p.token,p)
  }
  for(const record of state?.rooms||[]){
    const r={...record,pending:new Set(),members:record.members.map(id=>players.get(id)),run:unpackRun(record.run)}
    rooms.set(r.id,r)
    for(const p of r.members)p.room=r
  }
  for(const {id,requests,invites} of state?.players||[]){
    const p=players.get(id)
    for(const key of requests){
      const r=rooms.get(key)
      r.pending.add(p)
      p.requests.add(r)
    }
    for(const key of invites)p.invites.add(rooms.get(key))
  }
  function exportState(){
    return {
      players:Array.from(players.values(),({room,streams,requests,invites,auth,...p})=>
        ({...p,requests:ids(requests),invites:ids(invites)})),
      rooms:Array.from(rooms.values(),({pending,members,run,...r})=>
        ({...r,members:ids(members),run:packRun(run)})),
      limits:[...limits]
    }
  }
  function expire(now){
    for(const room of rooms.values())buzzer.tick(room.desk,now)
    for(const [k,v] of limits)if(v.until<now)limits.delete(k)
    for(const p of players.values()){
      if(p.streams.size){for(const s of p.streams)s.write(': alive\n\n')}
      else if(now-p.last>lifetime(p))drop(p)
    }
  }
  function drop(p){
    exit(p)
    sessions.delete(p.token)
    players.delete(p.id)
  }
  function changeToken(p,token){
    sessions.delete(p.token)
    p.token=token
    sessions.set(token,p)
  }
  const takeCode=()=>{let id=code();while(players.has(id)||rooms.has(id))id=code();return id}

  function createRoom(p) {
    const room={id:takeCode(),members:[p],pending:new Set(),messages:[],game:0,level:0,run:null}
    p.room=room
    rooms.set(room.id,room)
  }
  function createSession(token) {
    const p={id:takeCode(),name:'Guest',uid:null,look:[0,0,0],coins:0,earned:0,owned:0,token,hosted,
      streams:new Set(),last:Date.now(),requests:new Set(),invites:new Set(),builds:[]}
    players.set(p.id,p)
    sessions.set(token,p)
    createRoom(p)
    return p
  }
  function snapshot(p){
    const r=p.room, run=r.run, task=run?.tasks[run.step]
    return {hosted:p.hosted,me:{...person(p),coins:p.coins,earned:p.earned,owned:p.owned,listed:!!p.listed},code:r.id,
      members:r.members.map(person), game:r.game,level:r.level,chat:r.messages,desk:buzzer.view(r.desk,p),
      requests:p===r.members[0]?[...r.pending].map(person):[],
      invites:[...p.invites].map(t=>({code:t.id,host:displayName(t.members[0])})),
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
    if(old.desk)buzzer.remove(old.desk,p)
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
    check(!p.room.desk&&buzzer.canJoin(r.desk),'The desk is playing or full. Leave any other desk first.')
    check(!r.desk||p.uid,'Sign in to join a buzzer room.')
    check(!r.run&&!p.room.run,'Finish the current build before joining.')
    check(p.room.members.length===1,'Leave your current team first.')
    check(r.members.every(q=>!p.uid||p.uid!==q.uid),'This account is already in the room.')
    exit(p)
    r.members.push(p)
    p.room=r
    if(r.desk)buzzer.add(r.desk,p)
    if(!hasProfile(p)&&r.game>1)r.game=0
    publish(r)
  }
  function applyUser(p,u){
    p.uid=u.id;p.name=u.name;p.coins=u.coins;p.earned=u.earned;p.owned=u.owned;p.look=JSON.parse(u.look)
    p.listed=!!u.listed
  }
  function save(p){
    accounts.save(p,checkpoint(p))
    for(const other of players.values())if(other!==p&&other.uid===p.uid){
      Object.assign(other,{coins:p.coins,earned:p.earned,owned:p.owned,look:p.look})
      publish(other.room)
    }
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
      const user=accounts.find(name)
      const salt=user?.salt||random()
      const hash=await derive(password,salt,64,hosted?{N:32768,r:8,p:3,maxmem:64*1024*1024}:{})
      if(body.action==='register'){
        check(!accounts.find(name),'Username taken. Choose another one.')
        p.uid=accounts.create(name,salt,hash,body.enrollment)
        p.name=name
        for(const build of p.builds.slice().reverse())accounts.record(p.uid,build)
        save(p)
      }else{
        check(user&&crypto.timingSafeEqual(hash,user.hash),'Check your username and password.')
        check(!p.room.members.some(m=>m.uid===user.id),'This account is already in this room.')
        // A second device takes over the existing seat, including an active team game.
        const previous=hosted&&[...players.values()].find(q=>q.uid===user.id)
        if(previous&&(previous.room.members.length>1||previous.room.desk||previous.room.run||previous.requests.size||previous.invites.size)){
          check(p.room.members.length===1&&!p.room.run,'Leave your current game or team before resuming this account.')
          drop(p)
          changeToken(previous,p.token)
          previous.last=Date.now()
          return previous
        }
        if(previous)drop(previous)
        if(user.resume){
          check(p.room.members.length===1&&!p.room.run,'Leave your current game or team to resume your saved build.')
          restore(p,user.resume)
        }
        applyUser(p,user)
        if(hosted&&p.room.run)save(p)
      }
      p.builds=[]
      publish(p.room)
      return p
    } finally {p.auth=false}
  }
  function finish(r){
    const run=r.run
    for(const q of r.members){
      const reward=10+run.by.filter(id=>id===q.id).length*5+(!run.mistakes.has(q.id)&&run.by.includes(q.id)?5:0)
      run.rewards[q.id]=reward
      const record={game:r.game,level:r.level,colors:run.colors,reward,created:Date.now()}
      if(q.uid){
        q.coins+=reward;q.earned+=reward
        accounts.record(q.uid,record)
        save(q)
      }else{
        q.earned+=reward;q.coins+=reward;q.builds.unshift(record);q.builds.length=Math.min(q.builds.length,30)
      }
    }
  }
  async function action(p,b,ip){
    const r=p.room, host=r.members[0]===p
    buzzer.tick(r.desk,Date.now())
    const requireHost=()=>check(host,'Only the host can do this.')
    const id=String(b.id||'').trim().toUpperCase()
    switch(b.action){
      case 'hello':break
      case 'deskOpen':case 'deskStart':case 'deskNext':case 'deskBuzz':case 'deskAnswer':
        buzzer.act(r,p,b,check,random)
        break
      case 'register': case 'login':
        p=await auth(p,b,ip);break
      case 'logout':
        exit(p);createRoom(p)
        Object.assign(p,{uid:null,name:'Guest',look:[0,0,0],coins:0,earned:0,owned:0,builds:[],listed:false})
        break
      case 'look':
        check(Array.isArray(b.look)&&b.look.length===3&&valid(b.look[0],5)&&valid(b.look[1],5)&&valid(b.look[2],8),'Invalid look.')
        check(!prices[b.look[2]]||p.owned&(1<<b.look[2]),'Unlock this outfit in Rewards first.')
        p.look=b.look
        if(p.uid)save(p)
        break
      case 'buy':{
        check(hasProfile(p)&&valid(b.item,8)&&prices[b.item],'Sign up to unlock outfits.')
        const bit=1<<b.item, price=prices[b.item]
        check(!(p.owned&bit)&&p.coins>=price,'You need more coins or already own this outfit.')
        p.coins-=price;p.owned|=bit
        save(p)
        break
      }
      case 'library':return {builds:p.uid?await accounts.library(p.uid):p.builds}
      case 'ranks':return {leaders:await accounts.ranks()}
      case 'ranking':
        check(hosted&&p.uid&&typeof b.listed==='boolean','Log in to change leaderboard visibility.')
        p.listed=b.listed
        save(p)
        break
      case 'request':{
        throttle(p.id+'/join',10,60000)
        const to=rooms.get(id)
        check(to&&to!==r,'Enter a different, active room code.')
        check(!b.campus||to.desk,'Enter a buzzer room code.')
        check(!r.desk&&buzzer.canJoin(to.desk),'The desk is playing or full. Leave any other desk first.')
        check(!to.desk||p.uid,'Sign in to join a buzzer room.')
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
        check(!target.room.desk&&buzzer.canJoin(r.desk)&&(!r.desk||target.uid),'Room or player unavailable.')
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
        if(b.room!==undefined)check(r.id===b.room,'The room has changed.')
        throttle(p.id+'/chat',8,10000)
        const message=String(b.text||'').trim().replace(/\s+/g,' ')
        check(message.length>0&&message.length<=220,'Messages can have up to 220 characters.')
        check(!/(https?:|www\.|@|(?:\d[\s.-]*){7})/i.test(message),'Keep links and contact details out of room chat.')
        r.messages.push({id:p.id,name:displayName(p),text:message,at:Date.now()})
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
        check(!r.desk,'Leave the buzzer room before starting a build.')
        check(!r.run,'A build is already in progress.')
        check(r.game<2||r.members.every(hasProfile),'Everyone needs an account for this game.')
        r.run={id:random(),team:r.members.length>1,step:0,tasks:challenges(r.game,r.level),wrong:new Set(),mistakes:new Set(),rewards:{},colors:[],by:[]}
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
      default:throw new GameError('Action unavailable.')
    }
    if(hosted&&p.uid&&['start','answer','end','leave'].includes(b.action)&&!r.run?.team)save(p)
    if(b.action!=='hello')publish(p.room)
    return snapshot(p)
  }
  return {sessions,players,createSession,changeToken,snapshot,action,throttle,expire,exportState,emit}
}
function lifetime(p){
  return p.room.members.length>1?(p.hosted?300000:120000):1800000
}
module.exports={createGame,GameError,check,random,lifetime}
