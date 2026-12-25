'use strict'
// The blog imports these original lessons once. Subsequent edits and drafts live in sv_posts.
// A blank line separates blocks. ## starts a heading, ? begins a reveal, - starts a list.
module.exports=[
  {
    slug:"step-by-step-study-online-study-room",
    category:"Study skills",
    mark:"room",
    action:"live-0-0",
    link:"Open the multiplayer lobby",
    title:"How to study with friends in a StepByStepStudy room",
    excerpt:"Set up a four-player online study room, use the red buzzer and turn one wrong answer into a question your whole group can solve.",
    body:`Four friends have twenty minutes before tuition. Aanya wants to revise algebra. Kabir knows the rules but keeps dropping a minus sign. Two others would rather play a quiz. Here is how they can use one StepByStepStudy room for all three goals.

## Get everyone to the same table

Each person signs in on their own device with a separate account. On the home screen, choose Live Multiplayer. The host selects a subject under Host a buzzer room, chooses Create room and shares the six-character code privately with up to three friends.

Friends enter the code under Have a room code? and choose Request to join. The host checks the names, accepts the requests and selects Start round. If you only see a waiting message, ask the host to check the requests before creating a second room. Two friends can start without filling every seat.

## Use the red button for answers and chat for explanations

Look for your seat number. When the question opens, press your own red buzzer if you know the answer. The first player to claim the turn sees the answer choices. Select one before the timer runs out. Typing “B” in chat does not submit an answer.

Try this example on paper. If 3x − 5 = 16, what is x? Aanya gets 7. Kabir asks in chat, “Why did you add 5?” A useful reply is “I added 5 to both sides to leave 3x alone. That gives 3x = 21.” Someone else can check by replacing x with 7.

## Make the last five minutes count

Let the player who asked for help change one part of the question. The group now solves 3x + 5 = 16. Everyone writes down a prediction before reading the chat. This time the sign matters more than speed.

? What changes when the minus becomes a plus?
Subtract 5 from both sides to get 3x = 11. Divide by 3 to get 11/3. A fraction is a valid answer. Check that 3 × (11/3) + 5 gives 16.

Before you leave, each player writes one question to bring back next time. A good one for Kabir is “How can I check my answer without solving the equation twice?”`
  },
  {
    slug:"class-6-adding-fractions-unlike-denominators",
    category:"Maths",
    mark:"fractions",
    action:"practice",
    link:"Try a maths check",
    title:"How to add fractions with unlike denominators in Class 6",
    excerpt:"Use a paper strip to see why 1/2 + 1/3 makes 5/6. Learn to find a common denominator, then try three fraction problems with worked answers.",
    body:`Meera drinks half a bottle of water in the morning. In the afternoon she drinks another third of the original bottle. Her brother adds the two top numbers and the two bottom numbers. He gets 2/5. Can you tell that something went wrong without doing the addition?

Meera had already finished half a bottle by lunchtime. Two fifths is less than half. Drinking more water cannot make the amount she has drunk smaller.

## Turn the bottle into a strip of paper

Draw a long rectangle and divide it into six equal boxes. Let the whole strip stand for one full bottle. Colour the first three boxes blue. You just marked half of the bottle, because three of the six boxes make one half.

Now divide the six boxes into three equal groups. How many boxes belong to each group? Two. Colour two more boxes green for the water Meera drank in the afternoon. You should see three blue boxes, two green boxes and one empty box.

## Write what the colours show

The denominator tells you the size of each piece. To add halves and thirds, choose a piece size that fits both. Count in twos and then in threes. The first number in both lists is 6. This is the least common multiple of 2 and 3.

- Multiply the top and bottom of 1/2 by 3 to get 3/6.
- Multiply the top and bottom of 1/3 by 2 to get 2/6.
- Count the pieces of the same size. 3/6 + 2/6 = 5/6.

The denominator stays 6 because every coloured box still measures one sixth of the bottle. Only the number of coloured boxes changed.

## Try three questions

? How much water is left in the bottle?
A full bottle is 6/6. Subtract 5/6 to get 1/6. The empty box on the strip shows the same result.

? What is 1/4 + 3/8?
One quarter is two eighths. Add 2/8 and 3/8 to get 5/8. You can use 8 directly because it is a multiple of 4.

? How long are two ribbons measuring 2/3 m and 5/6 m laid end to end?
Write 2/3 as 4/6. The sum is 9/6 m. Divide both numbers by 3 to get 3/2 m, or one and a half metres.

Before your next sum, predict whether the result will be below half, between half and one, or above one. Compare your prediction with the final answer.`
  },
  {
    slug:"python-list-indexing-practice-questions",
    category:"Coding",
    mark:"python",
    action:"games",
    link:"Explore coding games",
    title:"Python list indexing and slicing with five practice questions",
    excerpt:"Trace a quiz scoreboard to learn zero-based indexing, negative indices and slice boundaries. Predict five Python outputs before revealing the answers.",
    body:`A quiz team earned 12, 8, 15 and 9 points in four rounds. You want to print the score from the last round. You write scores[4] and Python stops with an IndexError. There are four scores, so where did the fourth one go?

## Give each value two addresses

Draw four boxes. Put 12, 8, 15 and 9 inside them. Above the boxes, label their positions 0, 1, 2 and 3 from left to right. Below them, start at the right edge with −1 and count backwards. From left to right the bottom row reads −4, −3, −2, −1.

    scores = [12, 8, 15, 9]
    print(scores[3])
    print(scores[-1])

Both lines print 9. The first uses the last valid position for this particular list. The second keeps selecting the last score if the team plays another round. Both require a non-empty list.

## A slice stops before its end position

Imagine putting a pencil just before box 1 and another just before box 3. The boxes between the pencils are 1 and 2. That is why scores[1:3] returns [8, 15]. The value at position 3 is left out.

Now take each question separately, starting from the original four scores. Write the output, including brackets if you expect a list.

? 1. What does print(scores[-2]) display?
15. Count from the right. The last score is 9 and the one immediately before it is 15.

? 2. What does print(scores[:2]) display?
[12, 8]. An omitted start with the default step begins at the first item. The stop position 2 is excluded.

? 3. What does print(scores[2:8]) display?
[15, 9]. A slice can extend beyond the end. An individual lookup such as scores[8] would raise IndexError.

? 4. What does print(scores[::2]) display?
[12, 15]. A step of 2 visits positions 0 and 2. It skips one value each time.

? 5. What changes after scores.append(20)?
The list becomes [12, 8, 15, 9, 20]. Now scores[-1] is 20, scores[3] is still 9 and scores[4] finally works.

## Write a score summary

A teammate asks for the total of the most recent two rounds. Try sum(scores[-2:]). With the original list it gives 24. After the extra round it gives 29. Test your expression on a one-item list too. Should your program report the single score or ask for another round? Decide that rule before adding a length check.`
  },
  {
    slug:"class-7-percentage-word-problems",
    category:"Maths",
    mark:"percent",
    action:"practice",
    link:"Try a maths check",
    title:"How to calculate percentages in Class 7 with five word problems",
    excerpt:"Compare marks, work out a discount and reverse a price change. Five percentage problems show how to decide which number represents 100%.",
    body:`Sana scored 32 in maths and 36 in science. Which result is better? You need one more piece of information for each subject. The maths paper was marked out of 40 and the science paper out of 50. A percentage puts both results on the same scale.

## 1. Convert marks into a percentage

A percentage means a number out of 100. Divide the part by the whole and multiply by 100.

- Maths gives 32 ÷ 40 × 100 = 80%.
- Science gives 36 ÷ 50 × 100 = 72%.

Sana scored fewer marks in maths but earned a larger share of the available marks. The difference is eight percentage points. You can also check the science result by doubling the numerator and denominator of 36/50.

## 2. Find the price of a ₹240 book after a 15% discount

Start with 10% of 240, which is 24. Half of that is 12, so you have found 5% too. Add the two amounts to get a discount of ₹36. Subtract ₹36 from ₹240 and the book costs ₹204.

Read the last line of the question before writing your answer. A question asking how much you save needs ₹36. A question asking how much you pay needs ₹204.

## 3. A price rises by 20% and falls by 20%

A bag starts at ₹500. The first change adds ₹100, taking the price to ₹600. The shop then offers a 20% discount on the new price. This time 20% is ₹120. The final price is ₹480.

Circle the amount that represents 100% before each calculation. The first circle goes around ₹500 and the second around ₹600. That change explains why the two percentages do not cancel.

## Solve the last two problems

? 4. There are 40 students in a class and 34 are present. What percentage are absent?
Six are absent. Divide 6 by 40 and multiply by 100 to get 15%. An answer of 85% gives the percentage present.

? 5. A shop charges ₹360 after a 10% discount. What was the original price?
The ₹360 represents 90% of the original amount. Divide by 90 to find 1%, which is ₹4. Multiply by 100 to get ₹400. Check by taking ₹40 off ₹400.`
  },
  {
    slug:"class-8-linear-equations-word-problems",
    category:"Maths",
    mark:"equation",
    action:"practice",
    link:"Try a maths check",
    title:"Class 8 linear equations in one variable with word problems",
    excerpt:"Turn sentences into equations using a taxi fare and a school fair. Solve for x, check the units and spot a common mistake with brackets.",
    body:`A taxi charges ₹35 to start a trip and ₹12 for each kilometre. The final bill is ₹131. A student divides 131 by 12 and gets almost 11 km. Another gets exactly 8 km. Before doing any calculation, ask which part of the bill stays the same on every trip.

## Name the unknown, including its unit

Let x be the distance in kilometres. The ₹35 charge appears once. The ₹12 charge appears x times. Writing “fixed charge + distance charge = total” gives 35 + 12x = 131.

Subtract 35 on both sides. The amount spent on distance alone is ₹96. Divide both sides by 12 to get x = 8. Check the bill for 8 km. The driver charges ₹35 + ₹96, which adds up to ₹131.

Try drawing a long rectangle for the total bill. Shade a small part for the fixed charge. The unshaded part is the only amount you can split into ₹12 pieces. This is a useful drawing when you are unsure which operation to do first.

## Decide whether to use brackets

At a school fair, each of four friends buys a ticket and a ₹5 snack. The group pays ₹100. Let x be the price of one ticket in rupees.

Each person pays x + 5. Four people pay 4(x + 5) = 100. Divide by 4 to get x + 5 = 25. Subtract 5 and the ticket price is ₹20.

Writing 4x + 5 = 100 would describe a different visit. The group would buy four tickets and share a single snack. The word “each” tells you where the brackets belong.

## Two changes to the story

? Three friends each buy a ticket and one ₹8 drink. They spend ₹114 altogether. What is the ticket price?
3(x + 8) = 114. Divide by 3 to get 38 per person. Subtract 8 to get ₹30 per ticket. Check that ₹90 for tickets and ₹24 for drinks make ₹114.

? The taxi now charges ₹15 per kilometre with the same starting fee. How far will ₹155 take you?
35 + 15x = 155. Removing ₹35 leaves ₹120. At ₹15 per kilometre that pays for 8 km. Notice how the fare changed but the distance matched the first trip.`
  },
  {
    slug:"class-10-trigonometry-ratios-questions",
    category:"Maths",
    mark:"triangle",
    action:"rooms",
    link:"Browse maths rooms",
    title:"Class 10 trigonometry ratios from a single right triangle",
    excerpt:"Use a 5–12–13 triangle to find sin, cos and tan, switch the reference angle and solve three practice questions without a formula table.",
    body:`Draw a horizontal line AB of length 12 units. From B, draw BC straight up for 5 units. Join A to C. Put a small square at B to mark the right angle. Before writing a formula, put a dot at the angle you are working with. Start at A.

## Label the sides from your dot

AC faces the right angle. It is the hypotenuse, with length √(12² + 5²) = √169 = 13. The side that does not touch your dot at A is BC. This is the opposite side. The remaining side AB is adjacent to A.

- sin A = opposite / hypotenuse = 5/13
- cos A = adjacent / hypotenuse = 12/13
- tan A = opposite / adjacent = 5/12

For a quick check, divide sin A by cos A. The two denominators of 13 cancel and you get 5/12, the same value as tan A.

## Move the dot, keep the drawing

Now mark C instead of A. AC still faces the right angle, so it is still the hypotenuse. From C, the side across the triangle is AB. That makes sin C = 12/13, cos C = 5/13 and tan C = 12/5.

The tangent is now greater than 1. That is fine. Only the sine and cosine of an acute angle must be less than 1. Look back at the drawing. C is the larger acute angle and its opposite side is longer.

## Rebuild a triangle from one ratio

Suppose tan θ = 3/4 for an acute angle θ. Draw a new triangle with opposite side 3 and adjacent side 4. By Pythagoras the hypotenuse is 5. You can now find the other ratios even if the actual triangle is much larger.

? What are sin θ and cos θ for this new triangle?
sin θ = 3/5 and cos θ = 4/5. Multiplying all three side lengths by the same number leaves both ratios unchanged.

? In the original triangle, what is sin² A + cos² A?
25/169 + 144/169 = 169/169 = 1. Remember to square the denominators as well as the numerators.

? A ramp rises 0.6 m over a horizontal distance of 2.4 m. What is the tangent of its angle with the ground?
The rise is opposite the angle and the horizontal run is adjacent. Divide 0.6 by 2.4 to get 1/4. The sloping length would be the hypotenuse.`
  },
  {
    slug:"jee-physics-average-speed-velocity",
    category:"Exam prep",
    mark:"speed",
    action:"rooms",
    link:"Browse physics rooms",
    title:"JEE physics practice on average speed and average velocity",
    excerpt:"Work through an out-and-back cycling problem, compare equal distances with equal times and practise two variations with full calculations.",
    body:`A cyclist rides 12 km east at 12 km/h, then returns along the same road at 24 km/h. A friend says the average speed is 18 km/h. You think the answer is zero because the cyclist is back at the starting point. Which quantity did each of you calculate?

## Draw the trip before choosing a formula

Mark home at 0 and the turning point at +12 km. The outward arrow goes from 0 to +12. The return arrow goes from +12 to 0. The two arrows have a combined length of 24 km, but the final position minus the starting position is 0 km.

Now calculate the time for each arrow. The first leg takes 12/12 = 1 hour. The second takes 12/24 = 0.5 hour. The slower speed lasts twice as long as the faster speed.

- Average speed = total distance / elapsed time = 24/1.5 = 16 km/h.
- Average velocity = displacement / elapsed time = 0/1.5 = 0 km/h.

The second answer describes the change in position over the whole trip. It says nothing about how far the cyclist travelled.

## When would 18 km/h be correct?

Change the plan. Ride east at 12 km/h for 30 minutes, then keep riding east at 24 km/h for another 30 minutes. The distances are 6 km and 12 km. Now the cyclist covers 18 km in one hour. Because the durations are equal, the arithmetic mean of the two speeds works.

For two equal distances d with speeds u and v, the total time is d/u + d/v. Divide 2d by that time and simplify to get 2uv/(u + v). This shortcut assumes there is no extra stop.

## Two original practice problems

? On the first trip the cyclist stops at the turning point for 30 minutes. What is the average speed over the entire outing?
Add the stop to the elapsed time. The cyclist covers 24 km in 2 hours, so the average speed is 12 km/h. The displacement remains zero.

? A runner moves 300 m east in 60 s and then 100 m west in 40 s. Find both averages.
The total path is 400 m and the time is 100 s, giving a speed of 4 m/s. The displacement is 200 m east, giving an average velocity of 2 m/s east.

On a timed attempt, underline whether the question asks for distance or displacement. Write the units next to each time before adding them.`
  },
  {
    slug:"neet-biology-cell-revision-plan",
    category:"Exam prep",
    mark:"cell",
    action:"rooms",
    link:"Browse biology rooms",
    title:"A 7-day NEET biology revision plan for the cell chapter",
    excerpt:"Practise cell diagrams, recall organelle functions and find gaps in your answers. Use one blank page and five question cards to plan a week of biology revision.",
    body:`You recognise every label in the cell diagram in your book. Close the book and the first arrow is suddenly hard to place. This week, set a concrete target. Draw a typical animal cell from memory and explain what five of its parts do. All you need is your textbook, a pencil, a second colour and five scraps of paper.

## Days 1 and 2 — establish a starting point

Set aside 15 minutes on day one. Draw a cell in the middle of a blank page. Add arrows to structures you can name. Wherever you remember a shape but cannot recall its name, put a question mark beside it.

Open your textbook and correct the drawing in a different colour. Keep the original marks visible. On the back, record two numbers. How many structures did you label correctly? How many functions could you describe without looking?

On day two, choose five structures from the drawing. Write a name on one side of each card and a function on the other. Read the name and recall the function. Then turn the cards over, shuffle and work in reverse. Mark a corner whenever you hesitate.

## Days 3 and 4 — separate similar clues

Pick the two marked cards that caused the most trouble. Suppose they are the nucleus and the mitochondrion. Write one question that points clearly to each.

? Which structure contains most of a typical human cell’s DNA? Where does most ATP production during aerobic respiration take place?
The nucleus contains most of the DNA. Mitochondria are the main site of ATP production during aerobic respiration. The word “most” matters in the first question because mitochondria also contain DNA.

On day four, give a partner an unlabelled copy of your drawing. Ask them to point to a structure. Give its name and one function, then swap roles. If you are working alone, number the arrows and answer in reverse order.

## Days 5 to 7 — find the cause of each mistake

- Day 5. Pick five questions from your textbook and write a reason beside every answer.
- Day 6. Revisit mistakes and lucky guesses. Mark each one as a forgotten name, a misread diagram or a missed word in the question.
- Day 7. Repeat the first drawing on a fresh page and compare both scores.

If all five names are correct but only three functions are clear, take the two remaining cards into the next session. Start by explaining those functions in your own words.`
  },
  {
    slug:"ssc-reasoning-number-series-questions",
    category:"Exam prep",
    mark:"series",
    action:"rooms",
    link:"Browse reasoning rooms",
    title:"SSC reasoning practice with six number series questions",
    excerpt:"Find missing terms using differences, alternating sequences and multiplication. Check the full pattern in six original reasoning questions with answers.",
    body:`Look at 3, 6, 12. Doubling gives 24 next. Adding 3, then 6, then 9 gives 21. Both rules fit the short list. When solving a number series, keep a possible rule in pencil until you have tested it against every supplied term.

## Write one row underneath

Try 4, 9, 16, 25, 36. Subtract each term from the one to its right. The new row is 5, 7, 9, 11. These differences grow by 2, so the next difference is 13. Add it to 36 to get 49. You might also recognise consecutive squares from 2² to 7². Two methods agree.

## Start with differences

? 1. What comes after 7, 11, 17, 25, 35?
47. The jumps are 4, 6, 8 and 10. Add 12 to 35. Adding the last jump again would give 45 and break the pattern.

? 2. Fill the gap in 90, 87, 81, __, 60, 45.
72. Subtract 3, 6, 9, 12 and 15 in turn. Check both sides of the gap. 81 − 9 gives 72 and 72 − 12 gives 60.

## Split a series that keeps changing direction

Write the terms in odd positions on one line and those in even positions below. Use this when a large jump forward keeps alternating with a smaller step back.

? 3. What comes after 2, 20, 5, 18, 8, 16, 11?
14. The odd positions form 2, 5, 8, 11. The even positions form 20, 18, 16, 14. You need the eighth term, which belongs to the second line.

? 4. Fill the gap in 1, 4, 2, 8, 4, __, 8, 32.
16. Each line doubles. The even line must read 4, 8, 16, 32.

## Try a multiplication rule

? 5. What comes after 3, 7, 15, 31, 63?
127. Double each number and add one. In another method, the gaps 4, 8, 16 and 32 double, so add 64.

? 6. What comes after 2, 5, 14, 41, 122?
365. Multiply by 3 and subtract 1. Verify that 14 × 3 − 1 = 41 and 41 × 3 − 1 = 122 before extending the rule.

These are original practice questions. To make a second set, change the first term of question 5 to 4 and keep its rule. Ask a friend to reconstruct the rule from the first five terms.`
  },
  {
    slug:"java-array-output-questions-beginners",
    category:"Coding",
    mark:"java",
    action:"games",
    link:"Explore coding games",
    title:"Java array output questions for beginners with a loop trace",
    excerpt:"Follow a running total through a Java array, fix a loop boundary and predict how changing one element or reference affects the output.",
    body:`A scoreboard shows 4, 7, 2 and 9. Your Java program is meant to add the even scores. It prints 6. Your partner expected 16 because the second and fourth rounds earned 7 and 9. You have found a useful difference between an even score and an even round number.

## Trace the loop by hand

Imagine the following lines inside main. Write three columns on paper for the index, the value and the running total. Give the total a starting value of zero.

    int[] scores = {4, 7, 2, 9};
    int total = 0;
    for (int i = 0; i < scores.length; i++) {
        if (scores[i] % 2 == 0) {
            total += scores[i];
        }
    }
    System.out.println(total);

- At index 0 the value is 4. Its remainder on division by 2 is zero, so the total becomes 4.
- At index 1 the value is 7. The total stays 4.
- At index 2 the value is 2. The total becomes 6.
- At index 3 the value is 9. The total stays 6.

When i reaches 4, the condition fails before another lookup happens. Replacing < with <= would allow a lookup of scores[4] and trigger ArrayIndexOutOfBoundsException.

## Change one line at a time

For each exercise, start again from the original scores. Decide whether the change affects the position you visit, the value you read or the condition you test.

? What happens if the condition inside if becomes i % 2 == 0?
The loop selects indices 0 and 2, which contain 4 and 2. It still prints 6. This input happens to hide the difference. Try {5, 2, 7, 4} instead. The even indices give 12 and the even values give 6.

? How can you total the second and fourth rounds?
Use (i + 1) % 2 == 0. Round numbers begin at 1, so their indices are one less. The original array gives 7 + 9 = 16.

## What does a second array name do?

    int[] other = scores;
    other[0] = 10;
    System.out.println(scores[0]);

? Does the final line print 4 or 10?
It prints 10. Both names refer to the same array. If you want an independent copy of these integer values, initialise other with scores.clone() before changing other[0].

The best test for the original program is an array on which the two interpretations disagree. Keep that second example beside your solution.`
  },
  {
    slug:"english-subject-verb-agreement-quiz",
    category:"English",
    mark:"english",
    action:"rooms",
    link:"Explore English study rooms",
    title:"Subject–verb agreement quiz with answers for Classes 6 to 8",
    excerpt:"Find the subject hiding behind a long phrase. Try eight English grammar questions on is, are, has, have and the simple present, with a reason for each answer.",
    body:`“The box of coloured pencils are on my desk.” Read the sentence aloud. The word nearest the verb is plural, which makes “are” tempting. Imagine lifting the entire box. How many things are you carrying if you count boxes? One. The box is on the desk.

## Find the word that controls the verb

On paper, put brackets around the extra detail. “The box [of coloured pencils] is on my desk.” Cover the bracketed words and read the rest. Now reverse the sentence to make the pencils the subject. “The coloured pencils [in the box] are on my desk.”

Apply this test to the next three sentences. Choose one word before opening each answer.

? 1. The captain of our two teams (has / have) a whistle.
Has. The subject is the singular word captain. “Of our two teams” tells you more about the captain.

? 2. The keys to this cupboard (is / are) missing.
Are. The keys are missing. The cupboard helps you identify which keys.

? 3. One of my friends (play / plays) chess after school.
Plays. The subject is one. In the simple present, a singular third-person subject usually takes a verb ending in s or es.

## Watch for words that change the count

“Each” asks you to look at people separately. Two different people joined by “and” normally form a plural subject. In a sentence that begins with “there”, look past the verb to find what exists.

? 4. Each of these notebooks (belong / belongs) to a different student.
Belongs. Each is singular, even though the group contains several notebooks.

? 5. Asha and Ritu (walk / walks) home together.
Walk. Two separate people form a plural subject.

? 6. There (is / are) three questions left.
Are. The subject is three questions. Compare “There is one question left.”

? 7. Everyone in the two rooms (know / knows) the answer.
Knows. Everyone is grammatically singular. Ignore the plural noun rooms when choosing the verb.

? 8. The news from both schools (was / were) encouraging.
Was. News ends in s but takes a singular verb.

## Turn one answer into a new question

Change only the subject of question 1 to “The captains” and keep the rest. The answer changes to “have”. Now change only “teams” to “team” in the original sentence. The answer stays “has”. That pair makes a useful challenge for a partner who picked the nearest noun.`
  },
  {
    slug:"after-school-study-timetable",
    category:"Study skills",
    mark:"clock",
    action:"games",
    link:"Choose a short quiz",
    title:"How to make a study timetable for 90 minutes after school",
    excerpt:"Fit homework, revision and a short quiz into one evening. Adapt the timetable for a busy 30-minute day and decide what to move when a test is near.",
    body:`You sit down at six to do your homework. An hour later you have a colour-coded timetable and a blank maths notebook. Tonight, try writing the plan on a single slip of paper. Start with three things you want to be able to show someone when you finish.

Imagine your maths notebook is due tomorrow, you have a science test on Friday and five English words keep slipping your mind. Your three results for tonight could be six completed sums, a labelled science diagram and one sentence for each new word.

## A sample timetable from 6 pm to 7.30 pm

- 6.00 to 6.05. Set out the books you need. Put the work due tomorrow on top.
- 6.05 to 6.35. Work through six maths problems. If you get stuck, mark the last step you trust and move on.
- 6.35 to 6.40. Take a short break away from your desk.
- 6.40 to 7.00. Draw the science diagram from memory. Check it against your book and add missing labels in a different colour.
- 7.00 to 7.15. Write five sentences using the new words.
- 7.15 to 7.25. Return to the marked maths problem. If everything is complete, try a three-question quiz.
- 7.25 to 7.30. Pack the notebook and write down the first task for tomorrow.

If your bus gets home late, move the whole schedule forward. Add up the minutes before you start. The example reserves 90 minutes including a break and packing time.

## What if you have only 30 minutes?

Spend 20 minutes on the task with the nearest deadline. Use seven minutes to solve one old problem without looking at your notes. Use the last three minutes to name the unfinished work and pick the next time you can do it. If an urgent assignment still needs all 30 minutes, give it the full session.

? Your test is tomorrow but the notebook is now due on Monday. What gets the first half hour?
Start with the test topic that cost you marks last time. Schedule the notebook for the next available session. Move the tasks when the deadlines change.

## Make one adjustment on Sunday

Compare three evening slips. If you finished four of six problems each time, plan for four and keep two as optional practice. If you can draw the science diagram with every label, give the next revision slot to a harder topic.`
  }
]
