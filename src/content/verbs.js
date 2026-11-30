// What friends can be doing (verbs), their labels, and which verb each kind of friend falls back to.

const VERB_LABEL = { ride: 'Riding', eat: 'Eating', sleep: 'Sleeping', nap: 'Napping', sit: 'Sitting', stir: 'Cooking', bake: 'Baking', brew: 'Brewing', magic: 'Doing magic', dance: 'Dancing', brush: 'Grooming', look: 'Looking', read: 'Reading', water: 'Watering', play: 'Playing', idle: 'Hanging out', stargaze: 'Stargazing', splash: 'Splashing', rainbow: 'Rainbows', bathe: 'Bathing', drink: 'Drinking', prance: 'Prancing', sparkle: 'Sparkling', sing: 'Singing', tea: 'Having tea', walk: 'Walking', wait: 'Waiting' };
const VERB_MAP = {
  h: { bathe: 'splash', drink: 'splash', prance: 'dance', sparkle: 'magic', rainbow: 'magic', water: 'look' },
  q: { stir: 'eat', bake: 'eat', brew: 'idle', dance: 'prance', brush: 'idle', read: 'look', water: 'look', play: 'prance', stargaze: 'look', splash: 'bathe', nap: 'sleep', sit: 'sleep', sparkle: 'magic', rainbow: 'magic' },
  f: { stir: 'sparkle', bake: 'sparkle', brew: 'sparkle', play: 'dance', nap: 'sleep', bathe: 'sparkle', drink: 'sparkle', prance: 'dance', read: 'look', sit: 'sparkle', splash: 'sparkle' },
};
const resolveVerb = (sp, v) => (v && VERB_MAP[sp][v]) || v;

export { VERB_LABEL, resolveVerb };
