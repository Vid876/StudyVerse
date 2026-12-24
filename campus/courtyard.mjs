// A 1200 × 750 courtyard. Each building's local origin is the doorstep.
// Shared SVG symbols keep the scenery independent of device pixel density.
const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
const use=(id,x=0,y=0,s=1)=>`<use href="#quad-${id}" transform="translate(${x} ${y}) scale(${s})"/>`
const line=(d,color,width=1)=>`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
const gradient=(id,top,bottom)=>`<linearGradient id="quad-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`
const sunlit='#fff0ca', stone='#cfaa86', ink='#283b50'
function definitions(){
  return `<defs>
    ${gradient('sky','var(--zenith)','var(--horizon)')}
    ${gradient('tiles','var(--path-top)','var(--path-foot)')}
    ${gradient('lawn','var(--grass-top)','var(--grass-foot)')}
    ${gradient('glass','var(--pane-top)','var(--pane-foot)')}
    ${gradient('steel','#81b5bc','#3c5784')}
    ${gradient('water','#2293ae','#8cede0')}
    ${gradient('roof','#516789','#27365c')}
    ${gradient('copper','#faab66','#b75232')}
    ${gradient('rose','#ff9386','#bc4166')}
    ${gradient('dome','#8dd8dd','#23789b')}
    <radialGradient id="quad-glow"><stop stop-color="#fff6a2" stop-opacity=".95"/><stop offset="1" stop-color="#ffd574" stop-opacity="0"/></radialGradient>
    <pattern id="quad-brick" width="24" height="12" patternUnits="userSpaceOnUse">
      ${line('M0 0H24M0 6H24M6 0v6m12 0v6','#ffe0ab70',1.4)}
    </pattern>
    <pattern id="quad-paving" width="76" height="40" patternUnits="userSpaceOnUse" patternTransform="skewX(-7)">
      <path d="M0 0h28v20H0zm38 20h18v20H38z" fill="#fff" opacity=".09"/>
      ${line('M0 0H76M0 20H76M23 0v20m38 0v20','#86512820',1.5)}
      ${line('M0 2H76M0 22H76','#fff3',1.5)}
    </pattern>
    <g id="quad-arch">
      <path d="M-14 0v-34a14 14 0 0 1 28 0V0" fill="#8e6b61"/>
      <path d="M-12 -2v-32a12 12 0 0 1 24 0V-2Z" fill="url(#quad-glass)" stroke="${sunlit}" stroke-width="3"/>
      <path d="M-10-29L9-40l1 7-20 13z" fill="#fff" opacity=".23"/>
      ${line('M0-46V0M-12-30H12M-12-15H12',sunlit,2.3)}
      <path d="M-16-3H16V2H-16Z" fill="${sunlit}"/>
    </g>
    <g id="quad-post">
      <path d="M-8 0V-6H-5V-68H-8V-74H8V-68H5V-6H8V0" fill="${sunlit}"/>
      ${line('M3-67V-5M-7-67H7M-7-3H7',stone,2)}
    </g>
    <g id="quad-portal">
      <path d="M-30-9V-47a30 30 0 0 1 60 0V-9" fill="#a4755b"/>
      <path d="M-25-8V-47a25 25 0 0 1 50 0V-8" fill="var(--entrance)" stroke="${sunlit}" stroke-width="5"/>
      ${line('M-22-45H22M0-68V-9M-16-61L0-46L16-61','#cf955f',2)}
      <path d="M-18-40h13v25h-13zm23 0h13v25H5z" fill="#fff" opacity=".12"/>
      <circle cx="-5" cy="-27" r="2" fill="#ffce78"/><circle cx="5" cy="-27" r="2" fill="#ffce78"/>
      <path d="M-41-11H41L53 3H-53Z" fill="${sunlit}"/>
      ${line('M-44-8H44M-49-3H49M-53 2H53',stone,2.5)}
    </g>
    <g id="quad-tree">
      <ellipse rx="50" ry="11" cx="10" fill="#153b3933"/>
      <path d="M-6 0L-3-37L-26-64L-2-45L4-86L5-55L28-76L5-46L7 0" fill="#7e5440"/>
      <path d="M-4-6L-2-33L0-4" fill="#d59859"/>
      <g fill="currentColor">
        <path d="M-34-45Q-57-50-43-78Q-54-97-29-112Q-27-139 3-135Q28-143 35-110Q58-102 44-77Q62-51 32-42Q9-25-10-40Q-26-31-34-45Z"/>
        <path d="M-44-58Q-25-55-27-79Q-5-59 4-84Q31-72 36-102L44-77Q62-51 32-42Q9-25-10-40Q-26-31-34-45Z" fill="#153842" opacity=".26"/>
        <path d="M-41-80Q-50-100-26-111Q-19-141 9-131Q24-131 29-113Q9-126 2-108Q-16-111-17-91Q-28-98-41-80M-20-69Q-23-85-6-82Q-12-78-20-69" fill="#fff49e" opacity=".45"/>
        <path d="M-33-64l-6-6 10 2m37 7l5-9 7 4m-4-30 7-8 4 10" fill="#fffaaf" opacity=".6"/>
      </g>
    </g>
    <g id="quad-pine">
      <ellipse rx="27" ry="8" fill="#1730333b"/>
      <path d="M-3 0H3V-45H-3Z" fill="#925836"/>
      <path d="M0-126L-19-81H-12L-26-50H-17L-33-15Q0-5 33-15L17-50H26L12-81H19Z" fill="#226956"/>
      <path d="M0-126L-19-81H-12L-26-50H-17L-33-15L1-45L-6-44L4-78L-3-74Z" fill="#6aa757"/>
    </g>
    <g id="quad-bed">
      <ellipse rx="50" ry="8" fill="#4b543540"/>
      <path d="M-43-12H43L39 0H-39Z" fill="${stone}"/>
      <path d="M-45-10Q-51-29-34-26Q-23-42-7-28Q5-40 16-27Q42-39 46-10Z" fill="#37734a"/>
      <path d="M-45-11Q-39-29-18-20Q-12-33 1-20Q24-35 43-13" fill="#83ad4d"/>
      ${repeat(9,i=>`<circle cx="${i*9-36}" cy="${-15-i*7%12}" r="3.4" fill="${['#fff2ab','#ff8879','#ffce41'][i%3]}"/>`)}
      ${line('M-45-9H45',sunlit,4)}
    </g>
    <g id="quad-lamp">
      <ellipse cx="6" rx="13" ry="4" fill="#37454255"/>
      <path d="M-7 0V-6H-3V-44L-9-61L0-72L9-61L3-44V-6H7V0" fill="${ink}"/>
      <path d="M-6-59H6L3-47H-3Z" fill="#ffe68c"/>
      <circle cy="-53" r="48" fill="url(#quad-glow)" opacity="var(--lamp-glow)"/>
    </g>
    <g id="quad-bench">
      <ellipse cy="3" rx="49" ry="7" fill="#68422c28"/>
      ${line('M-31 0v-25M31 0v-25',ink,5)}
      <path d="M-41-30H41V-17H-41ZM-41-15H41L45-7H-45Z" fill="#c06f41"/>
      ${line('M-40-28H40M-40-21H40M-43-12H43','#ffbc71',3)}
      ${line('M-44-6H44','#7a4b38',3)}
    </g>
    <g id="quad-cloud" fill="#fff" opacity=".88">
      <path d="M0 0Q1-17 26-15Q48-63 78-33Q99-39 115-12Q145-19 156 0Z"/>
      <ellipse cx="66" cy="7" rx="43" ry="2" opacity=".6"/>
    </g>
  </defs>`
}

