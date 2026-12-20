'use strict'
// Run with node --test test.js. Importing the server uses an isolated in-memory database.
const {test,before,after}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const server=require('./server')
const questions=require('./challenges')
const {allowed,checkText}=require('./tools/github-sync')
let base
before(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  base=`http://127.0.0.1:${server.address().port}`
})
after(()=>server.close())
test('code sync excludes local data, library files, credentials and generated files',()=>{
  for(const name of ['app.js','src/new-game.ts','Start StudyVerse.cmd','tools/github-sync.js','lessons.json','README.md','scenes/game.jpg','vercel.json','.vercelignore']){
    assert.equal(allowed(name),true,name)
  }
  for(const name of ['data/studyverse.db','materials/book.pdf','materials/catalog.json','materials/pages/example.jpg',
    'materials/local.js','data/users.js','src/.env.js','.git/config','node_modules/package/index.js','keys.js','credentials.ts','lib/secret.js','.env','test.log','scenes/photo.jpg','scenes/game.png','.vercel/project.json']){
    assert.equal(allowed(name),false,name)
  }
  assert.throws(()=>checkText('ghp_'+'x'.repeat(36)))
  assert.throws(()=>checkText('a'+String.fromCharCode(0)+'b'))
})
test('only the six room photos are served',async()=>{
  for(const name of ['game','library','study','lounge','cafe','bedroom']){
    const image=await fetch(base+'/scenes/'+name+'.jpg')
    assert.equal(image.headers.get('content-type'),'image/jpeg')
    await image.body.cancel()
  }
  assert.equal((await fetch(base+'/scenes/other.jpg')).status,404)
})
async function client(){
  let cookie=''
  async function send(action,body={}){
    const res=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify({action,...body})})
    cookie=res.headers.get('set-cookie')?.split(';')[0]||cookie
    const answer=await res.json()
    if(!res.ok)throw Error(answer.error)
    if(answer.me)send.state=answer
    return answer
  }
  await send('hello')
  send.stream=()=>fetch(base+'/events',{headers:{cookie}})
  return send
}
async function build(team){
  const {run}=await team[0]('start')
  for(let step=0;step<3;step++){
    const player=team[step%team.length]
    const task=(await player('hello')).run.task
    assert(!('answer' in task))
    for(let i=0;i<3;i++){
      const {run:result}=await player('answer',{run:run.id,step,answer:i,color:step})
      if(result.step===step+1)break
      assert.ok(result.task.hint)
    }
    assert.equal(player.state.run.step,step+1)
  }
  for(const p of team){
    const {run:r}=await p('hello')
    assert.deepEqual(r.colors,[0,1,2])
    assert.ok(r.reward>=10)
    assert.equal(r.completedBy.length,3)
  }
  await assert.rejects(team[0]('answer',{run:run.id,step:2,answer:0,color:0}))
  await team[0]('end')
}
test('five players, invite and join requests, room chat, host controls, shared build and room capacity',async()=>{
  const [host,p2,p3,p4,p5,p6]=await Promise.all(Array.from({length:6},client))
  const team=[host,p2,p3,p4,p5]
  const id=host.state.code
  await host('invite',{id:p2.state.me.id})
  assert.equal((await p2('hello')).invites[0].code,id)
  await p2('respond',{id,invite:true,accept:true})
  for(const p of [p3,p4,p5]){
    await p('request',{id})
    assert.equal((await host('hello')).requests[0].id,p.state.me.id)
    await host('respond',{id:p.state.me.id,accept:true})
  }
  await assert.rejects(p6('request',{id}),/full/)
  await assert.rejects(p5('start'),/host/)
  await assert.rejects(host('select',{game:2,level:2}),/account/)
  await p3('chat',{text:'Team ready'})
  const stream=await p5.stream(),reader=stream.body.getReader()
  const snapshot=JSON.parse(new TextDecoder().decode((await reader.read()).value).slice(6))
  assert.equal(snapshot.chat[0].text,'Team ready')
  await p4('chat',{text:'Ready'})
  assert.match(new TextDecoder().decode((await reader.read()).value),/Ready/)
  await reader.cancel()
  assert.equal((await p6('hello')).chat.length,0)
  assert.equal((await host('hello')).members.length,5)
  await build(team)
  await host('leave')
  assert.equal((await p2('hello')).members[0].id,p2.state.me.id)
  await p2('remove',{id:p5.state.me.id})
  assert.equal((await p5('hello')).members.length,1)
})
test('signup imports guest progress and saves avatar, rewards and completed builds',async()=>{
  const p=await client()
  await build([p])
  const account={name:'StudyTester',password:'local-in-memory-test'}
  await p('register',account)
  await assert.rejects(p('look',{look:[1,2,7]}))
  for(let i=1;i<5;i++){
    await p('select',{game:i,level:i%3})
    await build([p])
  }
  const total=p.state.me.coins
  await p('buy',{item:4})
  await p('look',{look:[1,2,4]})
  await p('logout')
  await assert.rejects(p('login',{...account,password:'invalid-password'}))
  const {me}=await p('login',account)
  assert.equal(me.coins,total-40)
  assert.equal(me.earned,total)
  assert.deepEqual(me.look,[1,2,4])
  assert.equal((await p('library')).builds.length,5)
  assert.equal((await p('ranks')).leaders[0].name,account.name)
})
test('all fifteen challenge sets have three distinct choices at each stage',()=>{
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)for(let k=0;k<20;k++){
    const tasks=questions(i,j)
    assert.equal(tasks.length,3)
    for(const item of tasks){
      assert.equal(new Set(item.options).size,3)
      assert.ok(item.options[item.answer])
    }
  }
})
test('the library uses the local catalog or the bundled sample lessons',async()=>{
  const books=await (await fetch(base+'/materials/catalog.json')).json()
  const local=fs.existsSync(path.join(__dirname,'materials','catalog.json'))
  assert.deepEqual(books,local?require('./materials/catalog.json'):require('./lessons.json'))
  assert.ok(books.length)
  for(const b of books.filter(book=>book.file)){
    const res=await fetch(base+'/materials/'+b.file)
    assert.equal(res.headers.get('content-type'),'application/pdf')
    await res.body.cancel()
    if(!/^accenture\d+\.pdf$/.test(b.file))continue
    for(let j=1;j<=b.pages;j++){
      const name=`materials/pages/a${b.file.match(/\d+/)[0]}-${String(j).padStart(String(b.pages).length,'0')}.jpg`
      assert.ok(fs.statSync(path.join(__dirname,name)).size>1000)
    }
  }
})

