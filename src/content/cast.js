// The cast: every friend's name, title, colours, walking speed, fallback browser voice and daily schedule. Pure data.

const DEFS = [
  { id: 'isla', title: 'The Ice Princess', name: 'Princess Tindra', short: 'Tindra', species: 'h', color: '#8fc6ff', c2: '#3f63c9', speed: 2.4,
    voice: { prefer: ['Samantha', 'Flo', 'Shelley', 'Karen', 'Google US English', 'Victoria', 'Allison', 'Ava'], pitch: 1.35, rate: 1.0 },
    schedule: [['kitchen', 'eat'], ['throne', 'sit'], ['court', 'magic'], ['bedroom', 'sleep']] },
  { id: 'nocturna', title: 'The Night Witch', name: 'Nocturna', short: 'Nocturna', species: 'h', color: '#c49bff', c2: '#4a2382', speed: 2.2,
    voice: { prefer: ['Moira', 'Tessa', 'Kate', 'Serena', 'Martha', 'Google UK English Female', 'Fiona', 'Karen'], pitch: 0.72, rate: 0.9 },
    schedule: [['tower', 'nap'], ['kitchen', 'bake'], ['court', 'magic'], ['tower', 'brew']] },
  { id: 'mochi', title: 'The Capybara in a Clementine Hat', name: 'Mochi', short: 'Mochi', species: 'q', color: '#ffac5a', c2: '#9a5a22', speed: 1.9,
    voice: { prefer: ['Grandpa', 'Rocko', 'Ralph', 'Fred', 'Reed', 'Daniel', 'Google UK English Male', 'Alex'], pitch: 0.55, rate: 0.72 },
    schedule: [['stable', 'eat'], ['court', 'bathe'], ['throne', 'idle'], ['bedroom', 'sleep']] },
  { id: 'stardust', title: 'The Rainbow Unicorn', name: 'Stardust', short: 'Stardust', species: 'q', color: '#ffa6d6', c2: '#b0457e', speed: 3.0,
    voice: { prefer: ['Sandy', 'Karen', 'Tessa', 'Samantha', 'Google US English', 'Kathy', 'Victoria'], pitch: 1.25, rate: 1.08 },
    schedule: [['stable', 'eat'], ['meadow', 'prance'], ['kitchen', 'eat'], ['stable', 'sleep']] },
  { id: 'iris', title: 'The Rainbow Fairy', name: 'Iris', short: 'Iris', species: 'f', color: '#ffd35c', c2: '#e2557a', speed: 2.7,
    voice: { prefer: ['Junior', 'Kathy', 'Flo', 'Shelley', 'Samantha', 'Google US English', 'Karen'], pitch: 1.9, rate: 1.12 },
    schedule: [['court', 'water'], ['throne', 'rainbow'], ['court', 'magic'], ['tower', 'stargaze']] },
  { id: 'julia', title: 'Queen of Bramblemoon', name: 'Queen Julia', short: 'Julia', species: 'h', color: '#ff6b7a', c2: '#9e1230', speed: 2.3,
    voice: { prefer: ['Serena', 'Kate', 'Martha', 'Fiona', 'Google UK English Female', 'Moira', 'Tessa'], pitch: 0.95, rate: 0.95 },
    schedule: [['kitchen', 'eat'], ['gallery', 'look'], ['throne', 'sit'], ['court', 'sing']] },
  { id: 'clementine', title: 'The Little Princess with a Spooky Side', name: 'Princess Clementine', short: 'Clementine', species: 'h', color: '#ffcf5a', c2: '#6a2a8a', speed: 2.6,
    voice: { prefer: ['Samantha', 'Karen', 'Allison', 'Ava', 'Google US English', 'Victoria'], pitch: 1.6, rate: 1.05 },
    schedule: [['kitchen', 'eat'], ['meadow', 'dance'], ['throne', 'dance'], ['tower', 'magic']] },
];

export { DEFS };