// Columns and window bays are shared, but each hall has its own silhouette.
function tower(now){
  return `<path d="M-42-80V-175H42V-80" fill="#f8dec2"/>
    <path d="M32-80V-175H42V-80M-42-175H42V-166H-42" fill="${stone}"/>
    <path d="M-50-176L-20-212H20L50-176Z" fill="url(#quad-roof)"/>
    <path d="M-50-176L-20-212H-10L-26-176Z" fill="#8ea4bf"/>
    ${line('M-46-175H46M-42-110H42',sunlit,6)}
    ${line('M0-212V-239',ink,3)}
    <path class="campusFlag" d="M1-238Q15-246 38-236L28-230L38-221Q19-228 1-221Z" fill="#e64c49"/>
    <g transform="translate(0 -145) scale(.82)">
    <circle r="27" fill="#fbc976" stroke="#67462c" stroke-width="3"/>
    <circle r="23" fill="#fff6de"/>
    <g stroke="${ink}" stroke-linecap="round">
      ${repeat(12,i=>`<path d="M0-21v3" transform="rotate(${30*i})" stroke-width="2"/>`)}
      <path id="quadHour" d="M0 0V-11" stroke-width="4" transform="rotate(${now.getHours()*30+now.getMinutes()/2})"/>
      <path id="quadMinute" d="M0 0V-17" stroke-width="2.5" transform="rotate(${now.getMinutes()*6})"/>
      <circle r="2" fill="#b45431"/>
    </g></g>`
}

