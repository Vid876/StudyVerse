'use strict'
const home='https://stepbystepstudy.vercel.app'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
async function publicPage(db,path,res){
  const list=path==='/blog'||path==='/blog/'
  const xml=path==='/sitemap.xml'
  const slug=path.slice(6)
  res.setHeader('Content-Type',xml?'application/xml; charset=utf-8':'text/html; charset=utf-8')
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
  if(!list&&!xml&&!/^[a-z0-9-]{1,80}$/.test(slug))return res.writeHead(404).end('Article not found.')
  const posts=list||xml?await db('SELECT title,slug,excerpt,updated FROM sv_posts WHERE published=1 ORDER BY updated DESC LIMIT 500'):
    await db('SELECT * FROM sv_posts WHERE published=1 AND slug=?',[slug])
  if(xml){
    const paths=['/','/admin','/careers','/blog',...posts.map(p=>'/blog/'+p.slug)]
    return res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(url=>`<url><loc>${home+url}</loc></url>`).join('')}</urlset>`)
  }
  if(!list&&!posts.length)return res.writeHead(404).end('Article not found.')
  const title=list?'Study blog':escape(posts[0].title)
  const excerpt=list?'Explore study strategies for mathematics, coding and entrance exams.':escape(posts[0].excerpt)
  const body=list?posts.map(p=>`<section class="panel simple"><h2><a href="/blog/${p.slug}">${escape(p.title)}</a></h2><p>${escape(p.excerpt)}</p></section>`).join('')||'<p>New articles will appear here.</p>':
    `<article>${posts[0].body.split(/\n\n+/).map(s=>`<p>${escape(s).replaceAll('\n','<br>')}</p>`).join('')}</article><a href="/blog">All articles</a>`
  const canonical=home+(list?'/blog':path)
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="/campus/StepByStepStudy-transparent.png"><title>${title} | Step By Step Study</title><meta name="description" content="${excerpt}"><link rel="canonical" href="${canonical}">
    <meta property="og:site_name" content="Step By Step Study"><meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${title} | Step By Step Study"><meta property="og:description" content="${excerpt}"><link rel="stylesheet" href="/campus/theme.css">
    <style>main{max-width:790px;margin:auto;padding:5vw 24px;overflow-wrap:anywhere}h1{margin:34px 0 12px}article{font-size:18px;margin:36px 0}article p{margin:0 0 20px;line-height:1.8;color:var(--ink)}</style><link rel="stylesheet" href="/campus/brand.css"></head>
    <body><main><nav class="row"><a class="svWord" style="color:var(--ink)" href="/"><img src="/campus/StepByStepStudy-transparent.png" width="192" height="128" alt="Step By Step Study"></a><a href="/#signup">Join campus</a></nav><h1>${title}</h1><p>${excerpt}</p>${body}</main><footer id="siteFooter"></footer><script src="/campus/brand.js"></script></body></html>`)
}
module.exports={publicPage}
