// The cast: every friend's name, title, colours, walking speed, fallback browser voice and daily schedule. Pure data.
// The first seven are the castle friends in the tray; the rest (`tier: 2`) are in the More panel.

const DEFS = [
  { id: 'isla', title: 'The Ice Princess', name: 'Princess Tindra', short: 'Tindra', species: 'h', color: '#8fc6ff', c2: '#3f63c9', speed: 2.4,
    voice: { prefer: ['Samantha', 'Flo', 'Shelley', 'Karen', 'Google US English', 'Victoria', 'Allison', 'Ava'], pitch: 1.35, rate: 1.0 },
    schedule: [['kitchen', 'eat'], ['ice', 'dance'], ['court', 'magic'], ['bedroom', 'sleep']] },   // (skating in her Ice Kingdom at midday, version 72)
  { id: 'nocturna', title: 'The Night Witch', name: 'Nocturna', short: 'Nocturna', species: 'h', color: '#c49bff', c2: '#4a2382', speed: 2.2,
    voice: { prefer: ['Moira', 'Tessa', 'Kate', 'Serena', 'Martha', 'Google UK English Female', 'Fiona', 'Karen'], pitch: 0.72, rate: 0.9 },
    schedule: [['noctroom', 'nap'], ['kitchen', 'bake'], ['forest', 'magic'], ['tower', 'brew']] },   // (the night witch naps in her own bedroom of a morning, version 95)   // (gathering glowing mushrooms in the forest of an evening, version 72)
  { id: 'mochi', title: 'The Capybara in a Clementine Hat', name: 'Mochi', short: 'Mochi', species: 'q', color: '#ffac5a', c2: '#9a5a22', speed: 1.9,
    voice: { prefer: ['Grandpa', 'Rocko', 'Ralph', 'Fred', 'Reed', 'Daniel', 'Google UK English Male', 'Alex'], pitch: 0.55, rate: 0.72 },
    schedule: [['caves', 'look'], ['lake', 'bathe'], ['throne', 'sit'], ['mochiroom', 'sleep']] },   // (the mine cart in the caves of a morning, and back to the Throne Room in the evening, where he turns into a dragon beside the queen: version 72)
  { id: 'stardust', title: 'The Rainbow Unicorn', name: 'Stardust', short: 'Stardust', species: 'q', color: '#ffa6d6', c2: '#b0457e', speed: 3.0,
    voice: { prefer: ['Sandy', 'Karen', 'Tessa', 'Samantha', 'Google US English', 'Kathy', 'Victoria'], pitch: 1.25, rate: 1.08 },
    schedule: [['stable', 'eat'], ['paddock', 'prance'], ['island', 'prance'], ['starroom', 'sleep']] },   // (visiting her cousins on Unicorn Island of an evening, version 72)
  { id: 'iris', title: 'The Rainbow Fairy', name: 'Iris', short: 'Iris', species: 'f', color: '#ffd35c', c2: '#e2557a', speed: 2.7,
    voice: { prefer: ['Junior', 'Kathy', 'Flo', 'Shelley', 'Samantha', 'Google US English', 'Karen'], pitch: 1.9, rate: 1.12 },
    schedule: [['garden', 'water'], ['forest', 'dance'], ['court', 'magic'], ['irisroom', 'sleep']] },   // (dancing in the fairy ring at midday, version 72)
  { id: 'julia', title: 'Queen of Bramblemoon', name: 'Queen Julia', short: 'Julia', species: 'h', color: '#ff6b7a', c2: '#9e1230', speed: 2.3,
    voice: { prefer: ['Serena', 'Kate', 'Martha', 'Fiona', 'Google UK English Female', 'Moira', 'Tessa'], pitch: 0.95, rate: 0.95 },
    schedule: [['kitchen', 'eat'], ['gallery', 'look'], ['throne', 'sit'], ['juliaroom', 'sleep']] },   // (everyone sleeps in their own bedroom at midnight since version 95)
  { id: 'clementine', title: 'The Little Princess with a Spooky Side', name: 'Princess Clementine', short: 'Clementine', species: 'h', color: '#ffcf5a', c2: '#6a2a8a', speed: 2.6,
    voice: { prefer: ['Samantha', 'Karen', 'Allison', 'Ava', 'Google US English', 'Victoria'], pitch: 1.6, rate: 1.05 },
    schedule: [['kitchen', 'eat'], ['meadow', 'dance'], ['throne', 'dance'], ['clemroom', 'sleep']] },
  // ---- the second tier (version 38): the people of the village, and Moth the young witch ----
  // Picked from the More panel at the end of the friends tray rather than the tray itself (`tier: 2`), grouped there by
  // where they live (`home`). They live their own day, often crossing paths with the castle: Mum bakes in the castle
  // kitchen at midday, the village girl plays in the meadow with Clementine, the stable boy brushes Stardust in the
  // castle stable, and Moth follows Nocturna about. They are not at the tea party. The village girl and the stable boy
  // have no names yet (Sam's to give): `short` is what others call them meanwhile.
  { id: 'mum', tier: 2, home: 'village', title: 'Keeper of the Inn', name: 'Mum', short: 'Mum', species: 'h', color: '#e2584a', c2: '#7a1f14', speed: 2.0,
    voice: { prefer: ['Moira', 'Kate', 'Serena', 'Google UK English Female', 'Fiona', 'Tessa'], pitch: 1.0, rate: 0.98 },
    schedule: [['inn', 'stir'], ['kitchen', 'bake'], ['inn', 'stir'], ['inn', 'sleep']] },
  { id: 'girl', tier: 2, home: 'village', title: "Mum's Daughter", name: 'The Village Girl', short: 'little one', species: 'h', color: '#f2a93a', c2: '#2f6e66', speed: 2.6,
    voice: { prefer: ['Karen', 'Samantha', 'Google UK English Female', 'Flo', 'Shelley'], pitch: 1.5, rate: 1.08 },
    schedule: [['village', 'play'], ['lake', 'play'], ['inn', 'eat'], ['inn', 'sleep']] },
  { id: 'stableboy', tier: 2, home: 'village', title: 'Keeper of the Horses', name: 'The Stable Boy', short: 'stable boy', species: 'h', color: '#6fa0e0', c2: '#2c4a8a', speed: 2.2,
    voice: { prefer: ['Junior', 'Daniel', 'Google UK English Male', 'Alex', 'Fred'], pitch: 1.4, rate: 0.95 },
    schedule: [['stable', 'brush'], ['paddock', 'brush'], ['stable', 'look'], ['inn', 'sleep']] },
  { id: 'moth', tier: 2, home: 'village', title: 'The Young Witch', name: 'Moth', short: 'Moth', species: 'h', color: '#6fb3c8', c2: '#1f3a5c', speed: 2.3,
    voice: { prefer: ['Kate', 'Serena', 'Google UK English Female', 'Moira', 'Samantha'], pitch: 1.35, rate: 0.92 },
    schedule: [['hideout', 'read'], ['forest', 'read'], ['court', 'magic'], ['hideout', 'stargaze']] },   // since version 40 she lives in her hideout in the village and visits the castle
];

export { DEFS };
