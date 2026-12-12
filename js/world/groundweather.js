// The weather on the ground round the player: rain wets a few tiles at a time (turning dirt to mud, darkening sand,
// filling low spots with puddles, crusting lava over, sending steam up off warm ash), snow falling dusts ordinary
// ground white for a while, and sunshine dries puddles out faster (js/world/puddles.js). What the rain does is the
// ground's own rules for anything wet (GROUND in js/world/reactions.js).

import {
  MAP_H,
  MAP_W,
  T,
  TILE,
  affectGround,
  aloft,
  cam,
  changeGround,
  defineFeature,
  groundChanges,
  holdsPuddle,
  hushMoments,
  map,
  particles,
  puddles,
  rand,
  snowy,
  state,
  temperatureAt,
  tileKind,
  viewer,
  weatherNow,
} from '../game.js';

const TICK = 0.6;
// at full rain, this many tiles in view are rained on each tick, and no more than so many puddles are left
const DROPS = 4;
const RAIN_PUDDLES = 30;
// snow dusting a tile lies for so long, and up to so much longer; no more than so many at once
const DUSTING = [60, 60];
const MOST_DUSTED = 120;
let tickT = 0;

// A tile somewhere in view, or a little off it.
function tileInView() {
  const x = Math.floor((cam.x + rand() * viewer.w) / TILE);
  const y = Math.floor((cam.y + rand() * viewer.h) / TILE);
  return x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? -1 : y * MAP_W + x;
}

// Ground snow can lie on for a while: dry land that's neither warm nor already snowy or icy.
const takesSnow = (i) => {
  const k = tileKind(map[i]);
  return !!k.walk && k.material !== 'ice' && temperatureAt(i) === 'mild' && !groundChanges.has(i);
};

function rainOn(i) {
  const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE];
  // a puddle only now and then, and not too many
  if (holdsPuddle(i) && (rand() > 0.3 || puddles.size >= RAIN_PUDDLES)) return;
  hushMoments(() => affectGround(['wet'], x, y, 1));
}

function snowOn(i) {
  if (!takesSnow(i)) return;
  let dusted = 0;
  for (const c of groundChanges.values()) if (c.kind === T.SNOW && c.dusting) dusted++;
  if (dusted >= MOST_DUSTED) return;
  changeGround(i, T.SNOW, DUSTING[0] + rand() * DUSTING[1]);
  groundChanges.get(i).dusting = true;
}

// Steam off warm ground in the rain.
function steamInRain(i) {
  particles.push({
    type: 'steam',
    x: ((i % MAP_W) + rand()) * TILE,
    y: (Math.floor(i / MAP_W) + rand()) * TILE,
    vx: (rand() - 0.5) * 6,
    vy: -10 - rand() * 8,
    life: 0,
    max: 1.2 + rand() * 0.6,
  });
}

defineFeature({
  id: 'groundWeather',
  update(dt) {
    if ((tickT -= dt) > 0) return;
    tickT = TICK;
    const rain = weatherNow('rain');
    if (state.indoors || state.level || aloft() || rain < 0.2) return;
    for (let k = 0; k < Math.round(rain * DROPS); k++) {
      const i = tileInView();
      if (i < 0) continue;
      if (snowy) snowOn(i);
      else {
        rainOn(i);
        if (temperatureAt(i) === 'warm' && tileKind(map[i]).walk) steamInRain(i);
      }
    }
  },
});
