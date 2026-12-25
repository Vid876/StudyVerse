'use strict'
// The first choice in each row is correct. Mix the answers before display.
const topics=[
  ['Java Programming','Arrays & Strings',[
    ['What is the output of this code?','3','1','2','An error','Java arrays start at index 0, so index 2 holds the third value.','int[] a = {1, 2, 3};\nSystem.out.println(a[2]);'],
    ['Which property counts the elements of an array?','a.length','a.size()','a.length()','a.count','An array has a length field. A String uses the method length().'],
    ['How do we compare two strings by content?','a.equals(b)','a == b','a = b','a + b','equals compares content. The == operator compares object references.']]],
  ['Mathematics','Algebra',[
    ['If 2x + 4 = 16, what is x?','6','4','8','10','Subtract 4 from both sides, then divide 12 by 2.'],
    ['Which expression equals (x + 3)²?','x² + 6x + 9','x² + 9','x² + 3x + 9','2x + 6','Multiply each term by both terms in the other bracket. The two 3x terms add to 6x.'],
    ['The sum of three consecutive integers is 27. Which is the largest?','10','8','9','11','The middle number is the average, 9. The next integer is 10.']]],
  ['Physics','Motion & Energy',[
    ['A bike travels 60 m in 5 seconds. What is its average speed?','12 m/s','10 m/s','300 m/s','55 m/s','Average speed is total distance divided by elapsed time.'],
    ['What happens to kinetic energy when speed doubles at constant mass?','It quadruples','It doubles','It halves','It stays the same','Kinetic energy is half the mass times speed squared. Two squared is four.'],
    ['Which unit measures force?','Newton','Joule','Watt','Volt','One newton accelerates a mass of one kilogram by one metre per second squared.']]],
  ['Biology','Cells & Life',[
    ['Which organelle produces most ATP during aerobic respiration in human cells?','Mitochondrion','Nucleus','Ribosome','Lysosome','Mitochondria use energy from nutrients to make ATP.'],
    ['Which molecule stores genetic information in human cells?','DNA','Glucose','Oxygen','Water','DNA encodes instructions for building and maintaining cells.'],
    ['How many daughter cells are produced by one typical mitotic cell division?','Two','One','Three','Four','Mitosis followed by cytokinesis forms two genetically similar daughter cells.']]],
  ['General Studies','Indian Polity',[
    ['When did the Constitution of India come into force?','26 January 1950','15 August 1947','26 November 1949','2 October 1950','It was adopted on 26 November 1949 and came into force on 26 January 1950.'],
    ['Which is the lower house of Parliament?','Lok Sabha','Rajya Sabha','Vidhan Sabha','Gram Sabha','The Lok Sabha represents the people and is directly elected.'],
    ['Which part of the Constitution lists Fundamental Rights?','Part III','Part I','Part IV','Part IX','Part III covers Fundamental Rights. Part IV contains Directive Principles.']]],
  ['Study Skills','Group discussion',[
    ['Which is an example of active recall?','Answering from memory','Copying the text','Reading it again','Highlighting every line','Try closing the book and explaining the concept to a friend.'],
    ['How does spaced practice work?','Review at intervals','Study once','Avoid feedback','Skip older topics','Short reviews over several days let you practise retrieving the information.'],
    ['A teammate is stuck. What is a helpful first step?','Ask where they got stuck','Give them a score','Change subjects','Talk over them','Pinpoint the confusing step and work through one example together.']]],
  ['Python','Functions & Lists',[
    ['Which line starts a valid Python function definition?','def play():','function play()','create play():','def = play()','Use def, a name, parentheses and a colon. Indent the function body.'],
    ['What does this code print?','6','3','9','0','A negative index counts backwards from the end.','a = [3, 9, 6]\nprint(a[-1])'],
    ['Which method adds one item to a list?','append()','push()','addLast()','join()','items.append(5) adds 5 at the end of the list.']]],
  ['Chemistry','Atoms & Bonds',[
    ['What determines the atomic number?','Protons','Neutrons','Mass number','Bonds','The atomic number counts protons in each nucleus.'],
    ['What is shared in a covalent bond?','Electrons','Protons','Neutrons','Nuclei','Atoms share one or more pairs of electrons.'],
    ['Which molecule contains two hydrogen atoms and one oxygen atom?','H₂O','CO₂','H₂O₂','O₂','The subscript 2 after H specifies two hydrogen atoms.']]],
  ['English','Grammar',[
    ['Which word modifies a verb in “She runs quickly”?','Quickly','She','Runs','None','Quickly tells us how she runs, so it is an adverb.'],
    ['What is the past tense of “write”?','Wrote','Written','Writing','Writes','Wrote is simple past. Written is a past participle.'],
    ['Choose the sentence with correct subject–verb agreement.','She reads.','She read every day now.','They reads.','We reads.','A third-person singular subject takes reads in the simple present.']]],
  ['Mathematics','Trigonometry',[
    ['If sin θ = 3/5 and θ is acute, what is cos θ?','4/5','3/5','5/4','12/13','Use sin² θ + cos² θ = 1. The positive square root of 16/25 is 4/5.'],
    ['What is the value of tan 45°?','1','0','√3','1/2','The opposite and adjacent sides of a 45° right triangle are equal.'],
    ['Which identity is always true?','sin² θ + cos² θ = 1','sin θ = cos θ','cos² θ = 1','sin θ + cos θ = 0','Divide the Pythagorean theorem by the hypotenuse squared.']]],
  ['Geography','Earth & Climate',[
    ['Which is the largest ocean?','Pacific','Atlantic','Indian','Arctic','The Pacific covers more area than any other ocean.'],
    ['What is the latitude of the equator?','0°','23.5° N','90° N','180°','The equator is the reference line for measuring latitude.'],
    ['Which layer contains most weather?','Troposphere','Mesosphere','Thermosphere','Exosphere','The troposphere contains most of the water vapour in our atmosphere.']]],
  ['Reasoning','Patterns',[
    ['Which number comes next in 3, 6, 12, 24, …?','48','36','30','40','Each term is twice the previous term.'],
    ['If all robins are birds and all birds have wings, what follows?','All robins have wings','All birds are robins','Only robins have wings','No robins have wings','Apply the rule about all birds to the smaller group of robins.'],
    ['Which number comes next in 1, 4, 9, 16, …?','25','18','24','32','These are consecutive square numbers. The fifth is 5 times 5.']]],
  ['AI & Machine Learning','Data & predictions',[
    ['What is a feature?','An input variable','A file type','A screen','A browser','A feature is an input used to make predictions.'],
    ['Which set measures performance on unseen examples?','Test set','Training set','Feature name','Row number','A held-out test set helps evaluate new predictions.'],
    ['Which task predicts a continuous value?','Regression','Sorting','Clustering','Counting columns','Regression predicts numeric quantities such as travel time.']]]
]
const halls=[
  ['Programming','Coding & Development','Java · Python · AI & ML','rover','#1663be',[0,6,12,11]],
  ['School','Class 6–12','All subjects','school','#00816c',[1,2,3,7,8,10,9]],
  ['IIT-JEE','Engineering Entrance','Physics · Chemistry · Maths','college','#be344d',[2,7,9,1]],
  ['NEET','Medical Entrance','Physics · Chemistry · Biology','medical','#bc296b',[3,7,2]],
  ['Government Exams','SSC · UPSC · Railway','Banking · General studies','shield','#3353c4',[4,11,10,8,1]],
  ['Student Zone','Study Together','Discussions · Support','users','#7d35c9',[5,8,11]]
]
const learners=['Aarav','Sneha','Rohan','Vidya']
const modes=[
  ['Quick Quiz','60 seconds to play','bolt'],['Battle Mode','2–4 online players','users'],['Survival Mode','Three lives','heart'],['Coding Challenge','Write and run Python','rover'],['Daily Challenge','New every day','calendar']
]
const books=[
  ['Mathematics Notes','School','Class 6–12',500,'#157a9f',[1,9]],
  ['Physics Notes','School','JEE / NEET',500,'#2055bb',[2]],
  ['Chemistry Notes','School','Atoms & bonds',600,'#cd4662',[7]],
  ['SSC Exam Guide','Competitive Exams','General awareness',700,'#c84329',[4,11]],
  ['Python Basics','Programming','Beginner guide',250,'#187ba6',[6]],
  ['Java Notes','Programming','Arrays & strings',300,'#324798',[0]],
  ['NEET Biology','Competitive Exams','Complete notes',400,'#18836e',[3]],
  ['English Grammar','School','For all exams',350,'#714fc2',[8]],
  ['Study Together','Study Material','Study techniques',0,'#a45d19',[5]],
  ['Geography','Study Material','Earth & climate',0,'#27735f',[10]]
]
function mixed(items){
  const list=items.slice()
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
function question(topic,n,shuffle=true){
  const bank=topics[topic][2], [text,answer,b,c,d,why,code]=bank[n%bank.length]
  const options=[b,answer,c,d]
  return {text,answer,why,code,topic,options:shuffle?mixed(options):options}
}
// The server picks one shared option order for each online question.
if(typeof module!=='undefined')module.exports={question,halls}
