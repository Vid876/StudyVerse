'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const bank=require('./campus/curriculum')
const tasks=require('./campus/code-tasks')
const {judge}=require('./code-judge')
const buzzer=require('./buzzer')
const {check,random}=require('./game')

test('every grade and subject has 120 distinct complete questions',()=>{
  for(let g=6;g<=16;g++)for(let t=0;t<=12;t++){
    const seen=new Set()
    for(let n=0;n<120;n++){
      const q=bank.get(t,g,n)
      assert.ok(q.why&&q.text&&q.answer&&q.options.includes(q.answer))
      assert.equal(new Set(q.options).size,4)
      assert.doesNotMatch(JSON.stringify(q),/NaN|undefined|Infinity/)
      seen.add(q.text+'\n'+(q.code||''))
    }
    assert.equal(seen.size,120,'Subject '+t+' for level '+g)
  }
  assert.notEqual(bank.get(1,6,0).text,bank.get(1,12,0).text)
})
test('the first 120 coding prompts rotate through different kinds of problems',()=>{
  const prompts=bank.draw({},120).map(id=>bank.get(6,9,id).text)
  for(let i=1;i<prompts.length;i++)assert.notEqual(prompts[i],prompts[i-1])
})
test('draws can cross cycle boundaries without repeating any item within a set',()=>{
  for(const count of [8,120]){
    const state={},all=[]
    for(let i=0;i<190;i++){
      const length=count===8?3:bank.lengths[i%bank.lengths.length]
      const batch=bank.draw(state,length,count)
      assert.notEqual(batch[0],all.at(-1))
      assert.equal(new Set(batch).size,length)
      all.push(...batch)
    }
    for(let i=0;i+count<=all.length;i+=count)assert.equal(new Set(all.slice(i,i+count)).size,count)
  }
})
test('each live replay advances the shared question deck across 40 rounds',()=>{
  const host={uid:true,id:'h'},peer={uid:true,id:'p'},room={members:[host,peer],id:'TEST01'}
  const act=(action,data={})=>buzzer.act(room,host,{action,room:room.id,question:room.desk?.id,seat:3,...data},check,random)
  act('deskOpen',{hall:1,topic:1,level:8,length:3})
  const prompts=new Set()
  for(let r=0;r<40;r++){
    act('deskStart')
    for(let i=0;i<3;i++){
      const q=buzzer.view(room.desk,peer)
      assert.equal(q.text,buzzer.view(room.desk,host).text)
      assert.equal(q.level,8)
      assert.ok(!q.answer&&!q.options&&!q.deck&&!q.round)
      prompts.add(q.text)
      buzzer.tick(room.desk,room.desk.deadline)
      act('deskNext')
    }
    assert.equal(room.desk.phase,'finished')
  }
  assert.equal(prompts.size,120)
})
const solutions=[
  "return 3 * wins + draws",
  "return (children + seats - 1) // seats",
  "return minutes % 60",
  "return max(0, 4 - joined)",
  "return abs(a - b)",
  "return budget % price",
  "if score >= target:\n    return 1\nreturn 0",
  "return sum(points)",
  "return a + b + c + d - min(a, b, c, d)",
  "count = 0\nfor x in scores:\n    if x > target:\n        count += 1\nreturn count",
  "return students // teams",
  "return scores[-1] - scores[0]",
  "s = 0\nfor x in values:\n    if x % 2 == 0:\n        s += x\nreturn s",
  "return rows * (rows + 1) // 2",
  "return max(temps) - min(temps)",
  "return sum(marks) // len(marks)",
  "best = 0\nrun = 0\nfor x in days:\n    if x == 1:\n        run += 1\n        best = max(best, run)\n    else:\n        run = 0\nreturn best",
  "for i in range(len(values)):\n    if values[i] == target:\n        return i\nreturn -1",
  "count = 0\nfor i in range(1, len(scores)):\n    if scores[i] > scores[i-1]:\n        count += 1\nreturn count",
  "s = 0\nfor i in range(len(scores)):\n    s += scores[i] * weights[i]\nreturn s",
  "total = 0\nbest = 0\nfor x in changes:\n    total += x\n    best = max(total, best)\nreturn best",
  "s = 0\nfor i in range(6):\n    s += n % 10\n    n = n // 10\nreturn s",
  "count = 0\nfor i in range(len(values)):\n    for j in range(i+1, len(values)):\n        if values[i] == values[j]:\n            count += 1\nreturn count",
  "s = 0\nfor i in range(len(actual)):\n    s += abs(predicted[i] - actual[i])\nreturn s"
]
test('all practical tasks have working solutions and six server tests each',()=>{
  assert.equal(tasks.length,24)
  for(const task of tasks){
    assert.equal(task.examples.length,2)
    assert.equal(judge(task.id,solutions[task.id]).passed,6)
    assert.throws(()=>judge(task.id,'return 99999'),/tests passed/)
  }
  assert.equal(judge(0,'def solve(wins, draws):\n    return draws + 3*wins').passed,6)
  assert.throws(()=>judge(0,'if wins == 2:\n    return 7\nreturn 4'),/tests passed/)
})
test('the integer exercise language rejects invalid input and limits work',()=>{
  for(const text of ['','return 3 / 0','return wins.value','return unknown(1)','import math','while True:\n    return 0',
    'return 99999999999999999','x'.repeat(1801),'for x in range(500):\n    return 4',
    'for i in range(200):\n    for j in range(200):\n        x = i+j\nreturn 0']){
    assert.throws(()=>judge(0,text),/return|Line|1,800/)
  }
  assert.throws(()=>judge(88,'return 0'),/exercise/)
})