const {play}=require('./cloud')
// Simulate independent server instances with JSON round trips, clock jumps and
// optimistic conflicts. Never open production or the user's local database.
function testStore(){
  let version=0,world={},views={}
  const accounts=new Map(),history=[]
  const clone=v=>JSON.parse(JSON.stringify(v))
  return {
    async load(name){return clone({version,world,account:accounts.get(name)})},
    async poll(key){return views[key]&&clone(views[key])},
    async commit(next){
      if(version!==next.version)return false
      version++
      world=clone(next.world)
      views=clone(next.views)
      for(const c of next.changes)accounts.set(c.id,{...accounts.get(c.id),...clone(c)})
      history.push(...clone(next.builds))
      return true
    },
    async library(uid){return history.filter(row=>row.owner===uid).map(row=>row.build).reverse()},
    async ranks(){return [...accounts.values()].filter(u=>u.listed&&u.earned).map(({name,earned,avatar})=>({name,earned,look:avatar}))},
    expire(){for(const p of world.players)p.last=0;views={}}
  }
}
async function webClient(store){
  let token
  async function send(action,fields={}){
    const {result,cookie}=await play(store,{action,...fields},token,'127.0.0.1')
    if(cookie)token=cookie
    if(result.me)send.state=result
    return result
  }
  await send('hello')
  return send
}
test('cloud saves survive logout and idle expiry with the correct solo question and no forged coins',async()=>{
  const store=testStore()
  const a=await webClient(store),b=await webClient(store)
  const account={name:'Traveller',password:'test-in-memory-only'}
  await assert.rejects(a('device',{...account,coins:1000,look:[2,2,4]}))
  await a('register',account)
  await a('look',{look:[2,3,1]})
  await a('select',{game:4,level:2})
  await build([a])
  const saved=a.state.me.coins
  assert.equal((await b('ranks')).leaders.length,0)
  await assert.rejects(b('ranking',{listed:true}),/Log in/)
  await a('ranking',{listed:true})
  assert.equal((await b('ranks')).leaders[0].name,account.name)
  const {run}=await a('start')
  for(let answer=0;answer<3&&a.state.run.step===0;answer++)await a('answer',{run:run.id,answer,step:0,color:4})
  const task=a.state.run.task
  await a('logout')
  store.expire()
  await b('hello')
  await assert.rejects(b('login',{...account,password:'bad-password'}),/Check your/)
  await assert.rejects(b('register',{...account,name:'TRAVELLER'}),/taken/)
  const resumed=await b('login',{...account,name:'traveller'})
  assert.deepEqual(resumed.me.look,[2,3,1])
  assert.equal(resumed.me.coins,saved)
  assert.equal(resumed.me.listed,true)
  await b('ranking',{listed:false})
  assert.equal((await a('hello')).me.registered,false)
  assert.equal((await a('ranks')).leaders.length,0)
  assert.equal(resumed.run.step,1)
  assert.equal(resumed.game,4)
  assert.equal(resumed.level,2)
  assert.deepEqual(resumed.run.task,task)
  assert.deepEqual(resumed.run.colors,[4])
  assert.equal(resumed.run.completedBy[0],resumed.me.id)
  assert.equal((await b('library')).builds.length,1)
  const {world}=await store.load()
  assert.doesNotMatch(JSON.stringify(world),/password|verifier|salt|test-in-memory-only/)
  await b('end')
  await build([b])
  await b('buy',{item:4})
  await b('look',{look:[2,1,4]})
  const balance=b.state.me.coins
  store.expire()
  await a('hello')
  const again=await a('login',account)
  assert.equal(again.me.coins,balance)
  assert.equal(again.me.owned,16)
  assert.deepEqual(again.me.look,[2,1,4])
  assert.equal(again.run,null)
  assert.equal((await a('library')).builds.length,2)
})
test('cloud room handles five concurrent clients, a device handoff and racing answers exactly once',async()=>{
  const store=testStore()
  const host=await webClient(store),account={name:'TeamCaptain',password:'test-in-memory-only'}
  await host('register',account)
  const team=await Promise.all(Array.from({length:4},()=>webClient(store)))
  const id=host.state.code
  await host('invite',{id:team[0].state.me.id})
  assert.equal((await team[0]('hello')).invites.length,1)
  await team[0]('respond',{id,invite:true,accept:true})
  await Promise.all(team.slice(1).map(p=>p('request',{id})))
  assert.equal((await host('hello')).requests.length,3)
  for(const p of team.slice(1))await host('respond',{id:p.state.me.id,accept:true})
  const newDevice=await webClient(store)
  await assert.rejects(newDevice('request',{id}),/full/)
  await Promise.all(team.map((p,i)=>p('chat',{text:'Ready '+i})))
  const {run}=await host('start')
  const moved=await newDevice('login',account)
  assert.equal(moved.code,id)
  assert.equal(moved.members.length,5)
  assert.equal(moved.chat.length,4)
  assert.equal(moved.run.id,run.id)
  await assert.rejects(host('end'),/Session ended/)
  team.unshift(newDevice)
  for(let step=0;step<3;step++){
    const {world}=await store.load()
    const answer=world.rooms.find(r=>r.id===id).run.tasks[step].answer
    const results=await Promise.allSettled(team.map(p=>p('answer',{run:run.id,answer,step,color:step})))
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  }
  for(const p of team){
    const {me,run}=await p('hello')
    assert.equal(me.coins,run.reward)
    assert.equal((await p('library')).builds.length,1)
  }
  const hostBalance=newDevice.state.me.coins
  await newDevice('end')
  await newDevice('logout')
  assert.equal((await host('hello')).me.registered,false)
  assert.equal((await host('login',account)).me.coins,hostBalance)
})
