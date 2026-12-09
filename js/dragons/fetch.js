// Fetch: throw a log and a young dragon runs after it and brings it back.

import {
  GROWN,
  PAL,
  Sfx,
  canStand,
  cheer,
  ctx,
  drops,
  earshot,
  faceToward,
  idleNow,
  moodBand,
  player,
  rect,
  seaSplash,
  spawnDrop,
  state,
  updateJump,
} from '../game.js';

// A log the player throws: the dragon following watches it land, goes after it and brings it back, unless it's too
// glum to play. It gives up after FETCH_TIME, or on a log further than FETCH_RANGE from it.
const FETCH_RANGE = 220;
const FETCH_TIME = 16;
const FETCH_CHEER = 10;

export function askToFetch(log) {
  const b = state.follower;
  if (!b || b.fetch || b.hunt || b.swoop || b.meal || b.rescue || b.catchT > 0) return;
  b.emoteT = 1.8;
  if (moodBand(b) === 'sad') {
    b.emote = 'dots';
    if (b.stage === GROWN && b.perched) idleNow(b, 'sit', 6);
    return;
  }
  b.fetch = { drop: log, phase: 'watch', t: 0 };
  b.emote = 'exclaim';
}

// Where the fetch stands: false once it's over, given up or the log gone (picked up, burnt, or the player away).
export function fetchGoing(b, dt) {
  const f = b.fetch;
  f.t += dt;
  const log = f.drop;
  if (f.phase !== 'back' && !drops.includes(log)) return endFetch(b, false);
  if (f.t > FETCH_TIME || state.flight || state.sail || state.indoors || state.follower !== b)
    return endFetch(b, false);
  if (f.phase === 'watch' && log.z <= 0) {
    if (Math.hypot(log.x - b.x, log.y - b.y) > FETCH_RANGE) return endFetch(b, false);
    f.phase = 'go';
    if (b.stage < GROWN) Sfx.chirp(earshot(b.x, b.y));
  }
  return true;
}

// Picks the log up in its mouth.
export function grabLog(b) {
  const log = b.fetch.drop;
  drops.splice(drops.indexOf(log), 1);
  if (log.floating) seaSplash(log.x, log.y, 0.5);
  b.holding = 'wood';
  b.fetch.phase = 'back';
}

// Drops whatever it has at the player's feet: a heart for a game well played, or a puzzled look if it gave up.
export function endFetch(b, brought) {
  b.fetch = null;
  if (b.holding) {
    b.holding = null;
    const [x, y] = brought ? [(b.x + player.x) / 2, (b.y + player.y) / 2 + 2] : [b.x, b.y + 2];
    spawnDrop('wood', Math.round(x), Math.round(y), 0, 4, 40);
    drops[drops.length - 1].left = true;
  }
  Object.assign(b, { emote: brought ? 'heart' : 'question', emoteT: 1.8 });
  if (brought) {
    cheer(b, FETCH_CHEER);
    Sfx.chirp(earshot(b.x, b.y));
  }
  return false;
}

// A young dragon flutters low after the log, snatches it up, and comes back to land beside the player.
export function updateFetch(b, dt) {
  if (!fetchGoing(b, dt)) return;
  const f = b.fetch;
  if (f.phase === 'watch') {
    updateJump(b, dt);
    faceToward(b, f.drop.x - b.x, f.drop.y - b.y);
    return;
  }
  const back = f.phase === 'back';
  const side = b.x < player.x ? -12 : 12;
  const [tx, ty] = back ? [player.x + side, player.y + 2] : [f.drop.x, f.drop.y];
  const hover = !back && f.drop.floating ? 3 : 0;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy);
  b.flying = true;
  if (d > 0.5) {
    const s = Math.min(d, 120 * dt);
    b.x += (dx / d) * s;
    b.y += (dy / d) * s;
    faceToward(b, dx, dy);
  }
  b.alt += ((d > 12 ? 10 : hover) - b.alt) * (1 - Math.exp(-dt * 6));
  b.anim += dt * 12;
  b.frame = Math.floor(b.anim) % 2;
  if (d > 2 || Math.abs(b.alt - hover) > 1.5) return;
  if (!back) return grabLog(b);
  if (canStand(b, b.x, b.y)) Object.assign(b, { flying: false, alt: 0, anim: 0, frame: 0, stuck: 0 });
  faceToward(b, player.x - b.x, player.y - b.y);
  endFetch(b, true);
}

// The log in a dragon's mouth at screen point (x, y).
export function drawHeldLog(x, y) {
  rect(ctx, x - 5, y - 1, 10, 3, PAL.wood);
  rect(ctx, x - 5, y - 1, 10, 1, PAL.woodLight);
  rect(ctx, x - 5, y - 1, 1, 3, PAL.woodDark);
  rect(ctx, x + 4, y - 1, 1, 3, '#d8b07a');
}
