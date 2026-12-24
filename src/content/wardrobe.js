// The wardrobe's catalogue (version 47): who dresses up, every gown, the hair colours and the sparkly things to wear.
// Plain data with no imports, like the lines, so tools can read it from Node. Adding a gown is one entry in GOWNS plus
// a model per character (`storybook/<id><tag>.glb` and its hair mask; see "Everyone can wear every dress" in
// docs/style-guide.md); adding a sparkle is one entry in SPARKLES plus its builder in src/engine/dressup.js.

// Who dresses up: their display name, size and walk, their own hair colour, and how the hair dye is lifted for them
// (black hair needs a lower brightness reference: see hairDye in src/engine/dressup.js).
// (`gown`: her own gown, which "Tidy up" puts back on: version 92)
const DRESSERS = {
  clementine: { name: 'Princess Clementine', gown: 0, height: 1.5, armHang: 0.42, stride: 0.75, hair: ['brown', '#5a3b22', 'Chestnut brown'], lift: null, styles: true },
  julia: { name: 'Queen Julia', gown: 4, height: 2.05, armHang: 0.16, stride: 0.6, hair: ['black', '#1d1a24', 'Glossy black'], lift: [0.012, 0.65, 1.5] },
};

// Every gown, the same key for everyone: its name, its emoji (a card with no picture yet shows it), what kind of gown
// it is, and each character's model file tag (storybook/<id><tag>). Clementine's four come first (the time of day
// chooses among them), then Julia's eight (4 is her own rainbow gown, 11 her nightgown).
const GOWNS = [
  { key: 0, name: 'Sunrise gown', emoji: '🌅', kind: 'ball', tags: { clementine: '', julia: '-gold' } },
  { key: 1, name: 'Rose gown', emoji: '🌹', kind: 'ball', tags: { clementine: '-crimson', julia: '-crimson' } },
  { key: 2, scene: 'stars', name: 'Starry gown', emoji: '🌙', kind: 'ball', tags: { clementine: '-violet', julia: '-violet' } },
  { key: 3, scene: 'moon', name: 'Spooky gown', emoji: '🦇', kind: 'spooky', tags: { clementine: '-fairy', julia: '-fairy' } },
  { key: 4, name: 'Rainbow gown', emoji: '🌈', kind: 'ball', tags: { clementine: '-rainbow', julia: '' } },
  { key: 5, name: 'Sea-queen gown', emoji: '🐚', kind: 'ball', tags: { clementine: '-sea', julia: '-sea' } },
  { key: 6, name: 'Queen-bee gown', emoji: '🐝', kind: 'ball', tags: { clementine: '-bee', julia: '-bee' } },
  { key: 7, name: 'Sunset-rose gown', emoji: '🌷', kind: 'ball', tags: { clementine: '-rose', julia: '-rose' } },
  { key: 8, scene: 'stars', name: 'Starlight ball gown', emoji: '⭐', kind: 'ball', tags: { clementine: '-star', julia: '-star' } },
  { key: 9, scene: 'stage', name: 'Pop-star dress', emoji: '🎤', kind: 'party', tags: { clementine: '-pop', julia: '-pop' } },
  { key: 10, scene: 'hills', name: 'Riding clothes', emoji: '🐴', kind: 'outdoor', tags: { clementine: '-ride', julia: '-ride' } },
  { key: 11, scene: 'bedtime', name: 'Cosy nightgown', emoji: '🛌', kind: 'bed', tags: { clementine: '-night', julia: '-night' } },
  { key: 12, name: 'Snow-queen gown', emoji: '❄️', kind: 'ball', tags: { clementine: '-snow', julia: '-snow' } },   // (version 73, for the Ice Kingdom)
  { key: 13, name: 'Unicorn gown', emoji: '🦄', kind: 'ball', tags: { clementine: '-unicorn', julia: '-unicorn' } },   // (version 74, for Unicorn Island)
];
const gownFiles = (id) => Object.fromEntries(GOWNS.filter((g) => id in g.tags).map((g) => [g.key, `storybook/${id}${g.tags[id]}`]));

