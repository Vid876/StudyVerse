'use strict'
const {randomInt}=require('node:crypto')
const {check,random}=require('./game')
const day=86400000
const pick=values=>values[randomInt(values.length)]
function question(level,index){
  const a=randomInt(3,13),b=randomInt(2,9),n=randomInt(2,12),m=randomInt(2,10)
  const set=level===0?[
    ['Percentages',`Find ${b*10}% of ${a*10}.`,a*b,`Multiply ${b*10}/100 by ${a*10}.`],
    ['Area',`A rectangle is ${a} cm by ${b} cm. Find its area in cm².`,a*b,`Area = length × width = ${a} × ${b}.`],
    ['Fractions',`What is ${b}/${b+1} of ${(b+1)*n}?`,b*n,`Divide by ${b+1} to get ${n}, then multiply by ${b}.`],
    ['Ratios',`Share ₹${(a+b)*m} in the ratio ${a} : ${b}. What is the first share in rupees?`,a*m,`One part is ₹${m}. The first share has ${a} parts.`],
    ['Equations',`If ${b}x + ${a} = ${n*b+a}, find x.`,n,`Subtract ${a} and divide both sides by ${b}.`]
  ]:level===1?[
    ['Linear equations',`Find x if ${a+b}x − ${n*b} = ${a}x.`,n,`Move the x terms to one side. Then ${b}x = ${n*b}.`],
    ['Quadratics',`What is the larger root of x² − ${2*a+b}x + ${a*(a+b)} = 0?`,a+b,`The factors are (x − ${a}) and (x − ${a+b}).`],
    ['Sequences',`Find term ${n+3} in the sequence ${a}, ${a+b}, ${a+2*b}, …`,a+(n+2)*b,`Use first term + (position − 1) × difference = ${a} + ${n+2} × ${b}.`],
    ['Geometry',`The legs of a right triangle are ${3*n} and ${4*n}. Find the hypotenuse.`,5*n,`Use the square root of ${3*n}² + ${4*n}². This is a scaled 3–4–5 triangle.`],
    ['Statistics',`The mean of ${a}, ${a+b} and x is ${a+b}. Find x.`,a+2*b,`The sum is ${3*(a+b)}. Subtract the two known values.`]
  ]:[
    ['Calculus',`If f(x) = ${a}x² + ${b}x, find f′(${m}).`,2*a*m+b,`Differentiate to get ${2*a}x + ${b}. Substitute x = ${m}.`],
    ['Combinations',`How many different pairs can be chosen from ${n+4} people?`,(n+4)*(n+3)/2,`Choose two in order then halve the result. Use ${n+4} × ${n+3} ÷ 2.`],
    ['Logarithms',`Find log₂(${2**a}) + log₂(${2**b}).`,a+b,`The two arguments are 2^${a} and 2^${b}. Add the exponents.`],
    ['Matrices',`Find the determinant of the matrix with rows [${a+b}, ${b}] and [${n}, ${n+m}].`,(a+b)*(n+m)-b*n,`Multiply diagonally and subtract. Use ${a+b} × ${n+m} − ${b} × ${n}.`],
    ['Series',`Find the sum of the first ${m} terms of ${a}, ${a*2}, ${a*4}, …`,a*(2**m-1),`The common ratio is 2. Use ${a} × (2^${m} − 1).`]
  ]
  const [skill,prompt,answer,why]=set[index%set.length]
  const values=new Set([answer])
  while(values.size<4)values.add(answer+pick([-2,-1,1,2,3,5,10]))
  const choices=[...values]
  for(let i=3;i>0;i--){
    const j=randomInt(i+1)
    ;[choices[i],choices[j]]=[choices[j],choices[i]]
  }
  return {skill,prompt,choices,answer:choices.indexOf(answer),why}
}
function practice({db,one,access,limit}){
  return async (p,b)=>{
    const actor=p.actor,now=Date.now(),until=await access(actor),plus=until>now
    if(b.op==='startPractice'){
      const size=b.size,level=b.level
      check([3,10].includes(size)&&[0,1,2].includes(level),'Choose a practice set and level.')
      check(size===3||plus,'An active Plus pass is required.')
      await limit('practice/'+actor,25,3600000)
      const paper=[],start=randomInt(5),id=random()
      while(paper.length<size){
        const item=question(level,start+paper.length)
        if(!paper.some(q=>q.prompt===item.prompt))paper.push(item)
      }
      await db('DELETE FROM sv_maths WHERE actor=? AND started<?',[actor,now-7*day])
      await db('INSERT INTO sv_maths(id,actor,level,started,size,paper) VALUES(?,?,?,?,?,?)',[id,actor,level,now,size,JSON.stringify(paper)])
      return {id,questions:paper.map(({skill,prompt,choices})=>({skill,prompt,choices}))}
    }
    if(b.op==='finishPractice'){
      const row=await one('SELECT size,paper FROM sv_maths WHERE actor=? AND id=? AND finished IS NULL AND started>?',[actor,b.id,now-day])
      check(row,'This test was already scored or has expired.')
      check(+row.size===3||plus,'This pass has expired.')
      const paper=JSON.parse(row.paper),answers=b.answers
      check(Array.isArray(answers)&&answers.length===paper.length&&answers.every(a=>Number.isInteger(a)&&a>=0&&a<4),'Pick one answer for every question.')
      const score=paper.filter((q,i)=>answers[i]===q.answer).length
      check(await one('UPDATE sv_maths SET answers=?,score=?,finished=? WHERE actor=? AND id=? AND finished IS NULL RETURNING id',
        [JSON.stringify(answers),score,now,actor,b.id]),'This test was already scored.')
      return {score,answers,paper}
    }
    check(plus,'An active Plus pass is required.')
    const rows=await db('SELECT level,finished,size,score,paper,answers FROM sv_maths WHERE actor=? AND finished>=? ORDER BY finished DESC',[actor,now-7*day])
    const skills={},mistakes=[]
    let count=0,correct=0
    for(const row of rows){
      count+=+row.size
      correct+=+row.score
      const answers=JSON.parse(row.answers)
      JSON.parse(row.paper).forEach((item,i)=>{
        const skill=skills[item.skill]??={total:0,right:0}
        skill.total++
        if(answers[i]===item.answer)skill.right++
        else if(mistakes.length<20)mistakes.push({...item,given:answers[i]})
      })
    }
    return {tests:rows.length,count,correct,skills,mistakes,until}
  }
}
module.exports={practice}
