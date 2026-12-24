// The lantern festival quest chain. Each step names where to go, so the
// tracker, the golden route and the map star all read the same truth.
export const QUESTS = [
  {
    id: 'elder',
    title: 'A Festival Without Light',
    objective: 'Talk to Elder Mara in Sundrift Village',
    target: { x: 880, y: 1560, name: 'Elder Mara' },
    reward: 'The elder trusts you with the festival.',
  },
  {
    id: 'shards',
    title: 'Five Lantern Shards',
    objective: 'Collect lantern shards',
    goal: 5,
    target: { x: 360, y: 820, name: 'Crystal Cave shard' },
    reward: 'The shards hum like distant bells.',
  },
  {
    id: 'parcel',
    title: 'The Miller’s Parcel',
    objective: 'Ride a horse from the stable to Miller Tomas at the windmill',
    target: { x: 1450, y: 820, name: 'Miller Tomas' },
    reward: 'Tomas trades the parcel for festival flour.',
  },
  {
    id: 'beacons',
    title: 'Light the Three Beacons',
    objective: 'Light the beacons at the watchtower, lighthouse and ruins',
    goal: 3,
    target: { x: 1960, y: 500, name: 'Watchtower Beacon' },
    reward: 'The vale can see itself again.',
  },
  {
    id: 'warden',
    title: 'The Stone Warden',
    objective: 'Defeat the Stone Warden in the Ruins of the First Road',
    target: { x: 3050, y: 470, name: 'Stone Warden' },
    reward: 'The First Road is open once more.',
  },
  {
    id: 'return',
    title: 'Lanterns of the Nine Roads',
    objective: 'Return to Elder Mara and begin the festival',
    target: { x: 880, y: 1560, name: 'Elder Mara' },
    reward: 'Every road in the vale is lit.',
  },
  {
    id: 'free',
    title: 'Free Roam',
    objective: 'Explore the vale — shards, coins and roads remain',
    target: null,
    reward: '',
  },
];

export const DIALOGUE = {
  maraStart: [
    'Elder Mara: “You came at dusk, traveler. Tonight the Nine Roads should glow.”',
    '“But the lantern shards scattered, the beacons went dark, and something stony guards the ruins.”',
    '“Gather five shards first. Follow the golden route — and press M whenever you need the map.”',
  ],
  maraReturn: [
    'Elder Mara: “Look at that. Every road lit, every bell awake.”',
    '“Sundrift Vale keeps its festival because you crossed it — on foot, on horseback, over water.”',
    '“Stay as long as you like. The vale is yours to roam.”',
  ],
  tomas: [
    'Miller Tomas: “A parcel, on horseback, before the flour even cooled. Fine riding!”',
    '“Now light the three beacons: watchtower, lighthouse, ruins. Mind the bridge slimes.”',
  ],
  ines: [
    'Keeper Ines: “The lake is calm tonight. Take my boat whenever the bridge feels too far.”',
    '“Press E at the dock to sail, and E again at a shore to step off.”',
  ],
  fisher: [
    'Fisher Bram: “Mirror Lake gives fish, coins and the occasional lost boot.”',
    '“Slimes hate a good sword swing. Space, or click toward them.”',
  ],
  smith: [
    'Smith Petra: “Your sword is honest work. Sprint with Shift, roll your shoulders, swing with Space.”',
    '“Apples from Sunpatch Farm mend a heart. Chickens there judge everyone.”',
  ],
  child: [
    'Little Wren: “I hid coins along every road. Twenty of them! Bet you cannot find them all.”',
    '“The map shows landmarks. The golden sparkles show where your quest wants you.”',
  ],
};
