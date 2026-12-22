'use strict'
// QR Model 2, version 5-L, byte mode, mask 0. This renders only our short
// ASCII payment URI, with no call to a third-party QR service.
function paymentMatrix(uri){
  if(!/^[\x20-\x7e]{1,106}$/.test(uri))return null
  const bytes=Array.from(uri,c=>c.charCodeAt(0))
  const data=[64|(bytes.length>>4)]
  let carry=(bytes.length&15)<<4
  for(const b of bytes){data.push(carry|(b>>4));carry=(b&15)<<4}
  data.push(carry)
  for(let i=0;data.length<108;i++)data.push(i%2?17:236)
  function mul(a,b){
    let sum=0
    while(b){
      if(b&1)sum^=a
      a=(a<<1)^((a&128)?285:0)
      b>>=1
    }
    return sum
  }
  let poly=[1],alpha=1
  for(let i=0;i<26;i++){
    const next=[...poly,0]
    poly.forEach((c,j)=>{next[j+1]^=mul(c,alpha)})
    poly=next
    alpha=mul(alpha,2)
  }
  const work=data.concat(Array(26).fill(0))
  for(let i=0;i<data.length;i++){
    const lead=work[i]
    poly.forEach((c,j)=>{work[i+j]^=mul(c,lead)})
  }
  const stream=data.concat(work.slice(108))
  const size=37,cells=Array.from({length:size},()=>Array(size).fill(null))
  function target(x,y,r){
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(!cells[y+dy]||x+dx<0||x+dx>=size)continue
      const d=Math.max(Math.abs(dx),Math.abs(dy))
      cells[y+dy][x+dx]=r===4?d!==2&&d!==4:d!==1
    }
  }
  target(3,3,4);target(33,3,4);target(3,33,4);target(30,30,2)
  for(let i=8;i<29;i++)cells[6][i]=cells[i][6]=i%2===0
  for(let i=0;i<15;i++){
    const bit=!!(0x77c4&(1<<i))
    cells[i<6?i:i<8?i+1:22+i][8]=bit
    cells[8][i<8?36-i:i===8?7:14-i]=bit
  }
  cells[29][8]=true
  let offset=0,up=true
  for(let x=36;x>0;x-=2){
    if(x===6)x--
    for(let t=0;t<37;t++){
      const y=up?36-t:t
      for(let k=x;k>=x-1;k--){
        if(cells[y][k]!==null)continue
        const bit=(stream[offset>>3]>>(7-(offset%8)))&1
        cells[y][k]=!!(bit^((k+y)%2===0?1:0))
        offset++
      }
    }
    up=!up
  }
  return cells
}
function paymentQR(uri){
  const cells=paymentMatrix(uri)
  if(!cells)return ''
  let d=''
  cells.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)d+='M'+x+' '+y+'h1v1h-1z'}))
  return `<svg role="img" aria-label="Scan with a UPI app" viewBox="-4 -4 45 45" class="upiQR" shape-rendering="crispEdges"><rect x="-4" y="-4" width="45" height="45" fill="white"/><path fill="black" d="${d}"/></svg>`
}
