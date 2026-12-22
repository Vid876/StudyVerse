'use strict'
const {services}=require('../hosted')
const {adminRequest}=require('../admin-auth')
module.exports=(req,res)=>adminRequest(req,res,req.body,services().campus,true)
