'use strict'
// Synthetic room workloads only. This harness never opens a network connection.
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {sqliteAdapter}=require('../school-db')
const {roomAction}=require('../study-rooms')
const {random,check}=require('../game')
const buzzer=require('../buzzer')

async function main(){
  const size=Number(process.argv[2]||2500)
  assert(Number.isInteger(size)&&size>0&&size<=10000)
  const memory=new DatabaseSync(':memory:')
  memory.exec('CREATE TABLE users(name TEXT)')
  const query=sqliteAdapter(memory),teams=[],timings=[]
  const insert=memory.prepare('INSERT INTO sv_desks VALUES(?,0,?,?)')
  for(let i=0;i<size;i++){
    const code=i.toString(16).padStart(6,'0').toUpperCase()
    const members=Array.from({length:4},(_,n)=>({id:'p'+i+'_'+n,uid:true,shirt:3,registered:true}))
    const r={id:code,members,seen:Object.fromEntries(members.map(m=>[m.id,Date.now()])),messages:[],pending:[]}
    buzzer.act(r,members[0],{action:'deskOpen',topic:0,hall:0},check,random)
    buzzer.act(r,members[0],{action:'deskStart',room:code,seat:3},check,random)
    r.desk.started-=3001
    insert.run(code,JSON.stringify(r),Date.now())
    teams.push(members.map((m,n)=>({user:{actor:m.id,room:code,details:'{}'},args:{room:code,seat:3-n,question:r.desk.id,attempt:0}})))
  }
  async function run(p,command,other={}){
    const start=performance.now()
    try{return await roomAction(query,p.user,{...p.args,command,...other},false,async()=>{},{})}
    finally{timings.push(performance.now()-start)}
  }
  const start=performance.now()
  let won=0,missed=0
  async function exercise(team){
    await Promise.all(team.map(p=>run(p,'hello')))
    await run(team[0],'chat',{text:'Let’s discuss after this question.'})
    const claims=await Promise.allSettled(team.map(p=>run(p,'deskBuzz')))
    const eligible=claims.filter(c=>c.status==='fulfilled')
    assert.equal(eligible.length,1)
    for(const c of claims)if(c.status==='rejected'){
      assert.match(c.reason.message,/buzzed first/)
      missed++
    }
    const winner=team[claims.indexOf(eligible[0])]
    const result=await run(winner,'deskAnswer',{choice:eligible[0].value.desk.options.indexOf('3')})
    assert.equal(result.desk.scores.reduce((a,b)=>a+b),20)
    won++
  }
  for(let i=0;i<teams.length;i+=25)await Promise.all(teams.slice(i,i+25).map(exercise))
  timings.sort((a,b)=>a-b)
  const elapsed=performance.now()-start
  console.log(JSON.stringify({backend:'SQLite in memory, batches of 25 rooms',rooms:size,simulatedSeats:size*4,
    actions:timings.length,winners:won,expectedLostBuzzes:missed,ms:Math.round(elapsed),actionsPerSecond:Math.round(timings.length*1000/elapsed),
    latencyMs:[.50,.95,.99].map(q=>+timings[Math.floor(timings.length*q)].toFixed(2))}))
  memory.close()
}
main().catch(err=>{console.error(err);process.exitCode=1})
