'use strict'
const fs=require('node:fs')
const path=require('node:path')

// Publish only web assets. The local database and reading collection never enter the build.
const root=path.join(__dirname,'..')
function publish(file,name=file){
  const dest=path.join(root,'dist',name)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.copyFileSync(path.join(root,file),dest)
}
// The campus is the landing page. Classic keeps its existing API and cloud saves.
for(const name of ['index.html','careers.html','admin.html','classic.html','privacy.html','robots.txt','style.css','app.js','room.js','build.js','icons.js'])publish(name)
for(const file of ['account.js','brand.js','brand.css','blog.css','curriculum.js','python.js','code-tasks.js','learning.js','learning.css','membership.js','membership.css','upi-qr.js','ui.js','admin.js','office-login.js','office.css','StepByStepStudy-transparent.png','hero.png','rooms.png','courtyard.mjs','theme.css','stage.css','data.js','people.js','studio.js','desk.js','live.js','walk.js','pages.js']){
  publish('campus/'+file)
}
for(const room of ['game','library','study','lounge','cafe','bedroom'])publish('scenes/'+room+'.jpg')
publish('lessons.json','materials/catalog.json')
