'use strict'
const {test,before,after}=require('node:test')
const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const {sqliteAdapter}=require('./school-db')
const realConfig=require('./owner-config')
const temporary=crypto.randomBytes(32).toString('hex')
const adminID='test.admin'
const salt=crypto.randomBytes(24).toString('hex')
const verifier=crypto.scryptSync(temporary,salt,64,{N:32768,r:8,p:3,maxmem:67108864}).toString('hex')
const proof={id:adminID,local:{salt,verifier}}
require.cache[require.resolve('./owner-config')].exports=proof
const {school}=require('./school')
const server=require('./server')
require.cache[require.resolve('./owner-config')].exports=realConfig
let site
before(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  site='http://127.0.0.1:'+server.address().port
})
after(()=>server.close())
const registration=name=>({name,full:'Test Student',age:18,grade:'Class 12',goal:'Java',email:name+'@example.org',phone:name==='Student'?'9876543210':'',password:'private-test-only',consent:true})
function client(office=false){
  let cookie=''
  async function call(op,fields={}){
    const action=['login','register','logout'].includes(op)?op:'portal'
    const response=await fetch(site+(office?'/api/admin':'/api/session'),{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify({action,op,...fields})})
    const setCookie=response.headers.get('set-cookie')
    if(office&&setCookie)assert.match(setCookie,/^sv-admin=.*HttpOnly; SameSite=Strict/)
    cookie=setCookie?.split(';')[0]||cookie
    call.cookie=cookie
    const row=await response.json()
    if(!response.ok)throw Error(row.error)
    if(row.me)call.state=row
    return row
  }
  call.room=(command,fields={})=>{
    const {desk,code}=call.state||{}
    return call('room',{command,room:code,seat:desk?.seat,attempt:desk?.used?.length,question:desk?.id,...fields})
  }
  return call
}
test('guests can see public prices but cannot play, order or read private data',async()=>{
  const visitor=client()
  const catalog=await visitor('catalog')
  assert.deepEqual(Object.keys(catalog).sort(),['guides','plans'])
  assert.deepEqual(catalog.plans.map(p=>[p.months,p.amount]),[[3,1100],[6,4900],[12,9900],[24,14900]])
  for(const op of ['room','enter','keepGuide','shop','order','reportPayment','report','startPractice','preferences','dashboard']){
    await assert.rejects(visitor(op),/Sign in to continue/)
  }
  assert.equal((await visitor('me')).profile,null)
})
test('public lessons have complete accessible HTML, unique URLs and matching structured data',async()=>{
  const lessons=require('./study-posts')
  const origin='https://stepbystepstudy.vercel.app'
  const get=async path=>{
    const res=await fetch(site+path)
    assert.equal(res.status,200,path)
    return res.text()
  }
  const [blog,xml]=await Promise.all([get('/blog'),get('/sitemap.xml')])
  assert.doesNotMatch(blog+xml,/[\u0900-\u097f]|-hindi|padhai-ka|hi-IN/i)
  const schema=page=>JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(schema(blog).blogPost.length,lessons.length)
  assert.equal(lessons.length,12)
  assert.ok(blog.includes('href="/campus/blog.css"'))
  assert.match(await get('/campus/blog.css'),/\.journalIntro/)
  for(const key of ['title','slug','excerpt'])assert.equal(new Set(lessons.map(l=>l[key])).size,lessons.length)
  for(const lesson of lessons){
    const path='/blog/'+lesson.slug,url=origin+path
    assert.ok(lesson.title.length<=100&&lesson.excerpt.length<=180&&lesson.body.length<=12000)
    assert.ok(blog.includes('href="'+path+'"'))
    assert.equal(xml.split('<loc>'+url+'</loc><lastmod>').length,2)
    const page=await get(path)
    assert.doesNotMatch(page,/[\u0900-\u097f]|-hindi|padhai-ka|hi-IN/i)
    const [post,crumbs]=schema(page)['@graph']
    assert.equal(post['@type'],'BlogPosting')
    assert.equal(crumbs.itemListElement.at(-1).item,url)
    assert.equal(post.author.name,'StepByStepStudy')
    assert.equal(post.headline,lesson.title)
    assert.equal(post.description,lesson.excerpt)
    assert.equal(post.url,url)
    assert.ok(Date.parse(post.dateModified)>=Date.parse(post.datePublished))
    assert.ok(page.includes('<html lang="en">'))
    assert.ok(page.includes('rel="canonical" href="'+url+'"'))
    assert.ok(page.includes('<h1>'+lesson.title+'</h1>'))
    assert.match(page,/<details class="solution"><summary>/)
    assert.match(page,/<h2 id="part-1">/)
    assert.match(page,/<a class="lesson" href="\/blog\//)
    assert.doesNotMatch(page,/noindex/i)
  }
  assert.equal((await fetch(site+'/blog/nonexistent-post')).status,404)
})
test('English migration preserves edits and redirects replaced links only to published lessons',async t=>{
  const {publicPage,adminPosts}=require('./publishing')
  const data=new DatabaseSync(':memory:')
  t.after(()=>data.close())
  data.exec('CREATE TABLE users(name text)')
  const db=sqliteAdapter(data)
  await db("INSERT INTO sv_control VALUES('blog_lessons_v1','1234')")
  const before='class-6-fractions-addition-hindi',after='class-6-adding-fractions-unlike-denominators'
  for(const [slug,time] of [[before,1234],['class-7-percentage-questions-hindi',1235]]){
    await db('INSERT INTO sv_posts VALUES(?,?,?,?,1,?)',[slug,'Earlier title','Earlier description','Earlier article',time])
  }
  const rows=await adminPosts(db)
  assert.equal(rows.length,2)
  assert.ok(rows.some(r=>r.slug===after&&r.title.includes('fractions')))
  assert.ok(rows.some(r=>r.title==='Earlier title'&&r.updated===1235))
  let code,destination
  const render=()=>publicPage(db,'/blog/'+before,{setHeader(){},writeHead(status,headers){code=status;destination=headers?.Location;return this},end(){}})
  await render()
  assert.equal(code,301)
  assert.equal(destination,'/blog/'+after)
  await db('UPDATE sv_posts SET published=0 WHERE slug=?',[after])
  await render()
  assert.equal(code,404)
})
test('the first import respects earlier drafts and never resets administrator changes',async t=>{
  const {adminPosts,publicPage}=require('./publishing')
  const data=new DatabaseSync(':memory:')
  t.after(()=>data.close())
  data.exec('CREATE TABLE users(name text)')
  const db=sqliteAdapter(data)
  const [a,b]=require('./study-posts')
  await db('INSERT INTO sv_posts VALUES(?,?,?,?,0,?)',[a.slug,'My draft','Draft description',a.body,Date.now()])
  const rows=await adminPosts(db)
  assert.equal(rows.find(p=>p.slug===a.slug).published,0)
  const title='Retain </script> & title'
  await db('UPDATE sv_posts SET title=? WHERE slug=?',[title,b.slug])
  const cold=sqliteAdapter(data)
  assert.equal((await adminPosts(cold)).find(p=>p.slug===b.slug).title,title)
  let body
  const render=path=>publicPage(cold,path,{setHeader(){},end(html){body=html}})
  await render('/blog/'+b.slug)
  assert.match(body,/Retain &lt;\/script&gt; &amp; title/)
  assert.doesNotMatch(body,/Retain <\/script>/)
  for(const path of ['/blog','/sitemap.xml']){
    await render(path)
    assert.ok(!body.includes(a.slug))
  }
})
test('account registration, private owner controls, benefits, cash ledger and publication',async()=>{
  const operator=client(true),student=client(),anonymous=client()
  assert.equal((await anonymous('me')).profile,null)
  await assert.rejects(anonymous('dashboard'),/Sign in/)
  await assert.rejects(anonymous('register',{...registration('Invalid'),email:'bad'}),/email/)
  await anonymous('register',registration('Operator'))
  await student('register',registration('Student'))
  await assert.rejects(anonymous('register',{...registration('Third'),email:' STUDENT@Example.ORG '}),/email is already in use/)
  for(const phone of ['+91 98765-43210','00919876543210','09876543210','9876543210']){
    await assert.rejects(anonymous('register',{...registration('Third'),phone}),/mobile number is already in use/)
  }
  await assert.rejects(student('dashboard'),/separate admin/)
  await assert.rejects(student('claim',{code:temporary}),/separate admin/)
  await assert.rejects(operator('dashboard'),/Admin sign-in/)
  await assert.rejects(operator('login',{id:adminID,password:'incorrect'}),/Invalid admin/)
  await operator('login',{id:adminID,password:temporary})
  const dashboard=await operator('dashboard')
  assert.equal(dashboard.posts.filter(p=>p.published).length,12)
  assert.equal(+dashboard.total.users,2)
  assert.doesNotMatch(JSON.stringify(dashboard),/9876543210|student@example.org|private-test-only|salt|verifier/)
  await assert.rejects(anonymous('claim',{code:temporary}),/separate admin/)
  assert.equal((await operator('inspect',{actor:'student'})).phone,'9876543210')
  await student('preferences',{shirt:5,motion:false,grade:'College',goal:'Python'})
  await student('logout')
  await student('login',{name:'student@example.org',password:registration('Student').password})
  assert.equal((await student('me')).profile.shirt,5)
  const rules={points:35,seconds:10,books:[2,4],paused:false}
  await operator('rules',rules)
  const granted=await operator('grant',{actor:'student',days:30})
  assert.equal(+granted.total.gross,0)
  assert.deepEqual((await student('me')).profile.benefits,[2,4])
  await operator('grant',{actor:'student',days:0})
  assert.deepEqual((await student('me')).profile.benefits,[])
  const payment={actor:'student',amount:12000,reference:'test-receipt'}
  assert.equal(+(await operator('payment',payment)).total.gross,12000)
  await assert.rejects(operator('payment',payment),/Duplicate/)
  assert.equal(+(await operator('refund',payment)).total.refunds,-12000)
  await assert.rejects(operator('refund',payment),/refunded/)
  const post={title:'Math & AI',slug:'math-tools',excerpt:'Study maths today',body:'<script>alert(1)</script>'}
  await operator('post',post)
  assert.equal((await fetch(site+'/blog/math-tools')).status,404)
  await operator('post',{...post,publish:true})
  assert.match(await (await fetch(site+'/sitemap.xml')).text(),/blog\/math-tools/)
  assert.match(await (await fetch(site+'/blog/math-tools')).text(),/&lt;script&gt;/)
  await operator('post',post)
  assert.doesNotMatch(await (await fetch(site+'/sitemap.xml')).text(),/math-tools/)
  await operator('suspend',{actor:'student',blocked:true})
  assert.equal((await student('me')).profile,null)
  await assert.rejects(student('login',registration('Student')),/suspended/)
  await operator('suspend',{actor:'student',blocked:false})
  await assert.rejects(student('forgot',{email:'student@example.org'}),/not connected/)
  for(const file of ['owner-config.js','data/StudyVerse-admin.txt','data/StudyVerse-admin-local.txt','data/StudyVerse-owner.txt','admin-auth.js','school.js'])assert.equal((await fetch(site+'/'+file)).status,404)
})
test('concurrent mobile registrations create only one profile and roll back the losing username',async()=>{
  const candidates=['AlphaTest','BetaTest']
  const results=await Promise.allSettled(candidates.map((name,i)=>client()('register',{...registration(name),phone:i?'919876543211':'9876543211'})))
  const failures=results.filter(r=>r.status==='rejected')
  assert.equal(failures.length,1)
  assert.match(failures[0].reason.message,/mobile number is already in use/)
  const loser=candidates[results.indexOf(failures[0])]
  await client()('register',registration(loser))
})
test('legacy duplicate contacts keep both profiles but reserve the number for future signups',async t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec("CREATE TABLE users(name text); CREATE TABLE sv_profiles(actor text PRIMARY KEY,email text UNIQUE,details text,joined bigint,last_login bigint,blocked integer DEFAULT 0,sid text,expires bigint,room text,premium bigint DEFAULT 0,verified integer DEFAULT 0)")
  const add=db.prepare("INSERT INTO sv_profiles(actor,details) VALUES(?,?)")
  add.run('a',JSON.stringify({phone:'+919876543210'}))
  add.run('b',JSON.stringify({phone:'9876543210'}))
  add.run('c','{}')
  sqliteAdapter(db)
  const query=sqliteAdapter(db)
  assert.equal((await query('SELECT actor FROM sv_profiles')).length,3)
  assert.equal((await query("SELECT actor FROM sv_profiles WHERE mobile_key='9876543210'")).length,1)
  const token='profile-test'
  await query("UPDATE sv_profiles SET sid=?,expires=? WHERE actor='c'",[crypto.createHash('sha256').update(token).digest('hex'),Date.now()+60000])
  const update=phone=>school(query).dispatch({...registration('Legacy'),action:'portal',op:'preferences',phone,shirt:1},token,'local')
  await assert.rejects(update('9876543210'),/mobile number is already in use/)
  await update('+91 98765-43212')
  assert.equal((await query("SELECT mobile_key FROM sv_profiles WHERE actor='c'"))[0].mobile_key,'9876543212')
})
test('isolated study tables preserve private accounts, turn ownership, server rules and chat',async t=>{
  const now=Date.now
  let clock=0
  t.mock.method(Date,'now',()=>now()+clock)
  const admin=client(true)
  await admin('login',{id:adminID,password:temporary})
  const team=Array.from({length:5},()=>client())
  for(const [i,p] of team.entries())await p('register',registration('Member'+i))
  const host=team[0]
  await host.room('deskOpen',{hall:0,topic:0})
  const entry={id:host.state.code,kind:'live'}
  assert.equal((await host('enter',entry)).trial.used,1)
  assert.equal((await host('enter',entry)).trial.used,1)
  await team[4].room('deskOpen',{hall:1,topic:1})
  for(const p of team.slice(1,4)){
    await p.room('request',{id:host.state.code})
    await assert.rejects(p('enter',entry),/Join this room/)
    assert.equal((await p('me')).profile.trial,null)
    const lobby=await host.room('hello')
    await host.room('respond',{id:lobby.requests[0].id,accept:true})
    assert.equal((await p('enter',entry)).trial.used,1)
  }
  await host.room('deskStart')
  for(const p of team.slice(0,4)){
    const view=await p.room('hello')
    assert.doesNotMatch(JSON.stringify(view),/@example|987654|details|Test Student|sv_profiles/)
    assert.equal(view.desk.points,35)
  }
  clock+=3200
  await assert.rejects(host.room('deskBuzz',{seat:2}),/own seat/)
  const race=await Promise.allSettled(team.slice(0,4).map(p=>p.room('deskBuzz')))
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
  const winner=team[race.findIndex(r=>r.status==='fulfilled')]
  await winner.room('deskAnswer',{choice:winner.state.desk.options.indexOf('3')})
  await winner.room('chat',{text:'Three'})
  assert.equal((await host.room('hello')).desk.scores.reduce((a,b)=>a+b),35)
  assert.equal((await team[4].room('hello')).chat.length,0)
  await admin('closeRoom',{id:host.state.code})
  assert.equal((await host.room('hello')).desk,null)
  assert.equal((await team[4].room('hello')).desk.phase,'lobby')
})
test('four accounts can code at once, with a single verified winner and fresh tasks',async t=>{
  const now=Date.now
  let elapsed=0
  t.mock.method(Date,'now',()=>now()+elapsed)
  const team=Array.from({length:4},()=>client()),host=team[0]
  for(const [i,p] of team.entries())await p('register',registration('Coder'+i))
  const answers=["return 3 * wins + draws","return (children + seats - 1) // seats","return minutes % 60","return max(0, 4 - joined)","return abs(a - b)","return budget % price","if score >= target:\n    return 1\nreturn 0","return sum(points)"]
  await assert.rejects(client()('solve',{exercise:0,source:answers[0]}),/Sign in/)
  assert.equal((await host('solve',{exercise:0,source:answers[0]})).passed,6)
  const {code}=await host.room('deskOpen',{hall:0,topic:6,level:7,race:true})
  for(const p of team.slice(1)){
    await p.room('request',{id:code})
    const {requests}=await host.room('hello')
    await host.room('respond',{id:requests[0].id,accept:true})
  }
  const seen=new Set()
  for(let r=0;r<2;r++){
    await host.room('deskStart')
    for(let i=0;i<3;i++){
      const {exercise,id,points}=host.state.desk
      assert.ok(!seen.has(exercise))
      seen.add(exercise)
      const source=answers[exercise]
      for(const p of team){
        const {desk}=await p.room('hello')
        assert.equal(desk.exercise,exercise)
        assert.equal(desk.id,id)
        assert.ok(desk.race&&!desk.options&&!desk.answer)
      }
      await assert.rejects(host.room('deskCode',{source}),/countdown/)
      elapsed+=3200
      await assert.rejects(host.room('deskCode',{seat:2,source}),/own seat/)
      await assert.rejects(host.room('deskAnswer',{choice:1}),/Submit code/)
      await assert.rejects(host.room('deskCode',{source:'return 99999'}),/tests passed/)
      const results=await Promise.allSettled(team.map(p=>p.room('deskCode',{source})))
      assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
      const state=await host.room('hello')
      assert.equal(state.desk.phase,'result')
      assert.equal(state.desk.scores.reduce((a,b)=>a+b),points*(i+1))
      assert.ok(!JSON.stringify(state).includes('source'))
      await host.room('deskNext')
      await assert.rejects(host.room('deskCode',{source,question:id}),/changed|ended/)
    }
    assert.equal(host.state.desk.phase,'finished')
  }
})
test('the ten entries follow the account across sessions and never exceed the limit',async()=>{
  const phone=client(),desktop=client()
  const user=registration('TrialMember')
  await phone('register',user)
  const visit=(c,n)=>c('enter',{kind:'visit',id:'visit-'+n})
  for(let i=1;i<=5;i++)assert.equal((await visit(phone,i)).trial.used,i)
  await phone('logout')
  await desktop('login',user)
  assert.equal((await desktop('me')).profile.trial.used,5)
  for(let i=6;i<=9;i++)assert.equal((await visit(desktop,i)).trial.used,i)
  const race=await Promise.all([visit(desktop,10),visit(desktop,11)])
  assert.equal(race.filter(r=>r.allowed).length,1)
  assert.equal((await visit(desktop,10+race.findIndex(r=>r.allowed))).allowed,true)
  assert.equal((await visit(desktop,12)).allowed,false)
  await assert.rejects(desktop.room('deskOpen',{hall:0,topic:0}),/Free entries used/)
  const owner=client(true)
  await owner('login',{id:adminID,password:temporary})
  await owner('grant',{actor:'trialmember',days:1})
  assert.equal((await visit(desktop,13)).allowed,true)
  assert.equal((await desktop('me')).profile.trial.used,10)
})
test('public admin login, separate cookies, expiry, sign-out and password rotation',async t=>{
  const html=await (await fetch(site+'/admin')).text()
  assert.match(html,/StepByStepStudy Admin Login/)
  assert.match(html,/name="password" id="officePassword" type="password"/)
  assert.doesNotMatch(html,/student@example|sv_profiles|Operator|activation code/)
  assert.match(await (await fetch(site+'/sitemap.xml')).text(),/app\/admin<\/loc>/)
  const admin=client(true),student=client()
  const entry={id:adminID,password:temporary}
  await student('register',registration('Learner'))
  const post=(cookie,op,origin=site)=>fetch(site+'/api/admin',{method:'POST',headers:{'Content-Type':'application/json',cookie,origin},body:JSON.stringify({op})})
  assert.equal((await post(student.cookie,'dashboard')).status,401)
  await admin('login',entry)
  assert.equal((await admin('session')).actor,adminID)
  const old=admin.cookie
  assert.equal((await post(old,'dashboard','https://example.org')).status,400)
  await admin('logout')
  assert.equal((await post(old,'dashboard')).status,401)
  assert.equal((await student('me')).profile.nickname,'Learner')
  await admin('login',entry)
  const prior=admin.cookie
  const next=crypto.randomBytes(20).toString('hex')
  await assert.rejects(admin('password',{password:'xyz',next}),/incorrect/)
  await admin('password',{password:temporary,next})
  assert.equal((await post(prior,'dashboard')).status,401)
  await assert.rejects(admin('login',entry),/Invalid admin/)
  await admin('login',{id:adminID,password:next})
  assert.equal((await admin('session')).actor,adminID)
  const later=Date.now()+1801000
  t.mock.method(Date,'now',()=>later)
  await assert.rejects(admin('dashboard'),/Admin sign-in/)
})
test('email recovery uses a private, expiring, single-use token and invalidates the old session',async()=>{
  const db=new DatabaseSync(':memory:')
  db.exec('CREATE TABLE users(name TEXT)')
  const query=sqliteAdapter(db)
  await query('INSERT INTO sv_profiles(actor,email,sid) VALUES(?,?,?)',['member','member@example.org','old'])
  let sent
  const service=school(query,{delivery:async(to,token)=>{sent=token},resetLocal:(stmt,args)=>db.prepare(stmt).get(...args)})
  const send=(op,extra)=>service.dispatch({action:'portal',op,...extra},null,'local')
  const ok=await send('forgot',{email:'member@example.org'})
  assert.deepEqual(ok,await send('forgot',{email:'nobody@example.org'}))
  assert(sent&&!JSON.stringify(ok).includes(sent))
  const use=()=>send('reset',{token:sent,password:'new-test-password'})
  await use()
  assert.equal((await query('SELECT sid FROM sv_profiles'))[0].sid,null)
  await assert.rejects(use(),/invalid/)
  await send('forgot',{email:'member@example.org'})
  await query('UPDATE sv_profiles SET reset_until=0')
  await assert.rejects(use(),/expired/)
  db.close()
})
