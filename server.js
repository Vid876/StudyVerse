'use strict'

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {DatabaseSync} = require('node:sqlite')
const {createGame,random,check}=require('./game')
const data = path.join(__dirname,'data')
if(require.main===module)fs.mkdirSync(data,{recursive:true})
const db = new DatabaseSync(require.main===module?path.join(data,'studyverse.db'):':memory:')
db.exec(`PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, salt TEXT, hash BLOB,
    look TEXT, coins INTEGER DEFAULT 0, earned INTEGER DEFAULT 0, owned INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS builds (
    id INTEGER PRIMARY KEY, owner INTEGER, game INTEGER, level INTEGER, colors TEXT, reward INTEGER, created INTEGER
  );
  CREATE INDEX IF NOT EXISTS personal ON builds(owner,id);`)
const sql = s=>db.prepare(s)
const lookup=sql('SELECT * FROM users WHERE name=?')
const query=require('./school-db').sqliteAdapter(db)
const campus=require('./school').school(query,{resetLocal(statement,args,salt,hash){
  db.exec('BEGIN IMMEDIATE')
  try{
    const row=sql(statement).get(...args)
    if(row)sql('UPDATE users SET salt=?,hash=? WHERE lower(name)=?').run(salt,hash,row.actor)
    db.exec('COMMIT')
    return row
  }catch(e){db.exec('ROLLBACK');throw e}
}})
const {sessions,action,throttle,createSession,emit,expire,changeToken}=createGame({
  find:name=>lookup.get(name),
  create(name,salt,hash,enrollment){
    db.exec('BEGIN IMMEDIATE')
    try{
      const uid=sql('INSERT INTO users(name,salt,hash,look) VALUES (?,?,?,?)').run(name,salt,hash,'[0,0,0]').lastInsertRowid
      if(enrollment)sql('INSERT INTO sv_profiles(actor,email,details,joined,mobile_key) VALUES(?,?,?,?,?)').run(name.toLowerCase(),enrollment.email,JSON.stringify(enrollment.details),enrollment.joined,enrollment.mobileKey)
      db.exec('COMMIT')
      return uid
    }catch(e){db.exec('ROLLBACK');throw e}
  },
  save(p){
    sql('UPDATE users SET look=?,coins=?,earned=?,owned=? WHERE id=?')
      .run(JSON.stringify(p.look),p.coins,p.earned,p.owned,p.uid)
  },
  record(uid,v){
    sql('INSERT INTO builds(owner,game,level,colors,reward,created) VALUES (?,?,?,?,?,?)')
      .run(uid,v.game,v.level,JSON.stringify(v.colors),v.reward,v.created)
  },
  library:uid=>sql('SELECT game,level,colors,reward,created FROM builds WHERE owner=? ORDER BY id DESC LIMIT 50')
    .all(uid).map(b=>({...b,colors:JSON.parse(b.colors)})),
  ranks:()=>sql('SELECT name,earned,look FROM users WHERE earned>0 ORDER BY earned DESC,id LIMIT 10')
    .all().map(u=>({...u,look:JSON.parse(u.look)}))
})
const assets=['index.html','careers.html','admin.html','classic.html','privacy.html','robots.txt','style.css','app.js','icons.js','room.js','build.js','materials/catalog.json',
  ...['account.js','brand.js','brand.css','blog.css','curriculum.js','python.js','code-tasks.js','learning.js','learning.css','membership.js','membership.css','upi-qr.js','ui.js','admin.js','office-login.js','office.css','StepByStepStudy-transparent.png','hero.png','rooms.png','courtyard.mjs','theme.css','stage.css','data.js','people.js','studio.js','desk.js','live.js','walk.js','pages.js'].map(file=>'campus/'+file)]
