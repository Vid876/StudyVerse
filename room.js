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

// The 3:2 room plate and its lighting share a coordinate system, including on narrow screens.
const interiorNames={
  game:'Design studio overlooking the skyline at dusk',library:'Reading room with an arched forest window',
  study:'Writing desk above a mountain lake',lounge:'Sunset lounge with a chessboard',
  cafe:'Rainy café by the window',bedroom:'Quiet bedroom above the mountains'
}
const themeColors=['#65efff','#6cddff','#c8a2ff','#ffb679','#81fcb5']
function roomArt(kind,people,game,run){
  const seats=[[50,83],[28,51],[70,51],[11,67],[89,67]]
  let occupants=''
  if(kind==='game'&&!run){
    occupants=seats.map(([x,y],i)=>{
      const player=people[i]
      const title=player?(player.self?'You':player.name):'Invite to seat'
      const control=player?.self?'profile':'invite'
      return `<button class="place ${player?'occupied':''}" style="--x:${x};--y:${y}" data-do="${control}" title="${esc(title)}" aria-label="${esc(title)}">${player?portrait(player.look,34)+esc(title):icon('plus',22)}</button>`
    }).join('')
  }else{
    occupants=`<div class="presence">${people.map(player=>btn(player.self?'profile':'invite',portrait(player.look,35),'member',player.self?'You':player.name)).join('')}</div>`
  }
  const projection=kind!=='game'?'':run?
    `<canvas class="model" width="1000" height="820" tabindex="0" aria-label="Rotate your 3D model using drag or arrow keys"></canvas><div class="rot">Drag to rotate</div>`:
    `<canvas id="holo" aria-hidden="true" width="640" height="440"></canvas>`
  return `<div class="plate ${run?'playing':''}" style="--tint:${themeColors[game]}">
    <div class="interior"><img draggable="false" src="scenes/${kind}.jpg" alt="${interiorNames[kind]}">
      <canvas id="atmosphere" aria-hidden="true" width="1152" height="768"></canvas>${run?'':projection}</div>
    ${run?projection:''}${occupants}</div>`
}
function animateInterior(kind,game) {
  const air=$('atmosphere'),ctx=air.getContext('2d'),holo=$('holo')
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const sparks=Array.from({length:140},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28])
  const accent=themeColors[game]
  function glow(x,y,size,col,opacity){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,size)
    gradient.addColorStop(0,col);gradient.addColorStop(1,'transparent')
    ctx.fillStyle=gradient;ctx.globalAlpha=opacity
    ctx.fillRect(x-size,y-size,2*size,2*size)
  }

  function playEffect(t){
    ctx.save()
    ctx.lineWidth=1.3
    ctx.strokeStyle=accent
    ctx.fillStyle=accent
    // Divide the scene into two banks, leaving the model unobstructed.
    for(const sign of [-1,1]){
      ctx.save()
      ctx.translate(576,0)
      ctx.scale(sign,1)
      if(game===0){
        // A moving survey point traces the two suspension curves.
        const y=x=>202+(x-373)**2*.004
        ctx.globalAlpha=.24
        ctx.beginPath()
        for(let x=196;x<=535;x+=3)ctx.lineTo(x,y(x))
        for(let x=201;x<535;x+=23){ctx.moveTo(x,y(x));ctx.lineTo(x,374)}
        ctx.moveTo(194,374);ctx.lineTo(530,374)
        ctx.stroke()
        const x=366+Math.sin(t*.6)*144
        glow(x,y(x),10,accent,.8)
      }else if(game===1){
        // Signals following circuit traces.
        for(let j=0;j<6;j++){
          const y=192+j*55
          ctx.globalAlpha=.22
          ctx.beginPath();ctx.moveTo(546,y);ctx.lineTo(405,y);ctx.lineTo(343,y+40);ctx.lineTo(236,y+40);ctx.stroke()
          const x=546-(t*55+j*95)%310
          glow(x,y+Math.max(0,Math.min(40,(405-x)*40/62)),8,accent,.8)
        }
      }else if(game===2){
        for(let i=0;i<4;i++)for(let j=0;j<5;j++){
          const x=295+i*61,y=210+j*78+Math.sin(t+i)*8
          ctx.globalAlpha=.09
          if(i<3)for(const dy of [-1,0,1]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+61,y+dy*78);ctx.stroke()}
          glow(x,y,7,accent,.5+.45*Math.sin(t*3+i+j))
        }
      }else{
        for(const [u,v,z] of sparks.slice(0,38)){
          const k=(v+t*(game===3?.17:.038))%1
          const x=244+286*u,y=game===3?110+k*540:640-k*520
          ctx.globalAlpha=Math.sin(k*Math.PI)*.5
          if(game===3)ctx.fillRect(x,y,1.8,6+24*z)
          else{
            ctx.beginPath();ctx.ellipse(x+Math.sin(t+u*6)*17,y,2+z*3,4+z*6,Math.cos(t+v*8),0,Math.PI*2)
            ctx.fill()
          }
        }
      }
      ctx.restore()
    }
    ctx.restore()
  }

  function atmosphere(t){
    ctx.clearRect(0,0,1152,768)
    ctx.globalCompositeOperation='lighter'
    if(kind==='game'){
      if(!holo)playEffect(t)
      glow(576,482,130,accent,.22+Math.sin(t*1.9)*.04)
      glow(576,390,167,accent,.1)
      ctx.strokeStyle=accent
      for(let i=0;i<3;i++){
        const u=(t/3+i/3)%1
        ctx.beginPath();ctx.ellipse(576,481,89+u*42,17+u*8,0,0,Math.PI*2)
        ctx.globalAlpha=.85*(1-u);ctx.stroke()
      }
      for(const [x,y,z,phase] of sparks){
        if(z<.4){
          const a=(t*.21+x)%1
          const dx=(y-.5)*(170+160*a)
          ctx.globalAlpha=Math.sin(Math.PI*a)*.8
          ctx.fillStyle=accent
          ctx.fillRect(576+dx+Math.sin(t+phase)*4,479-182*a,1.6,2+z*7)
        }else{
          ctx.fillStyle='#ffedc7';ctx.globalAlpha=Math.max(0,Math.sin(t*1.6+phase))*.6
          ctx.fillRect(335+x*543,304+y*73,1.65,1.25)
        }
      }
      // Aircraft crossing the distant windows, with a blinking navigation light.
      const x=365+(t*12)%523
      glow(x,172+Math.cos(t*.1)*15,5,'#fff3cb',.55+.4*Math.sin(t*5))
      return
    }
    if(kind==='cafe'){
      ctx.lineWidth=1.1;ctx.strokeStyle='#deefff'
      for(const [x,y,z] of sparks){
        const v=(y+t*(.33+z*.35))%1
        const xx=702+x*448-29*v,yy=35+v*363
        ctx.globalAlpha=.09+.32*z
        ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-2,yy+7+z*16);ctx.stroke()
      }
    }else if(kind==='bedroom'){
      for(const [x,y,z,phase] of sparks){
        if(z>.5)glow(420+x*474,129+y*85,1+z*2,'#dae9ff',.45+.4*Math.cos(t+phase))
      }
    }else{
      if(kind==='lounge')glow(1085,375,103,'#ff9b46',.24+.05*Math.sin(t*9)+.05*Math.cos(t*13))
      if(kind==='study')glow(1023,182,121,'#ffbd63',.22+.07*Math.sin(t*.7))
      if(kind==='library')glow(392,143,235,'#ffe39c',.14+.08*Math.sin(t*.4))
      for(const [x,y,z,p] of sparks){
        if(z<.35)continue
        const v=(y+t*.012*z)%1
        glow(110+x*920+Math.cos(t*.32+p)*24,582-v*462,z*3.6,'#ffe6bf',Math.sin(v*Math.PI)*(.34+.26*Math.cos(t+p)))
      }
    }
  }
  const draw=holo?blueprint(holo,game):null
  let last=-100
  function frame(ms){
    if(!air.isConnected)return
    if(!document.hidden&&ms-last>41){
      last=ms
      const t=ms*.001
      atmosphere(t)
      if(draw)draw(t)
    }
    if(!lowMotion.matches)requestAnimationFrame(frame)
  }
  frame(0)
}
function blueprint(canvas,game){
  const c=canvas.getContext('2d'), ink=themeColors[game]
  const lines=[]
  const edge=(a,b,w=1.8)=>lines.push([a,b,w])
  function cube(x,y,z,w,h,d){
    for(let i=0;i<8;i++){
      const pt=[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]
      for(let j=0;j<3;j++)if(!(i&(1<<j))){
        const to=pt.slice();to[j]+=[w,h,d][j];edge(pt,to)
      }
    }
  }
  const signs=[-1,1]
  function ring(y,r){
    const p=a=>[r*Math.cos(a),y,r*Math.sin(a)]
    for(let i=0;i<32;i++)edge(p(i*Math.PI/16),p((i+1)*Math.PI/16))
  }
  if(game===0){
    // Two suspension cables, vertical hangers and cross-braced steel towers.
    cube(0,46,0,490,12,87)
    for(const side of signs){
      const z=side*38
      for(const k of signs){
        cube(k*131,96,z,14,182,12)
        cube(k*131,3,z,31,11,25)
        edge([k*131,185,z],[k*243,51,z],3)
      }
      const point=x=>[x,77+108*(x/131)**2,z]
      for(let i=-10;i<10;i++){
        const x=i*13.1
        edge(point(x),point(x+13.1),3.2)
        if(i%2===0)edge(point(x),[x,52,z],1.4)
      }
      for(let i=1;i<5;i++){
        const x=131+i*22.4
        edge([x*side,52,38],[x*side,185-26.8*i,38])
        edge([x*side,52,-38],[x*side,185-26.8*i,-38])
      }
      for(const y of [74,125,174])cube(131*side,y,0,13,9,72)
    }
  }else if(game===1){
    cube(0,88,0,277,54,145);cube(0,125,0,187,20,110)
    cube(0,177,0,16,90,18);cube(0,232,0,106,45,56)
    for(const x of signs)for(const z of signs){
      cube(x*98,48,z*84,78,87,39);cube(x*98,48,z*108,44,44,12)
    }
  }else if(game===2){
    cube(0,208,0,170,101,108);cube(0,85,0,135,119,95)
    for(const k of signs){cube(39*k,210,56,21,25,6);cube(87*k,91,0,29,101,57);cube(40*k,16,0,46,30,80)}
    edge([0,255,0],[0,295,0],5);ring(298,10)
  }else if(game===3){
    for(const y of [35,59,180,216,249,269])ring(y,Math.min(58,(303-y)*.68))
    for(let i=0;i<12;i++){
      const x=58*Math.cos(i*Math.PI/6),z=58*Math.sin(i*Math.PI/6)
      edge([x,34,z],[x,216,z]);edge([x,216,z],[0,303,0])
    }
    for(const k of signs){edge([k*56,109,0],[k*104,0,0],3);edge([k*104,0,0],[k*50,34,0])}
  }else{
    cube(0,74,0,275,142,175);cube(0,45,89,48,90,5)
    for(const k of signs){
      cube(80*k,83,90,55,44,6)
      for(let i=-4;i<=4;i++)edge([k*157,137,i*24],[0,228,i*24])
      for(let i=0;i<=5;i++)edge([i*k*31.4,228-i*18.2,-96],[i*k*31.4,228-i*18.2,96])
    }
  }
  return t=>{
    const a=game===0?Math.sin(t*.39)*.48-.18:t*.34,co=Math.cos(a),si=Math.sin(a)
    const project=([x,y,z])=>[320+co*x+si*z,game===0?348-y+(co*z-si*x)*.23:362-y+(co*z-si*x)*.24]
    c.clearRect(0,0,640,440)
    c.strokeStyle=ink;c.shadowColor=ink;c.shadowBlur=10
    c.lineJoin='round'
    for(const [p,q,w] of lines){
      c.globalAlpha=.82;c.lineWidth=w
      c.beginPath();c.moveTo(...project(p));c.lineTo(...project(q));c.stroke()
    }
    c.globalCompositeOperation='source-atop';c.fillStyle='white';c.globalAlpha=.88
    c.fillRect(0,380-(t*100)%380,640,15)
    c.globalCompositeOperation='source-over'
  }
}
