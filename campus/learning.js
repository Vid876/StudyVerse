'use strict'
function defaultLevel(hall){
  if(hall>=2&&hall<=4)return hall+12
  return account?.grade?Curriculum.fromGrade(account.grade):9
}
function levelControl(g,hall){
  const choices=Curriculum.levels.map((label,i)=>({label,value:i+6}))
    .filter(({value})=>hall===undefined||value<=13||value===hall+12)
  return `<label>Class or course<select name="level" id="studyLevel">${choices.map(({label,value})=>`<option value="${value}" ${g===value?'selected':''}>${label}</option>`).join('')}</select></label>`
}
function lengthControl(count){
  return `<label>Questions<select name="length">${Curriculum.lengths.map(n=>`<option ${n===count?'selected':''}>${n}</option>`).join('')}</select></label>`
}
function topicName(t,g){
  if(t===9&&g<=8)return 'Geometry'
  if(t===9)return 'Trigonometry'
  if(t===1)return g<=8?'Maths foundations':'Maths & algebra'
  return topics[t][0]
}
function levelTopics(g){
  return Curriculum.courses[g]||[1,9,2,3,7,8,10,4,11,6,0,12,5]
}
function recommendedTopic(g){
  const subject=account?.goal?.toLowerCase()
  const matches={'maths':1,'coding':6,'computer science':0,'java':0,'ai & machine learning':12,'science':2,'algebra':1,'general knowledge':4,'social studies':4}
  const id=matches[subject]??topics.findIndex(([s])=>s.toLowerCase()===subject)
  return levelTopics(g).includes(id)?id:levelTopics(g)[0]
}
function topicOptions(g,current){
  return levelTopics(g).map(i=>`<option value="${i}" ${i===current?'selected':''}>${topicName(i,g)}</option>`).join('')
}
function questionPanel(){
  const g=({JEE:14,NEET:15,UPSC:16,SSC:16,Banking:16,'Railway exams':16})[account?.goal]||defaultLevel()
  return `<section class="panel questionPanel"><div class="row wrap"><h2>Question bank</h2><b>120 questions per subject</b></div>
    <form id="pickSet">${levelControl(g)}
      <label>Subject<select name="course">${topicOptions(g,recommendedTopic(g))}</select></label>
      ${lengthControl(10)}<button class="primary">Start practice ${icon('arrow',16)}</button>
    </form><p>Get a fresh set each round. One set counts as one game entry.</p></section>`
}
function bindQuestionPanel(){
  const form=$('pickSet')
  if(!form?.elements)return
  const {level,course}=form.elements
  level.onchange=()=>{course.innerHTML=topicOptions(+level.value,+course.value)}
  form.onsubmit=e=>{
    e.preventDefault()
    go(`solo-5-${course.value}-${level.value}-${form.elements.namedItem('length').value}`)
  }
}
// Keep an independent shuffled sequence for each account, class and subject.
// It is shared by the different on-device modes, including practice desks.
const localDecks=new Map()
function takeQuestions(t,level,count){
  const key=`step.study.deck.${account?.actor||'guest'}.${level}.${t}`
  let deck=localDecks.get(key)
  if(!deck)try{deck=JSON.parse(localStorage.getItem(key))}catch{}
  if(!deck||typeof deck!=='object'||Array.isArray(deck))deck={}
  const ids=Curriculum.draw(deck,count)
  try{
    localStorage.setItem(key,JSON.stringify(deck))
    localDecks.delete(key)
  }catch{localDecks.set(key,deck)}
  return ids.map(i=>Curriculum.get(t,level,i))
}
function soloSet(mode,t,level,count){
  if(mode===5)return takeQuestions(t,level,count)
  if(mode===4)return takeQuestions(Math.floor(Date.now()/86400000)%topics.length,level,6)
  const rotation=mixed(levelTopics(level))
  return Array.from({length:mode===0?10:15},(_,i)=>takeQuestions(rotation[i%rotation.length],level,1)[0])
}
const taskBand=i=>['Starter','Intermediate','Advanced'][Math.floor(i/8)]
function codeMenu(){
  const grade=defaultLevel(),index=grade<=8?0:grade<=10?1:2
  return `<section class="panel labMenu"><div><span class="labTag">&lt;/&gt; CODE LAB</span>
    <h2>Write code. Test your solution.</h2><p>24 Python exercises · Run examples and submit against six tests.</p></div>
    <div class="row wrap">${btn('go:solo-3','Code solo','primary')}${btn('go:live-0-6-race','Race with friends','soft')}</div>
    <details><summary>Choose an exercise</summary>${[0,1,2].map(b=>`<h3>${taskBand(8*b)}${b===index?' · Suggested for you':''}</h3>
      <div class="taskLinks">${codeTasks.slice(8*b,8*b+8).map(t=>btn('go:solo-3-'+t.id,(account&&profile.solved?.includes(t.id)?'✓ ':'')+t.title,'soft')).join('')}</div>`).join('')}</details></section>`
}
function codeEditor(id,live=false){
  const t=codeTasks[id]
  return `<div class="workbench">
    <div class="challengeText">
      <small>${taskBand(id)} · Python practice</small>
      <h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>
      <div class="examples">${t.examples.map(([xs,y],i)=>`<div><code>solve(${xs.map(x=>JSON.stringify(x)).join(', ')}) → ${y}</code><b id="example${i}"></b></div>`).join('')}</div>
      <details><summary>Hint</summary><p>${esc(t.hint)}</p></details>
      <details><summary>Supported syntax</summary>
        <p>Use the integer Python subset. Write the function body below the header. Indent nested lines with four spaces.</p>
        <p>Assignments, if / else, for loops, return, list indexing, comparisons, arithmetic, range, len, sum, min, max and abs. Use // for floor division. No imports, print or input.</p>
        <pre>total = 0
for x in values:
    total += x
return total</pre>
      </details>
    </div>
    <div class="sourcePane">
      <label for="sourceText"><code>def solve(${t.params.join(', ')}):</code></label>
      <textarea id="sourceText" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" rows="7" maxlength="1800" aria-describedby="editorHelp" placeholder="Write your code here"></textarea>
      <small id="editorHelp">Function body · Ctrl + Enter to run</small>
      <div class="row wrap"><button id="tryCode" class="nightBack">Run examples</button>
      <button id="checkCode" class="primary">${live?'Submit to race':'Submit solution'}</button></div>
      <p id="codeResult" role="status" aria-live="polite">Run the two examples before submitting.</p>
    </div></div>`
}
function wireEditor(id,submit,instance='solo'){
  const task=codeTasks[id],editor=$('sourceText'),run=$('tryCode'),check=$('checkCode'),status=$('codeResult')
  const key='step.code.'+account.actor+'.'+instance+'.'+id
  try{editor.value=sessionStorage.getItem(key)||''}catch{}
  function show(message,ok){
    status.textContent=message
    status.className=ok?'passed':'failed'
  }
  editor.oninput=()=>{
    try{sessionStorage.setItem(key,editor.value)}catch{}
    for(let i=0;i<2;i++)$('example'+i).textContent=''
    status.textContent='Ready to run.'
    status.className=''
  }
  editor.onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing)return
    e.preventDefault()
    if(e.ctrlKey||e.metaKey)return run.click()
    const line=editor.value.slice(0,editor.selectionStart).split('\n').at(-1)
    const spaces=line.match(/^ */)[0]+(line.trimEnd().endsWith(':')?'    ':'')
    editor.setRangeText('\n'+spaces,editor.selectionStart,editor.selectionEnd,'end')
    editor.oninput()
  }
  function preview(){
    try{
      const results=PythonPractice.test(task,editor.value)
      results.forEach(({actual,passed},i)=>{
        const el=$('example'+i)
        el.textContent=(passed?'✓ ':'Got ')+actual
        el.className=passed?'passed':'failed'
      })
      const passed=results.filter(r=>r.passed).length
      show(passed===2?'Both examples passed. Submit to check all six cases.':passed+' / 2 passed. Compare your output with the expected value.',passed===2)
      return passed===2
    }catch(e){show(e.message,false);return false}
  }
  run.onclick=preview
  check.onclick=async()=>{
    if(check.disabled||!preview())return
    check.disabled=run.disabled=editor.readOnly=true
    status.textContent='Checking all six tests…'
    try{
      const result=await submit(editor.value)
      if(result&&editor.isConnected)show(result,true)
    }catch(e){if(editor.isConnected)show(e.message,false)}
    finally{if(editor.isConnected)check.disabled=run.disabled=editor.readOnly=false}
  }
  return show
}
// Opening Code solo is a new exercise. Refreshing it keeps the active draft.
function pickExercise(selected,level,resuming){
  const start=level<=8?0:level<=10?8:16
  const key='step.code.next.'+account.actor+'.'+start
  if(resuming&&history.state?.lab===key&&codeTasks[history.state.exercise])return history.state.exercise
  let last=-1
  try{last=Number(localStorage.getItem(key)??-1)}catch{}
  const next=last>=start&&last<start+8?(last-start+1)%8:0
  const preferred=Array.from({length:8},(_,i)=>start+(next+i)%8)
  const order=[...preferred,...codeTasks.map(t=>t.id).filter(i=>!preferred.includes(i))]
  const id=codeTasks[selected]?.id??order.find(i=>i!==last&&!profile.solved?.includes(i))??preferred[0]
  try{localStorage.setItem(key,String(id))}catch{}
  history.replaceState({...history.state,lab:key,exercise:id},'')
  return id
}
function codeSolo(selected,level,resuming){
  const solved=profile.solved??=[]
  const id=pickExercise(selected,level,resuming)
  let closed=false
  app.innerHTML=`<main id="content" tabindex="-1" class="playScene solo">
    <div class="nightBar">${logo()}${btn('go:games','All games','nightBack')}<span id="wallet">${money(profile.points)}</span></div>
    <section class="soloLab"><div class="row wrap"><h1>Code Lab</h1>
      <span id="solvedCount">${solved.length} / ${codeTasks.length} solved on this device</span>
      ${btn('go:live-0-6-race','Race with friends','nightBack')}</div>
      ${codeEditor(id)}<div class="row wrap labEnd"><span>One exercise per entry · Retry as often as you like</span>
      ${btn('go:solo-3-'+((id+1)%codeTasks.length),'Next exercise →','nightBack')}</div></section></main>`
  wireEditor(id,async source=>{
    const {passed}=await portal('solve',{exercise:id,source})
    if(closed)return
    const won=!solved.includes(id)
    if(won){
      solved.push(id)
      award('Solved '+codeTasks[id].title,30,6)
      $('wallet').innerHTML=money(profile.points)
      $('solvedCount').textContent=solved.length+' / '+codeTasks.length+' solved on this device'
    }
    return passed+' / 6 tests passed! '+(won?'+30 practice points.':'Already solved. Great practice!')
  })
  return ()=>{closed=true}
}
