// The look of the game. The art direction (docs/style-guide.md) is Sam's storybook style: ink linework and a
// limited palette of teal, cream and amber, like a graphic novel softened with 1980s Disney cel animation.
//   ink:      black ink outlines drawn round every shape (InkPass in main.js), the storybook palette for the sky,
//             light and colour grade (SKY_INK), and the recoloured texture pack (assets/textures/ink/)
//   classic:  the candy-coloured look the game had up to version 27. Add ?look=classic to the address to see it.
const LOOK = (() => {
  const classic = /[?&]look=classic\b/.test(location.search);
  return {
    ink: !classic,
    // the ink line: its colour (linear, before tone mapping), how dark it goes, and how far from the middle of the
    // view it has faded away (distant trees in the haze shouldn't be scribbled over)
    line: { color: [0.012, 0.03, 0.045], strength: 0.92, fadeNear: 42, fadeFar: 96 },
  };
})();

// the interface takes its colours from the look too (see `html.ink` in css/style.css)
document.documentElement.classList.toggle('ink', LOOK.ink);

export { LOOK };
