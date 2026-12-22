'use strict'
const lines={
  study:'M6 21h14m-7 0L4 11l8-7M4 9a2 2 0 100 4 2 2 0 000-4m7-4q5-5 9 0l2 3-8 6zM17 12q3 3 4-2',
  lounge:'M5 11V7q0-3 4-3h6q4 0 4 3v4M6 19v2m12-2v2M6 14h12v-2a2 2 0 014 0v5q0 2-2 2H4q-2 0-2-2v-5a2 2 0 014 0z',
  cafe:'M3 9h14v6q0 5-5 5H8q-5 0-5-5zM17 10h2a3 3 0 010 6h-2M6 3v2m4-2v2m4-2v2',
  bedroom:'M3 5v15m18 0v-9a2 2 0 00-2-2h-7v6m-9 0h18M9 10a2 2 0 11-4 0 2 2 0 014 0',
  bridge:'M2 17h20M6 5v15M18 5v15M2 13l4-7q6 14 12 0l4 7M10 13v4m4-4v4',
  rover:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  robot:'M12 2v4m-4 0h8q5 0 5 5v5q0 4-5 4H8q-5 0-5-4v-5q0-5 5-5M9 11v2m6-2v2M9 16h6',
  rocket:'M7 12Q12 2 22 2q0 10-10 15zM8 10H4l-2 4 6-1m6 3v4l-4 2 1-6m-4 1-4 4M17 8a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0',
  eco:'M5 18Q0 6 14 6q4 0 7-3 2 22-16 15M3 21l12-11',
  rooms:'M3 5a2 2 0 012-2h4a1 1 0 011 1v5a1 1 0 01-1 1H4a1 1 0 01-1-1z M14 4a1 1 0 011-1h4a2 2 0 012 2v4a1 1 0 01-1 1h-5a1 1 0 01-1-1z M3 15a1 1 0 011-1h5a1 1 0 011 1v5a1 1 0 01-1 1H5a2 2 0 01-2-2z M14 15a1 1 0 011-1h5a1 1 0 011 1v4a2 2 0 01-2 2h-4a1 1 0 01-1-1z',
  box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  gift:'M3 9V6h18v4H3zM5 10v11h14V10M12 6v15M12 6C6-4 2 6 8 6m4 0c6-10 10 0 4 0',
  trophy:'M6 3h12v5c0 5-3 8-6 8s-6-3-6-8V3zM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7M12 16v5m-5 0h10',
  user:'M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-2c0-7 16-7 16 0v2',
  users:'M13 8a3.75 3.75 0 11-7.5 0A3.75 3.75 0 0113 8M2 20v-1c0-6 14-6 14 0v1M16 4.5a3.6 3.6 0 010 7M19 15q3 1 3 5',
  invite:'M14 7a4 4 0 11-8 0 4 4 0 018 0M2 20v-1c0-7 15-7 15 0v1m-1-10h7m-3.5-3.5v7',
  chat:'M21.5 11.5a9.4 9.4 0 01-9.6 9.2 13 13 0 01-4.2-.9L2 21l1.6-5A9.45 9.45 0 111 1'.replace('A9.45 9.45 0 111 1','a9.55 9.55 0 1117.9-4.5z M7.5 11.6h.15m4.2 0H12m4.2 0h.15'),
  sound:'M3 9h4l5-4v14l-5-4H3z M15.5 8a6 6 0 010 8M18 5a10 10 0 010 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5l-5 5',
  full:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  shrink:'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5',
  close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',arrow:'M5 12h14m-6-6 6 6-6 6',down:'M6 9l6 6 6-6',
  check:'M4 12l5 5L20 6',lock:'M7 10V7a5 5 0 0110 0v3m-11 0h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2m6 4v3',
  play:'M6 4Q6 1.5 8.5 3L21 10.5q2 1.5 0 3L8.5 21Q6 22.5 6 20z',
  send:'M3 3l18 9-18 9 3-9zM6 12h15', copy:'M8 9h12v12H8zM4 15V3h11',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  focus:'M4 12a8 8 0 1016 0 8 8 0 10-16 0M12 8v4l3 2M10 1h4',
  edit:'M5 15l11-11q1-1 2 0l2 2q1 1 0 2L9 19l-5 1zM14 6l4 4',exit:'M11 4H4v16h7m-2-8h12m-5-5 5 5-5 5',
  game:'M9 6h6q5-3 6 6l1 5q0 5-6-1H8q-6 6-6 1l1-5q1-9 6-6zM6 11h4m-2-2v4m7-1h.1M18 10h.1',
  pause:'M8 5v14m8-14v14',reset:'M4 10a8 8 0 111 7M4 4v6h6',search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
  info:'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM12 11v5m0-9v.3'
}
function icon(name,size=20){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='play'?0:2}"><path d="${lines[name]}"/></svg>`
}
const mini={
  logo:`<path fill="#7136fc" d="M3 18 30 3l27 15v30L30 63 3 48z"/><path fill="#b595ff" d="M3 18 30 3l27 15-27 15z"/><path fill="#955aff" d="M3 18v30l27 15V33z"/><path fill="#fff" d="m12 17 17-9 16 9-16 9zm6 6v9l11 6 11-6v-9l-11 6z"/><path fill="#ffd667" d="M49 21q2 12 13 13-11 2-13 14-2-12-13-14 11-1 13-13"/>`,
  coin:`<circle cx="32" cy="34" r="28" fill="#cf6914"/><circle cx="32" cy="30" r="27" fill="#ffbe22" stroke="#ffe777" stroke-width="4"/><circle cx="32" cy="30" r="20" fill="#ffa500" stroke="#e58008" stroke-width="2"/><path fill="#ffed85" d="m32 12 5 12 13 1-10 9 3 12-11-6-11 6 3-12-10-9 13-1z"/>`,
  game:`<path fill="#5926bc" d="M27 17Q10 5 5 29L1 49q0 16 19-2h24q19 18 19 2l-4-20Q54 5 37 17Z"/><path fill="#eeeaff" d="M25 16Q9 7 5 27L2 44q-1 15 17-2h26q18 17 17 2l-3-17Q55 7 39 16Z"/><path stroke="#6945c9" stroke-width="6" stroke-linecap="round" d="M12 29h13m-6-6v13"/><circle cx="43" cy="32" r="4.5" fill="#fb6496"/><circle cx="51" cy="24" r="4.5" fill="#28d7cc"/><path stroke="#af98f7" stroke-width="3" d="M28 36h7"/>`,
  library:`<g transform="rotate(-8 32 32)"><rect x="5" y="38" width="53" height="18" rx="5" fill="#ff8351"/><path fill="#fff1c9" d="M13 42h45v10H13z"/><rect x="10" y="22" width="50" height="17" rx="5" fill="#45c0f6"/><path fill="#cfedff" d="M10 26h40v9H10z"/><rect x="5" y="6" width="50" height="17" rx="5" fill="#f6bc3d"/><path fill="#fffaea" d="M14 10h41v9H14z"/><path fill="#ec5253" d="M40 11h7v17l-4-4-3 4z"/></g>`,
  study:`<path d="M10 50h45v8H10z" fill="#69d9bc"/><path d="M23 51 10 30 30 12" fill="none" stroke="#70e1c8" stroke-width="6"/><circle cx="10" cy="30" r="5" fill="#bbfff6"/><path d="M34 24 23 46h37L45 20" fill="#ffdb6655"/><circle cx="42" cy="24" r="8" fill="#fff392"/><path d="M21 17Q32-7 46 6l11 8-29 19z" fill="#48c8c4"/><path d="M28 33 57 14" stroke="#98fce2" stroke-width="5"/>`,
  lounge:`<rect x="9" y="10" width="46" height="31" rx="9" fill="#fd94b1"/><path d="M12 24h40v15H12z" fill="#ec5287"/><rect x="4" y="34" width="56" height="18" rx="6" fill="#ee608a"/><rect x="12" y="33" width="40" height="10" rx="4" fill="#ffb1bf"/><path stroke="#ff8ea7" stroke-linecap="round" stroke-width="12" d="M7 28v13m50-13v13"/><path stroke="#b6724d" stroke-width="6" d="M11 52v6m42-6v6"/>`,
  cafe:`<path d="M45 24h8q17 0-1 17h-7" stroke="#ffc66b" stroke-width="6" fill="none"/><path d="M6 20h45q0 34-22 34T6 20" fill="#ff9340"/><path d="M12 26q1 15 8 17" fill="none" stroke="#ffc961" stroke-width="5"/><ellipse cx="28.5" cy="20" rx="22" ry="5" fill="#8a4330" stroke="#fff0c1" stroke-width="4"/><path d="M7 54h45" stroke="#ffe3ab" stroke-width="6" stroke-linecap="round"/><path d="M20 12q-6-5 0-10m12 10q-6-5 0-10" stroke="#fff" stroke-width="3" fill="none"/>`,
  bedroom:`<path d="M5 26q0-12 13-12h28q13 0 13 12v22H5" fill="#8859cb"/><rect x="10" y="20" width="21" height="16" rx="5" fill="#fff"/><rect x="33" y="20" width="21" height="16" rx="5" fill="#eaeaff"/><rect x="2" y="30" width="60" height="20" rx="5" fill="#9c90ff"/><path d="M6 48v9m52-9v9M2 47h60" stroke="#6693f4" stroke-width="6"/><path fill="#ffea85" d="m44 32 3 4 5 1-4 3v5l-4-3-4 3v-5l-4-3 5-1z"/>`,
  bridge:`<path fill="#8ad7ff" d="M0 48h64v16H0"/><path fill="#ebfffe" d="M3 17q2-7 7-5 5-11 11 2l4 4H3M40 22q2-8 6-5 7-11 12 1l5 4z"/><path stroke="#d65d2f" stroke-width="5" d="M14 13v42m36-42v42"/><path fill="none" stroke="#ff963d" stroke-width="3" d="M0 36 14 16q18 31 36 0l14 20M23 27v14m9-10v10m9-14v14"/><path stroke="#9c5137" stroke-width="7" d="M0 42h64"/><path stroke="#ffd983" stroke-width="3" d="M0 39h64"/><path stroke="#efffff" stroke-width="2" d="M5 53h12m7 5h15m8-6h12"/>`,
  rover:`<g transform="rotate(-8 32 32)"><rect x="6" y="9" width="52" height="39" rx="6" fill="#285795" stroke="#cdefff" stroke-width="4"/><path fill="none" d="m21 20-8 8 8 8m21-16 8 8-8 8m-7-19-6 22" stroke="#70fafd" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/><path stroke="#e0f5ff" stroke-linecap="round" stroke-width="6" d="M4 51h56"/></g>`,
  robot:`<path stroke="#fff" stroke-width="4" d="M32 15V6"/><circle cx="32" cy="6" r="5" fill="#ffcf5d"/><rect x="2" y="26" width="60" height="18" rx="5" fill="#9687fe"/><rect x="7" y="13" width="50" height="41" rx="14" fill="#dee9ff"/><rect x="12" y="20" width="40" height="24" rx="10" fill="#342d6d"/><path stroke="#6bfff5" stroke-width="5" stroke-linecap="round" d="M23 29v6m18-6v6"/><path fill="none" stroke="#9879fb" stroke-width="3" d="M28 47q4 5 9 0"/>`,
  rocket:`<g transform="rotate(40 32 32)"><path fill="#ff9438" d="M23 44q0 11 9 19 9-8 9-19"/><path fill="#ffe477" d="M27 44l5 13 5-13"/><path fill="#fb4a58" d="M27 26Q8 34 12 54l16-9h8l16 9q4-20-15-28"/><path fill="#f7f4ff" d="M21 45Q14 19 32 1q18 18 11 44"/><path fill="#ffc3ba" d="M32 1q18 18 11 44h-9q9-19-2-44"/><circle cx="32" cy="25" r="7" fill="#4a9bea" stroke="#373f87" stroke-width="3"/><path fill="#ff5758" d="M23 13q4-9 9-12 6 4 9 12"/></g>`,
  eco:`<path fill="#ffdf94" d="M10 28 31 9l21 19v26H10z"/><path d="M5 31 31 8l26 23" stroke="#ff824e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path fill="#774941" d="M19 36h13v18H19z"/><path fill="#32ae65" d="M38 57Q24 33 62 29q2 30-24 28"/><path stroke="#b4f572" stroke-width="3" d="m34 59 19-20"/>`
}
function art(id,size=36){
  if(id==='logo')return `<img src="/studyverse.svg" class="svMark" alt="" width="${size}" height="${size}">`
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 64 64">${mini[id]}</svg>`
}
