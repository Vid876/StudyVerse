'use strict'

// Each row contains a construction step, question, correct answer, two alternatives and a hint.
function challenges(game, level) {
  const n = 4 + Math.floor(Math.random() * 8)
  const bridge = [
    [
      ['Foundations', `Each of 4 supports needs ${n} blocks. How many blocks in all?`,4*n,4+n,4*n+4,'Each support uses the same number of blocks. Multiply.'],
      ['Road deck',`A ${n*6} m deck is made from ${n} equal sections. How long is one section?`,'6 m','4 m','8 m','Divide the total length by the number of sections.'],
      ['Trusses',`A triangular brace has angles of 90° and ${n*5}°. Find the third angle.`,`${90-n*5}°`,`${180-n*5}°`,'90°','Three angles in a triangle add up to 180°.']
    ],
    [
      ['Foundations',`A support has a square base with area ${n*n} m². How long is each side?`,`${n} m`,`${2*n} m`,`${n+2} m`,'Area of a square is side × side.'],
      ['Road deck',`The deck spans from x = −${n} to x = ${n+6}. What is its length?`,2*n+6,6,2*n,'Subtract the starting position from the endpoint.'],
      ['Trusses',`A diagonal brace crosses a ${3*n} by ${4*n} metre rectangle. How long is it?`,5*n,7*n,12*n,'Use the Pythagorean theorem.']
    ],
    [
      ['Foundations',`A ${n*30} kN load is distributed over 0.5 m². Calculate pressure in kPa.`,n*60,n*15,n*30,'Pressure equals force divided by area.'],
      ['Road deck',`Beam deflection is f(x) = ${n}x² + 3. Find its slope at x = 2.`,4*n,2*n,4*n+3,'Use the power rule, then substitute x = 2.'],
      ['Trusses',`Find the dot product of brace vectors (${n}, 2) and (3, −1).`,3*n-2,3*n+2,n-6,'Multiply matching components and sum the products.']
    ]
  ]
  const projects = [
    bridge,
    [
      [
        ['Chassis',`Our rover has ${n} cells. Which Python line stores this count?`,`cells = ${n}`,`cells == ${n}`,`${n} = cells`,'One equals sign assigns a value to a name.'],
        ['Wheels','Which Python loop turns a wheel four times?','for i in range(4):','for i in range(3):','if turns == 4:','range starts at zero and stops before its upper bound.'],
        ['Sensors','Stop when distance is below 3. Choose the condition.','distance < 3','distance > 3','distance == 3','The pointed end of < faces the smaller value.']
      ],
      [
        ['Chassis',`What does Python print for ${n*4+1} // 4?`,n,n+1,1,'// gives the floor of the quotient.'],
        ['Wheels','What does len(set([1, 1, 2, 4])) return in Python?',3,4,2,'A set keeps each unique value once.'],
        ['Sensors','Which condition detects an obstacle within 5 m while moving?','moving and d <= 5','moving or d <= 5','not moving and d < 5','Both checks must be true.']
      ],
      [
        ['Chassis','What is the worst-case lookup cost in a balanced binary search tree?','O(log n)','O(1)','O(n²)','A comparison can eliminate about half the search space.'],
        ['Wheels','Which structure processes wheel commands in arrival order?','Queue','Stack','Max heap','Look for first in, first out.'],
        ['Sensors','Which algorithm finds a shortest path in an unweighted grid?','Breadth-first search','Depth-first search','Insertion sort','Explore all neighbours at distance k before distance k + 1.']
      ]
    ],
    [
      [
        ['Body','Which data helps a robot recognise different fruits?','Labelled fruit photos','Random dates','Battery levels','Show the robot examples of what it will see.'],
        ['Vision','A photo is tagged “apple”. What is “apple” in this example?','A label','A pixel','A camera','It tells the model the correct category.'],
        ['Antenna','How should we check if the robot learned?','Use new photos','Repeat one photo','Hide its camera','Try examples the robot has never seen.']
      ],
      [
        ['Body','Predicting one of three types of fruit is which task?','Classification','Regression','Sorting','The output is a category.'],
        ['Vision','A robot gets 18 of 20 images right. What is its accuracy?','90%','80%','95%','Divide correct answers by total examples.'],
        ['Antenna','It scores 99% in training and 50% on new data. What is likely?','Overfitting','Perfect learning','Faster inference','The model may have memorised training examples.']
      ],
      [
        ['Body','Which output function normalises logits into a categorical probability distribution?','Softmax','ReLU','Identity','Exponentiate, then divide by the sum.'],
        ['Vision','The robot finds 8 true positives and 2 false positives. Precision?','0.8','0.2','0.5','Precision is TP divided by TP + FP.'],
        ['Antenna','Which split should guide hyperparameter selection?','Validation','Final test','Unlabelled production','Keep final evaluation data untouched.']
      ]
    ],
    [
      [
        ['Boosters','Which force pulls the rocket back toward Earth?','Gravity','Magnetism','Thrust','This also pulls a dropped ball down.'],
        ['Fuel tank','What form of energy is stored in fuel?','Chemical','Sound','Light','The energy is released during a reaction.'],
        ['Nose cone','Why use a pointed nose cone?','Reduce air resistance','Increase mass','Create oxygen','A streamlined shape moves through air more easily.']
      ],
      [
        ['Boosters','A 50 kg rocket has a net upward force of 200 N. Acceleration?','4 m/s²','250 m/s²','0.25 m/s²','F = ma. Use the net force.'],
        ['Fuel tank','Which law explains thrust from exhaust gases?','Newton’s third','Ohm’s law','Kepler’s first','Action and reaction are paired.'],
        ['Nose cone','At a steady 80 m/s, how far does the rocket fly in 5 s?','400 m','16 m','85 m','Distance equals speed times time.']
      ],
      [
        ['Boosters','With an exhaust velocity of 2 km/s and mass ratio e, find ideal delta-v.','2 km/s','4 km/s','1 km/s','Use exhaust velocity times the natural log of the mass ratio.'],
        ['Fuel tank','Mass flow is 4 kg/s and exhaust speed is 500 m/s. Ignoring pressure, thrust?','2 kN','125 N','8 kN','Multiply mass flow rate by exhaust velocity.'],
        ['Nose cone','If airspeed doubles with density, area and drag coefficient fixed, drag becomes…','4 times','2 times','8 times','Drag is proportional to speed squared.']
      ]
    ],
    [
      [
        ['Base','Which source gives us renewable energy?','Sunlight','Coal','Petrol','It returns each morning.'],
        ['Walls','What helps keep indoor temperatures stable?','Insulation','Open gaps','Thin metal walls','Slow the movement of heat.'],
        ['Solar roof','What do photovoltaic panels produce?','Electricity','Rain','Coal','They convert sunlight into usable power.']
      ],
      [
        ['Base','Which technique replenishes groundwater?','Rainwater recharge','Asphalt paving','Draining wetlands','Help rain soak back into the ground.'],
        ['Walls','Which material makes a better thermal insulator?','Cork','Copper','Aluminium','Trapped air slows heat transfer.'],
        ['Solar roof',`A 2 kW system runs at full power for ${n} hours. Energy in kWh?`,2*n,n,n*4,'Energy equals power times time.']
      ],
      [
        ['Base','A 50 m² roof receives 10 mm rain. Ignoring losses, how much is collected?','500 L','50 L','5,000 L','A millimetre over one square metre is one litre.'],
        ['Walls','Double the thickness of a homogeneous wall. At fixed temperature difference, steady heat flux becomes…','Half','Double','Unchanged','Thermal resistance increases with thickness.'],
        ['Solar roof','A panel receives 1000 W and outputs 220 W. Find its efficiency.','22%','78%','2.2%','Divide output power by input power and multiply by 100.']
      ]
    ]
  ]
  return projects[game][level].map(([part,question,right,a,b,hint])=>{
    const options=[right,a,b].map(String)
    for(let i=2;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[options[i],options[j]]=[options[j],options[i]]
    }
    return {part,question,options,answer:options.indexOf(String(right)),hint}
  })
}
module.exports=challenges
