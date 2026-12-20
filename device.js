'use strict'

// Vercel demo profiles are confined to this origin. Only a nickname and game
// attributes enter a live room. Never send a device password to the room server.
const device = (()=>{
  const prefix='studyverse.profile.'
  const key=name=>prefix+name.toLowerCase()
  const read=name=>JSON.parse(localStorage.getItem(key(name))||'null')
  const save=data=>localStorage.setItem(key(data.name),JSON.stringify(data))
  const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('')
  async function verifier(password,salt){
    const encode=s=>new TextEncoder().encode(s)
    const material=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveBits'])
    return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encode(salt),iterations:600000,hash:'SHA-256'},material,256))
  }
  const profile=()=>sessionStorage.getItem(prefix+'active')
  const stats=({look,coins,earned,owned})=>({look,coins,earned,owned})
  async function enter(data){
    sessionStorage.setItem(prefix+'active',data.name)
    try{return await api('device',{name:data.name,...stats(data)})}
    catch(error){signOut();throw error}
  }
  function signOut(){sessionStorage.removeItem(prefix+'active')}
  async function authenticate(mode,{name,password}){
    if(!/^[a-z0-9_]{3,18}$/i.test(name))throw Error('Use 3–18 letters, numbers or underscores.')
    let data=read(name)
    if(mode==='register'){
      if(data)throw Error('That nickname is already saved in this browser.')
      const salt=hex(crypto.getRandomValues(new Uint8Array(24)))
      data={name,salt,check:await verifier(password,salt),...stats(state.me),builds:(await api('library')).builds}
      save(data)
    }else if(!data||data.check!==await verifier(password,data.salt)){
      throw Error('Check your nickname and password. Profiles are saved in this browser only.')
    }
    return enter(data)
  }
  async function resume(){
    const name=profile()
    if(!name||state.me.registered)return
    const data=read(name)
    if(data)await enter(data)
    else signOut()
  }
  function record(next){
    if(!next.me.registered||profile()!==next.me.name)return
    const data=read(next.me.name)
    if(!data)return
    const run=next.run
    if(run?.step===3&&run.reward&&!data.builds.some(b=>b.run===run.id)){
      data.builds.unshift({run:run.id,game:next.game,colors:run.colors,level:next.level,reward:run.reward,created:Date.now()})
      data.builds.length=Math.min(data.builds.length,50)
    }
    Object.assign(data,stats(next.me))
    save(data)
  }
  function builds(){return profile()&&read(profile())?.builds}
  function leaders(){
    return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>JSON.parse(localStorage.getItem(k)))
      .filter(p=>p?.earned&&/^[a-z0-9_]{3,18}$/i.test(p.name)).map(({name,look,earned})=>({name,look,earned})).sort((a,b)=>b.earned-a.earned).slice(0,10)
  }
  return {authenticate,resume,record,builds,leaders,signOut}
})()
