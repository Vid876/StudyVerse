'use strict'
const lessons=require('./study-posts')
const home='https://stepbystepstudy.vercel.app'
const brand='StepByStepStudy'
const publisher={'@type':'Organization','@id':home+'/#organization',name:brand,url:home+'/',logo:home+'/campus/StepByStepStudy-transparent.png'}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c')
const guide=new Map(lessons.map((p,i)=>[p.slug,{...p,position:i}]))
const icons={room:'4×',fractions:'½',percent:'%',equation:'x',triangle:'△',speed:'v',cell:'◎',series:'…',python:'[ ]',java:'{ }',english:'Aa',clock:'◷'}
const dateISO=ms=>ms?new Date(+ms).toISOString():undefined
const seedKey='blog_lessons_v1'
const englishKey='blog_english_v2'
const redirects=new Map([
  ['class-6-fractions-addition-hindi','class-6-adding-fractions-unlike-denominators'],
  ['class-7-percentage-questions-hindi','class-7-percentage-word-problems'],
  ['neet-biology-revision-plan-hindi','neet-biology-cell-revision-plan'],
  ['padhai-ka-time-table-kaise-banaye','after-school-study-timetable']
])
const ready=new WeakMap()

// A single, parameterised batch for both SQLite and Postgres. An admin's original
// article, edits and drafts always win, even on a cold start or a new deployment.
async function importPosts(db){
  const [stamp]=await db('SELECT value FROM sv_control WHERE setting=?',[englishKey])
  if(stamp?.value)return +stamp.value
  const [original]=await db('SELECT value FROM sv_control WHERE setting=?',[seedKey])
  const now=Date.now()
  if(original?.value){
    // Only translate untouched first-edition rows. A retry leaves completed
    // moves alone, and a pre-existing destination is never overwritten.
    for(const [before,after] of redirects){
      const p=guide.get(after)
      await db(`UPDATE sv_posts SET slug=?,title=?,excerpt=?,body=?,updated=?
        WHERE slug=? AND updated=? AND published=1 AND NOT EXISTS (SELECT 1 FROM sv_posts WHERE slug=?)`,
        [after,p.title,p.excerpt,p.body,now,before,+original.value,after])
    }
  }else{
    const placeholders=lessons.map(()=>'(?,?,?,?,1,?)').join(',')
    await db('INSERT INTO sv_posts(slug,title,excerpt,body,published,updated) VALUES '+placeholders+
      ' ON CONFLICT(slug) DO NOTHING',lessons.flatMap(p=>[p.slug,p.title,p.excerpt,p.body,now]))
  }
  const first=Number(original?.value||now)
  await db('INSERT INTO sv_control(setting,value) VALUES(?,?) ON CONFLICT(setting) DO NOTHING',[englishKey,String(first)])
  return first
}
function ensurePosts(db){
  if(!ready.has(db))ready.set(db,importPosts(db).catch(e=>{ready.delete(db);throw e}))
  return ready.get(db)
}
async function adminPosts(db){
  await ensurePosts(db)
  return db('SELECT slug,title,excerpt,published,updated FROM sv_posts ORDER BY updated DESC,slug LIMIT 100')
}
const details=p=>guide.get(p.slug)||{category:'Study skills',action:'rooms',link:'Explore study rooms',position:-1}
const postUrl=p=>'/blog/'+p.slug
function siteMap(posts){
  const paths=['/','/admin','/careers','/privacy.html','/blog'].map(url=>({url}))
  for(const post of posts)paths.push({url:postUrl(post),updated:post.updated})
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    paths.map(({url,updated})=>`  <url><loc>${home+escape(url)}</loc>${updated?'<lastmod>'+dateISO(updated)+'</lastmod>':''}</url>`).join('\n')+'\n</urlset>'
}

