'use strict'

const {randomBytes}=require('node:crypto')
const {check,GameError,random}=require('./game')
const buzzer=require('./buzzer')
const pause=require('node:timers/promises').setTimeout
const idle=300000
const person=p=>({id:p.actor,name:JSON.parse(p.details).nickname||p.actor,registered:true,shirt:JSON.parse(p.details).shirt??3})
function view(user,r,waiting,hosted){
  const me=person(user)
  return {me,hosted,code:r?.id,members:r?.members||[me],chat:r?.messages||[],
    requests:r?.members[0]?.id===me.id?r.pending:[],waiting:waiting?[waiting]:[],
    desk:r?buzzer.view(r.desk,me):null,serverTime:Date.now()}
}
function remove(r,m){
  r.members=r.members.filter(p=>p.id!==m.id)
  delete r.seen[m.id]
  buzzer.remove(r.desk,m)
}
// Only the target desk participates in a write. Revision conflicts never
// serialize unrelated games. A read-only poll normally needs just one query.
async function roomAction(db,user,b,hosted,audit,rules){
  const command=b.command,me=person(user)
  const unbind=(id,code)=>db('UPDATE sv_profiles SET room=NULL WHERE actor=? AND room=?',[id,code])
  let code=user.room,joining=false
  if(command==='deskOpen'||command==='request'){
    check(!code,'Leave the current room first.')
    check(!rules.paused,'The owner paused new games.')
    joining=true
    code=command==='request'?String(b.id).trim().toUpperCase():randomBytes(3).toString('hex').toUpperCase()
    check(/^[A-F0-9]{6}$/.test(code),'Enter a valid room code.')
    const rows=await db('UPDATE sv_profiles SET room=? WHERE actor=? AND room IS NULL RETURNING actor',[code,me.id])
    check(rows.length,'You already have a room.')
  }
  if(!code){
    check(command==='hello'||command==='leave'||command==='cancel','Reopen your room.')
    return view(user,null,null,hosted)
  }
  let saved=false
  try{
    if(command==='deskOpen'){
      const r={id:code,members:[me],messages:[],pending:[],seen:{[me.id]:Date.now()}}
      buzzer.act(r,Object.assign(me,{uid:true}),{...b,action:'deskOpen'},check,random)
      delete me.uid
      const rows=await db('INSERT INTO sv_desks VALUES (?,0,?,?) ON CONFLICT DO NOTHING RETURNING code',[code,JSON.stringify(r),Date.now()])
      check(rows.length,'Try creating a room again.')
      saved=true
      return view(user,r,null,hosted)
    }
    for(let attempt=0;attempt<10;attempt++){
      const row=attempt===0&&user.snapshot&&user.room===code?user:
        (await db('SELECT revision,snapshot FROM sv_desks WHERE code=?',[code]))[0]
      if(!row){
        if(joining)throw new GameError('That room is unavailable.')
        await unbind(me.id,code)
        return view(user,null,null,hosted)
      }
      const r=JSON.parse(row.snapshot),now=Date.now()
      for(const p of r.members.slice())if(now-r.seen[p.id]>idle)remove(r,p)
      const player=r.members.find(p=>p.id===me.id)
      const pending=r.pending.some(p=>p.id===me.id)
      if(!r.members.length){
        await db('DELETE FROM sv_desks WHERE code=? AND revision=?',[code,row.revision])
        await unbind(me.id,code)
        if(joining)throw new GameError('This room has expired.')
        return view(user,null,null,hosted)
      }
      if(!joining&&!player&&!pending){
        await unbind(me.id,code)
        return view(user,null,null,hosted)
      }
      const host=player===r.members[0]
      let leave=false,rejected=null
      buzzer.tick(r.desk,now)
      if(command==='request'){
        check(buzzer.canJoin(r.desk)&&r.pending.length<10,'The room is playing or full.')
        r.pending.push(me)
      }else if(command==='leave'||command==='cancel'){
        check(command==='leave'||pending,'You already joined. Leave the room instead.')
        if(player)remove(r,player)
        r.pending=r.pending.filter(p=>p.id!==me.id)
        leave=true
      }else if(command==='respond'){
        check(host,'Only the host can accept requests.')
        const target=r.pending.find(p=>p.id===b.id)
        check(target,'Request has closed.')
        if(b.accept){
          check(buzzer.canJoin(r.desk),'Room is full or playing.')
          r.members.push(target)
          r.seen[target.id]=now
          buzzer.add(r.desk,target)
        }else rejected=target.id
        r.pending=r.pending.filter(p=>p.id!==target.id)
      }else if(command!=='hello'){
        check(player&&b.room===code,'Join this room first.')
        if(command==='chat'){
          const text=String(b.text||'').trim().replace(/\s+/g,' ')
          check(text&&text.length<=160&&!/(https?:|www\.|@|(?:\d[\s.-]*){7}|\0)/i.test(text),'Use short messages without links or contact details.')
          check(r.messages.filter(m=>m.id===player.id&&now-m.at<10000).length<8,'Please slow down.')
          r.messages.push({id:player.id,name:player.name,text,at:now})
          r.messages=r.messages.slice(-50)
        }else{
          check(['deskStart','deskNext','deskBuzz','deskAnswer','deskCode'].includes(command),'Unknown action.')
          if(command==='deskStart'){
            check(!rules.paused,'The owner paused new rounds.')
            r.desk.rules=rules
          }
          player.uid=true
          buzzer.act(r,player,{...b,action:command},check,random)
          delete player.uid
        }
      }
      if(player&&!leave){
        if(now-r.seen[player.id]>45000)r.seen[player.id]=now
        player.shirt=me.shirt
      }
      const next=JSON.stringify(r)
      if(next!==row.snapshot){
        const changed=r.members.length?
          await db('UPDATE sv_desks SET revision=revision+1,snapshot=?,touched=? WHERE code=? AND revision=? RETURNING code',[next,now,code,row.revision]):
          await db('DELETE FROM sv_desks WHERE code=? AND revision=? RETURNING code',[code,row.revision])
        if(!changed.length){await pause(5+Math.random()*20);continue}
      }
      saved=true
      if(rejected)await unbind(rejected,code)
      if(leave)await unbind(me.id,code)
      if(command==='deskNext'&&r.desk.phase==='finished')await audit(me.id,'round',code)
      return view(user,player&&!leave?r:null,(!player&&!leave)?code:null,hosted)
    }
    throw new GameError('Room busy. Try again.')
  }finally{
    if(joining&&!saved)await unbind(me.id,code)
  }
}
module.exports={roomAction}
