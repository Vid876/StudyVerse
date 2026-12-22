'use strict'
const {services}=require('../hosted')
const {publicPage}=require('../publishing')
module.exports=async(req,res)=>{
  try{
    const path=req.query.feed==='sitemap'?'/sitemap.xml':req.query.article?'/blog/'+req.query.article:'/blog'
    await publicPage(services().db,path,res)
  }catch{res.writeHead(503).end('Study blog unavailable.')}
}
