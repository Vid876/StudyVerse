'use strict'
const {postgres,neon}=require('./postgres')
const {postgresAdapter}=require('./school-db')
const {school}=require('./school')
let cached
function services(){
  if(!cached){
    const connection=process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.DATABASE_URL_UNPOOLED
    const db=postgresAdapter(neon(connection,false))
    cached={db,database:postgres(connection),campus:school(db,{hosted:true})}
  }
  return cached
}
module.exports={services}