// Hair dyes: key, the tint (a colour, or 'rainbow' for bands from crown to tips), the swatch's CSS and its name.
// Everyone's own colour comes first (DRESSERS[id].hair), then these (less their own: Julia's hair is already black).
const DYES = [
  ['gold', 0xf2c14e, '#f2c14e', 'Sunshine gold'], ['ginger', 0xd9662b, '#d9662b', 'Fox ginger'], ['pink', 0xf28ab2, '#f28ab2', 'Bubblegum pink'],
  ['blue', 0x4fa3e0, '#4fa3e0', 'Mermaid blue'], ['lilac', 0xa98be0, '#a98be0', 'Lilac'],
  ['black', 0x241f2c, '#1d1a24', 'Glossy black'],   // (version 141, Sam: "let Clementine choose black hair")
  ['rainbow', 'rainbow', 'conic-gradient(#e8452e, #f2a93a, #f6d24a, #58b377, #4f8fe0, #7a68d0, #ee7fa8, #e8452e)', 'Rainbow'],
];
// [key, tint or null for her own, css, name] for one character
const hairsFor = (id) => [[DRESSERS[id].hair[0], null, DRESSERS[id].hair[1], DRESSERS[id].hair[2]], ...DYES.filter((d) => d[0] !== DRESSERS[id].hair[0])];

// How the hair is done (version 142, Sam: "straight hair for Clementine, any colour"): key, name, and a little
// picture for its card. Everyone's own style comes first; only those with `styles: true` in DRESSERS can change it
// (Julia's hair is already straight). The straight style is built from the gown being worn (src/engine/straighthair.js).
const STYLES = [['curls', 'Her own curls'], ['straight', 'Straight']];
const stylesFor = (id) => (DRESSERS[id] && DRESSERS[id].styles ? STYLES : STYLES.slice(0, 1));

