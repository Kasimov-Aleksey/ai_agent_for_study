// Compact authoring format. The first option is the answer before createRound shuffles it.
function question(prompt, correct, other, third, explanation) {
  return { question: prompt, options: [correct, other, third], answer: 0, explanation }
}

const lessons = [
  {
    icon: '☀',
    title: 'Photosynthesis',
    subject: 'Biology',
    tutor:
      'Plants use light energy to turn water and carbon dioxide into sugars. Chlorophyll absorbs light. Splitting water releases oxygen.',
    quiz: [
      question(
        'Which gas do plants release during photosynthesis?',
        'Oxygen',
        'Nitrogen',
        'Hydrogen',
        'Light energy drives the splitting of water in the chloroplast. Oxygen atoms from water pair up and leave as oxygen gas.',
      ),
      question(
        'Which pigment absorbs light for photosynthesis?',
        'Chlorophyll',
        'Starch',
        'Glucose',
        'Chlorophyll captures light energy. Glucose and starch are carbohydrates that store energy.',
      ),
      question(
        'Where does the carbon in plant sugars come from?',
        'Carbon dioxide',
        'Water',
        'Sunlight',
        'The plant takes carbon dioxide from the air and uses its carbon atoms to build sugars. Water has no carbon atoms.',
      ),
    ],
    challenge: question(
      'A plant gets enough water and light but has no external source of carbon dioxide. What directly limits sugar production?',
      'Carbon supply',
      'Light absorption',
      'Water uptake',
      'Energy alone cannot supply the carbon skeleton of a sugar molecule. Without a carbon source the plant cannot keep making new sugars.',
    ),
  },
  {
    icon: 'π',
    title: 'The Pythagorean theorem',
    subject: 'Mathematics',
    tutor:
      'In a right triangle, a² + b² = c². The hypotenuse c is opposite the right angle. For legs of length 3 and 4, c² = 9 + 16 = 25, so c = 5.',
    quiz: [
      question(
        'Which triangles satisfy a² + b² = c² for side lengths a, b and c?',
        'Right triangles',
        'All triangles',
        'Equilateral triangles',
        'Equality holds when the angle opposite c is 90°. For an equilateral triangle, two equal squares sum to twice the third square.',
      ),
      question(
        'Which side of a right triangle is the hypotenuse?',
        'The longest side',
        'The shortest side',
        'Either leg',
        'The hypotenuse faces the 90° angle. Its square equals the sum of the squares of the two legs, so it exceeds either leg.',
      ),
      question(
        'How long is the hypotenuse if the legs have lengths 3 and 4?',
        '5',
        '7',
        '25',
        'Adding the squares gives 3² + 4² = 25. This is the square of the length. Taking the square root gives 5.',
      ),
    ],
    challenge: question(
      'A 13 m ladder reaches 12 m up a vertical wall. How far is its base from the wall on level ground?',
      '5 m',
      '1 m',
      '25 m',
      'The ladder is the hypotenuse. The horizontal leg has length √(13² − 12²) = √25 = 5 m.',
    ),
  },
  {
    icon: '◎',
    title: 'Newton’s first law',
    subject: 'Physics',
    tutor:
      'With zero net force, an object stays at rest or moves at constant velocity. A sliding puck slows because friction acts on it.',
    quiz: [
      question(
        'What stays constant with zero net force?',
        'Velocity',
        'Position in every case',
        'Distance traveled',
        'Zero net force means zero acceleration. A moving object keeps its speed and direction, so its position still changes.',
      ),
      question(
        'What slows a puck sliding across a rough, level surface?',
        'Friction',
        'Gravity alone',
        'Inertia',
        'Friction acts against the sliding motion. Gravity points down and is balanced by the surface pushing up.',
      ),
      question(
        'How does a moving puck travel if all forces balance?',
        'In a straight line at constant speed',
        'It slows to a stop',
        'In a circle',
        'With no net force the velocity cannot change. Turning in a circle would require a change in direction.',
      ),
    ],
    challenge: question(
      'A train moves east at a constant velocity. What is the direction of the net force?',
      'There is no net force',
      'East',
      'West',
      'Constant velocity means the train has zero acceleration. The forward driving force balances resistance.',
    ),
  },
  {
    icon: '%',
    title: 'Percentages',
    subject: 'Mathematics',
    tutor:
      'A percent expresses a fraction of 100. Multiply a quantity by the rate divided by 100. For a discount, subtract that amount from the original price.',
    quiz: [
      question(
        'Which decimal equals 15%?',
        '0.15',
        '1.5',
        '0.015',
        'Divide 15 by 100 to get 0.15. The other decimals represent 150% and 1.5%.',
      ),
      question('What is 25% of 80?', '20', '25', '40', '25% means one quarter. Dividing 80 by 4 gives 20.'),
      question(
        'A $50 bag is discounted by 10%. What do you pay?',
        '$45',
        '$5',
        '$40',
        'The discount is 0.10 × $50 = $5. Subtract $5 from the original price to get $45.',
      ),
    ],
    challenge: question(
      'A price rises 20% then falls 20%. How does it compare to its starting price?',
      '4% lower',
      'Unchanged',
      '4% higher',
      'The second change uses a larger base. From 100, the price rises to 120, then drops by 24 to 96.',
    ),
  },
  {
    icon: 'Aa',
    title: 'English past tense',
    subject: 'English',
    tutor:
      'Use the simple past for completed events. Regular verbs take -ed. Irregular verbs can change form. After did or did not, use the base verb.',
    quiz: [
      question(
        'Which word completes “We ___ to school yesterday”?',
        'walked',
        'walk',
        'walking',
        'Yesterday places the walk in the past. Walk is regular, so it takes -ed.',
      ),
      question(
        'What is the simple past of “go”?',
        'went',
        'gone',
        'goed',
        'Go is irregular. Went is the simple past, while gone is a participle used with an auxiliary such as have.',
      ),
      question(
        'Which question is correct?',
        'Did you see it?',
        'Did you saw it?',
        'Do you saw it?',
        'Did carries the past tense, so the main verb stays in its base form, see.',
      ),
    ],
    challenge: question(
      'Which sentence describes two completed events correctly?',
      'She came in and sat down.',
      'She came in and sit down.',
      'She come in and sat down.',
      'Both actions took place in the past. The verbs come and sit take the irregular forms came and sat.',
    ),
  },
  {
    icon: '↻',
    title: 'The water cycle',
    subject: 'Geography',
    tutor:
      'Sunlight supplies energy for evaporation. Water vapor cools and condenses into droplets. Water falls as precipitation and returns to rivers, oceans or groundwater.',
    quiz: [
      question(
        'What turns liquid water into vapor at the surface of a lake?',
        'Evaporation',
        'Condensation',
        'Freezing',
        'During evaporation, water molecules escape the liquid surface as gas. Condensation runs in the opposite direction.',
      ),
      question(
        'What forms cloud droplets from water vapor?',
        'Condensation',
        'Melting',
        'Runoff',
        'Cooling can bring air to saturation. Water vapor then condenses into tiny liquid droplets.',
      ),
      question(
        'Which is an example of precipitation?',
        'Snowfall',
        'A puddle drying',
        'Water flowing downhill',
        'Precipitation is water falling from the atmosphere. Snow is solid precipitation, while downhill flow is runoff.',
      ),
    ],
    challenge: question(
      'Warm, moist air rises over a mountain and cools. What can happen as it reaches saturation?',
      'Clouds form',
      'All water evaporates',
      'Water vapor becomes warmer',
      'Cooler air reaches saturation with less water vapor. Excess vapor can condense into droplets, forming clouds.',
    ),
  },
]

if (typeof module !== 'undefined') module.exports = { lessons }