// All text, including admin input and example code, is escaped before markup.
function format(body){
  const headings=[]
  const html=body.replaceAll('\r\n','\n').split(/\n[ \t]*\n+/).map(block=>{
    if(block.startsWith('## ')){
      const label=escape(block.slice(3)),id='part-'+(headings.length+1)
      headings.push(`<a href="#${id}">${label}</a>`)
      return `<h2 id="${id}">${label}</h2>`
    }
    const lines=block.split('\n')
    if(block.startsWith('? ')&&lines.length>1){
      return `<details class="solution"><summary>${escape(lines.shift().slice(2))}<span aria-hidden="true">+</span></summary>
      <p><strong>Answer</strong> ${escape(lines.join('\n')).replaceAll('\n','<br>')}</p></details>`
    }
    if(lines.every(l=>l.startsWith('- ')))return '<ul>'+lines.map(l=>'<li>'+escape(l.slice(2))+'</li>').join('')+'</ul>'
    if(block.startsWith('    '))return '<pre><code>'+escape(block.replace(/^    /gm,''))+'</code></pre>'
    return '<p>'+escape(block).replaceAll('\n','<br>')+'</p>'
  }).join('\n')
  return {html,headings}
}
function card(p){
  const meta=details(p)
  return `<a class="lesson" href="${postUrl(p)}">
    <div class="lessonLabel" lang="en"><span class="symbolMark ${meta.mark||''}" aria-hidden="true">${icons[meta.mark]||'✎'}</span>${meta.category}
      <small>English</small></div>
    <h3>${escape(p.title)}</h3><p>${escape(p.excerpt)}</p>
    <span class="lessonOpen">Read guide <span aria-hidden="true">↗</span></span>
  </a>`
}
const sections=['Study skills','Maths','Coding','Exam prep','English']
function directory(posts){
  const groups=sections.map((label,i)=>({label,id:'topic-'+i,items:posts.filter(p=>details(p).category===label)})).filter(g=>g.items.length)
  return `<header class="journalIntro">
    <div><div class="journalLabel">${brand} / Study blog</div>
      <h1>Study guides &amp;<br><em>solved questions</em></h1>
      <p>Pick a topic, try a question and open the answer to see each step. All guides are free to read without signing in.</p>
    </div>
    <div class="bookArt" aria-hidden="true"><span>π</span><div>∑</div><b>√x</b><i></i></div>
  </header>
  <nav class="journalNav" aria-label="Browse by subject">${groups.map(g=>`<a href="#${g.id}">${g.label}</a>`).join('')}</nav>
  ${groups.map(g=>`<section class="journalGroup" id="${g.id}"><h2>${g.label}</h2><div class="lessonGrid">${g.items.map(card).join('')}</div></section>`).join('')}
  ${!posts.length?'<p>New articles will appear here.</p>':''}`
}
function article(p,posts){
  const meta=details(p)
  const {html,headings}=format(p.body)
  const updated=dateISO(p.updated)
  const related=posts.filter(other=>other.slug!==p.slug).sort((a,b)=>{
    const rank=x=>Number(details(x).category===meta.category)
    return rank(b)-rank(a)
  }).slice(0,3)
  return `<nav class="crumbs" aria-label="Breadcrumb" lang="en"><a href="/">Home</a> / <a href="/blog">Study blog</a> / ${meta.category}</nav>
    <article class="reading">
      <header><h1>${escape(p.title)}</h1><p class="standfirst">${escape(p.excerpt)}</p>
        <p class="byline"><a href="/" rel="author">${brand}</a>${updated?` · <time datetime="${updated}">${new Date(updated).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})}</time>`:''}</p>
      </header>
      <div class="prose">${html}</div>
      <aside class="readingSide">
        ${headings.length?`<nav aria-label="On this page"><b>On this page</b>${headings.join('')}</nav>`:''}
        <div class="studyNext"><b>Try it on campus</b>
          <p>Sign in to play. New accounts get 10 free game or room entries.</p>
          <a href="/#${meta.action}">${meta.link} →</a></div>
      </aside>
    </article>
    ${related.length?`<section class="journalGroup"><h2>Keep reading</h2><div class="lessonGrid">${related.map(card).join('')}</div></section>`:''}
    <a class="backBlog" href="/blog">← All study guides</a>`
}
function markup(p,posts,title,description,url,firstEdition){
  const common={name:title,url,description,publisher,inLanguage:'en-IN',isPartOf:{'@id':home+'/#website'}}
  if(!p)return {'@context':'https://schema.org','@type':'Blog',...common,
    blogPost:posts.map(item=>({'@type':'BlogPosting',headline:item.title,url:home+postUrl(item)}))}
  const article={'@type':'BlogPosting',...common,headline:title,articleSection:details(p).category,
    mainEntityOfPage:url,author:publisher,dateModified:dateISO(p.updated)}
  if(guide.has(p.slug)&&p.updated>=firstEdition)article.datePublished=dateISO(firstEdition)
  const crumbs={'@type':'BreadcrumbList',itemListElement:[['Home','/'],['Study blog','/blog'],[title,postUrl(p)]].map(([name,path],i)=>
    ({'@type':'ListItem',position:i+1,name,item:home+path}))}
  return {'@context':'https://schema.org','@graph':[article,crumbs]}
}
async function publicPage(db,path,res){
  const list=path==='/blog'||path==='/blog/',xml=path==='/sitemap.xml',slug=path.slice(6)
  res.setHeader('Content-Type',xml?'application/xml; charset=utf-8':'text/html; charset=utf-8')
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
  const missing=()=>res.writeHead(404).end('Article not found. <a href="/blog">All study guides</a>')
  if(!list&&!xml&&(slug.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)))return missing()
  const firstEdition=await ensurePosts(db)
  const [posts,[p]]=await Promise.all([
    db('SELECT title,slug,excerpt,updated FROM sv_posts WHERE published=1 ORDER BY updated DESC,slug LIMIT 500'),
    list||xml?[]:db('SELECT * FROM sv_posts WHERE published=1 AND slug=?',[slug])
  ])
  posts.sort((a,b)=>b.updated-a.updated||details(a).position-details(b).position)
  if(xml)return res.end(siteMap(posts))
  if(!list&&!p&&redirects.has(slug)&&posts.some(item=>item.slug===redirects.get(slug))){
    return res.writeHead(301,{Location:'/blog/'+redirects.get(slug)}).end()
  }
  if(!list&&!p)return missing()
  const title=p?p.title:'Study Blog | Maths, Exam Prep and Coding'
  const description=p?p.excerpt:'Free study guides in English with worked maths questions, JEE physics, NEET revision, SSC reasoning, Java and Python practice on StepByStepStudy.'
  const url=home+(list?'/blog':path)
  const pageTitle=title.includes(brand)?title:title+' | '+brand
  res.end(`<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(pageTitle)}</title><meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}"><link rel="icon" href="/campus/StepByStepStudy-transparent.png">
  <meta property="og:type" content="${p?'article':'website'}">
  <meta property="og:site_name" content="${brand}"><meta property="og:url" content="${url}">
  <meta property="og:title" content="${escape(pageTitle)}"><meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${home}/campus/hero.png"><meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${json(markup(p,posts,title,description,url,firstEdition))}</script>
  <link rel="stylesheet" href="/campus/theme.css"><link rel="stylesheet" href="/campus/brand.css"><link rel="stylesheet" href="/campus/blog.css">
</head><body>
<a class="skip" href="#content" lang="en">Skip to content</a>
<header class="journalBar" lang="en"><nav aria-label="Campus">
  <a class="brand" href="/"><span class="diceMark"><img src="/campus/StepByStepStudy-transparent.png" alt="" width="1536" height="1024"></span><span class="brandName">StepByStep<span>Study</span></span></a>
  <a class="primary" href="/">Open campus <span aria-hidden="true">↗</span></a>
</nav></header>
<main class="journal" id="content">${p?article(p,posts):directory(posts)}</main>
<footer id="siteFooter"><a href="/">StepByStepStudy</a> · <a href="/blog">Study blog</a></footer>
<script src="/campus/brand.js"></script></body></html>`)
}
module.exports={publicPage,adminPosts}
