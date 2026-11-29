// The castle: the hub every other place opens off. Its rooms, walls and furniture are still built in main.js.
import { definePlace } from '../engine/places.js';

// The camera's home, zoom limits and how far it can pan. Other places are defined in the files beside this one.
const CASTLE = definePlace({ id: 'castle', name: 'Castle', models: ['props/carriage', 'props/balloon', 'props/treehouse', 'props/crag', 'props/fairyhouse'], camera: { home: [-0.2, 0, -2.5], zoom: 1, min: 24, max: 64, bounds: [-56, 72, -70, 88] } });   // (version 100: west and north to the forest's edge and the Ice Kingdom's pass)   // (home a little north and the bounds to the orchard, for the Royal Wing: version 95)   // (the camera's bounds reach down the road to the village too, version 45)

export { CASTLE };