// The sparkly things, each built and hung on a bone by src/engine/dressup.js (`where` says which, so two things for
// the same place are not worn together: picking one takes the other off).
const SPARKLES = [
  { key: 'wand', name: 'Star wand', emoji: '🪄', where: 'right hand' },
  { key: 'wings', name: 'Fairy wings', emoji: '🧚', where: 'back' },
  { key: 'pearls', name: 'Pearl necklace', emoji: '📿', where: 'neck' },
  { key: 'bow', name: 'Big pink bow', emoji: '🎀', where: 'hair' },
  { key: 'flowers', name: 'Flower crown', emoji: '🌼', where: 'crown' },
  { key: 'clips', name: 'Star clips', emoji: '✨', where: 'hair sides' },
  { key: 'purse', name: 'Heart purse', emoji: '👛', where: 'left hand' },
  { key: 'balloon', name: 'Heart balloon', emoji: '🎈', where: 'left hand' },
  { key: 'tiara', name: 'Star tiara', emoji: '👑', where: 'crown', stars: 3 },   // a reward: unlocked by three style stars (version 49)
  { key: 'gemNecklace', name: 'Rainbow gem necklace', emoji: '💎', where: 'neck', unlock: 'gems' },   // a reward: every treasure gem found (version 57)
  { key: 'locket', name: 'Heart locket', emoji: '💖', where: 'neck', unlock: 'quests' },   // a reward: every friend helped with their errand (version 63)
  { key: 'compass', name: 'Golden compass', emoji: '🧭', where: 'neck', unlock: 'explore' },   // a reward: every place on the world map explored (version 69)
  { key: 'crystalCrown', name: 'Crystal crown', emoji: '👑', where: 'crown', unlock: 'gems2' },   // a reward: all eighteen treasure gems (version 82)
  // the errands' presents (version 96): the friend Clementine helps gives her one (`unlock: 'errand:<id>'`, src/content/quests.js)
  { key: 'heartClips', name: 'Heart clips', emoji: '💗', where: 'hair sides', unlock: 'errand:teddy' },
  { key: 'moonPendant', name: 'Moon necklace', emoji: '🌙', where: 'neck', unlock: 'errand:spellbook' },
  { key: 'duckClip', name: 'Duck hair clip', emoji: '🦆', where: 'hair sides', unlock: 'errand:duck' },
  { key: 'unicornBand', name: 'Unicorn headband', emoji: '🦄', where: 'crown', unlock: 'errand:horseshoe' },
  { key: 'rainbowClips', name: 'Rainbow flower clips', emoji: '🌈', where: 'hair sides', unlock: 'errand:paintpot' },
  { key: 'notePendant', name: 'Music note necklace', emoji: '🎵', where: 'neck', unlock: 'errand:musicbox' },
  { key: 'snowTiara', name: 'Snowflake tiara', emoji: '❄️', where: 'crown', unlock: 'errand:iceskate' },
  { key: 'rosePin', name: 'Rose hair pin', emoji: '🌹', where: 'hair', unlock: 'errand:flowers' },
  { key: 'starPendant', name: 'Star necklace', emoji: '⭐', where: 'neck', unlock: 'errand:plush' },
  { key: 'cloverPendant', name: 'Lucky clover necklace', emoji: '🍀', where: 'neck', unlock: 'errand:lantern' },
  { key: 'witchHat', name: 'Little witch hat', emoji: '🧙', where: 'crown', unlock: 'errand:wand' },
  // the outings' presents (version 131): the friend Clementine takes on an outing gives her one (`unlock: 'outing:<id>'`,
  // src/content/outings.js)
  { key: 'snowflakeClips', name: 'Snowflake clips', emoji: '❄️', where: 'hair sides', unlock: 'outing:snowcastle' },
  { key: 'hornPendant', name: 'Unicorn horn necklace', emoji: '🦄', where: 'neck', unlock: 'outing:unicorns' },
  { key: 'cloudClips', name: 'Cloud clips', emoji: '☁️', where: 'hair sides', unlock: 'outing:cloudnap' },
  { key: 'shootingStar', name: 'Shooting star necklace', emoji: '🌠', where: 'neck', unlock: 'outing:stars' },
  { key: 'mushroomClip', name: 'Toadstool clip', emoji: '🍄', where: 'hair sides', unlock: 'outing:mushrooms' },
  { key: 'crystalPendant', name: 'Crystal necklace', emoji: '💎', where: 'neck', unlock: 'outing:crystals' },
  { key: 'horseshoePendant', name: 'Lucky horseshoe necklace', emoji: '🐴', where: 'neck', unlock: 'outing:unicornboy' },
  { key: 'shellPendant', name: 'Mermaid shell necklace', emoji: '🐚', where: 'neck', unlock: 'outing:mermaids' },
  { key: 'potionPendant', name: 'Potion bottle necklace', emoji: '🧪', where: 'neck', unlock: 'outing:cauldron' },
  { key: 'ballBow', name: 'Ballroom bow', emoji: '🎀', where: 'hair', unlock: 'outing:ball' },
  { key: 'bellPendant', name: 'Little bell necklace', emoji: '🔔', where: 'neck', unlock: 'outing:lookout' },
  { key: 'boatClip', name: 'Sailing boat clip', emoji: '⛵', where: 'hair sides', unlock: 'outing:boat' },
  { key: 'lighthousePendant', name: 'Lighthouse necklace', emoji: '🗼', where: 'neck', unlock: 'outing:lighthouse' },
  { key: 'goldenEgg', name: 'Golden egg necklace', emoji: '🥚', where: 'neck', unlock: 'outing:beanstalk' },
  // Clementine's adventures (version 140): each one's prize, made for her by the friend who asked (`unlock: 'adventure:<id>'`,
  // src/content/adventures.js)
  { key: 'moonCape', name: 'Moonlight cape', emoji: '🌙', where: 'back', unlock: 'adventure:moonCape' },
  { key: 'rainbowTrain', name: 'Rainbow ribbon train', emoji: '🎀', where: 'back', unlock: 'adventure:rainbowTrain' },
  { key: 'blossomCrown', name: 'Clementine blossom crown', emoji: '🌼', where: 'crown', unlock: 'adventure:blossomCrown' },
  { key: 'bakingApron', name: 'Baking day apron', emoji: '🧁', where: 'front', unlock: 'adventure:bakingApron' },   // (version 147)
  { key: 'friendBracelets', name: 'Friendship bracelets', emoji: '💞', where: 'wrists', unlock: 'adventure:friendBracelets' },
  { key: 'ponyRosette', name: 'Pony rosette', emoji: '🏅', where: 'hair', unlock: 'adventure:ponyRosette' },
  // things to hold, made in Meshy (version 61): `model` is the file, `hold` how it sits in the hand (the bone, its height,
  // where it sits from the hand and how it is turned, in the hand's frame at rest)
  { key: 'parasol', name: 'Lace parasol', emoji: '☂️', where: 'right hand', model: 'props/parasol', hold: { bone: 'RightHand', height: 0.9, at: [0.05, -0.12, -0.04], rot: [-0.6, 0, -0.5] } },   // (tipped back over the shoulder, clear of her face)
  { key: 'teddy', name: 'Teddy bear', emoji: '🧸', where: 'left hand', model: 'props/teddy', hold: { bone: 'LeftHand', height: 0.36, at: [0, -0.24, 0.1], rot: [0, 0.4, 0] } },
  // version 70, made in Meshy for the new places: a lantern for the caves (with a candle that glows), a snowflake wand for the Ice Kingdom and a cuddly unicorn
  { key: 'lantern', name: 'Glowing lantern', emoji: '🏮', where: 'right hand', model: 'props/lantern', hold: { bone: 'RightHand', height: 0.34, at: [0, -0.31, 0.03], rot: [0, 0, 0], glow: [0, 0.13, 0.03, 0xffc86a, 0.055] } },
  { key: 'snowwand', name: 'Snowflake wand', emoji: '❄️', where: 'right hand', model: 'props/snowwand', hold: { bone: 'RightHand', height: 0.52, at: [0, -0.14, 0.03], rot: [0.25, 0, -0.15] } },
  { key: 'unicornplush', name: 'Cuddly unicorn', emoji: '🦄', where: 'left hand', model: 'props/unicornplush', hold: { bone: 'LeftHand', height: 0.38, at: [0, -0.25, 0.1], rot: [0, 0.4, 0] } },
  { key: 'bouquet', name: 'Flower bouquet', emoji: '💐', where: 'left hand', model: 'props/bouquet', hold: { bone: 'LeftHand', height: 0.38, at: [0, -0.16, 0.08], rot: [0.35, 0, 0.1] } },
];

