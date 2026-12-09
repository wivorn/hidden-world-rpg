// The sound of where the player is: the sea and wind in the background, and which music plays for the area.

let seaShare = 0;
let seaShareT = 0;

// Waves get louder the more sea is on screen; wind rises with flight speed.
function updateAmbience(dt) {
  seaShareT -= dt;
  if (seaShareT <= 0) {
    seaShareT = 0.5;
    let wet = 0;
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 8; i++) {
        const x = cam.x + ((i + 0.5) / 8) * viewW;
        const y = cam.y + ((j + 0.5) / 6) * viewH;
        if (tileAt(Math.floor(x / TILE), Math.floor(y / TILE)) === T.WATER) wet++;
      }
    }
    seaShare = wet / 48;
  }
  const air = flight
    ? Math.min(
        1,
        clamp01(flight.alt / FLY_ALT) * (0.35 + 0.65 * Math.min(1, Math.hypot(flight.vx, flight.vy) / 250)) +
          Math.abs(sky.rush || 0) * 0.8,
      )
    : 0;
  if (indoors) Sfx.ambience(indoors.sea ? 0.6 : 0.04, 0);
  else Sfx.ambience(deep.on ? 0.3 : sail || player.swimming ? 1 : 0.15 + seaShare * 0.85, air);
  Sfx.music(started ? musicArea() : null, indoors || deep.on ? 0.6 : 1);
}

// The tune for where the player is: the village's on its island and in its houses, the sea's out on open water,
// the fire mountain's round the volcano isle, and the snow's on snow and ice, the frozen isle and in the ice cave.
// Anywhere else, the last one carries on.
let musicHere = 'village';
const OPEN_SEA = 6;
function musicArea() {
  if (indoors) {
    if (indoors === ROOMS.cave) musicHere = 'snow';
    else if (indoors === ROOMS.fireCave) musicHere = 'volcano';
    else if (indoors.sea) musicHere = 'sea';
    else if (!indoors.cave) musicHere = 'village';
    return musicHere;
  }
  if (aloft()) return 'sky';
  if (deep.on) return 'sea';
  const at = flight || (sail && shipObj) || player;
  const tx = Math.floor(at.x / TILE);
  const ty = Math.floor(at.y / TILE);
  const t = tileAt(tx, ty);
  const near = (id, m) => {
    const i = isle(id);
    return Math.hypot((tx + 0.5 - i.x) / (i.rx + m), (ty + 0.5 - i.y) / (i.ry + m)) < 1;
  };
  const sea = isWet(t) && seaDist[ty * MAP_W + tx] > OPEN_SEA;
  if (near('volcano', 8)) musicHere = 'volcano';
  else if (t === T.SNOW || t === T.ICE || near('frozen', 4)) musicHere = 'snow';
  else if (sea) musicHere = 'sea';
  else if (tx >= OX - 3 && tx < OX + 139 && ty >= OY - 3 && ty < OY + 115) musicHere = 'village';
  if (musicHere === 'village' && festivalOn() && Math.hypot(tx - PLAZA.x, ty - PLAZA.y) < 30) musicHere = 'festival';
  else if (musicHere === 'festival') musicHere = 'village';
  return musicHere;
}