function facade(i,now){
  const walls=['#aec9d1','#cc7250','#f2cfaa','#b9e0d8','#f0c48d','#ffd5a6']
  const roofs=['steel','copper','roof','dome','copper','rose']
  const modern=i===3||i===0
  const windows=repeat(2,side=>`<g transform="scale(${side?-1:1} 1)">
    ${modern?`<rect x="54" y="-104" width="85" height="84" fill="url(#quad-glass)" stroke="#f6f2dc" stroke-width="5"/>
      <path d="M55-58L118-102H137L55-39M93-22L137-52V-46L101-22" fill="#fff" opacity=".24"/>
      ${line('M55-66H137M82-104V-20M111-104V-20','#efe7ce',4)}`:
     [75,113].map(x=>use('arch',x,-20,.88)+use('arch',x,-68,.88)).join('')}
    <path d="M132-109H145V-12H132Z" fill="${sunlit}"/>
    ${line('M144-108V-16M132-60h13',stone,3)}
    </g>`)
  const dome=i===3||i===4
  let crown=''
  if(i===2)crown=tower(now)
  if(dome)crown=`<g transform="translate(0 -136) scale(${i===4 ? .68 : 1})">
    <path d="M-85 0A85 69 0 0 1 85 0Z" fill="url(#quad-${roofs[i]})" stroke="${sunlit}" stroke-width="5"/>
    ${line('M-52 0Q-50-63 0-69Q50-63 52 0M-18 0Q-17-64 0-69Q17-64 18 0M-75-32Q0-49 75-32','#ffedce',4)}
    ${line('M0-68V-87','#a67738',5)}<circle cy="-88" r="6" fill="#ffce60"/>
    <path d="M-91-4H91V8H-91Z" fill="${sunlit}"/>
  </g>`
  if(i===1||i===5)crown=`<path d="M-109-135V-178H-90V-135M90-135V-178H109V-135" fill="#bc6144"/>
    ${line('M-113-177H-86M86-177H113',sunlit,7)}
    <path d="M-49-87V-143L0-186L49-143V-87" fill="${walls[i]}"/>
    <path d="M-64-134L0-193L64-134" fill="none" stroke="${sunlit}" stroke-width="11"/>
    <path d="M-64-139L0-198L64-139" fill="none" stroke="${i===1?'#8b4232':'#bf4368'}" stroke-width="6"/>
    <circle cy="-141" r="20" fill="url(#quad-glass)" stroke="${sunlit}" stroke-width="5"/>
    ${line('M0-158V-124M-17-141H17',sunlit,3)}`
  if(i===0)crown=`<path d="M-90-122L-65-176H65L90-122" fill="#334666" stroke="#d9f5ee" stroke-width="5"/>
    <path d="M-64-136H64L54-164H-54Z" fill="#5376ab"/>
    ${line('M-35-137L-28-163M35-137L28-163M0-137V-163M-57-150H57','#9fdedc',2)}
    <rect x="-50" y="-140" width="100" height="43" rx="9" fill="#183755" stroke="#a9d7dc" stroke-width="4"/>
    ${line('M-16-128L-29-118L-16-109M16-128L29-118L16-109M5-132L-5-106','#73faff',5)}`
  const canopy=i===5?repeat(2,j=>`<g transform="translate(${j?60:-129} -73)">
    ${repeat(7,k=>`<path d="M${k*10} 0h10v16q-5 9-10 0Z" fill="${k%2?'#fff4d3':'#df4863'}"/>`)}
    </g>`):''
  return `<path d="M-137-14H137L181 21L-110 11Z" fill="#645032" opacity=".23"/>
    <rect x="-146" y="-117" width="292" height="106" fill="${walls[i]}"/>
    ${i===1?'<rect x="-146" y="-117" width="292" height="106" fill="url(#quad-brick)"/>':''}
    <path d="M-146-114H146V-90L-146-104Z" fill="#422f4529"/>
    <path d="M-156-118L-118-159H118L156-118Z" fill="url(#quad-${roofs[i]})"/>
    <path d="M-156-118L-118-159H-82L-102-118Z" fill="#fff" opacity=".2"/>
    <path d="M156-118L118-159H82L102-118Z" fill="#132342" opacity=".22"/>
    ${line('M-135-141H135M-145-131H145M-120-151H120','#fff3',2)}
    ${line('M-152-116H152M-150-13H150',sunlit,7)}
    ${windows}${canopy}
    ${crown}
    <rect x="-51" y="-97" width="102" height="87" fill="${modern?'#729196':'#dbab7c'}"/>
    ${use('post',-42,-12,1.09)}${use('post',42,-12,1.09)}
    ${i===0?'<path d="M-59-100H59V-88H-59Z" fill="#def6f2"/>':`<path d="M-65-91L0-122L65-91Z" fill="${stone}" stroke="${sunlit}" stroke-width="6"/>
    <path d="M-37-97L0-114L37-97Z" fill="#cc935e"/>
    ${i===3?line('M0-114V-95M-10-105H10','#fffcdf',6):'<circle cy="-104" r="6" fill="#ffe6a5"/>'}`}
    ${use('portal')}
    ${use('bed',-101,-4,.91)}${use('bed',101,-4,.91)}`
}

