'use strict'

const crypto=require('node:crypto')
const {setTimeout:pause}=require('node:timers/promises')
const {createGame,GameError,random,check}=require('./game')
const buzzer=require('./buzzer')
const digest=value=>crypto.createHash('sha256').update(value).digest('hex')

// Each request owns an isolated copy of active rooms. Only login/registration
// reads a password verifier and only new accounts write one.
function changesFor(store,account){
  const dirty=new Map(),builds=[]
  let registration
  return {
    find(){
      if(!account)return
      return {...account,look:JSON.stringify(account.avatar),hash:Buffer.from(account.verifier,'base64')}
    },
    create(name,salt,hash,enrollment){
      registration={salt,verifier:hash.toString('base64'),enrollment}
      return name.toLowerCase()
    },
    save(p,resume){
      dirty.set(p.uid,{id:p.uid,name:p.name,avatar:p.look,coins:p.coins,earned:p.earned,owned:p.owned,
        listed:!!p.listed,resume,...registration})
    },
    record(owner,build){builds.push({owner,build})},
    library:store.library,ranks:store.ranks,
    pending:()=>({changes:[...dirty.values()],builds})
  }
}

async function play(store,body,token,ip){
  const auth=['login','register'].includes(body.action)
  const session=token&&digest(token)
  const hello=body.action==='hello'
  if(session&&hello){
    const cached=await store.poll(session)
    if(cached&&Date.now()<cached.refresh)return {result:cached.view}
  }
  const name=auth&&typeof body.name==='string'&&/^[a-z0-9_]{3,18}$/i.test(body.name)?body.name.toLowerCase():null
  const client=digest(ip)
  for(let attempt=0;attempt<10;attempt++){
    const {version,world,account}=await store.load(name)
    const accounts=changesFor(store,account)
    const game=createGame(accounts,world)
    const now=Date.now()
    game.expire(now)
    let p=game.sessions.get(session),cookie
    if(!p){
      check(hello,'Session ended. Reload this page.')
      game.throttle(client+'/hello',100,60000)
      cookie=random()
      p=game.createSession(digest(cookie))
    }
    let result,denied
    game.throttle(p.id,100,10000)
    p.last=now
    try{
      result=await game.action(p,body,client)
    }catch(err){
      // Keep rate limits on rejected sign-ins and room-code guesses.
      if(!(err instanceof GameError)||!(auth||body.action==='request'||body.action==='invite'))throw err
      denied=err
    }
    if(['ranks','library'].includes(body.action))return {result}
    if(!denied&&(auth||body.action==='logout')){
      cookie=random()
      game.changeToken(game.players.get(result.me.id),digest(cookie))
    }
    // Polling reads just this session's public view. Refresh presence less
    // frequently than the game UI to avoid a write on every poll.
    const views={}
    for(const [key,q] of game.sessions){
      const heartbeat=q.last+(q.room.members.length>1?60000:240000)
      views[key]={refresh:Math.min(heartbeat,buzzer.due(q.room.desk)),view:game.snapshot(q)}
    }
    const next={version,world:game.exportState(),views,...accounts.pending()}
    if(await store.commit(next)){
      if(denied)throw denied
      return {result,cookie}
    }
    await pause(10+Math.random()*(attempt+1)*25)
  }
  throw new GameError('The room is busy. Please try again.')
}
module.exports={play}