const mime={svg:'image/svg+xml',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',json:'application/json',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',txt:'text/plain; charset=utf-8'}
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
  res.setHeader('Cache-Control','no-store')
  const url=req.url.split('?')[0]
  const token=req.headers.cookie?.match(/(?:^|; )sv=([a-f0-9]+)/)?.[1]
  // The legacy guest endpoint is only used by the isolated in-memory game harness.
  if(require.main===module&&url==='/api'){res.writeHead(404).end();return}
  if(require.main===module&&(url==='/events'||url.startsWith('/materials/'))&&!await campus.identity(token)){
    res.writeHead(403).end();return
  }
  if(url==='/blog'||url.startsWith('/blog/')||url==='/sitemap.xml'){
    try{await require('./publishing').publicPage(query,url,res)}
    catch{res.writeHead(503).end('Study blog unavailable.')}
    return
  }
  if(url!=='/api'&&url!=='/api/session'&&url!=='/api/admin'&&url!=='/events'){
    const file=url==='/'?'index.html':['/admin','/admin/'].includes(url)?'admin.html':['/careers','/careers/'].includes(url)?'careers.html':url.slice(1)
    if(!assets.includes(file)&&!/^scenes\/(game|cafe|bedroom|library|study|lounge)\.jpg$/.test(file)&&!/^materials\/[\w-]+\.(pdf|txt)$/.test(file)&&!/^materials\/pages\/a\d+-\d+\.jpg$/.test(file)){res.writeHead(404).end();return}
    if(file.endsWith('.pdf')){
      res.setHeader('Content-Security-Policy',"frame-ancestors 'self'")
      res.setHeader('Content-Disposition','inline')
    }
    let source=path.join(__dirname,file)
    if(file==='materials/catalog.json'&&!fs.existsSync(source))source=path.join(__dirname,'lessons.json')
    const stream=fs.createReadStream(source)
    stream.on('error',()=>res.writeHead(404).end())
    stream.on('open',()=>{res.setHeader('Content-Type',mime[file.split('.').pop()]);stream.pipe(res)})
    return
  }
  let p=sessions.get(token)
  if(url==='/events'){
    if(!p||p.streams.size>=6){res.writeHead(403).end();return}
    res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
    p.streams.add(res);emit(p)
    res.on('close',()=>{p.streams.delete(res);p.last=Date.now()})
    return
  }
  res.setHeader('Content-Type','application/json')
  try{
    check(req.method==='POST'&&req.headers['content-type']==='application/json','Use JSON.')
    check(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host,'Invalid origin.')
    const ip=req.socket.remoteAddress
    let raw=req.body?(typeof req.body==='string'?req.body:JSON.stringify(req.body)):''
    if(!raw)for await (const chunk of req){raw+=chunk;check(raw.length<=60000,'Request too large.')}
    check(raw.length<=60000,'Request too large.')
    if(url==='/api/admin')return await require('./admin-auth').adminRequest(req,res,raw,campus,false)
    const b=JSON.parse(raw)
    if(url==='/api/session'){
      const run=async(body,key)=>{
        let player=sessions.get(key),cookie
        if(!player){
          check(body.action==='hello','Session ended. Sign in again.')
          throttle(ip+'/hello',100,60000)
          cookie=random()
          player=createSession(cookie)
        }
        throttle(player.id,100,10000)
        player.last=Date.now()
        const result=await action(player,body,ip)
        if(['login','register'].includes(body.action)){
          cookie=random()
          changeToken(player,cookie)
        }
        return {result,cookie}
      }
      const {result,cookie}=await campus.dispatch(b,token,ip,run)
      if(cookie)res.setHeader('Set-Cookie',`sv=${cookie}; HttpOnly; SameSite=Strict; Path=/`)
      res.end(JSON.stringify(result))
      return
    }
    delete b.enrollment
    if(!p){
      check(b.action==='hello','Session ended. Reload this page.')
      throttle(ip+'/hello',100,60000)
      p=createSession(random())
      res.setHeader('Set-Cookie',`sv=${p.token}; HttpOnly; SameSite=Strict; Path=/`)
    }
    throttle(p.id,100,10000)
    p.last=Date.now()
    const result=await action(p,b,ip)
    res.end(JSON.stringify(result.desk?{...result,serverTime:Date.now()}:result))
  }catch(e){
    res.writeHead(400).end(JSON.stringify({error:e.code||e instanceof SyntaxError?'Could not process that request.':e.message}))
  }
})
setInterval(()=>expire(Date.now()),20000).unref()
const port=Number(process.env.PORT||3210)
const host=process.env.HOST||'127.0.0.1'
if(require.main===module){
  const open=process.argv.includes('--open')&&process.platform==='win32'&&host==='127.0.0.1'
  function launch(){
    const url=`http://${host}:${port}`
    console.log('Open '+url+' in your browser. Press Ctrl+C here to stop the server.')
    if(open)require('node:child_process').execFile('explorer.exe',[url],()=>{})
  }
  server.on('error',err=>{
    if(err.code==='EADDRINUSE'&&open){launch();return}
    throw err
  })
  server.listen(port,host,()=>{
    launch()
    // This checkout's owner can opt into private code sync. Clones are offline by default.
    if(fs.existsSync(path.join(__dirname,'.git','studyverse-sync.json'))){
      require('node:child_process').fork(path.join(__dirname,'tools','github-sync.js'),['--watch'],{windowsHide:true})
    }
  })
}else module.exports=server
