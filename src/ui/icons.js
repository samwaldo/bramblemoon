// The little line icons used on buttons, room labels and the sky ribbon.

const svg = (inner, fill = false) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICON = {
  sunrise: svg('<path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 5v3M5.2 9.2l1.7 1.7M18.8 9.2l-1.7 1.7M2.5 21h19"/>'),
  sun: svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>'),
  sunset: svg('<path d="M3 16h18M7 16a5 5 0 0 1 10 0M12 3.5v5M9.6 6.2 12 8.6l2.4-2.4M2.5 20h19"/>'),
  moon: svg('<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.4 6.4 0 0 0 10 10z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="currentColor" stroke-width="1"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  timeOn: svg('<circle cx="12" cy="12.5" r="8.5"/><path d="M12 8v4.8l3.2 1.9M9.5 2.5h5"/>'),
  timeOff: svg('<circle cx="12" cy="12.5" r="8.5"/><path d="M10 9.5v6M14 9.5v6M9.5 2.5h5"/>'),
  pause: svg('<rect x="6.5" y="5.5" width="3.8" height="13" rx="1" fill="currentColor"/><rect x="13.7" y="5.5" width="3.8" height="13" rx="1" fill="currentColor"/>'),
  soundOn: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  soundOff: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  rotL: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 3.8v4.7h4.7"/>'),
  rotR: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M20 3.8v4.7h-4.7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  mug: svg('<path d="M5 7.5h10v9.5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M15 9.5h1.8a2.5 2.5 0 0 1 0 5H15"/><path d="M8 4.5c0-1 1-1 1-2M11.5 4.5c0-1 1-1 1-2"/>'),   // the inn
  house: svg('<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M5.5 10v10.5h13V10"/><path d="M10 20.5v-5.5h4v5.5"/>'),
  castle: svg('<path d="M3.5 20.5V9.5h2.5v2h2v-2h2.5v2H12V5.5l1.5-2 1.5 2v6h1.5v-2h2.5v2h2v-2h.5v11h-6v-3.5a2.5 2.5 0 0 0-5 0v3.5z"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.8v.6"/><path d="M12 17.2v.3"/>'),
  tower: svg('<path d="M12 2.5 16.5 9h-9z"/><path d="M8.5 9h7v11.5h-7z"/><path d="M11 20.5v-3a1 1 0 0 1 2 0v3M11.2 12.5h1.6"/>'),
  crown: svg('<path d="M3.5 8l4.2 4.2L12 6l4.3 6.2L20.5 8l-1.8 10.5H5.3z"/><path d="M5.5 21h13"/>'),
  pot: svg('<path d="M4 11h16M5.5 11l1 7.2a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-7.2M9 7.5c0-1.2 1-1.2 1-2.4M13 7.5c0-1.2 1-1.2 1-2.4"/>'),
  frame: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><rect x="6.5" y="7.5" width="11" height="9"/><circle cx="12" cy="11" r="1.8"/><path d="M8.5 16.5c1-2 5.9-2 7 0"/>'),
  bed: svg('<path d="M3 19v-9M3 15.5h18M21 19v-5.5a2 2 0 0 0-2-2h-8.5v4"/><circle cx="6.8" cy="12.3" r="1.8"/>'),
  fountain: svg('<path d="M4 16h16l-1.5 4h-13zM12 16V8M12 8c-2.5 0-4.5 1.8-5 4M12 8c2.5 0 4.5 1.8 5 4M9 5.5l3 2.5 3-2.5"/>'),
  horseshoe: svg('<path d="M7.5 20H5.2c-1.6-3.2-2-6.7-1-9.8a8.2 8.2 0 0 1 15.6 0c1 3.1.6 6.6-1 9.8h-2.3c1.4-3 1.8-5.8 1-8.2a5.6 5.6 0 0 0-10.6 0c-.8 2.4-.4 5.2 1 8.2z"/>'),
  shell: svg('<path d="M12 20.5c-5 0-8.5-3.5-8.5-8C3.5 7.5 7.3 4 12 4s8.5 3.5 8.5 8.5c0 4.5-3.5 8-8.5 8z"/><path d="M12 20.5V4M12 20.5 6 7M12 20.5 18 7M12 20.5 3.8 11M12 20.5l8.2-9.5"/>'),   // Mermaid Lagoon (version 93)
  snowflake: svg('<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>'),   // the ice palace (version 93)
  boat: svg('<path d="M3 14h18l-2.5 4.5a2 2 0 0 1-1.7 1H7.2a2 2 0 0 1-1.7-1z"/><path d="M12 14V4l6 7.5h-6M12 6.5 7 11.5h5"/>'),
  carrot: svg('<path d="M16 8 4.5 19.5l.3-3.8L13 7.2a2.2 2.2 0 0 1 3 .8z"/><path d="M16 8c1-2 2.5-3.5 4.5-4M16 8c1.5-.5 3-.3 4.5.5M15.5 7.5c0-1.6-.4-3.2-1.5-4.5"/><path d="M8.5 13.5l1.2 1.2M11 11l1.2 1.2"/>'),
  fence: svg('<path d="M5.5 20V7.5L7 5l1.5 2.5V20M15.5 20V7.5L17 5l1.5 2.5V20M3 10.5h18M3 15.5h18"/>'),
  flower: svg('<circle cx="12" cy="9" r="2.2"/><path d="M12 11.2V21M12 16c-2 0-3.5-1-4-2.8M12 18c2 0 3.5-1 4-2.8"/><path d="M12 6.8c0-2.2 3.5-2.2 3.5 0 2.2 0 2.2 3.5 0 3.5M12 6.8c0-2.2-3.5-2.2-3.5 0-2.2 0-2.2 3.5 0 3.5"/>'),
  music: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  bat: svg('<path d="M12 9.5c.8-1 1.6-1 2.4 0 1.2-2 3.6-3 7.1-2.5-1.6 1-2.2 2.6-1.8 4.6-1.6-.6-3-.3-4 .9-1-.4-2.1 0-2.8 1.5L12 15.5l-.9-1.5c-.7-1.5-1.8-1.9-2.8-1.5-1-1.2-2.4-1.5-4-.9.4-2-.2-3.6-1.8-4.6 3.5-.5 5.9.5 7.1 2.5.8-1 1.6-1 2.4 0z"/><path d="M10.8 8.6 10.4 7M13.2 8.6l.4-1.6"/>'),
  ghost: svg('<path d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5l-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6-2.1-1.6z"/><circle cx="9.6" cy="11" r="1.1" fill="currentColor"/><circle cx="14.4" cy="11" r="1.1" fill="currentColor"/>'),
  group: svg('<circle cx="8" cy="8.5" r="2.6"/><circle cx="16" cy="8.5" r="2.6"/><circle cx="12" cy="6" r="2.4"/><path d="M3.5 19c0-3 2-5 4.5-5s4 1.6 4 4M12 18c0-2.4 1.5-4 4-4s4.5 2 4.5 5M8.5 13c.8-1.6 2-2.4 3.5-2.4s2.7.8 3.5 2.4"/>'),
  scroll: svg('<path d="M7 4h10.5a2.5 2.5 0 0 1 0 5H17v9.5a2.5 2.5 0 0 1-2.5 2.5H6"/><path d="M7 4a2.5 2.5 0 0 0-2.5 2.5V8H7M6 21a2.5 2.5 0 0 0 2.5-2.5V4M11 9h3M11 12.5h3M11 16h2"/>'),
  roof: svg('<path d="M2.5 11.5 12 4l9.5 7.5M5 10v9.5h14V10"/><path d="M10 19.5v-5h4v5"/>'),
  eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  teapot: svg('<path d="M6 10.5h10v3.5a5 5 0 0 1-10 0z"/><path d="M16 11.5c2.4-.3 3.6 1 3.2 2.6-.4 1.4-1.8 2-3.6 1.6M6 12 3.5 9.5M9 10.5c0-1.4 1.3-2.5 2.9-2.5s3.1 1.1 3.1 2.5M12 6.5v1.5M5 21h12"/>'),
  cloud: svg('<path d="M7 19h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.6 9.7 4.65 4.65 0 0 0 7 19z"/><path d="M12 8.6V3.5l3 1.3-3 1.3"/>'),   // the Cloud Kingdom (version 137)
  crag: svg('<path d="M2.5 20.5 9 9.5l3.2 5L15 11l6.5 9.5z"/><path d="M15 11V5.5l2.6 1.2L15 7.9"/>'),   // the witch's crag (version 137)
  lighthouse: svg('<path d="M9.5 8.5h5l1.5 12h-8z"/><path d="M10 8.5V6h4v2.5M12 3.5V6M9 13.5l6.3-1.3M8.6 17.5l7-1.4"/><path d="M3.5 5.5 9 6.8M20.5 5.5 15 6.8"/>'),   // the Sea Cliffs (version 137)
  rainbow: svg('<path d="M2.5 18.5a9.5 9.5 0 0 1 19 0"/><path d="M6 18.5a6 6 0 0 1 12 0"/><path d="M9.5 18.5a2.5 2.5 0 0 1 5 0"/>'),   // Unicorn Island (version 137)
  tree: svg('<path d="M12 21v-6"/><path d="M12 15c-4.5 0-7-2.2-7-5.2C5 6.5 8 3 12 3s7 3.5 7 6.8c0 3-2.5 5.2-7 5.2z"/><path d="M9 21h6"/>'),   // the forest (version 65)
  camera: svg('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>'),   // the snapshot camera (version 80)
  book: svg('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>'),   // bedtime stories (version 71)
  map: svg('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'),   // the world map (version 64)
  dress: svg('<path d="M9 2.5h6M9.5 2.5 9 7l-3.5 3.5L4 21.5h16l-1.5-11L15 7l-.5-4.5"/><path d="M9 7h6M8 13.5c2.6 1 5.4 1 8 0"/>'),   // the wardrobe
  feet: svg('<path d="M8 13c-1.6 0-2.6-1.8-2.6-4S6.4 5 8 5s2.6 1.8 2.6 4-1 4-2.6 4zM16 19c-1.6 0-2.6-1.8-2.6-4s1-4 2.6-4 2.6 1.8 2.6 4-1 4-2.6 4z"/>'),
};

export { ICON };
