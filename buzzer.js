'use strict'

const {halls,question}=require('./campus/data')
const bank=require('./campus/curriculum')
const exercises=require('./campus/code-tasks')

// A seat belongs to a server-side player ID. Its number stays fixed across
// departures, host changes and reconnects. Only the server assigns seats.
function add(d,p){
  const seat=d.seats.lastIndexOf(null)
  d.seats[seat]=p.id
  d.scores[seat]=0
}
function create(members,hall,topic){
  const d={hall,topic,seats:Array(4).fill(null),scores:[0,0,0,0],phase:'lobby'}
  for(const p of members)add(d,p)
  return d
}
function canJoin(d){
  return !d||(['lobby','finished'].includes(d.phase)&&d.seats.includes(null))
}
function resolve(d,seat,now){
  d.phase='result'
  d.winner=seat
  d.owner=null
  d.elapsed=now-d.started
  if(seat!==null)d.scores[seat]+=d.rules?.points??20
}
function release(d,reason,now){
  d.owner=null
  d.reason=reason
  if(d.seats.every((id,i)=>!id||d.used.includes(i)))resolve(d,null,now)
}
function remove(d,p){
  const seat=d.seats.indexOf(p.id)
  if(seat<0)return
  d.seats[seat]=null
  d.scores[seat]=0
  if(d.seats.filter(Boolean).length<2){
    d.phase='lobby'
    d.scores.fill(0)
    d.owner=null
    d.task=null
  }else if(d.phase==='playing'&&!d.race){
    if(d.owner===seat)release(d,'Player left. Buzz in!',Date.now())
    else if(d.owner===null)release(d,d.reason,Date.now())
  }
}
function due(d){
  if(d?.phase!=='playing')return Infinity
  return d.owner===null?d.deadline:d.turnEnd
}
function tick(d,now){
  if(!d||now<due(d))return
  if(now>=d.deadline)resolve(d,null,d.deadline)
  else release(d,'Time’s up. Next player, buzz in!',now)
}
function next(d,step,now,id){
  // A shared countdown gives the other devices time to receive the question.
  const started=now+3000
  const key=d.round?.[step]
  const task=d.race?{exercise:key,why:exercises[key].hint}:
    key==null?question(d.topic,step):bank.get(d.topic,d.level,key)
  Object.assign(d,{id,step,phase:'playing',task,started,
    deadline:started+(d.race?240000:45000),owner:null,used:[],reason:'',winner:null})
}
function act(room,p,b,check,random){
  const d=room.desk,host=room.members[0]===p,now=Date.now()
  check(p.uid,'Sign in to play online.')
  if(b.action==='deskOpen'){
    check(host&&!d&&!room.run,'Leave your current activity first.')
    check(room.members.length<=4&&room.members.every(m=>m.uid),'Use 2–4 signed-in players or create a room alone.')
    check(Number.isInteger(b.hall)&&halls[b.hall]?.[5].includes(b.topic),'Choose a valid topic.')
    check(b.level===undefined||bank.valid(b.level),'Choose a class or course.')
    check(b.length===undefined||bank.lengths.includes(b.length),'Choose a valid round length.')
    check(!b.race||(b.hall===0&&b.topic===6),'Choose Python to run a coding race.')
    room.desk=create(room.members,b.hall,b.topic)
    Object.assign(room.desk,{level:b.level??9,length:b.race?3:b.length??3,race:b.race===true,
      introductory:b.level===undefined&&!b.race&&b.length===undefined})
    return
  }
  check(d&&b.room===room.id,'Please reopen this room.')
  const seat=d.seats.indexOf(p.id)
  check(seat>=0&&b.seat===seat,'You can only use your own seat.')
  tick(d,now)
  if(b.action==='deskStart'){
    check(host,'Only the host can start the round.')
    check(['lobby','finished'].includes(d.phase)&&room.members.length>=2,'Wait for a teammate or finish the current round.')
    d.scores.fill(0)
    d.level??=9
    d.length??=3
    d.deck??={}
    if(d.race){
      const start=d.level<=8?0:d.level<=10?8:16
      d.round=bank.draw(d.deck,d.length,8).map(i=>i+start)
    }else{
      // Old clients without a level get their original introduction just once.
      d.round=d.introductory?null:bank.draw(d.deck,d.length)
      d.introductory=false
    }
    next(d,0,now,random())
    return
  }
  check(d.id===b.question,'This question has changed.')
  if(b.action==='deskNext'){
    check(host&&d.phase==='result','Only the host can advance after a result.')
    if(d.step+1===(d.length??3))d.phase='finished'
    else next(d,d.step+1,now,random())
    return
  }
  check(d.phase==='playing','This question has ended.')
  check(now>=d.started,'Wait for the countdown.')
  if(d.race){
    check(b.action==='deskCode','Submit code for this challenge.')
    require('./code-judge').judge(d.task.exercise,b.source)
    resolve(d,seat,now)
    return
  }
  check(b.action!=='deskCode','This round uses buzzers.')
  if(b.action==='deskBuzz'){
    check(d.owner===null&&b.attempt===d.used.length,'Someone else buzzed first.')
    check(!d.used.includes(seat),'You already tried this question.')
    d.owner=seat
    d.used.push(seat)
    d.turnEnd=Math.min(now+(d.rules?.seconds??8)*1000,d.deadline)
  }else{
    check(d.owner===seat,'It is not your turn.')
    check(Number.isInteger(b.choice)&&b.choice>=0&&b.choice<4,'Choose A, B, C or D.')
    if(d.task.options[b.choice]===d.task.answer)resolve(d,seat,now)
    else release(d,'Incorrect. Next player, buzz in!',now)
  }
}
// Explicit per-player view. No choices leave the server until this player
// wins a buzz, and the correct choice is only disclosed after resolution.
function view(d,p){
  if(!d)return null
  const {hall,topic,seats,scores,phase,id,step,used,owner,task,winner,reason}=d
  const seat=seats.indexOf(p.id)
  const info={hall,topic,seats,scores,seat,phase,points:d.rules?.points??20,seconds:d.rules?.seconds??8,
    race:!!d.race,level:d.level??9,length:d.length??3}
  if(phase==='lobby'||phase==='finished')return info
  Object.assign(info,{id,step})
  if(d.race)info.exercise=task.exercise
  else{
    info.text=task.text
    if(task.code)info.code=task.code
  }
  if(phase==='playing'){
    Object.assign(info,{used,owner,reason,started:d.started,due:due(d)})
    if(owner===seat)info.options=task.options
  }else{
    Object.assign(info,{winner,answer:task.answer,letter:d.race?undefined:'ABCD'[task.options.indexOf(task.answer)],why:task.why,elapsed:d.elapsed})
  }
  return info
}
module.exports={act,view,tick,due,canJoin,add,remove}
