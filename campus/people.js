'use strict'
Object.assign(lines,{
  home:'M3 10L12 3l9 7v10h-6v-7H9v7H3z',
  door:'M4 20V4h13v16M2 20h20M12 12h1M8 20V6l9-2',
  school:'M2 21h20M4 21V10l8-6 8 6v11M12 4V1h5v2h-5M10 20v-6h4v6M7 11h1m8 0h1',
  medical:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  college:'M2 9l10-6 10 6zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  bars:'M3 3v18h18M7 16v-6m5 6V4m5 12V8',
  gear:'M9 3h6l1 3 4 1 2 5-3 3 1 4-5 2-3-2-3 2-5-2 1-4-3-3 2-5 4-1zM15.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0',
  bell:'M4 17h16l-2-4V9a6 6 0 10-12 0v4zM10 20q2 3 4 0',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  menu:'M3 5h18M3 12h18M3 19h18',back:'M19 12H4l6-6m-6 6 6 6',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  bolt:'M13 2 4 14h7v8l9-12h-7z',heart:'M12 21C-6 10 6 0 12 7c6-7 18 3 0 14z',
  calendar:'M4 5h16v16H4zM8 2v5m8-5v5M4 10h16M8 15l2 2 5-4',
  medal:'M8 13l-2 9 6-3 6 3-2-9M19 8a7 7 0 11-14 0 7 7 0 0114 0'
})
Object.assign(mini,{
  team:`<path fill="#a777ff" d="M1 50q0-16 14-16t15 16zM35 50q0-16 14-16t14 16z"/><g fill="#965aff"><circle cx="13" cy="24" r="9"/><circle cx="51" cy="24" r="9"/></g><circle cx="32" cy="20" r="14" fill="#7442ff" stroke="#edddff" stroke-width="3"/><path fill="#6024e6" stroke="#ede6ff" stroke-width="3" d="M12 57q1-23 20-23t20 23z"/><path fill="#fff" d="m32 39 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z"/>`,
  pad:`<path fill="#1357d5" d="M10 19q6-10 14-5h16q10-6 15 6l7 28q-1 16-15 4l-6-6H23L13 56Q0 60 2 46Z"/><path fill="#289bff" d="M10 16q6-10 14-5h16q10-6 15 6l6 26q-1 14-14 3l-6-6H23L13 50Q0 54 3 41Z"/><path stroke="#fff" stroke-width="5" stroke-linecap="round" d="M13 26h12m-6-6v12"/><circle cx="42" cy="29" r="4" fill="#fff"/><circle cx="50" cy="21" r="4" fill="#ffd04e"/>`,
  bot:`<rect x="2" y="24" width="60" height="22" rx="7" fill="#008b6a"/><path stroke="#00b58b" stroke-width="4" d="M32 7v10"/><circle cx="32" cy="7" r="5" fill="#01b591"/><rect x="8" y="15" width="48" height="40" rx="13" fill="#04b68c"/><rect x="14" y="21" width="36" height="25" rx="9" fill="#006658"/><path d="M24 29v4m16-4v4m-12 5q4 4 8 0" stroke="white" stroke-linecap="round" stroke-width="4" fill="none"/>`,
  prize:`<path fill="none" stroke="#ff9100" stroke-width="6" d="M32 22C-1 21 20-9 32 22c31-1 12-29 0 0Z"/><rect x="8" y="22" width="48" height="37" rx="5" fill="#f98306"/><rect x="4" y="18" width="56" height="15" rx="4" fill="#ffae18"/><path fill="#fff0a9" d="M28 18h8v41h-8z"/>`,
  gold:`<path fill="#de7209" d="M32 3 42 20 62 25 48 40 50 61 32 52 14 61 16 40 2 25 22 20Z"/><path fill="#ffbb21" stroke="#ffe478" stroke-width="3" d="M32 3 42 20 62 23 47 37 50 57 32 48 14 57 17 37 2 23 22 20Z"/><path fill="#fff3ac" d="M29 13 23 25 10 26 25 30Z"/>`,
  daily:`<rect x="8" y="12" width="48" height="47" rx="8" fill="#dc234b"/><rect x="12" y="21" width="40" height="33" rx="4" fill="#fff1f6"/><path stroke="#ab244e" stroke-width="6" stroke-linecap="round" d="M21 7v10M43 7v10"/><path fill="#ff405f" d="M35 24 21 40h10l-2 12 14-17h-10Z"/>`
})
let artID=0
const clothes=['#3389ed','#fa5794','#13ab99','#ffb220','#8855e9','#e65439']
function student(i,pose='portrait',outfit){
  const girl=i===1||i===3, me=i===3, ink=i===2?'#352533':'#241932'
  const shirt=clothes[outfit??(me?profile.shirt:i)], skin=['#f7b47f','#ffc293','#d48b58','#f6a76e'][i]
  const id='p'+(++artID), fill=n=>`url(#${id+n})`
  const gradient=(name,a,b)=>`<linearGradient id="${id+name}" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset=".75" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity=".66"/></linearGradient>`
  const eye=x=>`<g transform="translate(${x},52)"><path d="M-7-3Q-3-9 6-5" stroke="${ink}" stroke-width="2.3" fill="none" stroke-linecap="round"/><ellipse rx="5" ry="6" fill="white"/><ellipse cx="1" rx="4" ry="5.8" fill="#362137"/><circle cx="2" cy="-2" r="1.55" fill="white"/><path d="M-6-11q5-4 11-1" fill="none" stroke="#532937" stroke-width="2.4" stroke-linecap="round"/></g>`
  const hair=girl?`<path fill="${fill('h')}" d="M22 57Q7 8 51 5C94-1 96 40 89 70Q84 84 99 96Q70 97 74 72Q87 46 62 27Q60 37 36 42L49 30Q26 37 31 61Q31 78 20 85Q25 73 22 57Z"/><path d="M28 35Q34 10 58 15M70 21Q83 31 82 48" stroke="#946276" fill="none" opacity=".5" stroke-width="3" stroke-linecap="round"/>`:
  `<path d="${i===2?'M21 53Q5 31 16 21L12 13L28 15Q31 2 48 9Q62 0 73 12Q91 12 88 30L94 35L84 49L77 36L67 31Q50 42 28 35L28 57Z':'M22 55Q5 40 16 24L11 18L24 16Q27 3 45 8L54 2L56 8Q78 0 91 19L84 21L94 27Q93 43 79 48L74 29Q69 39 52 39L58 30Q46 42 30 39L28 56Z'}" fill="${fill('h')}"/><path d="M27 27Q41 13 61 16M54 22L69 17" fill="none" stroke="#9a6986" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>`
  const head=`<g class="head">
    ${girl?`<path d="M14 43Q17 1 54 6T90 62Q89 84 99 91Q78 96 71 75L50 67 31 75Q23 97 5 93Q14 88 14 43Z" fill="${ink}"/>`:''}
    <ellipse cx="24" cy="55" rx="9" ry="10" fill="${skin}"/>
    <path d="M24 45Q22 16 57 17Q84 17 84 49L82 62Q76 79 59 80Q30 79 24 55Z" fill="${fill('s')}"/>
    <ellipse cx="39" cy="62" rx="6" ry="3" fill="#f17064" opacity=".45"/><ellipse cx="76" cy="62" rx="5" ry="3" fill="#f17064" opacity=".45"/>
    <g class="eyes">${eye(44)}${eye(72)}</g>
    ${i===2?`<path d="M32 47H54V58Q45 68 34 58ZM62 47H83L82 58Q73 67 63 58ZM54 51H62" stroke="#17273c" stroke-width="2.4" fill="none"/>`:''}
    <path d="M59 55l2 5h-4" stroke="#b85443" stroke-width="1.5" fill="none"/>
    <path class="smile" d="M51 66Q59 71 66 65" stroke="#8b363e" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <ellipse class="mouth" cx="59" cy="68" rx="6" ry="4" fill="#872e3f"/>
    ${hair}${girl?'<circle cx="23" cy="63" r="2.7" fill="#ffdb62"/>':''}
    ${me?'<path d="M14 45C6-4 80-13 89 40" stroke="#324487" stroke-width="6" fill="none"/><rect x="8" y="38" width="19" height="29" rx="9" fill="#171f50"/><rect x="9" y="41" width="12" height="22" rx="6" fill="#5462a4"/><path d="M15 45v13" stroke="#9fc9ff" stroke-width="3"/>':''}
    </g>`
  const walking=pose==='walk'
  const legs=[-1,1].map((s,j)=>`<g class="limb leg l${j}"><path d="M${51+s*10} 123l${4*s} 34" stroke="#233560" stroke-width="18" stroke-linecap="round"/><path d="M${50+s*14} 156l${s*7} 3" stroke="#fff" stroke-width="13" stroke-linecap="round"/></g>`).join('')
  return `<svg class="student ${pose==='seat'?'seated':pose}" aria-hidden="true" viewBox="${walking?'0 0 103 170':pose==='portrait'?'0 0 104 104':'0 0 135 139'}">
    <defs>${gradient('s','#ffdaad',skin)}${gradient('h','#55354a',ink)}${gradient('j',shirt,shirt)}</defs>
    ${walking?legs:''}
    ${girl?`<ellipse cx="47" cy="78" rx="38" ry="34" fill="${ink}"/>`:''}
    <path d="M13 131L20 96Q23 80 43 77H66Q88 77 89 103L92 131Z" fill="${shirt}"/>
    <path d="M19 123L32 105L39 132H17ZM77 104L83 85L90 127H81Z" opacity=".18"/>
    <path d="M43 71V82L55 90L67 81V70Z" fill="${skin}"/>
    <path d="M27 80L54 93L77 81M49 93v14M61 93v12" fill="none" stroke="#fff" opacity=".64" stroke-width="3" stroke-linecap="round"/>
    ${walking?[0,1].map(j=>`<g class="limb arm l${1-j}"><path d="M${j?80:23} 92l${j?9:-9} 29" stroke="${shirt}" stroke-width="16" stroke-linecap="round"/><circle cx="${j?89:14}" cy="125" r="7" fill="${skin}"/></g>`).join(''):''}
    ${head}
    ${pose==='seat'?`<path d="M9 129H125L100 114H23Z" fill="#243065" opacity=".33"/>
    <path d="M48 115H114L130 134H67Z" fill="#f3e1ba" stroke="#ba8c7e" stroke-width="2"/>
    <path d="M83 116L98 134M95 120h18m-15 4h19m-16 4h19" stroke="#b7a6b3" stroke-width="1.5"/>
    <path d="M81 98Q91 116 108 112" stroke="${shirt}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <ellipse cx="116" cy="113" rx="10" ry="6" fill="${skin}"/>
    <g class="writing"><path d="M26 98L28 118Q31 127 66 122" stroke="#172344" stroke-width="24" fill="none" opacity=".35" stroke-linecap="round"/><path d="M26 96L28 115Q31 124 66 119" stroke="${shirt}" stroke-width="21" fill="none" stroke-linecap="round"/>
    <path d="M67 93L88 127" stroke="#292a63" stroke-width="4" stroke-linecap="round"/><ellipse cx="79" cy="119" rx="11" ry="7.8" fill="${skin}"/><path d="M76 114q8-5 12 4" fill="none" stroke="#ffe0b2" stroke-width="3"/></g>`:''}
    </svg>`
}