function fountain(){
  return `<g transform="translate(166 405) scale(1.1)">
      <ellipse rx="69" ry="28" fill="#996c4d"/>
      <ellipse cy="-8" rx="69" ry="28" fill="#fff1d9"/>
      <ellipse cy="-9" rx="61" ry="22" fill="url(#quad-water)"/>
      <ellipse class="waterRing" cy="-9" rx="43" ry="15" fill="none" stroke="#dbfffd" stroke-width="2"/>
      <path d="M-17-7L-7-29H7L17-7Q0 0-17-7" fill="#edbe86"/>
      <path d="M-28-42Q0-8 28-42Z" fill="#cf9f70"/>
      <ellipse cy="-42" rx="29" ry="8" fill="#fff3d2"/>
      <ellipse cy="-43" rx="25" ry="5" fill="#73d3dd"/>
      <path class="jets" d="M0-44Q-21-105-25-45M0-44Q21-105 25-45M0-43V-89M-23-43Q-43-47-44-10M23-43Q43-47 44-10" fill="none" stroke="#edfefe" stroke-width="4" stroke-linecap="round"/>
    </g>`
}

function plaza(){
  return `<rect y="239" width="1200" height="511" fill="url(#quad-tiles)"/>
    <rect y="239" width="1200" height="511" fill="url(#quad-paving)"/>
    ${line('M0 302H1200M0 309H1200M0 491H1200M0 498H1200','#bb905764',3)}
    <g transform="translate(600 410) scale(1 .53)" fill="none" stroke="#bc8e50" opacity=".67">
      <circle r="170" stroke-width="3"/><circle r="161" stroke-width="7"/><circle r="131" stroke-width="2"/>
      ${repeat(32,i=>`<path transform="rotate(${i*11.25})" d="M0-141l5-6-5-7-5 7Z" fill="#bc8e50"/>`)}
      ${repeat(8,i=>`<g transform="rotate(${i*45})"><path d="M0 0L-25-47L0-${i%2?90:128}L25-47Z" fill="#ffebbc"/><path d="M0 0V-${i%2?90:128}L25-47Z" fill="#c3965d"/></g>`)}
    </g>
    ${repeat(2,side=>`<g transform="translate(${side?1200:0} 0) scale(${side?-1:1} 1)">
      <rect x="-90" y="325" width="408" height="149" rx="74" fill="url(#quad-lawn)" stroke="#fff1cf" stroke-width="9"/>
      <ellipse cx="167" cy="408" rx="87" ry="43" fill="#ddb582" stroke="#ffe5b3" stroke-width="4"/>
      ${use('bench',261,462,.87)}${use('bench',261,372,.87)}
      ${use('lamp',302,398,.89)}${fountain()}
      ${use('bed',58,463)}${use('bed',51,348)}
    </g>`)}
    ${[210,600,984].map(x=>`<rect x="${x-165}" y="513" width="330" height="171" rx="45" stroke="#fff4d4" stroke-width="8" fill="url(#quad-lawn)"/>`).join('')}`
}

