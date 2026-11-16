// The look of the game. The art direction (docs/style-guide.md) is Sam's storybook style: ink linework and a
// limited palette of teal, cream and amber, like a graphic novel softened with 1980s Disney cel animation.
//   ink:      soft ink outlines drawn round every shape (InkPass in main.js), the storybook palette for the sky,
//             light and colour grade (SKY_INK), and the recoloured texture pack (assets/textures/ink/)
//   classic:  the candy-coloured look the game had up to version 27. Add ?look=classic to the address to see it.
const LOOK = (() => {
  const classic = /[?&]look=classic\b/.test(location.search);
  return {
    ink: !classic,
    // the ink line. `color` is the ink itself (linear, before tone mapping) and `tint` is how far the line takes its
    // colour from what it is drawn on instead (a darker shade of the wall, the carpet, the dress), which reads as a
    // soft coloured pencil line, not a black pen. `strength` is how dark it goes, `crease` how much of a line the
    // inside corners and brick edges get next to a shape's outline, `width` scales its thickness, and the fade values
    // are how far from the middle of the view it has faded away (distant trees in the haze shouldn't be scribbled over).
    // Version 30 made the line thinner, softer and coloured: version 28's black pen crowded the castle.
    line: { color: [0.03, 0.055, 0.075], tint: 0.6, strength: 0.8, crease: 0.32, width: 0.7, fadeNear: 42, fadeFar: 96 },
  };
})();

// the interface takes its colours from the look too (see `html.ink` in css/style.css)
document.documentElement.classList.toggle('ink', LOOK.ink);

export { LOOK };
