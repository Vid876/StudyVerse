'use strict'
// A small, bounded interpreter for integer Python exercises. Learner text is
// data only. There is no access to host functions, objects, files or networking.
const PythonPractice=(()=>{
  const fail=message=>{throw Error(message)}
  const integer=v=>Number.isSafeInteger(v)&&Math.abs(v)<=1e12?v:fail('Use whole numbers within ±10¹².')
  const list=v=>Array.isArray(v)?v:fail('Expected a list of numbers.')
  const builtins=new Map([
    ['len',xs=>list(xs).length],['sum',xs=>list(xs).reduce((a,b)=>integer(a+b),0)],
    ['abs',x=>Math.abs(integer(x))],
    ...['min','max'].map(name=>[name,(x,...more)=>Math[name](...(more.length?[x,...more]:list(x)).map(integer))]),
    ['range',(a,b,step=1)=>{
      if(b===undefined){b=a;a=0}
      integer(a);integer(b);integer(step)
      if(!step)fail('A range step cannot be zero.')
      const count=Math.max(0,Math.ceil((b-a)/step))
      if(count>200)fail('Use at most 200 items in range().')
      return Array.from({length:count},(_,i)=>a+i*step)
    }]
  ])
  const operations=new Map([
    ['or',[1]],['and',[2]],['==',[3,(a,b)=>a===b]],['!=',[3,(a,b)=>a!==b]],
    ['<',[3,(a,b)=>a<b]],['>',[3,(a,b)=>a>b]],['>=',[3,(a,b)=>a>=b]],['<=',[3,(a,b)=>a<=b]],
    ['+',[4,(a,b)=>a+b]],['-',[4,(a,b)=>a-b]],['*',[5,(a,b)=>a*b]],
    ['//',[5,(a,b)=>Math.floor(a/b)]],['/',[5,(a,b)=>a/b]],['%',[5,(a,b)=>a-Math.floor(a/b)*b]],
    ['**',[7,(a,b)=>a**b]]
  ])
  function calculate(op,a,b){
    if(op==='and')return a?b:a
    if(op==='or')return a?a:b
    integer(a);integer(b)
    if(!b&&['/','//','%'].includes(op))fail('Cannot divide by zero.')
    const [p,fn]=operations.get(op),result=fn(a,b)
    return p===3?result:integer(result)
  }
  const variable=name=>/^[a-zA-Z_]\w*$/.test(name||'')&&!['if','else','for','in','return','and','or','def'].includes(name)
  function expression(src){
    const tokens=src.match(/[a-zA-Z_]\w*|\d+|\/\/|\*\*|==|!=|>=|<=|\S/g)||[]
    if(tokens.length>100)fail('Split this expression across shorter lines.')
    let i=0
    const accept=t=>tokens[i]===t?(i++,true):false
    const need=t=>accept(t)||fail('Expected '+t+'.')
    function parse(min=1){
      const t=tokens[i++]
      let value
      if(t==='('){value=parse();need(')')}
      else if(t==='-'||t==='+')value=['sign',t,parse(6)]
      else if(/^\d+$/.test(t))value=['int',integer(+t)]
      else if(variable(t)){
        if(accept('(')){
          if(!builtins.has(t))fail('Unsupported function. See the syntax guide.')
          const args=[parse()]
          while(accept(','))args.push(parse())
          need(')')
          if(args.length>(t==='range'?3:t==='max'||t==='min'?10:1))fail('Too many arguments.')
          value=['call',t,args]
        }else value=['read',t]
      }else fail('Expected a variable, number or expression.')
      while(accept('[')){value=['item',value,parse()];need(']')}
      while(operations.has(tokens[i])&&operations.get(tokens[i])[0]>=min){
        const op=tokens[i++],rank=operations.get(op)[0]
        if(rank===3&&value[0]==='op'&&operations.get(value[1])[0]===3)fail('Use “and” between two comparisons.')
        value=['op',op,value,parse(rank+(op==='**'?0:1))]
      }
      return value
    }
    const result=parse()
    if(i!==tokens.length)fail('Check the expression near “'+tokens[i].slice(0,16)+'”.')
    return result
  }
  function compile(source,params){
    if(typeof source!=='string'||source.length>1800)fail('Use no more than 1,800 characters.')
    const lines=source.replaceAll('\t','    ').split('\n').map((s,i)=>{
      s=s.split('#')[0].trimEnd()
      return {indent:s.length-s.trimStart().length,txt:s.trimStart(),line:i+1}
    }).filter(x=>x.txt)
    if(lines.length>70)fail('Use up to 70 lines of code.')
    if(lines[0]?.txt.startsWith('def ')){
      const signature=lines.shift().txt.replace(/\s/g,'')
      if(signature!=='defsolve('+params.join(',')+'):')fail('Keep the function name and parameters shown above.')
    }
    if(!lines.length)fail('Write a return statement first.')
    let cursor=0,current=1
    function parseBlock(parent,depth=0){
      const indent=lines[cursor]?.indent
      if(indent===undefined||indent<=parent)fail('Indent the next line inside the block.')
      if(depth>8)fail('Use fewer nested blocks.')
      const statements=[]
      while(cursor<lines.length&&lines[cursor].indent>=indent){
        const {txt,line,indent:spaces}=lines[cursor++]
        current=line
        if(spaces!==indent)fail('Check indentation.')
        let m
        if((m=txt.match(/^return\s*(.+)$/))&&/^return\b/.test(txt)){
          statements.push({line,kind:'return',expr:expression(m[1])})
        }else if((m=txt.match(/^if\s+(.+):$/))){
          const expr=expression(m[1]),yes=parseBlock(indent,depth+1)
          const no=lines[cursor]?.indent===indent&&lines[cursor].txt==='else:'?(cursor++,parseBlock(indent,depth+1)):[]
          statements.push({line,kind:'if',expr,yes,no})
        }else if((m=txt.match(/^for\s+(\w+)\s+in\s+(.+):$/))&&variable(m[1])){
          const expr=expression(m[2])
          statements.push({line,kind:'for',name:m[1],expr,body:parseBlock(indent,depth+1)})
        }else if((m=txt.match(/^(\w+)\s*(=|\+=|-=|\*=)\s*(.*)$/))&&variable(m[1])){
          statements.push({line,kind:'set',name:m[1],op:m[2][0],expr:expression(m[3])})
        }else fail('Use return, assignment, if/else or a for loop. Check the syntax guide.')
      }
      return statements
    }
    const report=e=>fail('Line '+current+' · '+e.message)
    let program
    try{program=parseBlock(-1);if(cursor!==lines.length)fail('Check indentation.')}catch(e){report(e)}
    return inputs=>{
      const vars=new Map(params.map((name,i)=>[name,inputs[i]]))
      let remaining=6000
      const spend=()=>{if(--remaining<0)fail('Execution limit reached. Try a shorter loop.')}
      const read=name=>vars.has(name)?vars.get(name):fail('Unknown variable “'+name.slice(0,32)+'”.')
      const truth=v=>Array.isArray(v)?v.length!==0:!!v
      function evaluate([kind,a,b,c]){
        spend()
        if(kind==='read')return read(a)
        if(kind==='int')return a
        if(kind==='sign')return (a==='-'?-1:1)*integer(evaluate(b))
        if(kind==='call'){
          const result=builtins.get(a)(...b.map(evaluate))
          return Array.isArray(result)?result:integer(result)
        }
        if(kind==='item'){
          const xs=list(evaluate(a)),index=integer(evaluate(b))
          if(index>=xs.length||index< -xs.length)fail('List index out of range.')
          return xs.at(index)
        }
        const left=evaluate(b)
        if(a==='and'||a==='or')return truth(left)===(a==='and')?evaluate(c):left
        return calculate(a,left,evaluate(c))
      }
      function run(block){
        for(const s of block){
          current=s.line
          spend()
          const value=evaluate(s.expr)
          if(s.kind==='return')return integer(value)
          if(s.kind==='set')vars.set(s.name,s.op==='='?value:calculate(s.op,read(s.name),value))
          if(s.kind==='if'){
            const result=run(truth(value)?s.yes:s.no)
            if(result!==undefined)return result
          }
          if(s.kind==='for'){
            for(const x of list(value)){
              vars.set(s.name,x)
              const result=run(s.body)
              if(result!==undefined)return result
            }
          }
        }
      }
      try{return run(program)??fail('Return a whole number for every input.')}catch(e){report(e)}
    }
  }
  function test(task,source,tests=task.examples){
    const solve=compile(source,task.params)
    return tests.map(([inputs,expected])=>{
      const actual=solve(inputs)
      return {actual,expected,passed:actual===expected}
    })
  }
  return {test}
})()
if(typeof module!=='undefined')module.exports=PythonPractice
