// Moth's potions (version 109; Moth's since version 111): the ingredients that sparkle in places round the kingdom, and what two of them make
// in the cauldron in the Witch's Tower. Plain data, read by src/features/potions.js (and the voice tools, for the lines
// in src/content/lines.js POTION_LINES).
// An ingredient: where it sparkles (`place`, and `at`: on a place's own plot measured from its middle, on the castle's
// ground or a place joined to it in world units), its colour and the little picture on its button.
// A potion: the two ingredients it needs (either order), its colour, and what it does (`effect`, see potions.js).
const INGREDIENTS = [
  { id: 'mushroom', name: 'a glowing mushroom', icon: '🍄', place: 'forest', at: [-1.4, 0, 4.4], color: 0x9fe0ff },
  { id: 'frost', name: 'a frost crystal', icon: '❄️', place: 'ice', at: [-6.6, 0, 4.6], color: 0xbfefff },
  { id: 'pearl', name: 'a pearl', icon: '🫧', place: 'lagoon', at: [2.4, 0, -1.6], color: 0xfff0f6 },
  { id: 'rainbow', name: 'a rainbow drop', icon: '🌈', place: 'island', at: [-3.6, 0, 4.8], color: 0xff9fc4 },
  { id: 'honey', name: 'a pot of honey', icon: '🍯', place: 'garden', at: [-30.2, 0, -8.4], color: 0xf2c14e },
  { id: 'apple', name: 'a golden apple', icon: '🍎', place: 'castle', at: [5.6, 0, -40.8], color: 0xffc24a },
  { id: 'star', name: 'a pinch of star dust', icon: '⭐', place: 'dream', at: [3.6, 0, 0.8], color: 0xfff2b0 },
];
const POTIONS = [
  { id: 'snow', name: 'Snow Potion', needs: ['frost', 'pearl'], color: 0xbfefff, effect: 'snow' },
  { id: 'rainbow', name: 'Rainbow Potion', needs: ['rainbow', 'honey'], color: 0xff9fc4, effect: 'rainbow' },
  { id: 'starfall', name: 'Starfall Potion', needs: ['star', 'mushroom'], color: 0xfff2b0, effect: 'starfall' },
  { id: 'bloom', name: 'Blossom Potion', needs: ['apple', 'honey'], color: 0xffb8d8, effect: 'bloom' },
  { id: 'bubbles', name: 'Bubble Potion', needs: ['pearl', 'rainbow'], color: 0x9fe8ff, effect: 'bubbles' },
  { id: 'glow', name: 'Sparkle Potion', needs: ['mushroom', 'frost'], color: 0xc8a8ff, effect: 'glow' },
  { id: 'dragon', name: 'Dragon Potion', needs: ['apple', 'star'], color: 0xff8a3a, effect: 'dragon' },
];
// Wishes (version 112): Sam's own cast wish for something a potion can do. One friend at a time has a wish (a thought
// bubble over their head); tap them to hear it, brew that potion and the wish comes true. Their lines are in
// POTION_LINES.wish (src/content/lines.js), in their own voices.
const WISHES = [
  { who: 'clementine', potion: 'snow', icon: '❄️' },
  { who: 'julia', potion: 'rainbow', icon: '🌈' },
  { who: 'mochi', potion: 'dragon', icon: '🐉' },
  { who: 'moth', potion: 'starfall', icon: '🌠' },
  { who: 'mum', potion: 'bloom', icon: '🌸' },
  { who: 'girl', potion: 'bubbles', icon: '🫧' },
  { who: 'stableboy', potion: 'glow', icon: '✨' },
];
const recipeFor = (a, b) => POTIONS.find((p) => (p.needs[0] === a && p.needs[1] === b) || (p.needs[0] === b && p.needs[1] === a)) || null;

export { INGREDIENTS, POTIONS, WISHES, recipeFor };
