'use strict'
// One deterministic generator per subject. The same ID produces the same prompt
// for the server and the browser. The draw state is separate from the content.
const Curriculum=(()=>{
  const size=120
  const levels=['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12','College & graduation','JEE','NEET','Government exams']
  const valid=g=>Number.isInteger(g)&&g>=6&&g<6+levels.length
  const lengths=[3,5,10,20,50,100,120]
  const fromGrade=s=>levels.indexOf(s)<0?13:levels.indexOf(s)+6
  const levelName=g=>levels[g-6]
  const courses={14:[2,7,9,1],15:[3,7,2],16:[4,11,10,8,1]}
  function shuffle(items){
    const a=items.slice()
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  // Most numerical and code questions come in families of ten. Spread
  // variants of a calculation across the deck so the next prompt feels new.
  function spread(items,previous){
    const groups=new Map(),result=[]
    for(const id of items){
      const family=Math.floor(id/10)
      if(!groups.has(family))groups.set(family,[])
      groups.get(family).push(id)
    }
    while(groups.size){
      const keys=shuffle([...groups.keys()])
      if(keys.length>1&&keys[0]===Math.floor(previous/10))keys.push(keys.shift())
      for(const key of keys){
        const variants=groups.get(key)
        previous=variants.pop()
        result.push(previous)
        if(!variants.length)groups.delete(key)
      }
    }
    return result
  }
  // A full cycle is a permutation. Keep the previous tail away from the
  // beginning of the new cycle, even when a round crosses that boundary.
  function draw(state,n,count=size){
    if(!Number.isInteger(n)||n<1||n>count)throw RangeError('Invalid draw size')
    const ids=[]
    if(!Array.isArray(state.order)||state.order.length!==count||
      new Set(state.order).size!==count||!state.order.every(i=>Number.isInteger(i)&&i>=0&&i<count)||
      !Number.isInteger(state.pos)||state.pos<0||state.pos>count){
      state.order=shuffle(Array.from({length:count},(_,i)=>i))
      if(count===size)state.order=spread(state.order)
      state.pos=0
    }
    while(ids.length<n){
      if(state.pos===count){
        // The prefix may only use items already seen before this round.
        const old=state.order,cut=count-ids.length
        const prefix=old.slice(0,cut),half=Math.floor(prefix.length/2)
        state.order=[]
        for(const part of [prefix.slice(0,half),prefix.slice(half),old.slice(cut)]){
          const group=shuffle(part)
          const prev=state.order.at(-1)??old.at(-1)
          if(count===size)state.order.push(...spread(group,prev))
          else state.order.push(...group)
        }
        if(state.order[0]===old[0]&&half>1)[state.order[0],state.order[1]]=[state.order[1],state.order[0]]
        state.pos=0
      }
      ids.push(state.order[state.pos++])
    }
    return ids
  }
  function number(text,answer,why,code,other=[]){
    const delta=Math.max(1,Math.floor(Math.abs(answer)/5))
    const choices=[...new Set([answer,...other,answer+1,answer-1,answer+delta,answer-delta,answer+2,answer+3])].slice(0,4)
    return [text,...choices.map(String),why,code]
  }
  const pairList=text=>text.trim().split('\n').map(line=>line.split('|'))
  // Each row identifies one distinct concept. Introductory and advanced sets
  // have a common foundation and different extensions.
  const facts={
    3:pairList(`Root|anchors a plant and absorbs water from soil
Stomata|tiny pores on leaves used in gas exchange
Petal|often brightly coloured part of a flower
Seed|contains a young plant and a protective coat
Stem|supports leaves and connects them to the roots
Herbivore|animal that eats plant material
Carnivore|animal whose diet consists mainly of other animals
Omnivore|animal that eats both plants and animals
Habitat|natural home of an organism
Skeleton|supporting framework of bones
Joint|place where bones meet
Muscle|tissue that contracts to produce movement
Heart|pumps blood through the body
Lungs|organs that exchange gases with the air
Kidneys|filter blood to form urine
Skin|outer protective covering of the body
Small intestine|where most digested nutrients are absorbed
Stomach|muscular organ that churns food with digestive juices
Enamel|hard outer layer on a tooth crown
Pupil|opening in the iris through which light enters
Chlorophyll|green pigment that absorbs light in plants
Photosynthesis|process that uses light to make sugars
Transpiration|loss of water vapour from a plant
Pollination|transfer of pollen to a stigma
Germination|first growth of a plant from its seed
Producer|organism that makes its own food in a food chain
Decomposer|organism that breaks down dead matter
Ecosystem|community of organisms interacting with its physical surroundings
Adaptation|inherited feature that helps survival or reproduction
Predator|animal that hunts another animal for food
Cell|basic structural unit of life
Tissue|group of cells working together on a function
Organ|body structure made of tissues working together
Nucleus|compartment containing most DNA in a typical animal cell
Cell membrane|selectively controls what enters and leaves a cell
Cell wall|rigid outer support of a plant cell
Chloroplast|plant cell compartment where photosynthesis occurs
Vacuole|large fluid-filled compartment that helps a plant cell stay firm
Cytoplasm|material inside a cell outside its nucleus
Mitochondrion|organelle that produces most ATP in aerobic human cells
Xylem|conducts water and minerals from roots
Phloem|transports sugars from sources to sinks in plants
Guard cells|regulate the opening of a stoma
Alveoli|tiny air sacs in lungs where gases are exchanged
Capillary|small blood vessel with a thin wall for exchange
Platelets|blood fragments involved in clotting
Haemoglobin|oxygen-carrying protein in red blood cells
Diaphragm|muscle below the lungs that flattens during inhalation
Neuron|cell specialised for transmitting nerve signals
Tendon|connects a muscle to a bone
Ligament|connects bone to bone at a joint
Ribosome|site of protein synthesis
Golgi apparatus|modifies and sorts proteins for delivery
Lysosome|compartment that digests worn-out cellular material
DNA|molecule that stores genetic information in human cells
Allele|alternative form of a gene
Genotype|genetic constitution of an organism
Phenotype|observable traits influenced by genes and environment
Osmosis|net movement of water through a selectively permeable membrane
Mitosis|nuclear division that usually preserves chromosome number`),
    4:pairList(`New Delhi|capital of India
Rajasthan|largest Indian state by area
Goa|smallest Indian state by area
Jaipur|capital of Rajasthan
Bhopal|capital of Madhya Pradesh
Patna|capital of Bihar
Guwahati|Assam city on the Brahmaputra known for Kamakhya Temple
Lucknow|capital of Uttar Pradesh
Mumbai|capital of Maharashtra
Chennai|capital of Tamil Nadu
Bengaluru|capital of Karnataka
Kolkata|capital of West Bengal
Chandigarh|shared capital of Punjab and Haryana
Bhubaneswar|capital of Odisha
Gandhinagar|capital of Gujarat
Ranchi|capital of Jharkhand
Shimla|summer capital of Himachal Pradesh
Panaji|capital of Goa
Dispur|capital of Assam
Thiruvananthapuram|capital of Kerala
15 August 1947|date of Indian independence
26 January 1950|date the Constitution of India came into force
26 November 1949|date the Constituent Assembly adopted the Constitution
Preamble|opening statement of the Constitution's ideals
Lok Sabha|House of the People
Rajya Sabha|Council of States
Supreme Court|highest court in India
Gram Sabha|assembly of registered voters in a village panchayat area
Universal adult suffrage|principle of voting rights for all eligible adult citizens
Secret ballot|method that keeps each voter's choice private
Federalism|division of powers between national and regional governments
Secularism|principle of equal treatment of religions by the state
Republic|system with a non-hereditary head of state
Democracy|system in which people choose their representatives
Legislature|branch of government that makes laws
Judiciary|branch of government that interprets laws
Executive|branch of government that implements laws
Census|official count of a population
B. R. Ambedkar|chairman of the Constitution's Drafting Committee
Rajendra Prasad|first President of India
Part III|part of the Constitution on Fundamental Rights
Part IV|part on Directive Principles of State Policy
Part IVA|part on Fundamental Duties
Article 14|equality before the law
Article 17|abolition of untouchability
Article 21A|right to education for children aged six to fourteen
Article 32|constitutional remedies through the Supreme Court
Article 51A|list of Fundamental Duties
Article 324|superintendence of elections by the Election Commission
Article 368|constitutional amendment procedure
Seventh Schedule|Union, State and Concurrent Lists
Eighth Schedule|recognised scheduled languages
Tenth Schedule|provisions relating to disqualification on grounds of defection
Eleventh Schedule|subjects associated with Panchayats
Twelfth Schedule|subjects associated with Municipalities
73rd Amendment|constitutional recognition of Panchayats under Part IX
74th Amendment|constitutional framework for Municipalities under Part IXA
Question Hour|parliamentary period for members to seek answers from ministers
Money Bill|bill defined by Article 110
Vice-President of India|ex officio chairperson of the Rajya Sabha`),
    5:pairList(`Active recall|close the book and answer from memory
Spaced practice|review a topic again after increasing intervals
Self-check|compare your work with an answer key
Clarifying question|ask which step a classmate meant
Turn-taking|give each teammate a chance to speak
Paraphrasing|repeat an idea using different words
Example|show a specific case of a general rule
Counterexample|show one case that disproves a general claim
Estimate|predict a rough answer before calculating
Unit check|make sure a length is in metres rather than seconds
Diagram|show relationships with labelled shapes and arrows
Timeline|arrange events in chronological order
Checklist|tick off tasks as they are completed
Summary|give the main ideas in a short form
Glossary|collect key words with their meanings
Flashcard|put a question on one side and its answer on the other
Time limit|decide when to stop a practice round
Break|step away briefly between two focused sessions
Priority|decide which task deserves attention first
Distraction control|silence unnecessary alerts while working
Error log|record incorrect answers and their causes
Worked example|study a solution with each step shown
Peer teaching|explain a new concept to another learner
Specific feedback|point to the exact step someone could improve
Evidence|support a claim with observations or data
Question prompt|give a classmate a starting question
Goal|state what you aim to accomplish
Prediction|say what you expect to happen before a demonstration
Reflection|consider what went well after a lesson
Revision plan|schedule topics to revisit before an exam
Practice test|answer a set of sample exam questions
Mnemonic|use a memory cue such as the initials of a list
Grouping|sort related ideas into categories
Outline|arrange headings and subheadings before writing
Comparison|describe similarities and differences
Analogy|explain an unfamiliar idea through a familiar one
Mind map|branch related ideas from a central topic
Proofreading|check a final draft for small writing errors
Brainstorming|list possible approaches before evaluating them
Source check|verify who produced information and when
Interleaving|mix different kinds of problems in one practice set
Retrieval cue|use a small hint to bring a fact back to mind
Transfer|apply a familiar method to an unfamiliar setting
Calibration|compare confidence scores with actual accuracy
Rubric|define criteria and levels for judging a piece of work
Baseline|measure performance before starting a new method
Hypothesis|propose a testable explanation
Assumption|identify what an argument takes for granted
Citation|credit the source of an idea in your writing
Synthesis|combine insights from several texts into one account
Decomposition|split a complex task into simpler subproblems
Constraint|state a condition that a solution must satisfy
Debugging|find and correct the cause of a program error
Boundary test|try an input at the edge of an allowed range
Peer review|ask a colleague to evaluate an early draft
Rebuttal|respond to a specific argument with reasons
Consensus|reach a position the group can accept
Facilitation|guide the process of a group discussion
Metacognition|monitor how you think and learn
Prerequisite|identify what must be understood before a new topic`)
  }
  function concept(topic,g,n){
    // Three different retrieval tasks per concept, with related distractors.
    const start=Math.min(20,Math.max(0,(g-6)*4))
    const rows=facts[topic].slice(start,start+40)
    const k=n%40, [word,meaning]=rows[k]
    const near=[1,3,6].map(j=>rows[(k+j)%40])
    const why=`${word} — ${meaning}.`
    if(n<40)return [`Which term matches “${meaning}”?`,word,...near.map(r=>r[0]),why]
    if(n<80)return [`Choose the best description of “${word}”.`,meaning,...near.map(r=>r[1]),why]
    const other=rows[(k+9)%40]
    return [`Which pair fits these clues in order? 1. ${meaning}. 2. ${other[1]}.`,
      `${word} / ${other[0]}`,`${other[0]} / ${word}`,`${near[1][0]} / ${other[0]}`,`${word} / ${near[2][0]}`,
      why+' '+other.join(' — ')+'.']
  }
  const verbs=pairList(`go|went|gone
see|saw|seen
write|wrote|written
eat|ate|eaten
do|did|done
give|gave|given
take|took|taken
speak|spoke|spoken
choose|chose|chosen
break|broke|broken
sing|sang|sung
drink|drank|drunk
drive|drove|driven
grow|grew|grown
begin|began|begun
know|knew|known
throw|threw|thrown
fly|flew|flown
rise|rose|risen
wear|wore|worn
draw|drew|drawn
swim|swam|swum
forget|forgot|forgotten
ride|rode|ridden
fall|fell|fallen
steal|stole|stolen
hide|hid|hidden
shake|shook|shaken
blow|blew|blown
freeze|froze|frozen
tear|tore|torn
wake|woke|woken
guide|guided|guided
forgive|forgave|forgiven
shrink|shrank|shrunk
arise|arose|arisen
withdraw|withdrew|withdrawn
overcome|overcame|overcome
undertake|undertook|undertaken
rewrite|rewrote|rewritten`)
  function english(g,n){
    const i=n%30,offset=Math.min(10,(g-6)*2)
    const [base,past,part]=verbs[i+offset]
    const why=`${base} → ${past} → ${part} (base, simple past, past participle).`
    if(n<60){
      const answer=n<30?past:part
      const rest=[...new Set([base,past,part,base+'ed',base+'s',base+'ing'])].filter(x=>x!==answer)
      return [`What is the ${n<30?'simple past':'past participle'} of “${base}”?`,answer,...rest.slice(0,3),why]
    }
    const nouns=['box','key','leader','cover','list','price','colour','size','owner','weight','shape','length','handle','label','name']
    const plural=i>=15,subject=nouns[i%15]+(plural?(i===15?'es':'s'):'')
    const detail=['of the pencils','to the classrooms','of the clubs','of the notebooks','of the teams','of the tickets','of the curtains','of the posters','of the shops','of the bags','of the tiles','of the ribbons','of the doors','on the bottles','of the rivers'][i%15]
    const sentence=`The ${subject} ${g>=8?detail:plural?'in this group':'in our example'}`
    if(n<90)return [`Complete in the present tense. “${sentence} ___ unusual.”`,plural?'are':'is',plural?'is':'are','be','am',
      `The subject “${subject}” is ${plural?'plural':'singular'}, so use ${plural?'are':'is'}.`]
    return [`Which word controls the verb in “${sentence} ${plural?'have':'has'} changed”?`,subject,'changed','The',plural?'have':'has',
      `“${subject}” is the head of the subject. It determines whether to use has or have.`]
  }
  const elements=['hydrogen','helium','lithium','beryllium','boron','carbon','nitrogen','oxygen','fluorine','neon','sodium','magnesium','aluminium','silicon','phosphorus','sulfur','chlorine','argon','potassium','calcium']
  const symbols='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca'.split(' ')
  const masses=[1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35,40,39,40]
  function chemistry(g,n){
    const i=n%20,z=i+1,m=masses[i],e=elements[i],a=symbols[i],k=g-4
    const others=[1,5,9].map(j=>(i+j)%20)
    const why=`${e} has symbol ${a} and atomic number ${z}.`
    if(n<20)return [`What is the chemical symbol for ${e}?`,a,...others.map(j=>symbols[j]),why]
    if(n<40)return [`Which element has symbol ${a}?`,e,...others.map(j=>elements[j]),why]
    if(n<60)return number(`How many protons does a nucleus of ${e} contain?`,z,why+' The atomic number counts protons.')
    if(n<80)return number(`${e} has atomic number ${z}. How many electrons in ${k} neutral atoms?`,z*k,`Each neutral atom has ${z} electrons. Multiply by ${k}.`)
    if(n<100)return g<9?number(`Find the total number of protons in ${k+2} atoms of ${e} (Z = ${z}).`,(k+2)*z,`Each atom contributes ${z} protons.`):
      number(`How many neutrons in ${e}-${m} (Z = ${z})?`,m-z,`Subtract the atomic number from the mass number. ${m} − ${z} = ${m-z}.`)
    return g<9?[`Name the element with atomic number ${z}.`,e,...others.map(j=>elements[j]),why]:
      number(`How many grams are in ${k} mol of ${a} atoms using ${m} g/mol?`,m*k,`Mass = amount × molar mass = ${k} × ${m} g.`)
  }
  function coding(topic,g,n){
    const py=topic===6,i=n%10,a=i+g-3,b=2+(i+g)%6,c=a+b+1
    const A=py?'items':'a',pre=py?`items = [${a}, ${b}, ${c}]`:`int[] a = {${a}, ${b}, ${c}};`
    const print=s=>py?`print(${s})`:`System.out.println(${s});`
    const prompts=[
      g>=11?'Two names point to one collection. What is printed after the update?':'Which value is printed at the selected index?',
      g>=9?'What is the sum of the selected values?':'Apply operator precedence. What is printed?',
      g>=9?'Which value does this condition select?':'What is the output after evaluating the parentheses?',
      'What difference does this code print?',
      g>=11?'How many times does the nested loop increment s?':'What is the result of this integer division?',
      'What remainder is printed?',
      'What is the value of x after the update?',
      g>=9&&py?'How long is the repeated list?':'What string length is printed?',
      'Find the larger value first. What does the program print?',
      'What is printed after reading the last element?',
      'Trace the loop. What is the final value of s?',
      'What does the program print after doubling the second element?'
    ]
    const task=(expr,result,why,init='')=>number(prompts[Math.floor(n/10)],result,why,(init?init+'\n':'')+print(expr))
    const cases=[
      ()=>task(`${A}[${i%3}]`,[a,b,c][i%3],'Indices begin at 0. Count forward from the first item.',pre),
      ()=>task(`${a} + ${b} * ${c}`,a+b*c,'Multiply before adding.'),
      ()=>task(`(${c} + ${a}) * ${b}`,(c+a)*b,'Evaluate the parentheses first.'),
      ()=>task(`${A}[2] - ${A}[0]`,c-a,'Subtract the first value from the third.',pre),
      ()=>task(`${a*b+1} ${py?'//':'/'} ${b}`,a,'Integer division here gives the whole number of groups.'),
      ()=>task(`${a*3+b} % ${b}`,(a*3+b)%b,'The % operator gives the remainder for these positive integers.'),
      ()=>task('x',a+b,'The second line increases the old value of x.',py?`x = ${a}\nx += ${b}`:`int x = ${a};\nx += ${b};`),
      ()=>task(py?`len("study${'!'.repeat(i)}")`:`"study${'!'.repeat(i)}".length()`,5+i,'Count every letter and punctuation mark.'),
      ()=>task(py?`max(items) + ${a}`:`Math.max(${c}, ${b}) + ${a}`,c+a,'Choose the larger value before adding.',py?pre:''),
      ()=>task(py?`items[-1] + ${b}`:`a[a.length-1] + ${b}`,c+b,'Take the last element and add the indicated value.',pre),
      ()=>task('s',a*(a-1)/2,`The loop adds 0 through ${a-1}, stopping before ${a}.`,py?`s = 0\nfor i in range(${a}):\n    s += i`:`int s = 0;\nfor (int i=0; i<${a}; i++) s += i;`),
      ()=>task(py?'double(items[1]) + items[0]':`a[1] * 2 + a[0]`,2*b+a,'Double the second element and add the first.',py?pre+'\ndef double(x):\n    return x * 2':pre)
    ]
    if(g>=9){
      cases[1]=()=>task(py?'sum(items[1:])':`a[1] + a[a.length-1]`,b+c,'Only the second and third values are added.',pre)
      cases[2]=()=>task(py?`${a} if ${a}%2 == 0 else ${c}`:`${a}%2 == 0 ? ${a} : ${c}`,a%2===0?a:c,'An even value has remainder 0 when divided by 2.')
      cases[7]=()=>task(py?`len(items * ${a})`:`"quiz${'!'.repeat(i)}".substring(2).length()`,py?a*3:2+i,py?'Repeating three items multiplies the list length.':'Index 2 skips the first two characters.',py?pre:'')
    }
    if(g>=11){
      cases[0]=()=>task(`${A}[0]`,c, 'Both variables refer to the same collection.',pre+(py?`\ny = items\ny[0] = ${c}`:`\nint[] y = a;\ny[0] = ${c};`))
      cases[4]=()=>task('s',a*b,'The inner loop runs once for each pair of indices.',py?`s=0\nfor x in range(${a}):\n    for y in range(${b}):\n        s += 1`:`int s=0;\nfor(int x=0;x<${a};x++)\n  for(int y=0;y<${b};y++) s++;`)
    }
    return cases[Math.floor(n/10)]()
  }
  function maths(g,n){
    const i=n%10,a=i+g-2,b=(g+i)%6+2,c=a+b,k=Math.floor(n/10)
    const tasks=[
      [`Solve ${b}x + ${a} = ${a*b+a}.`,a,`Subtract ${a} and divide by ${b}.`],
      [`Find ${b*10}% of ${10*a}.`,a*b,`Multiply ${10*a} by ${b}/10.`],
      [`Divide ${(b+1)*a} in the ratio ${b} to 1. What is the larger share?`,b*a,`One part is ${a}. Take ${b} parts.`],
      [`Find the mean of ${a}, ${c} and ${c+b}.`,c,'The three numbers are evenly spaced.'],
      [`Find ${b}/${b+1} of ${(b+1)*c}.`,b*c,`Divide by ${b+1}, then multiply by ${b}.`],
      [`A book costs ₹${a*10}. What is the price after a ${b*10}% discount?`,a*(10-b),`Subtract ₹${a*b} from the price.`],
      [`How many full bags of ${b} can hold exactly ${a*b} marbles?`,a,'Divide total marbles by bag capacity.'],
      [`A rectangle is ${a} cm by ${b} cm. Find its perimeter in cm.`,2*c,'Double the sum of adjacent sides.'],
      [`Evaluate ${c} − ${b} + ${a} × 2.`,3*a,'Multiply before adding and subtracting.'],
      [`If y = 2x + ${b}, find y at x = ${a}.`,a*2+b,'Double x and add the constant.'],
      [`What is the least common multiple of ${a} and ${a+1}?`,a*(a+1),'Consecutive integers have no common factor above 1.'],
      [`The sum of three consecutive whole numbers is ${a*3}. Find the greatest.`,a+1,'Divide by three for the middle number, then add one.']
    ]
    if(g>=8){
      tasks[4]=[`Solve ${b}(x + ${a}) = ${b*(a+c)}.`,c,'Divide by the coefficient, then subtract the constant.']
      tasks[6]=[`Simplify (${a}² − ${b}²) / (${a} + ${b}).`,a-b,'Factor the difference of squares and cancel the sum.']
      tasks[7]=[`A line goes through (1, ${a}) and (3, ${a+2*b}). Find its slope.`,b,'Divide the change in y by the change in x.']
      tasks[8]=[`Find term 10 of the arithmetic sequence ${a}, ${c}, ${c+b}, …`,a+9*b,'Add nine common differences to the first term.']
    }
    if(g>=10){
      tasks[1]=[`Find the larger root of x² − ${a+c}x + ${a*c} = 0.`,c,`Factor as (x − ${a})(x − ${c}).`]
      tasks[5]=[`A polynomial x² + ${b}x + k vanishes at x = −${c}. Find k.`,b*c-c*c,'Substitute the given root and isolate k.']
      tasks[10]=[`Find the distance from (0, 0) to (${3*a}, ${4*a}).`,a*5,'Apply the distance formula to a scaled 3–4–5 triangle.']
    }
    if(g>=11){
      tasks[0]=[`How many pairs can be chosen from ${a} people?`,a*(a-1)/2,'Each unordered pair is counted twice in n(n−1).']
      tasks[2]=[`Find log₂(${2**a}) − log₂(${2**b}).`,a-b,'Take the difference of the two powers of 2.']
      tasks[3]=[`For f(x) = ${a}x² + ${b}x, find f′(2).`,4*a+b,'Differentiate to 2ax + b, then set x to 2.']
      tasks[9]=[`Find the determinant of [[${a}, ${b}], [1, ${c}]].`,a*c-b,'Subtract the off-diagonal product from the diagonal product.']
      tasks[11]=[`Find the sum of the first four terms of a geometric sequence starting at ${a} with ratio 2.`,15*a,'Multiply the first term by 1 + 2 + 4 + 8.']
    }
    return number(...tasks[k])
  }
  function applied(topic,g,n){
    const k=Math.floor(n/10),a=g+n%10,b=2+a%5,c=a+b
    if(topic===2){
      const rows=[
        [`Travel ${a*b} m in ${b} s. Average speed in m/s?`,a,'Divide distance by elapsed time.'],
        [`A train moves at ${a} m/s for ${b} s. Distance in metres?`,a*b,'Multiply speed by time.'],
        [`How many seconds to cover ${a*b} m at ${b} m/s?`,a,'Time equals distance divided by speed.'],
        [`A runner moves ${a*2} m east, then ${b} m west. Net displacement east in m?`,2*a-b,'Subtract the distance back from the distance forward.'],
        [`A cart moves ${a} m, then returns to the start. Total distance in m?`,2*a,'Count both legs of the trip.'],
        [`How many metres are in ${a} km?`,1000*a,'There are 1000 metres per kilometre.'],
        [`A clock ticks ${a} times per second. How many ticks in ${b} seconds?`,a*b,'Multiply the rate by the number of seconds.'],
        [`A bottle holds ${a*100} mL. Pour out ${b*10} mL. How many mL remain?`,100*a-10*b,'Subtract the amount poured out.'],
        [`A rod starts at the 3 cm mark and ends at ${a+3} cm. How long is it in cm?`,a,'Subtract the starting reading.'],
        [`The temperature rises from ${a}°C to ${c}°C. Find the rise in °C.`,b,'Final temperature minus initial temperature.'],
        [`Each sample weighs ${a} g. What is the mass in grams of ${b} samples?`,a*b,'Multiply the mass per sample by the count.'],
        [`A wheel rolls ${a} cm per turn. Turns needed to travel ${a*b} cm?`,b,'Divide total distance by distance per turn.']
      ]
      if(g>=8)rows.splice(5,7,
        [`Convert ${18*a} km/h into m/s.`,5*a,'Multiply km/h by 5/18.'],
        [`A wave repeats ${a*b} times in ${b} s. Frequency in Hz?`,a,'Cycles divided by time give frequency.'],
        [`Mass is ${a*b} g in ${b} cm³. Find density in g/cm³.`,a,'Density is mass per unit volume.'],
        [`A force of ${a*b} N acts normally on ${b} m². Pressure in Pa?`,a,'Divide normal force by area.'],
        [`A ${a} kg box accelerates at ${b} m/s². Net force in N?`,a*b,'Use F = ma.'],
        [`A ${a} N force acts along a displacement of ${b} m. Work in J?`,a*b,'For parallel vectors multiply force by displacement.'],
        [`A motor delivers ${a*b} J in ${b} s. Average power in W?`,a,'Power is work divided by time.'])
      if(g>=10)rows.splice(0,5,
        [`A ${2*b} kg cart moves at ${a} m/s. Kinetic energy in J?`,b*a*a,'Use half the mass times speed squared.'],
        [`A car accelerates uniformly from rest at 2 m/s² for ${a} s. Distance in m?`,a*a,'Use s = at²/2 from rest.'],
        [`An ideal resistor draws ${b} A at ${a*b} V. Resistance in ohms?`,a,'Ohm’s law gives R = V/I.'],
        [`A ${b} kg mass rises ${a} m. Find energy gained in J, taking g = 10 m/s².`,10*a*b,'Gravitational energy gained equals mgh.'],
        [`A ${a} kg body slows from ${c} to ${a} m/s. Magnitude of impulse in N·s?`,a*b,'Impulse is the change in momentum.'])
      return number(...rows[k])
    }
    if(topic===9){
      const angle=10+a,ratio=(p,q)=>`${p}/${q}`
      if(g>=9&&k<6){
        const x=a*a-1,y=2*a,z=a*a+1
        const ratios=[[x,z],[y,z],[x,y],[y,x],[z,y],[z,x]]
        const names=['sin','cos','tan','cot','sec','cosec']
        const terms=['opposite / hypotenuse','adjacent / hypotenuse','opposite / adjacent','adjacent / opposite','hypotenuse / adjacent','hypotenuse / opposite']
        return [`Right triangle at angle θ. Opposite ${x}, adjacent ${y}, hypotenuse ${z}. Find ${names[k]} θ.`,
          ...[0,1,2,3].map(o=>ratio(...ratios[(k+o)%6])),`Use ${terms[k]}.`]
      }
      const rows=[
        [`Two angles sum to 90°. One measures ${angle}°. Find the other in degrees.`,90-angle,'Complementary angles add to 90°.'],
        [`How many degrees complete a straight angle with ${a}°?`,180-a,'Subtract from 180°.'],
        [`Triangle angles are ${a}°, 60° and x°. Find x.`,120-a,'The interior angles sum to 180°.'],
        [`A square has side ${a} cm. Find its area in cm².`,a*a,'Square the side length.'],
        [`Find the area in cm² of a triangle with base ${a*2} cm and height ${b} cm.`,a*b,'Use half the base times the height.'],
        [`A cube has side ${a} cm. Find its volume in cm³.`,a**3,'Multiply three equal edges.'],
        [`An isosceles triangle has two angles of ${angle}°. Third angle in degrees?`,180-2*angle,'Subtract both equal angles from 180°.'],
        [`Find the remaining turn after rotating ${a*5}° of one full turn. Answer in degrees.`,360-a*5,'A full turn is 360°.'],
        [`A rectangle has area ${a*b} cm² and width ${b} cm. Length in cm?`,a,'Divide area by width.'],
        [`A square has perimeter ${a*4} cm. Side length in cm?`,a,'Divide the perimeter by four.'],
        [`A quadrilateral has three right angles and sides ${a} cm and ${b} cm meeting at one corner. Area in cm²?`,a*b,'It is a rectangle. Multiply adjacent sides.'],
        [`Find the diameter in cm of a circle with radius ${a} cm.`,a*2,'Double the radius.']
      ]
      if(g>=9)rows.splice(6,6,
        [`Evaluate ${a}(sin² θ + cos² θ).`,a,'The expression in brackets equals 1.'],
        [`If tan θ = ${a}, find sec² θ.`,a*a+1,'Use sec² θ = 1 + tan² θ.'],
        [`A pole casts a ${a} m shadow at a 45° sun elevation. Height in metres?`,a,'At 45° the rise equals the run.'],
        [`Find ${2*a} sin 30° + ${b} tan 45°.`,a+b,'Use 1/2 for the sine and 1 for the tangent.'],
        [`If sin θ = cos ${angle}° for acute θ, find θ in degrees.`,90-angle,'The angles are complementary.'],
        [`A ladder of length ${a*2} m makes a 30° angle with the ground. Vertical reach in m?`,a,'Multiply the hypotenuse by sin 30°.'])
      return number(...rows[k])
    }
    if(topic===10){
      const rows=[
        [`A map shows ${a} cm. Each cm represents ${b} km. Ground distance in km?`,a*b,'Multiply map length by the scale.'],
        [`A town has ${a*b*10} people on ${b} km². Population per km²?`,a*10,'Divide population by area.'],
        [`A village is ${a*100} m high. A hill rises ${b*10} m above it. Altitude in m?`,100*a+10*b,'Add the height to the village elevation.'],
        [`A lake is ${a} m above sea level. A trench is ${b} m below it (sea level). Vertical gap in m?`,c,'Add the distances on opposite sides of sea level.'],
        [`Rainfall was ${a} mm and ${c} mm on two days. Total in mm?`,a+c,'Add both readings.'],
        [`Two weather stations read ${a}°C and ${a+2*b}°C. Mean in °C?`,c,'Add and divide by two.'],
        [`How many degrees of latitude separate ${a}° N and ${b}° S?`,c,'The equator lies between them.'],
        [`How far in degrees is ${a}° N from the North Pole?`,90-a,'The North Pole lies at 90° N.'],
        [`A river falls ${a*b} m over ${b} km. Average fall in metres per km?`,a,'Divide the drop by river length.'],
        [`A forest occupies ${a} km by ${b} km in a rectangle. Area in km²?`,a*b,'Multiply the two dimensions.'],
        [`A contour interval is ${a} m. Elevation change across 4 uphill intervals in metres?`,4*a,'Multiply the interval height by four.'],
        [`A ship travels ${a} km north and ${b} km south. How many km north of its start is it?`,a-b,'Subtract the return distance.']
      ]
      if(g>=9)rows.splice(0,3,
        [`Longitude changes ${a}° east. Local solar time advances by how many minutes?`,4*a,'360° takes 1,440 minutes, so allow 4 minutes per degree.'],
        [`The map scale is 1 to 50,000. How many km does ${2*a} cm represent?`,a,'Each cm represents 0.5 km.'],
        [`Population grows from ${a*100} to ${a*100+a*b}. Find the percentage increase.`,b,'Divide the increase by the original number and multiply by 100.'])
      return number(...rows[k])
    }
    if(topic===12){
      const rows=[
        [`A classifier gets ${a*10-b} of ${a*10} examples right. How many errors?`,b,'Subtract correct predictions from the total.'],
        [`Out of 100 predictions, ${a} were wrong. Accuracy in percent?`,100-a,'Count correct predictions per hundred.'],
        [`A dataset has ${a*10} rows. Hold out 20% for testing. Training rows left?`,8*a,'Multiply the total by 0.8.'],
        [`A point has coordinates (${a}, ${b}). Find its Manhattan distance from (0,0).`,a+b,'Add the absolute coordinate differences.'],
        [`A regression model predicts ${a}, actual value ${c}. Absolute error?`,b,'Take the positive difference.'],
        [`Weights are 2 and 3. Inputs are ${a} and ${b}. Find the weighted sum.`,2*a+3*b,'Multiply each input by its own weight, then add.'],
        [`A table holds ${a} examples with ${b} features each. How many feature values?`,a*b,'Multiply rows by columns.'],
        [`A model trains for ${b} epochs over ${a} rows. How many row visits?`,a*b,'An epoch goes through the dataset once.'],
        [`A line predicts y = 3x − 2. Find the prediction at x = ${a}.`,3*a-2,'Multiply the input by 3, then subtract 2.'],
        [`A batch holds ${b} examples. How many batches for ${a*b} examples?`,a,'Divide the dataset size by the batch size.'],
        [`Two points lie at ${a} and ${a+2*b} on a line. Mean cluster centre?`,a+b,'Average their coordinates.'],
        [`A tree has ${a} leaves. Replacing each leaf with two leaves gives how many leaves?`,2*a,'Each old leaf produces two new leaves.']
      ]
      if(g>=10)rows.splice(0,4,
        [`A test gives ${a} true positives and ${100-a} false negatives. Recall in percent?`,a,'Divide true positives by all actual positives.'],
        [`A model flags 100 items, ${a} incorrectly. Precision in percent?`,100-a,'Divide true positives by all flagged items.'],
        [`Predict ${a+b} when the target is ${b}. Squared error?`,a*a,'Square the difference between prediction and target.'],
        [`A dense layer takes ${a} features into ${b} units with one bias each. Total parameters?`,(a+1)*b,'Each unit needs one weight per input plus one bias.'])
      return number(...rows[k])
    }
    const rows=[
      [`Continue by a fixed difference. ${a}, ${c}, ${c+b}, …`,a+3*b,`Add ${b} at each step.`],
      [`Double each time. ${a}, ${2*a}, ${4*a}, …`,8*a,'Multiply by 2.'],
      [`A sequence decreases by ${b}. What follows ${a+3*b}, ${a+2*b}, ${a+b}?`,a,'Subtract one more step.'],
      [`Alternate +2 and ×2. What follows ${a}, ${a+2}, ${2*a+4}, ${2*a+6}?`,4*a+12,'The next operation is doubling.'],
      [`Each term adds the previous two. What follows ${a}, ${b}, ${c}, ${c+b}?`,c+c+b,'Add the last two numbers.'],
      [`A row of ${a+10} students has Sam at position ${b} from the left. Position from the right?`,a+11-b,'Subtract the rank from the total and add one.'],
      [`Each of ${a} teams plays each other team once. Total matches?`,a*(a-1)/2,'Count each pair only once.'],
      [`Two siblings are ${a} and ${c} now. What will their age gap be in 5 years?`,b,'Adding the same number to both ages preserves the gap.'],
      [`A box holds ${a} blue and ${b} green counters. How many picks guarantee a blue one without replacement?`,b+1,'In the worst case all green counters come first.'],
      [`Continue consecutive squares. ${a*a}, ${(a+1)**2}, ${(a+2)**2}, …`,(a+3)**2,`The next number to square is ${a+3}.`],
      [`A code maps n to 2n + 1. What does ${a} become?`,a*2+1,'Double the input and add one.'],
      [`How many complete weeks fit into ${a*7+b} days?`,a,'Divide by seven and ignore the remainder.']
    ]
    if(g>=10)rows.splice(0,3,
      [`At ${a%12||12}:${String(b*5).padStart(2,'0')}, how many minutes have passed since ${a%12||12}:00?`,b*5,'Subtract the times within this hour.'],
      [`In how many orders can you choose a captain and deputy from ${a} students?`,a*(a-1),'Pick a captain first. There is one fewer choice for deputy.'],
      [`A code adds ${a}, then triples. The result is ${3*c}. What was the input?`,b,'Undo the tripling before subtracting the added number.'])
    return number(...rows[k])
  }
  function get(topic,g,n){
    if(!valid(g)||!Number.isInteger(topic)||topic<0||topic>12||!Number.isInteger(n)||n<0||n>=size)throw RangeError('Invalid question')
    const [text,answer,b,c,d,why,code]=facts[topic]?concept(topic,g,n):topic===1?maths(g,n):
      topic===0||topic===6?coding(topic,g,n):topic===7?chemistry(g,n):topic===8?english(g,n):applied(topic,g,n)
    return {topic,text,answer,why,code,options:shuffle([answer,b,c,d])}
  }
  return {levels,valid,fromGrade,levelName,courses,lengths,size,draw,get}
})()
if(typeof module!=='undefined')module.exports=Curriculum
