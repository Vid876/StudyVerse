'use strict'
const engine=require('./campus/python')
const tasks=require('./campus/code-tasks')
const {check}=require('./game')
// The browser sees the two examples. Only the server checks these extra cases.
const extra=[
  [[[0,0],0],[[15,2],47],[[7,5],26],[[3,0],9]], // Team points
  [[[0,4],0],[[1,10],1],[[100,9],12],[[35,6],6]], // Bus seats
  [[[60],0],[[0],0],[[361],1],[[1439],59]], // Reading time
  [[[6],0],[[0],4],[[2],2],[[3],1]], // Room capacity
  [[[4,4],0],[[0,19],19],[[101,22],79],[[25,80],55]], // Score gap
  [[[4,9],4],[[0,5],0],[[49,4],1],[[184,25],9]], // Notebook budget
  [[[0,0],1],[[12,12],1],[[10,11],0],[[99,4],1]], // Pass check
  [[[[3]],3],[[[0,0]],0],[[[-4,-9,2]],-11],[[[1,2,3,4]],10]], // Quiz wallet
  [[[9,0,4,3],16],[[2,10,1,2],14],[[0,0,0,0],0],[[4,3,2,1],9]], // Best three
  [[[[0,1,2],0],2],[[[3,3],3],0],[[[9,1,8,7],6],3],[[[-1,-2],-2],1]], // Above target
  [[[1,3],0],[[33,7],4],[[0,1],0],[[87,9],9]], // Balanced teams
  [[[[4]],0],[[[1,2,1]],0],[[[-5,7]],12],[[[0,-1,-2]],-2]], // Weekly change
  [[[[]],0],[[[9,11]],0],[[[-8,-5,12]],4],[[[4,4,4]],12]], // Even total
  [[[0],0],[[10],55],[[43],946],[[99],4950]], // Triangle of lights
  [[[[1]],0],[[[3,0,3]],3],[[[0,-12,13]],25],[[[4,4]],0]], // Temperature spread
  [[[[0]],0],[[[18,1,4,2]],6],[[[10,8]],9],[[[8,4,3]],5]], // Mean score
  [[[[]],0],[[[0,0]],0],[[[1,1,0,1,1,1,0]],3],[[[1]],1]], // Practice streak
  [[[[],7],-1],[[[0,1,2,1],1],1],[[[7,8,9],9],2],[[[0],0],0]], // First match
  [[[[]],0],[[[3]],0],[[[4,3,2]],0],[[[0,1,2,3,4]],4]], // Score climbs
  [[[[],[]],0],[[[1,2,3],[3,2,1]],10],[[[-4,7],[2,1]],-1],[[[2,4,8],[1,0,3]],26]], // Weighted total
  [[[[]],0],[[[-2,-3]],0],[[[9,-9,10]],10],[[[0,8,3,-50]],11]], // Keep the best
  [[[0],0],[[999999],54],[[70008],15],[[123456],21]], // Digit sum
  [[[[]],0],[[[7,7,7,7]],6],[[[1,2,2,1]],2],[[[0,0]],1]], // Matching pairs
  [[[[],[]],0],[[[1,2],[1,2]],0],[[[-1,4],[0,-3]],8],[[[9,1,4],[0,4,6]],14]], // Model mistakes
]
function judge(id,source){
  const task=tasks[id]
  check(Number.isInteger(id)&&task,'Select a coding exercise.')
  let results
  try{results=engine.test(task,source,task.examples.concat(extra[id]))}
  catch(e){check(false,e.message)}
  const passed=results.filter(r=>r.passed).length
  check(passed===results.length,passed+' / '+results.length+' tests passed. '+task.hint)
  return {passed}
}
module.exports={judge}