// The Magic Mirror's wishes (version 49): one at a time, a dress-up challenge shown in the wardrobe, which lights up as
// soon as the outfit being tried on fits it; wearing it earns a style star. A wish is met when any one of its `any`
// conditions holds, and a condition holds when all of its parts do: `gown` (one of these gowns), `hair` (one of these
// colours), `wear` (all of these sparkly things), `count` (at least this many sparkly things). What the Mirror says
// for each is in WISH_LINES in lines.js, by the same key.
const WISHES = [
  { key: 'sea', emoji: '🐚', any: [{ gown: [5] }, { hair: ['blue'] }] },
  { key: 'rainbow', emoji: '🌈', any: [{ gown: [4] }, { hair: ['rainbow'] }] },
  { key: 'spooky', emoji: '🦇', any: [{ gown: [3] }] },
  { key: 'party', emoji: '🎈', any: [{ gown: [9] }, { wear: ['balloon'] }] },
  { key: 'garden', emoji: '🌼', any: [{ wear: ['flowers'] }] },
  { key: 'bedtime', emoji: '🛌', any: [{ gown: [11] }] },
  { key: 'pink', emoji: '🎀', any: [{ hair: ['pink'] }, { wear: ['bow'] }, { gown: [7] }] },
  { key: 'fairy', emoji: '🧚', any: [{ wear: ['wings', 'wand'] }] },
  { key: 'riding', emoji: '🐴', any: [{ gown: [10] }] },
  { key: 'sparkly', emoji: '✨', any: [{ count: 3 }] },
  { key: 'golden', emoji: '🌟', any: [{ hair: ['gold'] }] },
  { key: 'queen', emoji: '⭐', any: [{ gown: [8], wear: ['pearls'] }] },
  { key: 'bees', emoji: '🐝', any: [{ gown: [6] }] },
  { key: 'snow', emoji: '❄️', any: [{ gown: [2], hair: ['blue', 'lilac'] }] },
  { key: 'picnic', emoji: '🧺', any: [{ wear: ['parasol'] }, { wear: ['bouquet'] }] },
  { key: 'cuddle', emoji: '🧸', any: [{ wear: ['teddy'] }] },
  { key: 'lantern', emoji: '🏮', any: [{ wear: ['lantern'] }] },   // (version 70: wishes for the new places)
  { key: 'snowday', emoji: '❄️', any: [{ wear: ['snowwand'] }, { gown: [12] }] },
  { key: 'unicorn', emoji: '🦄', any: [{ wear: ['unicornplush'] }, { gown: [13] }] },
];
// does an outfit ({ gown, hair, wear: Set }) meet a wish?
const wishMet = (w, d) => !!w && w.any.some((c) => (!c.gown || c.gown.includes(d.gown)) && (!c.hair || c.hair.includes(d.hair)) && (!c.wear || c.wear.every((k) => d.wear.has(k))) && (!c.count || d.wear.size >= c.count));

export { DRESSERS, DYES, GOWNS, SPARKLES, STYLES, WISHES, gownFiles, hairsFor, stylesFor, wishMet };
