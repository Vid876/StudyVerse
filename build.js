'use strict'
const palette=['#786aff','#ff7a52','#33c6aa','#f6bd43','#4b9de6']
function showModel(canvas,game,colors) {
  let yaw=-.62, tilt=.43, last, spinning=!matchMedia('(prefers-reduced-motion: reduce)').matches
  const ctx=canvas.getContext('2d'), faces=[]
  const white='#e5e8ff',dark='#32375c',glass='#7ce8ef',steel='#8185aa'
  const [a,b,c]=colors.map(i=>palette[i])
  function box(x,y,z,w,h,d,col,angle=0){
    const pts=[]
    for(let i=0;i<8;i++){
      const X=i&1?w/2:-w/2,Y=i&2?h/2:-h/2
      pts.push([x+X*Math.cos(angle)-Y*Math.sin(angle),y+X*Math.sin(angle)+Y*Math.cos(angle),z+(i&4?d/2:-d/2)])
    }
    for(const side of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]){
      faces.push({points:side.map(i=>pts[i]),col})
    }
  }
  const both=[-1,1]
  box(0,-.34,0,8,.58,game===0?4.6:6.4,'#7d69bd')
  box(0,-.06,0,8.03,.15,game===0?4.64:6.42,game===0?'#50c6e2':'#b49bea')
  if(!a)for(const i of both)for(const j of both)box(i*2,.1,j*1.4,.55,.22,.55,white)
  if(game===0){
    for(const i of both){
      box(i*3.3,.17,0,1.4,.36,4.58,'#7acd77')
      if(a)for(const j of both)box(i*2.5,.82,j*1.15,.48,1.64,.52,a)
    }
    if(b){
      box(0,1.64,0,7.8,.32,3,b)
      for(let i=-3;i<=3;i++)box(i,1.83,0,.52,.03,.09,white)
    }
    if(c)for(const j of both){
      for(let i=-3;i<3;i++)box(i*1.22+.61,2.52,j*1.38,.19,1.99,.18,c,i%2?-.69:.69)
      box(0,3.25,j*1.38,7.55,.22,.24,c)
    }
  }
  if(game===1){
    if(a){box(0,1.28,0,4.6,1.13,2.9,a);box(0,1.95,0,3,.32,2.55,white)}
    if(b)for(const i of both)for(const j of both){
      box(i*1.58,.8,j*1.62,1.42,1.48,.7,dark)
      box(i*1.58,.8,j*2,.8,.84,.15,b)
    }
    if(c){
      box(0,2.7,0,.4,1.5,.4,steel);box(0,3.55,0,2.25,1,1,c)
      for(const i of both){box(i*.57,3.58,.54,.65,.7,.24,dark);box(i*.57,3.6,.7,.35,.35,.12,glass)}
    }
  }
  if(game===2){
    if(a){
      for(const i of both){box(i*.72,.45,0,.81,.9,1.32,dark);box(i*1.63,1.94,0,.55,1.58,.9,a,i*.3)}
      box(0,1.87,0,2.54,2.09,1.6,a)
      box(0,1.93,.85,1.12,.63,.13,white)
    }
    if(b){
      box(0,4,0,3.46,2.02,1.76,b);box(0,4,.94,3,1.36,.22,dark)
      for(const i of both)box(i*.7,4,1.09,.43,.66,.15,glass)
    }
    if(c){box(0,5.45,0,.16,1,.16,white);box(0,5.95,0,.62,.62,.62,c)}
  }
  if(game===3){
    if(a){
      for(const i of both)box(i*1.24,1,0,.65,2.05,.74,a,i*.35)
      box(0,.63,0,1.52,1.25,1.5,dark)
    }
    if(b){box(0,2.88,0,2.02,3.35,2.02,b);box(0,3.11,1.04,1.26,1.26,.2,white);box(0,3.11,1.2,.92,.92,.17,glass)}
    if(c)for(let i=0;i<5;i++)box(0,4.72+i*.34,0,2-i*.38,.36,2-i*.38,c)
  }
  if(game===4){
    if(a)box(0,.26,0,6,.5,4.9,a)
    if(b){
      box(0,1.87,0,5.12,2.78,4,b)
      box(0,1.69,2.03,1.1,2.32,.14,dark)
      for(const i of both)box(i*1.55,2.12,2.05,1.13,1.24,.13,glass)
    }
    if(c)for(const i of both){
      box(i*1.45,4,0,3.54,.25,4.8,c,-i*.52)
      for(const j of both)box(i*1.56,4.21,j*1.08,2.75,.14,1.92,'#285697',-i*.52)
    }
  }
  const w=canvas.width,h=canvas.height,scale=Math.min(w/11.1,h/9.5)
  const frameImage=ctx.createImageData(w,h)
  const rgba=new Uint32Array(frameImage.data.buffer),depth=new Float32Array(w*h)
  // Project a face to a parallelogram. Its two local coordinates give the
  // interpolated depth even where long pieces intersect or overlap.
  function draw(){
    rgba.fill(0)
    depth.fill(-Infinity)
    for(const f of faces){
      const p=f.points.map(([x,y,z])=>{
        const X=x*Math.cos(yaw)+z*Math.sin(yaw),Z=z*Math.cos(yaw)-x*Math.sin(yaw)
        const Y=y-(game===0?1.55:2.55)
        return [w/2+X*scale,h/2+(Z*Math.sin(tilt)-Y*Math.cos(tilt))*scale,Z*Math.cos(tilt)+Y*Math.sin(tilt)]
      })
      const [v,q,,r]=p,ux=q[0]-v[0],uy=q[1]-v[1],vx=r[0]-v[0],vy=r[1]-v[1]
      const det=ux*vy-uy*vx
      if(det>=-.01)continue
      const uz=q[2]-v[2],vz=r[2]-v[2]
      const nx=(uy*vz-uz*vy)*scale,ny=(uz*vx-ux*vz)*scale
      const shade=.83+.26*(ny+.5*nx)/Math.hypot(nx,ny,det)
      const [red,green,blue]=f.col.slice(1).match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*shade)))
      const fill=red|(green<<8)|(blue<<16)|0xff000000
      const xs=p.map(pt=>pt[0]),ys=p.map(pt=>pt[1])
      const start=Math.max(0,Math.floor(Math.min(...xs))),end=Math.min(w,Math.ceil(Math.max(...xs)))
      const bottom=Math.min(h,Math.ceil(Math.max(...ys)))
      for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<bottom;y++){
        let u=((start-v[0])*vy-(y-v[1])*vx)/det
        let d=((y-v[1])*ux-(start-v[0])*uy)/det
        for(let x=start;x<end;x++,u+=vy/det,d-=uy/det){
          if(u<0||u>1||d<0||d>1)continue
          const i=y*w+x,z=v[2]+u*uz+d*vz
          if(z>=depth[i]){rgba[i]=fill;depth[i]=z}
        }
      }
    }
    ctx.putImageData(frameImage,0,0)
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY];spinning=false}
  canvas.onpointermove=e=>{
    if(!last)return
    yaw+=(e.clientX-last[0])*.014
    tilt=Math.max(.12,Math.min(1.1,tilt+(e.clientY-last[1])*.01))
    last=[e.clientX,e.clientY];draw()
  }
  canvas.onlostpointercapture=()=>{last=null}
  canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){spinning=false;yaw+=e.key==='ArrowLeft'?-.2:.2;draw()}}
  let prev=0
  function frame(t){
    if(!canvas.isConnected||!spinning)return
    if(t-prev>33){yaw+=.006;prev=t;draw()}
    requestAnimationFrame(frame)
  }
  draw()
  requestAnimationFrame(frame)
}
