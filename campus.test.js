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
test('each campus entrance leads to a populated room with three playable questions per topic',()=>{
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
test('visitors can browse without a profile and their selected game is remembered at sign-in',async()=>{
  const nodes={},session=new Map(),location={hash:'',protocol:'http:'}
  const classList={remove(){},toggle(){}}
  const document={addEventListener(){},documentElement:{classList},getElementById:id=>nodes[id]??={classList,focus(){},close(){}}}
  const sessionStorage={getItem:key=>session.get(key),setItem:(key,value)=>session.set(key,value),removeItem:key=>session.delete(key)}
  const context=vm.createContext({window:{addEventListener(){},scrollTo(){}},location,document,sessionStorage,
    AbortSignal,fetch:async()=>({ok:true,json:async()=>({profile:null,mail:false})})})
  const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(name=>!name.endsWith('brand.js'))
  for(const file of scripts)await vm.runInContext(read(file),context,{filename:file})
  const view=key=>{
    location.hash='#'+key
    vm.runInContext('render()',context)
    return nodes.app.innerHTML
  }
  assert.match(nodes.app.innerHTML,/Explore Campus/)
  assert.match(nodes.app.innerHTML,/href="#signup"/)
  assert.doesNotMatch(nodes.app.innerHTML,/entryForm|Total Points|Vidya|My Progress/)
  assert.match(view('games'),/Game Modes/)
  assert.match(view('rooms'),/Choose Your Room/)
  assert.match(view('books'),/Browse study guides/)
  for(const key of ['room-1-1','solo-0','live-0-0','practice','progress','settings']){
    assert.match(view(key),/Create your account/)
    assert.match(view('login'),/Welcome back/)
    assert.equal(session.get('studyReturn'),key)
    assert.match(view('home'),/Quick Quiz/)
    assert.equal(session.has('studyReturn'),false)
  }
  assert.match(view('unknown'),/Explore Campus/)
})
test('the local entry serves the complete demo and keeps the classic page and private sources separate',async t=>{
  const server=require('./server')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const get=file=>fetch(new URL(file,`http://127.0.0.1:${server.address().port}/`))
  const html=await (await get('')).text()
  assert.match(html,/campus\/studio.js/)
  const files=[...html.matchAll(/(?:href|src)="([^"]+\.(?:svg|png|css|js))"/g)].map(m=>m[1])
  for(const name of new Set([...files,'campus/rooms.png','campus/quad.png'])){
    const res=await get(name)
    assert.equal(res.status,200,name)
    if(name.endsWith('.js'))new vm.Script(await res.text(),{filename:name})
    else await res.body.cancel()
  }
  assert.match(await (await get('classic.html')).text(),/src="app.js"/)
  assert.match(await (await get('careers')).text(),/Careers at StudyVerse/)
  for(const file of ['','classic.html','blog','careers','privacy.html']){
    const page=await (await get(file)).text()
    assert.match(page,/<footer id="siteFooter">/)
    assert.match(page,/campus\/brand.js/)
  }
  const brand=read('campus/brand.js')
  assert.match(brand,/href="\/blog"/)
  assert.match(brand,/mailto:vidyachauhan687@gmail.com/)
  assert.equal((brand.match(/class="svPhone" href="tel:/g)||[]).length,2)
  assert.doesNotMatch(read('campus/studio.js')+read('campus/account.js'),/href="\/blog"/)
  for(const file of ['data/studyverse.db','campus/DEMO.md','cloud.js','postgres.js','sales.js','practice.js']){
    assert.equal((await get(file)).status,404)
  }
})
