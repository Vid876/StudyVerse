'use strict'

// Opt-in for this checkout only. Git and gh use the existing GitHub sign-in.
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const root = path.resolve(__dirname, '..')
const dotGit = path.join(root, '.git')
const config = path.join(dotGit, 'studyverse-sync.json')
const lock = path.join(dotGit, 'studyverse-sync.pid')
const status = path.join(dotGit, 'studyverse-sync.log')
const scene = /^scenes\/(game|library|study|lounge|cafe|bedroom)\.jpg$/
const env = {...process.env, GIT_TERMINAL_PROMPT:'0', GH_PROMPT_DISABLED:'1', STUDYVERSE_SYNC:'1'}
const mode = process.argv[2]

function run(command, ...args) {
  try {
    return execFileSync(command, args, {
      cwd:root, env, encoding:'utf8', windowsHide:true, timeout:60000,
      stdio:['ignore','pipe','pipe'], maxBuffer:12*1024*1024
    })
  } catch {
    throw Error(`${command} ${args.includes('push')?'push':args[0]} failed. Check sign-in, connection and git status.`)
  }
}
const git = (...args) => run('git', ...args)
function log(message) {
  const line = `${new Date().toISOString()} ${message}`
  console.log(line)
  fs.writeFileSync(status, line+'\n')
}
function allowed(file) {
  file = file.replace(/\\/g,'/')
  if (scene.test(file)||file==='vercel.json'||file==='.vercelignore')return true
  if (/^(?:\.gitattributes|\.gitignore|README\.md|Start StudyVerse\.cmd|lessons\.json|package(?:-lock)?\.json|tsconfig\.json)$/.test(file)) return true
  if (/(^|\/)(\.|materials\/|data\/|node_modules\/|dist\/|coverage\/|tmp\/|backups?\/)/i.test(file)) return false
  if (/(^|[./_-])(local|secrets?|credentials?|private|tokens?|keys?|passwords?)([./_-]|$)/i.test(file)) return false
  return /\.(?:[cm]?[jt]sx?|html?|css|scss|less|vue|svelte|py|sql)$/i.test(file)
}
function checkText(text) {
  if (text.includes('\0') || /(?:gh[pousr]_|github_pat_|sk-|AKIA)[a-zA-Z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|client[_-]?secret|access[_-]?token)\s*[:=]\s*["'][^"']{8,}["']/i.test(text)) {
    throw Error('Possible credential or binary content. Inspect your changes before syncing.')
  }
}
function verify(target) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(target.repo) ||
      git('remote','get-url','--push','--all','origin').trim()!==`https://github.com/${target.repo}.git`) {
    throw Error('The origin URL changed.')
  }
  const repo=JSON.parse(run('gh','api','--hostname','github.com','repos/'+target.repo))
  if (repo.id!==target.id || repo.full_name!==target.repo || !repo.private || repo.visibility!=='private') {
    throw Error('GitHub did not confirm the original private repository.')
  }
}
function push(target) {
  const sha=git('rev-parse','HEAD').trim()
  const range='refs/remotes/origin/main..'+sha
  if (!git('rev-list','-1',range).trim()) return
  git('merge-base','--is-ancestor','refs/remotes/origin/main',sha)
  // Include intermediate commits, even when a later commit removed a file.
  const names=git('log','--format=','--name-only','--no-renames','-m','-z',range).split('\0').filter(Boolean)
  if (!names.every(allowed)) throw Error('Pending commits contain files outside the code allowlist.')
  checkText(git('log','--format=','--no-renames','-m','-p',range))
  verify(target)
  if (!fs.existsSync(config) || git('branch','--show-current').trim()!=='main') return
  git('-c','credential.helper=','-c','credential.helper=!gh auth git-credential',
      '-c','http.followRedirects=false','push','origin',sha+':refs/heads/main')
  log(`Synced ${sha.slice(0,10)} to ${target.repo} on main.`)
}
function sync() {
  if (!fs.existsSync(config)) return
  const target=JSON.parse(fs.readFileSync(config,'utf8'))
  if (git('branch','--show-current').trim()!=='main') return
  if (['MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply','index.lock'].some(f=>fs.existsSync(path.join(dotGit,f)))) return
  if (mode!=='--push') {
    const changes=git('status','--porcelain=v1','--no-renames','-z','-uall').split('\0').filter(Boolean)
    if (changes.some(row=>row[0]!==' ' && row[0]!=='?')) throw Error('Staged work detected. Waiting for the index to be clear.')
    const files=changes.map(row=>row.slice(3)).filter(allowed)
    if (files.length) {
      for (const file of files) {
        const full=path.join(root,file)
        const stat=fs.lstatSync(full,{throwIfNoEntry:false})
        if (!stat) continue
        if (!stat.isFile()||stat.size>2*1024*1024) throw Error('Unexpected file type or size. Review the working tree.')
        if(scene.test(file)){
          const image=fs.readFileSync(full)
          if(image.readUInt16BE(0)!==0xffd8||image.readUInt16BE(image.length-2)!==0xffd9)throw Error('Expected a JPEG room scene.')
        }else checkText(fs.readFileSync(full,'utf8'))
      }
      const newFiles=changes.filter(row=>row[0]==='?').map(row=>row.slice(3)).filter(allowed)
      if (newFiles.length) git('--literal-pathspecs','add','--intent-to-add','--',...newFiles)
      const label=files.length>3?`${files.length} project files`:files.join(', ')
      git('--literal-pathspecs','commit','--only','-m','Update '+label,'--',...files)
    }
  }
  push(target)
}
function attempt(){
  try {sync()} catch (e) {
    log('Paused. '+e.message)
    if (mode!=='--watch') process.exitCode=1
  }
}
function watch() {
  if (!fs.existsSync(config)) return
  if (fs.existsSync(lock)) {
    const pid=Number(fs.readFileSync(lock,'utf8'))
    try { process.kill(pid,0); return } catch (err) {
      if(err.code!=='ESRCH') throw err
      fs.unlinkSync(lock)
    }
  }
  fs.writeFileSync(lock,String(process.pid),{flag:'wx'})
  process.on('exit',()=>{if(fs.existsSync(lock)&&fs.readFileSync(lock,'utf8')===String(process.pid))fs.unlinkSync(lock)})
  for (const signal of ['SIGINT','SIGTERM','disconnect']) process.on(signal,()=>process.exit())
  let timer
  function schedule(){
    clearTimeout(timer)
    timer=setTimeout(()=>{timer=null;attempt()},15000)
  }
  fs.watch(root,{recursive:true},(event,name)=>{
    const file=String(name||'').replace(/\\/g,'/')
    if (!fs.existsSync(config))process.exit()
    if (!file||allowed(file)||file==='.git/refs/heads/main') schedule()
  })
  // Catch up after a restart or a temporary network failure.
  setInterval(()=>{
    if(!fs.existsSync(config))process.exit()
    if(!timer)attempt()
  },60000)
  log('Watching source files on main. Sync starts 15 seconds after the last edit.')
  schedule()
}
if (require.main===module) {
  if (mode==='--watch') watch()
  else if (mode==='--once'||mode==='--push') attempt()
  else console.log('Use --watch, --once or --push in an enabled checkout.')
}
module.exports={allowed,checkText}
