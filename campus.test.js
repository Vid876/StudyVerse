'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')
const read=file=>readFileSync(join(__dirname,file),'utf8')
const src=['data','walk','desk','pages'].map(name=>read(`campus/${name}.js`)).join('\n')
const {topics,halls,doors,books,question,intros,peerReply,createBuzzer,answerIndex}=vm.runInNewContext(src+'\n;({topics,halls,doors,books,question,intros,peerReply,createBuzzer,answerIndex})')
test('only the first buzzer can answer and the first correct answer closes the question',()=>{
  for(let seat=0;seat<4;seat++){
    const buzzer=createBuzzer(2,0)
    assert.equal(buzzer.submit(null,2,5),null)
    const first=buzzer.claim(seat,10)
    assert.equal(first.seat,seat)
    assert.equal(buzzer.claim((seat+1)%4,10),null)
    assert.equal(buzzer.submit({seat},2,11),null)
    assert.equal(buzzer.submit(first,-1,12),null)
    assert.equal(buzzer.submit(first,answerIndex('option C'),13),'correct')
    assert.equal(buzzer.submit(first,2,14),null)
    assert.equal(buzzer.claim((seat+2)%4,15),null)
  }
})
test('missed and expired turns release the other seats and reject late submissions',()=>{
  const buzzer=createBuzzer(3,0)
  const first=buzzer.claim(0,100)
  assert.equal(buzzer.submit(first,0,200),'wrong')
  assert.equal(buzzer.claim(0,201),null)
  const second=buzzer.claim(1,202)
  assert.equal(buzzer.deadline,8202)
  assert.equal(buzzer.submit(second,3,8202),null)
  assert.equal(buzzer.expire(8202),'timeout')
  assert.equal(buzzer.deadline,45000)
  const third=buzzer.claim(2,8203)
  assert.equal(buzzer.submit(second,3,8204),null)
  assert.equal(buzzer.submit(third,0,8205),'wrong')
  const last=buzzer.claim(3,8206)
  assert.equal(buzzer.remaining,0)
  assert.equal(buzzer.expire(last.end),'end')
  assert.equal(buzzer.claim(0,last.end+1),null)
})
test('turns respect the question deadline and cannot carry over to a new question',()=>{
  const buzzer=createBuzzer(1,0)
  const last=buzzer.claim(1,44000)
  assert.equal(last.end,45000)
  assert.equal(buzzer.expire(45000),'end')
  const next=createBuzzer(1,45001)
  const fresh=next.claim(1,45002)
  assert.equal(next.submit(last,1,45003),null)
  assert.equal(next.submit(fresh,1,45004),'correct')
})
test('the answer field understands letters and rejects unrelated text',()=>{
  assert.deepEqual(['a',' B ','Option c','d'].map(answerIndex),[0,1,2,3])
  for(const text of ['','AC','5','E','A is correct','why B?'])assert.equal(answerIndex(text),-1)
})
test('each campus entrance has a discussion opener and three introductory examples per topic',()=>{
  assert.equal(new Set(doors.map(d=>d[0])).size,6)
  for(const [index,x,y] of doors){
    assert(x>0&&x<100&&y>0&&y<100)
    const [, , , , ,subjects]=halls[index]
    assert(subjects.length)
    for(const i of subjects){
      assert.equal(intros[i].length,2)
      assert.equal(topics[i][2].length,3)
      for(let j=0;j<3;j++){
        const row=question(i,j)
        assert(row.text&&row.why&&row.answer)
        assert.equal(new Set(row.options).size,4)
        assert(row.options.includes(row.answer))
      }
    }
  }
  for(const book of books)for(const topic of book[5])assert(topics[topic])
  assert.match(peerReply('What is an array?',0),/index is 0/)
})
test('courtyard draws all six entrances at the walk targets without image requests',async()=>{
  const {courtyard}=await import('./campus/courtyard.mjs')
  const scene=courtyard(doors,new Date(2026,1,1,3,20))
  assert.match(scene,/viewBox="0 0 1200 750"/)
  assert.doesNotMatch(scene,/<image|<img|https?:|data:image/i)
  assert.doesNotMatch(read('campus/stage.css')+read('campus/walk.js'),/quad\.png/)
  assert.doesNotMatch(read('index.html'),/courtyard\.mjs/)
  for(const [id,x,y] of doors){
    assert.ok(scene.includes(`data-building="${id}" transform="translate(${x*12} ${y*7.5})"`))
  }
  for(const [,id] of scene.matchAll(/(?:href="|url\()#([\w-]+)/g))assert.ok(scene.includes(`id="${id}"`),id)
  assert.match(scene,/id="quadHour"[^>]*rotate\(100\)/)
  assert.match(scene,/id="quadMinute"[^>]*rotate\(120\)/)
})
test('campus walks finish at the selected room and can be interrupted or skipped',()=>{
  let frame,click,keydown,room,now=0
  const node={classList:{toggle(){},remove(){},add(){}},style:{setProperty(){}},
    setAttribute(){},removeAttribute(){},contains:()=>true,
    getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),querySelector:()=>node}
  const ctx={
    $:()=>node,profile:{motion:true},matchMedia:()=>({matches:false}),modal:{},
    app:{addEventListener:(_,fn)=>{click=fn},removeEventListener(){}},
    window:{addEventListener:(type,fn)=>{if(type==='keydown')keydown=fn},removeEventListener(){}},
    performance:{now:()=>now},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){frame=null},
    setTimeout:fn=>fn(),clearTimeout(){},go:key=>{room=key}
  }
  const stop=vm.runInNewContext(src+'\nwalk()',ctx)
  const target={closest:()=>null,matches:()=>false}
  const choose=i=>click({target:{closest:s=>s==='[data-hall]'?{dataset:{hall:i}}:null}})
  function finish(){
    for(let i=0;frame&&i<200;i++){
      const tick=frame;frame=null;tick(now+=25)
    }
    assert.ok(!frame,'walk did not stop')
  }
  for(const [clientX,clientY] of [[0,0],[100,100],[50,57]]){
    click({target,clientX,clientY});finish()
  }
  choose(4)
  keydown({target,key:'Escape',type:'keydown'})
  finish()
  assert.equal(room,undefined)
  for(const [i,x,y] of doors){
    choose(i);finish()
    assert.equal(room,`room-${i}-${halls[i][5][0]}`)
    assert.equal(node.style.left,x+'%')
    assert.equal(node.style.top,y+'%')
  }
  ctx.profile.motion=false
  choose(2)
  assert.ok(!frame)
  assert.equal(room,'room-2-'+halls[2][5][0])
  stop()
})
async function campusBrowser(){
  const nodes={},session=new Map(),location={hash:'',protocol:'http:'}
  const classList={remove(){},toggle(){}}
  const events={addEventListener(){},removeEventListener(){}}
  const document={...events,documentElement:{classList},getElementById:id=>nodes[id]??={
    ...events,classList,style:{setProperty(){}},setAttribute(){},removeAttribute(){},
    focus(){},close(){this.open=false},showModal(){this.open=true},replaceChildren(){this.innerHTML=''}
  }}
  const sessionStorage={getItem:key=>session.get(key),setItem:(key,value)=>session.set(key,value),removeItem:key=>session.delete(key)}
  const saved=new Map()
  const localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)}
  const history={replaceState(state,_,hash){this.state=state;if(hash)location.hash=hash}}
  const context=vm.createContext({window:{...events,scrollTo(){}},cancelAnimationFrame(){},clearTimeout(){},location,document,sessionStorage,localStorage,history,
    crypto:require('node:crypto').webcrypto,AbortSignal,fetch:async()=>({ok:true,json:async()=>({profile:null,mail:false})})})
  const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(name=>!name.endsWith('brand.js'))
  for(const file of scripts)await vm.runInContext(read(file),context,{filename:file})
  const run=code=>vm.runInContext(code,context)
  const view=(key,resume=false)=>{
    location.hash='#'+key
    run('render('+resume+')')
    return nodes.app.innerHTML
  }
  const play=async(key,resume=false)=>{
    location.hash='#'+key
    await run('render('+resume+')')
    return nodes.app.innerHTML
  }
  return {nodes,session,run,view,context,play}
}
function mockEntries(context){
  let trial={used:0}
  context.fetch=async(_,options)=>{
    const {kind,id}=JSON.parse(options.body)
    const allowed=trial.used<10||trial[kind]===id
    if(allowed&&trial[kind]!==id)trial={...trial,used:trial.used+1,[kind]:id}
    return {ok:true,json:async()=>({trial:allowed?{...trial}:{used:10},premium:0,allowed})}
  }
}
test('local practice and solo replay share persistent rotations for each class and course',async()=>{
  const {run,view}=await campusBrowser()
  run("useProfile({actor:'learner',grade:'Class 7',goal:'Python'})")
  const html=view('games')
  assert.match(html,/120 questions per subject/)
  assert.match(html,/Class 7<\/option>/)
  assert.match(html,/Race with friends/)
  assert.equal(run('defaultLevel()'),7)
  assert.equal(run('recommendedTopic(7)'),6)
  assert.equal(run('levelTopics(15).includes(6)'),false)
  const found=new Set()
  for(let i=0;i<12;i++){
    const items=run(i%2?'soloSet(5,6,7,10)':'takeQuestions(6,7,10)')
    for(const q of items)found.add(q.code)
    run('localDecks.clear()')
  }
  assert.equal(found.size,120)
  assert.equal(run('pickExercise(null,7,false)'),0)
  assert.equal(run('pickExercise(null,7,true)'),0)
  assert.equal(run('pickExercise(null,7,false)'),1)
  assert.equal(run('pickExercise(4,7,false)'),4)
  assert.equal(run('pickExercise(null,10,false)'),8)
  assert.equal(run('pickExercise(null,12,false)'),16)
})
test('the public campus and student sign-in screens share a readable brand and the supplied logo',async()=>{
  const {view,context}=await campusBrowser()
  for(const route of ['home','campus','rooms','games','books','tutor','plans','login','signup','forgot']){
    const html=view(route)
    assert.match(context.document.title,/StepByStepStudy/,route)
    assert.match(html,/aria-label="StepByStepStudy home"/,route)
    assert.match(html,/src="\/campus\/StepByStepStudy-transparent\.png"/,route)
    assert.doesNotMatch(html,/StudyVerse/i,route)
  }
})
test('visitors can browse without a profile and their selected game is remembered at sign-in',async()=>{
  const {nodes,session,view}=await campusBrowser()
  assert.match(nodes.app.innerHTML,/Explore Campus/)
  assert.match(nodes.app.innerHTML,/href="#signup"/)
  assert.doesNotMatch(nodes.app.innerHTML,/entryForm|Total Points|Vidya|My Progress/)
  assert.match(view('games'),/Game Modes/)
  assert.match(view('rooms'),/Choose Your Room/)
  assert.match(view('books'),/Browse study guides/)
  for(const key of ['room-1-1','solo-0','solo-3','solo-5-6-7-100','live-0-6-race','live-0-0','practice','progress','settings']){
    assert.match(view(key),/Create your account/)
    assert.match(view('login'),/Welcome back/)
    assert.equal(session.get('studyReturn'),key)
    assert.match(view('home'),/Quick Quiz/)
    assert.equal(session.has('studyReturn'),false)
  }
  assert.match(view('unknown'),/Explore Campus/)
})
test('student registration suggests a game name and offers selectable study details',async()=>{
  const {run,view}=await campusBrowser()
  const html=view('signup')
  assert.match(html,/<select name="age" required>/)
  for(const n of [8,12,18,100])assert(html.includes('<option>'+n+'</option>'))
  for(const label of ['Class 6','Class 7','Class 8','Class 12','College','Graduation','Postgraduate']){
    assert(html.includes('>'+label+'</option>'))
  }
  assert.match(html,/id="studyGoal" name="goal" role="combobox"/)
  assert.match(html,/name="phone"[^>]*>/)
  assert.doesNotMatch(html,/name="phone"[^>]*required/)
  assert.match(html,/name="consent" required/)
  assert.match(html,/id="gameName" name="name"[^>]+value="[a-zA-Z0-9_]{3,18}"/)
  assert(run("Array.from({length:200},suggestNickname).every(n=>/^[a-zA-Z0-9_]{3,18}$/.test(n))"))
  assert.match(run("studyFields({grade:'Graduate',goal:'Drawing'})"),/value="Graduate" selected>Graduation/)
  assert.match(run("studyFields({grade:'Diploma',goal:'Drawing'})"),/value="Drawing"/)
  assert.match(html,/name="password" minlength="8" maxlength="100"/)
  for(const route of ['login','reset-example']){
    const form=view(route)
    assert.match(form,/id="togglePassword"/)
    assert.doesNotMatch(form,/id="nameEditor"|name="age"|name="goal"/)
  }
  assert.doesNotMatch(view('forgot'),/id="togglePassword"/)
})
test('study choices prioritize word starts and email completion only suggests a matching provider',async()=>{
  const {run}=await campusBrowser()
  assert.deepEqual([...run("goalSuggestions(' a ').slice(0,3)")],['AI & Machine Learning','Arts','Algebra'])
  assert.deepEqual([...run("goalSuggestions('coD')")],['Coding'])
  assert.deepEqual([...run("goalSuggestions('chess')")],[])
  assert.deepEqual([...run("emailSuggestions('user@g')")],['user@gmail.com'])
  for(const v of ['user','user@example.org','user@@','@gmail'])assert.equal(run('emailSuggestions('+JSON.stringify(v)+').length'),0)
})
test('ten free entries span activities, survive login and block every eleventh entry path',async()=>{
  const {nodes,run,view,play,context}=await campusBrowser()
  mockEntries(context)
  run(`useProfile({actor:'alexa',premium:0})
    solo=desk=onlineDesk=()=>{app.innerHTML='Playing';return ()=>{}}`)
  assert.match(view('rooms'),/10 of 10 free entries left/)
  assert.equal(await play('solo-0'),'Playing')
  assert.equal(await play('solo-0',true),'Playing')
  assert.match(view('games'),/9 of 10 free entries left/)
  assert.equal(await play('room-1-1'),'Playing')
  assert.equal(view('live-0-0'),'Playing')
  for(let i=0;i<7;i++)assert.equal(await play('solo-0'),'Playing')
  assert.equal(run('entriesLeft(account)'),1)
  assert.equal(await run("enterTrial(account,'live','AB1234')"),true)
  assert.equal(await run("enterTrial(account,'live','AB1234')"),true)
  assert.equal(await run("enterTrial(account,'live','FFE123')"),false)
  run("clearStudent();useProfile({actor:'alexa',premium:0,trial:{used:10}})")
  for(const dest of ['room-1-1','solo-0','solo-3','solo-4','solo-5-1','live-0-6-race','live-0-0']){
    assert.match(await play(dest),/All 10 free entries used/)
    assert.equal(nodes.modal.open,true)
    assert.match(nodes.modal.innerHTML,/View Plus plans/)
    assert.match(nodes.modal.innerHTML,/Keep browsing/)
  }
  assert.equal(await run("enterTrial(account,'classic','game')"),false)
  run("useProfile({actor:'another',premium:0})")
  assert.match(view('games'),/10 of 10 free entries left/)
})
test('an active pass bypasses the trial until expiry and does not spend free entries',async()=>{
  const {run,context}=await campusBrowser()
  mockEntries(context)
  run("useProfile({actor:'learner',premium:Date.now()+60000})")
  for(let i=0;i<5;i++)assert.equal(await run('enterTrial(account)'),true)
  assert.equal(run('entriesLeft(account)'),10)
  run('account.premium=Date.now()-1')
  for(let i=0;i<10;i++)assert.equal(await run('enterTrial(account)'),true)
  assert.equal(await run('enterTrial(account)'),false)
  assert.equal(await run('account.premium=Date.now()+60000;enterTrial(account)'),true)
  assert.equal(await run('account.premium=Date.now()-1;enterTrial(account)'),false)
})
test('public pricing, the order summary and receipts agree on all periods and legacy passes',async()=>{
  const {run,context}=await campusBrowser()
  context.plans=require('./sales').plans
  const html=run('priceCards({plans,history:[],until:0})')
  assert.equal((html.match(/data-pass="choose-/g)||[]).length,4)
  assert.doesNotMatch(html,/₹249|undefined|90 days/)
  for(const [i,label,price] of [[0,'3 months',11],[1,'6 months',49],[2,'1 year',99],[3,'2 years',149]]){
    assert(html.includes('Choose '+label))
    context.receipt={id:'sample',plan:context.plans[i].id,amount:price*100,created:1234,state:'review',submitted:'123456789012'}
    const details=run('priceCards({plans,order:receipt,history:[receipt],until:0})')
    assert.equal(details.split(label+' · ₹'+price).length,3)
    assert.doesNotMatch(details,/data-pass="choose-/)
  }
  assert.equal(run("passTerm({days:30,plan:'plus30'},plans)"),'30 days')
  assert.equal(run("passTerm({days:90,plan:'plus90'},plans)"),'90 days')
})
test('book offers match server costs and separate account rewards from local practice points',async()=>{
  const {run,context}=await campusBrowser()
  const {guideCosts,plans}=require('./sales')
  assert.deepEqual([...books].map(b=>b[3]),guideCosts)
  context.plans=plans
  const prices=run('priceCards({plans,history:[],until:0})')
  for(const p of plans)assert.ok(prices.includes('+'+p.reward.toLocaleString('en-IN')+' book points'))
  assert.match(prices,/All 10 guides included/)
  run(`useProfile({actor:'bookreader',premium:Date.now()+90000,benefits:[],wallet:{points:750,kept:[4],until:Date.now()+90000}})`)
  const html=run("route='books';booksPage()")
  assert.match(html,/750 book points/)
  assert.match(html,/data-action="keep:0"/)
  assert.doesNotMatch(html,/data-action="keep:4"/)
  assert.match(html,/Saved to account/)
  run('account.wallet.allBooks=true;account.benefits=books.map((_,i)=>i)')
  assert.equal((run('booksPage()').match(/data-action="read:/g)||[]).length,10)
  run('account.wallet.until=1;account.premium=1')
  assert.equal((run('booksPage()').match(/data-action="read:/g)||[]).length,3)
  assert.equal(run('profile.points'),1240)
})
test('bank reference paste removes spaces and tabs without dropping digits or leading zeroes',()=>{
  let input
  vm.runInNewContext(read('campus/ui.js'),{document:{getElementById(){},addEventListener(type,fn){if(type==='input')input=fn}}})
  const target={matches:()=>true,nextElementSibling:{},setCustomValidity(msg){this.error=msg}}
  target.value='\t0011 2233 4455 '
  input({target})
  assert.equal(target.value,'001122334455')
  assert.equal(target.error,'')
  for(const value of ['12345678901','1234567890123','UTR123456789012']){
    target.value=value
    input({target})
    assert.ok(target.error)
    assert.equal(target.value,value)
  }
  for(const file of ['membership','admin']){
    const tag=read('campus/'+file+'.js').match(/<input[^>]*data-utr[^>]*>/)[0]
    assert.doesNotMatch(tag,/maxlength/)
    assert.match(tag,/pattern="\[0-9\]\{12\}"/)
  }
})
test('footer opens mobile groups independently and restores all links on wide screens',()=>{
  const changes=[],panels=[]
  const media={matches:true,addEventListener(type,fn){if(type==='change')changes.push(fn)}}
  const footer={querySelectorAll(){
    for(const [,title,id] of this.innerHTML.matchAll(/<h2>(\w+)<\/h2>\s*<div class="svLinks" id="(\w+)">/g)){
      const heading={textContent:title,replaceChildren(button){this.button=button}}
      panels.push({id,previousElementSibling:heading,parentElement:{scrollIntoView(){}}})
    }
    return panels
  }}
  const document={getElementById:()=>footer,createElement:()=>({
    setAttribute(key,value){this[key]=value},getAttribute(key){return this[key]}
  })}
  vm.runInNewContext(read('campus/brand.js'),{document,window:{matchMedia:()=>media}})
  assert.match(footer.innerHTML,/StepByStepStudy-transparent\.png"[^>]*alt="StepByStepStudy"/)
  assert.match(footer.innerHTML,/StepByStepStudy\. All rights reserved\./)
  const buttons=panels.map(p=>p.previousElementSibling.button)
  assert.deepEqual(buttons.map(b=>b.textContent),['Learn','Company','Contact'])
  assert.deepEqual(buttons.map(b=>b['aria-controls']),panels.map(p=>p.id))
  assert(panels.every(p=>p.hidden))
  buttons[0].onclick()
  buttons[2].onclick()
  buttons[0].onclick()
  assert.deepEqual(panels.map(p=>p.hidden),[true,true,false])
  assert.deepEqual(buttons.map(b=>b['aria-expanded']),['false','false','true'])
  media.matches=false
  changes.forEach(fn=>fn())
  assert(panels.every(p=>!p.hidden))
  media.matches=true
  changes.forEach(fn=>fn())
  assert.deepEqual(panels.map(p=>p.hidden),[true,true,false])
})
const publicSite='https://stepbystepstudy.vercel.app'
test('search, social previews and the sitemap point to the branded production host',async()=>{
  const home=read('index.html')
  const site=JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(site['@type'],'WebSite')
  assert.equal(site.name,'StepByStepStudy')
  assert.ok(site.alternateName.includes('StepByStep Study'))
  assert.match(home,/<a href="\/blog">StepByStepStudy blog<\/a>/)
  assert.match(home,/<meta name="google-site-verification" content="[\w-]+">/)
  assert.equal(site.url,publicSite+'/')
  assert.equal(site.publisher.name,site.name)
  assert.equal(site.publisher.logo,publicSite+'/campus/StepByStepStudy-transparent.png')
  assert.ok(home.includes(`property="og:url" content="${site.url}"`))
  assert.ok(home.includes(`property="og:image" content="${site.url}campus/hero.png"`))
  assert.ok(read('robots.txt').includes('Sitemap: '+publicSite+'/sitemap.xml'))
  const {publicPage}=require('./publishing')
  let body
  const render=path=>publicPage(async()=>[{slug:'maths',title:'Maths',body:'Practice',excerpt:'Example'}],path,{setHeader(){},end(html){body=html}})
  await render('/sitemap.xml')
  const links=Array.from(body.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
  assert.ok(links.includes(publicSite+'/blog/maths'))
  assert.ok(links.every(url=>new URL(url).origin===publicSite))
  await render('/blog/maths')
  assert.ok(body.includes(`rel="canonical" href="${publicSite}/blog/maths"`))
})
test('the local entry serves the complete demo and keeps the classic page and private sources separate',async t=>{
  const server=require('./server')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const get=file=>fetch(new URL(file,`http://127.0.0.1:${server.address().port}/`))
  const html=await (await get('')).text()
  assert.match(html,/campus\/studio.js/)
  const files=[...html.matchAll(/(?:href|src)="([^"]+\.(?:svg|png|css|js))"/g)].map(m=>m[1])
  for(const name of new Set([...files,'campus/rooms.png','campus/courtyard.mjs'])){
    const res=await get(name)
    assert.equal(res.status,200,name)
    if(name.endsWith('.mjs'))assert.match(res.headers.get('content-type'),/javascript/)
    if(name.endsWith('.js'))new vm.Script(await res.text(),{filename:name})
    else await res.body.cancel()
  }
  assert.match(await (await get('classic.html')).text(),/src="app.js"/)
  assert.match(await (await get('careers')).text(),/Careers at StepByStepStudy/)
  for(const file of ['','admin','classic.html','blog','careers','privacy.html']){
    const page=await (await get(file)).text()
    assert.match(page,/<title>[^<]*StepByStepStudy/,file)
    assert.ok(page.includes(`rel="canonical" href="${publicSite}/${file}"`),file)
    assert.match(page,/rel="icon" href="\/campus\/StepByStepStudy-transparent\.png"/,file)
    if(file==='admin')assert.doesNotMatch(page,/<footer|campus\/brand.js/)
    else{
      assert.match(page,/<footer id="siteFooter">/)
      assert.match(page,/campus\/brand.js/)
    }
  }
  const brand=read('campus/brand.js')
  assert.match(brand,/href="\/blog"/)
  assert.match(brand,/mailto:vidyachauhan687@gmail.com/)
  assert.equal((brand.match(/class="svPhone" href="tel:/g)||[]).length,2)
  assert.doesNotMatch(read('campus/studio.js')+read('campus/account.js'),/href="\/blog"/)
  for(const file of ['data/studyverse.db','campus/quad.png','campus/DEMO.md','cloud.js','postgres.js','sales.js','practice.js']){
    assert.equal((await get(file)).status,404)
  }
})
