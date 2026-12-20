'use strict'
const tones=['#ffcc99','#e8a065','#ad6745','#794535','#ffe0cb']
const shirts=['#ffb629','#7b64ff','#21c8b0','#ef6676','#668be8','#ef81d1','#41c2f9','#8952ce']
const outfits=['Sunshine','Violet','Mint','Coral','Denim','Blossom','Orbit','Starlight']
const hairs=['#49273a','#26233c','#743c32','#f0983e','#694098']
function avatar([tone,hair,shirt]=[0,0,0],pose='sit'){
  const skin=tones[tone],top=shirts[shirt],h=hairs[hair]
  const reading=pose==='read'
  const bangs=[
    'M-45-107Q-56-139-35-148Q-39-159-22-160Q-8-178 15-166Q35-170 41-151Q59-141 43-106L34-102Q31-130 13-134Q1-119-19-123L-11-132Q-31-130-34-104Z',
    'M-42-100Q-61-155-9-162Q49-170 46-110L39-84Q37-120 6-141L-4-120L-10-132L-30-121L-34-99Z',
    'M-38-101Q-61-116-48-133Q-54-150-28-155Q-20-176-3-163Q16-178 28-157Q53-155 46-135Q62-116 36-100L30-125Q23-118 15-128Q1-117-10-127Q-29-116-31-125Z',
    'M-42-100Q-57-141-26-156L-33-171L-6-162Q0-169 26-168L19-158Q51-153 41-103L33-102L24-129L-8-119L-2-131L-30-125L-32-103Z',
    'M-43-93Q-60-164-2-161Q54-163 44-94L35-102L27-126L24-117H3L-1-128L-5-117H-27L-31-101Z'
  ][hair]
  return `<g stroke-linejoin="round">
    ${hair===1||hair===4?`<rect x="-46" y="-151" width="92" height="102" rx="37" fill="${h}"/>`:''}
    ${hair===4?`<circle cx="-29" cy="-151" r="20" fill="${h}"/><circle cx="29" cy="-151" r="20" fill="${h}"/>`:''}
    <rect x="-29" y="-39" width="58" height="34" rx="12" fill="#354068"/>
    <path d="M-30-9h25M5-9h25" stroke-width="15" stroke-linecap="round" stroke="#ebe9ff"/>
    <path fill="${top}" stroke="#42244a" stroke-width="2.5" d="M-34-41Q-38-79 0-83Q38-79 34-41L28-21Q0-15-28-21Z"/>
    <path fill="#4e2253" opacity=".23" d="M-32-50Q-13-23 30-35L28-21Q0-15-28-21Z"/>
    <path d="M-20-68Q0-47 20-68M-7-60v13M7-60v13" stroke="#ffffffab" stroke-width="3" fill="none"/>
    ${shirt>=4?`<path fill="#fff" d="m0-50 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z"/>`:''}
    <path stroke="${top}" stroke-width="19" stroke-linecap="round" fill="none" d="M-26-59Q-47-32-22-34M26-59Q47-32 22-34"/>
    <g fill="${skin}"><circle cx="-23" cy="-35" r="10"/><circle cx="23" cy="-35" r="10"/></g>
    <g class="head">
    <g fill="${skin}" stroke="#6f354f" stroke-width="2"><circle cx="-39" cy="-96" r="10"/><circle cx="39" cy="-96" r="10"/><rect x="-41" y="-145" width="82" height="81" rx="34"/></g>
    <path d="M-40-103Q-33-64 9-68Q34-69 40-99Q43-62 2-63Q-41-62-40-103" fill="#a34443" opacity=".26"/>
    <path fill="${h}" stroke="#321f3a" stroke-width="2" d="${bangs}"/>
    <path d="M-31-141Q-20-155-5-151" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/>
    <g fill="#321f32" class="eyes">${reading?'<path d="M-23-97q6 7 12 0m22 0q6 7 12 0" fill="none" stroke="#321f32" stroke-width="4"/>':
      '<ellipse cx="-17" cy="-100" rx="5.5" ry="7.5"/><ellipse cx="17" cy="-100" rx="5.5" ry="7.5"/><g fill="#fff"><circle cx="-18" cy="-103" r="2"/><circle cx="16" cy="-103" r="2"/></g>'}</g>
    <g fill="#f35f65" opacity=".52"><ellipse cx="-27" cy="-88" rx="8" ry="4"/><ellipse cx="27" cy="-88" rx="8" ry="4"/></g>
    <path d="M-6-87Q0-80 6-87" fill="none" stroke="#623039" stroke-linecap="round" stroke-width="3"/></g>
    ${reading?'<path d="M-32-58 0-51 32-58 29-24 0-16-29-24Z" fill="#4f67d9" stroke="#eeeaff" stroke-width="4"/><path stroke="#292e87" stroke-width="3" d="M0-51v35"/>':''}
  </g>`
}
function portrait(look,sz=44,full=false){
  return `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="${full?'-95 -186 190 190':'-62 -175 124 124'}">${avatar(look)}</svg>`
}
function roomArt(kind,people){
  const game=kind==='game', library=kind==='library',study=kind==='study',cafe=kind==='cafe',bed=kind==='bedroom',lounge=kind==='lounge'
  const rnd=n=>Math.round(n*10)/10
  const pos=(x,y,z=0)=>[rnd(x-y),rnd(.48*(x+y)-z)]
  const group=(u,v,s,k=1)=>`<g transform="translate(${u} ${v}) scale(${k})">${s}</g>`
  const at=(x,y,z,s,k=1)=>group(...pos(x,y,z),s,k)
  const wall=(x,y,z,s,left=false)=>`<g transform="matrix(1 ${left?-.48:.48} 0 1 ${pos(x,y,z).join(' ')})">${s}</g>`
  const rec=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
  const path=(d,c,st='none',sw=1)=>`<path d="${d}" fill="${c}" stroke="${st}" stroke-width="${sw}"/>`
  const line=(d,c,w=1)=>path(d,'none',c,w)
  const txt=(x,y,t,size,c='#fff')=>`<text x="${x}" y="${y}" fill="${c}" font-family="Trebuchet MS, sans-serif" font-weight="bold" font-size="${size}">${t}</text>`
  const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const quad=(x,y,z,w,d,fill,st='none',sw=1)=>path(`M${pos(x,y,z)}l${w} ${w*.48} ${-d} ${d*.48} ${-w} ${-w*.48}Z`,fill,st,sw)
  const wood=['#ffc071','#bd643f','#88404a'],dark=['#a96855','#7c4249','#59304a'],trim=['#b78add','#724cae','#523d86'],pine=['#fee1a1','#e08a4e','#a8543d']
  function box(x,y,z,w,d,h,p=wood){
    return group(...pos(x,y,z+h),
      path(`M0 0l${w} ${w*.48} ${-d} ${d*.48} ${-w} ${-w*.48}Z`,p[0])+
      path(`M${w} ${w*.48}l${-d} ${d*.48}v${h}l${d} ${-d*.48}Z`,p[2])+
      path(`M${-d} ${d*.48}l${w} ${w*.48}v${h}l${-w} ${-w*.48}Z`,p[1])+
      line(`M${-d} ${d*.48}l${w} ${w*.48} ${d} ${-d*.48}`,'#ffefdb65',1.7))
  }
  const sh=(x,y,w,d)=>at(x,y,0,oval(0,2,w,d,'#4620404d'))
  const bookColors=['#685acd','#ef7e58','#e8ae41','#42b7b5','#b973b1','#ed537b','#4e8fda','#7bbc72']
  function bookStack(x,y,z,n=3){
    return rep(n,i=>box(x+i%2*4,y-i%2*3,z+i*7,35,24,7,[bookColors[(i+3)%8],'#fff0cf',bookColors[i+1]]))
  }
  function shelf(a,len,h,left=true,rows=4){
    let s=rec(-9,-3,len+21,h+6,'#46274765',3)+rec(0,0,len+12,h,'#874543')+rec(6,3,len,h-8,'#5f3340')
    const rh=h/rows
    for(let j=0;j<rows;j++){
      const count=Math.floor((len-10)/12)
      for(let i=0;i<count;i++){
        const off=12*i+10,bh=rh-15-(i*17+j*41)%12
        const b=rec(0,-bh,11,bh,bookColors[(3*i+j*5)%8],1.6)+rec(1,5-bh,9,2,'#ffebbdba')+rec(1,-6,9,2,'#f9ddc58c')+rec(1,2-bh,2,bh-5,'#ffffff30')
        s+=group(off,rh*(j+1)-7,b)
      }
      s+=rec(-1,rh*(j+1)-8,len+13,9,'#c97a4b')+rec(0,rh*(j+1)-8,len+12,2,'#ffc879')
    }
    s+=rec(-1,0,8,h,'#de8850')+rec(len+5,0,8,h,'#d68251')+rec(-3,-2,len+17,9,'#f5ae62')
    return (left?box(4,a,0,36,len+12,h,dark):box(a,4,0,len+12,36,h,dark))+
      (left?wall(40,a+len+12,h,s,true):wall(a,40,h,s))
  }
  function plant(x,y,z=0,k=1,flower=false){
    let leaves=''
    for(let i=0;i<11;i++){
      const r=(i*71)%146-73,dy=42+i*17%46
      leaves+=`<g transform="translate(0 -38) rotate(${r})">`+path(`M0 0Q-30 -${dy*.6} 0 -${dy}Q30 -${dy*.6} 0 0`,['#28846e','#50a95e','#97cc5f','#62bb61','#389651'][i%5])+line(`M0 0V-${dy*.84}`,'#a4f58b8c',2)+(flower&&i%3===0?oval(0,-dy,9,8,'#ffad50'):'')+'</g>'
    }
    return at(x,y,z,oval(0,0,37,13,'#51254440')+path('M-26-37L-21-5Q0 8 21-5L26-37Z','url(#pot)')+oval(0,-35,26,9,'#713850')+leaves+path('M-28-38Q0-26 28-38V-29Q0-16-28-29Z','#ffbc80'),k)
  }
  const mug=(x,y,z,c='#f56845')=>at(x,y,z,oval(4,2,20,6,'#55214145')+line('M10-17Q33-20 13-5',c,5)+rec(-12,-23,25,25,c,6)+oval(0,-21,12.5,5,'#ffe3bb')+oval(0,-20,10,4,'#854335')+rec(-8,-15,4,10,'#ffffff4d',3))
  function lamp(x,y,z,k=1){
    return at(x,y,z,oval(0,1,35,14,'#41274565')+oval(0,-4,27,10,'#95514d')+oval(0,-8,27,9,'#fec673')+rec(-4,-140,8,135,'#995553')+rec(-3,-140,4,135,'#ffca7d')+oval(0,-142,98,105,'url(#glow)')+path('M-26-174Q0-187 26-174L42-121Q0-99-42-121Z','url(#lamp)')+oval(0,-121,42,10,'#ffed9a')+oval(0,-119,18,9,'#fff8d0')+line('M26-117v19','#643953',2)+oval(26,-95,3,4,'#ffdf7c'),k)
  }
  function desk(x,y,w,d,h){
    let s=quad(x+4,y+6,1,w,d,'#64244440')
    for(const i of [8,w-16])for(const j of [8,d-16])s+=box(x+i,y+j,0,9,9,h-7,dark)
    return s+box(x,y,h-11,w,d,11,pine)
  }
  function monitor(x,y,z,k=1){
    const screen=rec(-5,-5,98,68,'#47345e',4)+rec(-2,-2,96,66,'#332b4c',4)+rec(2,2,88,53,'url(#screen)',3)+rec(7,8,22,42,'#373384',1)+rep(5,i=>rec(34+i%2*7,10+8*i,20+19*(i%2),3,['#78eff9','#ffce80','#b397ff'][i%3],1))+oval(45,59,2,2,'#70fbc8')
    return box(x+27*k,y-2,z,38*k,18*k,4,['#b5acd5','#69588e','#534579'])+box(x+41*k,y+2,z+4,10*k,8*k,18*k,dark)+
      wall(x,y+5,z+77*k,group(0,0,screen,k))+box(x+16*k,y+26*k,z,60*k,20*k,4,['#f2e1f7','#927fa5','#816e95'])+rep(3,i=>quad(x+20*k,y+(29+i*5)*k,z+4,52*k,2*k,'#a695be'))
  }
  const grad=(id,a,b,vert=false)=>`<linearGradient id="${id}" x2="${vert?0:1}" y2="${vert?1:0}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
  const sky=bed?['#423787','#e083aa']:['#4598ed','#b4f0ff']
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-563 -327 1126 901" preserveAspectRatio="xMidYMid meet" class="scene" role="img" aria-label="Furnished isometric room with your avatar"><defs>
    ${grad('wallL',library?'#c37c66':cafe?'#e7a065':'#a291db','#7963b6',true)}
    ${grad('wallR',cafe?'#8ec8b0':library?'#ae7260':'#8374c6','#baa0e0',true)}
    ${grad('sky',...sky,true)}${grad('lamp','#fff49d','#ff9c42')}${grad('pot','#ffecbe','#cd775e')}
    ${grad('screen','#413999','#568cf9',true)}${grad('seat','#908aff','#5d4fc4',true)}
    ${grad('table','#ffe3a4','#f4a352',true)}${grad('rug',cafe?'#fdb162':'#977bed',cafe?'#d45b45':'#624db3',true)}
    ${grad('light','#fff7baba','#ffe79700',true)}
    <radialGradient id="glow"><stop stop-color="#fff282" stop-opacity=".83"/><stop offset="1" stop-color="#ffba45" stop-opacity="0"/></radialGradient>
    </defs>`
  // A cutaway shell with a shallow viewing angle keeps the tabletop and the walls visible.
  s+=box(-14,-14,-42,558,558,38,['#8971bc','#493470','#36275e'])+box(-14,-14,-17,558,558,15,['#d59982','#976495','#73529a'])
  s+=box(-12,0,0,12,541,280,['#ded0ff','#655192','#8364ac'])+box(0,-12,0,540,12,280,trim)
  s+=wall(0,530,275,rec(0,0,531,276,'url(#wallL)'),true)+wall(0,0,275,rec(0,0,531,276,'url(#wallR)'))
  s+=box(-15,-14,275,17,557,9,['#d3bafa','#8261b2','#af8ac7'])+box(0,-14,275,543,17,9,['#dfc5ff','#b28cca','#9176ba'])
  for(let i=0;i<20;i++){
    let a=0
    while(a<530){
      const w=Math.min(530-a,a?155:55+(i*79)%120)
      s+=quad(a,i*26.5,0,w,26.5,['#e59966','#efa66a','#f3b272','#efa871','#eda46f'][(a+i*13)%5],'#ce7f53',1.3)+quad(a+2,i*26.5+1,0,w-3,2,'#ffdb9470')
      if(w>75)s+=quad(a+18,i*26.5+14,0,w*.42,1.8,'#bd72502f')
      a+=w
    }
  }
  s+=box(0,0,0,7,530,16,pine)+box(0,0,0,531,7,16,pine)
  // Window, sky and sunlight
  let window=rec(-13,-12,218,169,'#75518f',6)+rec(-8,-10,209,162,'#ffdc99',5)+rec(0,0,194,144,'url(#sky)')
  window+=oval(138,33,17,17,bed?'#ffefcb':'#fff3ac')+path('M0 91Q32 63 72 105Q125 76 194 84V144H0Z','#7c94d0')
  window+=rep(8,i=>rec(i*24,112-(i*17)%27,26,32+(i*17)%27,bed?'#493d8f':'#628ac6')+rec(i*24+8,120-(i*17)%27,7,12,'#ffd581'))
  if(!bed)window+=path('M8 52Q11 41 21 41Q34 11 55 40Q70 38 75 52M115 70Q126 55 137 60Q150 43 167 70','#ffffffdb')
  window+=rec(93,-3,8,151,'#ffedc4')+rec(0,71,194,7,'#ffeecc')+rec(-14,144,224,11,'#ffe4aa',3)
  const curtain=cafe?'#5abab0':bed?'#7353b8':'#f68954'
  window+=path('M-12-14H37Q35 54 6 80L21 153H-13ZM159-14H205V153H173L187 80Q161 53 159-14',curtain)+line('M-20-15H215','#7a4457',7)+line('M-12 81h22m173 0h22','#ffdd7b',7)
  s+=wall(1,473,233,window,true)+box(0,254,66,24,238,8,pine)
  if(!bed)s+=quad(5,282,1,275,174,'#fff69c2b')+path('M-435 131L-279 57 107 284-82 383Z','url(#light)')
  s+=shelf(22,188,library?228:157,true,library?5:3)
  if(!library)s+=plant(21,70,157,.56)+bookStack(5,136,157,3)
  if(library){
    s+=shelf(20,205,234,false,5)+shelf(243,251,234,false,5)
  }else{
    const board=rec(-7,-7,259,152,'#634368',6)+rec(-8,-12,258,152,'#ec9c5a',4)+rec(-2,-6,245,139,'#ffce81',2)+rec(3,-1,235,130,bed?'#55478e':cafe?'#34586a':'#295762',2)
    let chalk=txt(24,38,'a² + b² = c²',22,'#ecf8e6')+line('M156 22v62h61ZM156 74h10v10M26 51h81','#e5f9ef',3)+txt(25,86,'π ≈ 3.14',18,'#a4fbe1')+txt(136,67,'a',15)+txt(181,102,'b',15)+txt(193,48,'c',15)+line('M30 106h26m7 0h41','#ffde97',3)
    if(cafe)chalk=txt(25,36,'Café Menu',24)+txt(27,69,'Tea    •    Cocoa',16,'#ffe8ad')+txt(27,101,'Mango juice',16,'#a3edc0')
    if(lounge)chalk=rec(6,2,228,123,'url(#sky)')+oval(162,45,22,22,'#fdec9b')+path('M6 99 91 31 175 109 234 52V125H6Z','#786ece')
    if(bed)chalk=oval(120,65,44,44,'#ffd29a')+oval(137,51,40,40,'#55478e')+txt(26,49,'✧',32)+txt(173,103,'✦',25)
    s+=wall(66,3,207,board+chalk+rec(147,115,28,6,'#fffcdd',2)+rec(45,116,46,9,'#b17d5c',2))
    s+=wall(408,2,171,oval(0,0,38,38,'#66395b')+oval(-2,-4,37,37,'#f7a55a')+oval(-2,-4,30,30,'#fff2ca')+line('M-2-25v22l16 7','#553459',5)+oval(-2,-3,4,4,'#5a3963'))
    s+=wall(346,3,98,rec(0,0,34,36,'#fbdb7f')+rec(44,7,32,33,'#f49599')+line('M12 0h9M55 7h9','#ffcda3',6))
  }
  // Warm garlands
  for(const side of [true,false]){
    let wire=''
    for(let i=0;i<16;i++){
      const x=8+i*34,y=Math.sin(i/15*Math.PI)*29+6
      wire+=(i===0?'M':'L')+`${x} ${y}`
    }
    let garland=line(wire,'#614564',3)+rep(15,i=>{
      const x=8+i*34,y=Math.sin(i/15*Math.PI)*29+6
      return line(`M${x} ${y}v8`,'#634260',2)+oval(x,y+12,26,26,'url(#glow)')+oval(x,y+12,5.5,7,'#fffeb1')
    })
    s+=wall(side?3:0,side?530:3,276,garland,side)
  }
  s+=at(265,265,1,oval(0,8,302,146,'#974e5155')+oval(0,2,301,146,'#52387d')+oval(0,-3,301,146,'url(#rug)')+oval(0,-3,281,136,'#c1a9ff')+oval(0,-3,276,133,'url(#rug)')+oval(0,-3,247,119,'#ffffff13'))
  if(!library){
    s+=desk(330,10,170,64,64)
    if(cafe)s+=mug(361,38,66)+mug(394,43,66,'#fff5cf')+bookStack(426,23,64,2)
    else s+=monitor(357,19,64)+mug(468,47,65,'#53b7be')
  }
  s+=plant(489,99,0,.87)+lamp(60,421,0,1.13)+plant(58,489,0,.91)+plant(212,15,0,.6)
  function chair(u,v,front=false){
    const legs=rep(4,i=>line(`M${i%2?26:-26} ${i<2?-32:-54}l${i%2?4:-4} 41`,'#824954',8))
    const cushion=oval(0,-36,49,23,'#49377f')+oval(0,-43,49,23,'#b4aaff')
    const back=rec(-41,front?-70:-112,82,65,'#493b8c',23)+rec(-38,front?-75:-117,76,62,'url(#seat)',22)+rec(-28,front?-70:-112,56,7,'#cfc3fb80',4)
    return group(u,v,oval(0,4,51,20,'#3817515c')+legs+(front?cushion+back:back+cushion))
  }
  const label=(u,v,name)=>group(u,v,rec(-42,-20,84,31,'#6445dc',11)+path('M-7 9 0 17 7 9','#6445dc')+`<text x="0" y="2" font-size="18" text-anchor="middle" font-weight="700" fill="white">${name.slice(0,7)}</text>`)
  const who=(u,v,i,k=1,pose='sit')=>{
    const p=people[i]
    if(!p)return ''
    return group(u,v,avatar(p.look,pose),k)+label(u,v-199*k,p.self?'You':p.name)
  }
  if(game||library||cafe){
    const seats=[[-102,153],[143,165],[238,259],[-231,267],[22,368]]
    const seat=i=>{
      const [u,v]=seats[i]
      const person=people[i]
      let chairArt=chair(u,v,i===4&&!person)
      if(person)chairArt+=who(u,v-12,i,1.02,library?'read':'sit')
      else if(game)chairArt+=group(u,v-(i===4?56:125),`<g data-do="invite" role="button" aria-label="Invite to seat" class="seat">
        <circle r="32" fill="#46318935"/><circle r="24" fill="#4f3e93" stroke="#ede6ff" stroke-width="3" stroke-dasharray="6 4"/>${line('M-10 0h20M0-10v20','#fff',4)}</g>`)
      return chairArt
    }
    s+=seat(0)+seat(1)+seat(2)+seat(3)
    s+=group(0,258,oval(0,8,167,80,'#35205250')+rec(-47,-71,94,80,'#914949',23)+oval(0,-60,188,89,'#803f47')+rec(-188,-81,376,20,'#b76440',5)+oval(0,-69,188,89,'#c87742')+oval(0,-83,189,90,'#ffeab0')+oval(0,-86,188,89,'url(#table)')+oval(0,-86,173,81,'#c780485c')+oval(0,-86,170,79,'url(#table)'))
    s+=bookStack(171,247,88,3)+mug(307,205,90)
    s+=box(278,288,89,73,47,3,['#fff7df','#ecbe95','#9a675b'])+rep(4,i=>quad(284,294+i*8,93,30+i%2*21,2,'#9cb1d8'))+box(321,290,94,4,36,3,wood)
    s+=box(214,325,89,54,36,7,['#5797c3','#fff8d4','#425898'])+quad(222,329,97,33,9,'#fff1b9')
    if(game){
      s+=group(0,166,oval(0,7,53,25,'#ba744e')+oval(0,3,53,25,'#313355')+oval(0,0,46,21,'#69efff')+oval(0,0,41,18,'#4e5794')+oval(0,-25,75,73,'url(#glow)')+
        `<g class="hovercube">${box(-15,-15,19,30,30,32,['#d4ffff','#39dedf','#5277ef'])}${line('M0-65 30-51 30-19 0-4-30-19-30-51ZM0-4V-36L30-51M0-36-30-51','#dcffff',2)}</g>`)
    }else s+=plant(265,265,89,.65,true)+mug(181,274,90,'#a77ff2')
    s+=seat(4)
  }else if(study){
    s+=chair(-94,165)+who(-94,165,0,1.18,'read')+desk(175,207,228,127,79)+bookStack(190,266,79,4)+box(241,261,79,81,51,4,['#fffee6','#ddb47c','#b87571'])+mug(352,292,79)+lamp(358,237,79,.64)+bookStack(310,240,79,2)
  }else if(lounge){
    s+=box(122,116,10,276,125,45,trim)+box(122,116,38,276,37,100,trim)
    for(let i=0;i<3;i++)s+=box(127+i*89,151,52,87,85,16,['#caa5ff','#a37bdd','#8761bf'])
    s+=who(21,200,0,1.15)+desk(202,265,175,91,41)+mug(325,298,42)+bookStack(236,300,42,2)
  }else{
    s+=box(142,96,0,230,298,42,dark)+box(142,96,39,230,18,112,wood)+box(142,114,42,230,280,24,['#fff8eb','#d3c9ef','#998bc8'])
    s+=box(155,120,66,98,60,19,['#fcf7ff','#c3c1eb','#958acc'])+box(262,120,66,98,60,19,['#fff7ff','#c3c1eb','#958acc'])
    s+=who(42,216,0,1,'read')+box(142,224,66,230,172,15,['#898aeb','#6d5cc1','#4a4e9c'])+box(142,215,72,230,38,14,['#bcbafd','#9285da','#7070c4'])
  }
  if(lounge||bed){
    for(const [i,u,v] of [[1,-213,261],[2,224,243],[3,-122,357],[4,101,376]]){
      if(people[i])s+=group(u,v,oval(0,5,51,17,'#24204455'))+who(u,v,i,.9)
    }
  }
  // Leafy plants, a floor cushion and sleeping cat
  s+=plant(476,191,0,.57,true)+at(445,299,0,oval(0,2,67,30,'#9d584464')+oval(0,-6,62,28,'#cc5f66')+oval(0,-14,61,28,'#fa8480')+oval(5,-22,41,22,'#f69a41')+path('M-41-37l-2-19 14 9q9-4 19 0l13-9-1 23q-4 28-34 17Z','#ffc577')+line('M-33-32q4 4 8 0m9 0q4 4 8 0','#804148',2.7)+line('M28-17q22-8 7-20','#ffc984',10))
  s+=bookStack(130,432,1,3)+plant(381,460,0,.53,true)
  return s+'</svg>'
}
