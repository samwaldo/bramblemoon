// Favourite things (version 125; docs/roadmap.md, "the Kingdom Journal": "friends' favourite things learned by watching
// them"). Each of Sam's own cast has three things they love doing. Tap them while they are doing one and it is learned:
// the storyteller says so and it goes on the journal's Favourite things page. Plain data: by friend, [verb, picture,
// name]; the verbs are the ones in src/content/verbs.js (what a friend is doing when you tap them, `agent.verb`), and
// any of the verbs in a `|` list counts. The storyteller's line for each is in FAVOURITE_LINES (src/content/lines.js),
// keyed `who:verb`.
const FAVOURITES = {
  clementine: [['dance', '💃', 'dancing'], ['magic|sparkle', '🪄', 'spooky magic'], ['eat|tea', '🥞', 'pancakes']],
  julia: [['sing', '🎤', 'singing'], ['dance', '👑', 'dancing at the ball'], ['eat|drink|tea', '☕', 'coffee']],
  mochi: [['sleep|nap', '💤', 'naps'], ['bathe|splash', '🛁', 'warm baths'], ['eat|tea', '🍊', 'snacks']],
  moth: [['read', '📚', 'reading'], ['stargaze|look', '🔭', 'stargazing'], ['brew|magic', '🧪', 'potions']],
  mum: [['stir', '🍲', 'cooking soup'], ['bake', '🥧', 'baking'], ['sit|tea', '🫖', 'a cup of tea']],
  girl: [['play|prance', '🪁', 'playing'], ['dance', '🎶', 'dancing'], ['look', '🧭', 'exploring']],
  alexander: [['look', '🔭', 'keeping watch'], ['dance', '💃', 'the royal ball'], ['tea', '🫖', 'tea parties']],
  stableboy: [['brush', '🐴', 'brushing the ponies'], ['eat|tea', '🍎', 'apples'], ['look|sit', '🌾', 'quiet places']],
};

export { FAVOURITES };