function landscape(){
  return `<rect width="1200" height="260" fill="url(#quad-sky)"/>
    <circle cx="849" cy="65" r="120" fill="url(#quad-glow)" opacity=".75"/>
    <circle class="daySun" cx="849" cy="65" r="30" fill="#fffad5"/>
    <g class="afterDark">
      <path d="M849 35a30 30 0 1 0 30 30a25 25 0 0 1-30-30Z" fill="#fffad5"/>
      ${repeat(36,i=>`<circle class="twinkle" cx="${(i*109)%1200}" cy="${12+(i*71)%92}" r="${i%3+1}" fill="#fff9c4"/>`)}
    </g>
    <g class="clouds">${use('cloud',35,53,.9)}${use('cloud',367,83,.72)}${use('cloud',864,97,1.05)}${use('cloud',1080,60,.64)}</g>
    <g class="swallows" fill="none" stroke="var(--birds)" stroke-width="3.5" stroke-linecap="round">
      <path d="M326 54q10-3 16 7q4-12 14-13M365 38q7-2 12 5q3-9 11-10M380 61q6-2 10 5q3-8 9-9"/>
    </g>
    <path d="M0 120Q120 21 272 129Q310 149 429 96Q520 37 632 137Q740 72 844 131Q908 68 974 95Q1102 18 1200 85V260H0Z" fill="var(--hills)"/>
    <path d="M0 182Q71 55 214 134Q342 70 481 135Q589 178 719 114Q790 86 918 131Q1109 65 1200 114V258H0Z" fill="var(--ridge)"/>
    <g class="treeline">
      ${repeat(34,i=>`<g color="${['#428453','#71a449','#378464','#8bb653'][i%4]}">${use('tree',i*37,211+i%3*14,.58+(i%5)*.079)}</g>`)}
      <path d="M0 189H1200V248H0Z" fill="#639749"/>
    </g>`
}

function garden(){
  const tree=(x,y,s,c)=>`<g color="${c}">${use('tree',x,y,s)}</g>`
  return `${tree(27,252,1.37,'#e99091')}${tree(401,227,.88,'#70a444')}
    ${tree(795,241,1.01,'#ef9a8a')}${tree(1174,263,1.42,'#78b342')}
    ${[74,430,767,1137].map(x=>use('pine',x,256,.95)).join('')}
    ${[43,427,769,1153].map(x=>use('lamp',x,281,.94)).join('')}
    ${tree(16,413,1.45,'#7fae37')}${tree(1188,422,1.38,'#ec8a80')}
    ${tree(-8,467,.82,'#3d9654')}${tree(1185,476,.78,'#549744')}
    ${[106,345,480,731,864,1092].map(x=>use('pine',x,582,x%2 ? .92 : 1.04)).join('')}
    ${[71,320,465,738,855,1125].map((x,i)=>tree(x,617,.92,i%2?'#679f40':'#ed9390')).join('')}`
}

// One shared light switch changes palette, window tint and lamplight.
export function courtyard(doors,now=new Date()){
  const centers=doors.map(([i,x,y])=>[i,x*12,y*7.5])
  return `<svg class="quadScene" viewBox="0 0 1200 750" preserveAspectRatio="none" aria-hidden="true">
    ${definitions()}${landscape()}
    <g class="grounds">
      ${plaza()}${garden()}
      ${centers.map(([i,x,y])=>`<g class="building" data-building="${i}" transform="translate(${x} ${y})">${facade(i,now)}</g>`).join('')}
      ${[48,373,439,762,827,1140].map(x=>use('lamp',x,689,.86)).join('')}
      ${[0,1200].map(x=>`<g color="#65a53c">${use('tree',x,628,1.15)}</g>`).join('')}
      ${repeat(12,i=>use('bed',12+Math.floor(i/2)*196+(i%2)*34,753,.69))}
    </g>
    ${repeat(9,i=>`<g transform="translate(${15+i*137} ${i%2?220:280})"><path class="petal" style="animation-delay:-${i*1.3}s" d="M0 0Q-4-10 10-9Q11 1 0 0" fill="${i%2?'#ffbeb0':'#fff3a5'}"/></g>`)}
  </svg>`
}
