'use strict'

const game=require('../server')
const handle=game.listeners('request')[0]
module.exports=async function session(req,res){
  req.studyverseHosted=true
  req.url='/api'
  return handle(req,res)
}
