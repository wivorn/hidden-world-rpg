// What the villagers do all day: wander near home, work at their jobs, head indoors at night (and out again in the
// morning), and talk when the player talks to them.

import {
  ROOMS,
  Sfx,
  TILE,
  archerTalk,
  bumped,
  canStand,
  chatted,
  dogTalk,
  doorX,
  earshot,
  eggLine,
  faceToward,
  fest,
  festivalNpc,
  fisherTalk,
  grounded,
  handOver,
  inRoom,
  isNight,
  mom,
  momChore,
  momTurn,
  move,
  nextLine,
  npcSay,
  npcs,
  nurseryTalk,
  objects,
  particles,
  player,
  rand,
  react,
  roostTalk,
  sameSpace,
  skyLine,
  spinWool,
  spook,
  standSpotNear,
  state,
  stroll,
  tipLine,
  tradeTalk,
  unseen,
  updateJump,
  updateReaction,
  welcomeGift,
  withinMomEarshot,
} from '../game.js';

export function updateNpc(n, dt) {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (n.talkT > 0) {
    n.talkT -= dt;
    if (n.talkT <= 0) n.bubble.classList.remove('show');
  }
  if (n === mom && momTurn) {
    if (!withinMomEarshot()) {
      momTurn.stale = true;
      momTurn.abort?.abort();
    }
    if (!momTurn.stale) Object.assign(n, { emote: 'dots', emoteT: 0.2 });
  }
  if (n.emoteT > 0) n.emoteT -= dt;
  updateJump(n, dt);
  if (n.bumpT > 0) n.bumpT -= dt;
  else if (unseen() && grounded() && !state.sail && sameSpace(n) && Math.hypot(player.x - n.x, player.y - n.y) < 12)
    bumped(n);
  if (n.pending) {
    n.pending.t -= dt;
    if (n.pending.t <= 0) {
      react(n, n.pending);
      n.pending = null;
    }
  }
  if (updateReaction(n, dt)) return;
  // Mom keeps at her cooking with the player beside her; only talking to her stops her
  if (n === mom && !(n.talkT > 0) && momChore(n, dt)) return;
  const near = !player.flying && !unseen() && Math.hypot(player.x - n.x, player.y - n.y) < 30;
  if (near || n.talkT > 0) {
    faceToward(n, player.x - n.x, player.y - n.y);
    n.frame = 0;
    n.state = 'idle';
    n.timer = Math.max(n.timer, 1);
    if (n.job) n.job.prop.active = false;
    return;
  }
  nightHome(n);
  if (n.trip) return nightTrip(n, dt);
  if (festivalNpc(n, dt)) return;
  if (n.job && !n.inside) return updateJob(n, dt);
  if (n.fixed && !n.inside) {
    n.dir = n.fixed;
    n.frame = 0;
    return;
  }
  if (n.state === 'idle') {
    n.frame = 0;
    n.timer -= dt;
    if (n.timer > 0) return;
    for (let i = 0; i < 10; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * n.roam;
      const tx = n.home.x + Math.cos(a) * r;
      const ty = n.home.y + Math.sin(a) * r;
      if (canStand(n, tx, ty)) {
        n.target = { x: tx, y: ty };
        n.state = 'walk';
        n.stuck = 0;
        return;
      }
    }
    n.timer = 1;
    return;
  }
  const dx = n.target.x - n.x;
  const dy = n.target.y - n.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2 || n.stuck > 0.4) {
    n.state = 'idle';
    n.timer = 1.5 + rand() * 3.5;
    return;
  }
  const sp = 28 * dt;
  if (!move(n, (dx / dist) * sp, (dy / dist) * sp)) n.stuck += dt;
  faceToward(n, dx, dy);
  n.anim += dt * 6;
  n.frame = Math.floor(n.anim) % 4;
}

// After dark each villager with a home shuts up and goes inside to bed, and at dawn heads back out.
const NIGHT_HOMES = {
  smith: 'smithy',
  tanner: 'tannery',
  weaver: 'weaverHouse',
  seamstress: 'seamstressHouse',
  baker: 'bakery',
  carpenter: 'workshop',
  gardener: 'cottage',
  fisher: 'fishShack',
  kid: 'shepherdHouse',
  girl: 'fisherHouse',
  villager: 'shepherdHouse',
  chief: 'chiefHouse',
  archer: 'archerHouse',
};
const roomDoor = (r) => ({ x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 4 });

// True when `n` is indoors in their own home at night (off duty, away from their shop).
export function inNightHome(n) {
  const key = NIGHT_HOMES[n.look.id];
  return !!key && isNight() && inRoom(ROOMS[key], n);
}

function nightHome(n) {
  const key = NIGHT_HOMES[n.look.id];
  if (!key || n.followT > 0 || fest.on || n.festGoing || isNight() === !!n.inside) return;
  const r = ROOMS[key];
  const out = standSpotNear(n, doorX(r.building), r.building.y + 12);
  if (n.job) Object.assign(n.job, { working: false }).prop.active = false;
  if (n.inside) {
    n.inside = null;
    n.home = { ...n.origin };
    n.trip = [{ ...roomDoor(r), through: out }, n.home];
  } else {
    const beds = objects.filter((o) => o.key === 'bed' && inRoom(r, o));
    const bed = (n.look.id === 'kid' || n.look.id === 'girl') && beds[1] ? beds[1] : beds[0];
    const side = bed.x > (r.px.x0 + r.px.x1) / 2 ? -18 : 18;
    n.inside = key;
    n.home = standSpotNear(n, bed.x + side, bed.y + 4);
    n.trip = [{ ...out, through: roomDoor(r) }, n.home];
  }
}

// Walks `n` leg by leg along `n.trip`, stepping through the door at the end of a leg that has one.
function nightTrip(n, dt) {
  const leg = n.trip[0];
  if (!stroll(n, leg.x, leg.y, dt)) return;
  n.trip.shift();
  if (leg.through) Object.assign(n, leg.through);
  if (!n.trip.length) Object.assign(n, { trip: null, state: 'idle', timer: 1, frame: 0, stuck: 0, dir: 'down' });
}

// Shopkeepers mind their stall, and every so often step over to their workstation.
function updateJob(n, dt) {
  const j = n.job;
  const spot = j.working ? j.station : n.home;
  const dx = spot.x - n.x;
  const dy = spot.y - n.y;
  const d = Math.hypot(dx, dy);
  j.prop.active = false;
  if (d > 1.5 && n.stuck < 0.6) {
    const sp = 30 * dt;
    if (!move(n, (dx / d) * sp, (dy / d) * sp)) n.stuck += dt;
    faceToward(n, dx, dy);
    n.anim += dt * 6;
    n.frame = Math.floor(n.anim) % 4;
    return;
  }
  n.frame = 0;
  n.dir = j.working ? j.face : 'down';
  if (j.working) {
    j.prop.active = true;
    j.effectT -= dt;
    if (j.effectT <= 0) j.effectT = WORK[n.look.id](n, j.prop);
  }
  n.timer -= dt;
  if (n.timer > 0) return;
  j.working = !j.working;
  n.stuck = 0;
  n.timer = j.working ? 6 + rand() * 4 : 8 + rand() * 8;
}

// What each trade looks and sounds like at its workstation; returns the delay until the next beat.
const WORK = {
  baker(n, o) {
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'ember',
        x: o.x + (rand() - 0.5) * 8,
        y: o.y - 8,
        vx: (rand() - 0.5) * 10,
        vy: -18 - rand() * 14,
        life: 0,
        max: 0.6 + rand() * 0.4,
      });
    }
    return 0.5;
  },
  weaver(n, o) {
    Sfx.thunk(0.25 * earshot(o.x, o.y));
    return 0.4;
  },
  seamstress(n, o) {
    particles.push({
      type: 'sparkle',
      x: o.x + (rand() - 0.5) * 8,
      y: o.y - 8 - rand() * 14,
      vx: 0,
      vy: -4,
      life: 0,
      max: 0.4,
    });
    return 0.7;
  },
  carpenter(n, o) {
    Sfx.swish(0.5 * earshot(o.x, o.y));
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'chip',
        x: o.x + (rand() - 0.5) * 10,
        y: o.y - 9,
        vx: (rand() - 0.5) * 40,
        vy: -20 - rand() * 20,
        c: i % 2 ? '#d9b07a' : '#f4e0b0',
        life: 0,
        max: 0.4,
      });
    }
    return 0.45;
  },
  gardener(n, o) {
    for (let i = 0; i < 4; i++) {
      particles.push({
        type: 'drop',
        x: o.x + (rand() - 0.5) * 16,
        y: o.y - 12,
        vx: (rand() - 0.5) * 10,
        vy: 10 + rand() * 10,
        life: 0,
        max: 0.25,
      });
    }
    return 0.3;
  },
  tanner(n, o) {
    o.shakeT = 0.15;
    Sfx.swish(0.5 * earshot(o.x, o.y));
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'chip',
        x: o.x - 2,
        y: o.y - 14,
        vx: 10 + rand() * 20,
        vy: -20 - rand() * 20,
        c: '#d8b484',
        life: 0,
        max: 0.4,
      });
    }
    return 0.6;
  },
};

export function nearNpc() {
  let best = null;
  let bestD = 36;
  for (const n of npcs) {
    if (n.followT > 0 || !sameSpace(n)) continue;
    const d = Math.hypot(n.x - player.x, n.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export function talk() {
  const best = nearNpc();
  if (!best) return false;
  if (unseen()) {
    spook(best, true);
    return true;
  }
  chatted(best);
  if (handOver(best)) return true;
  const special =
    welcomeGift(best) ||
    dogTalk(best) ||
    spinWool(best) ||
    tradeTalk(best) ||
    archerTalk(best) ||
    fisherTalk(best) ||
    nurseryTalk(best) ||
    roostTalk(best);
  if (!special) npcSay(best, eggLine(best) || tipLine(best) || skyLine(best) || nextLine(best));
  faceToward(player, best.x - player.x, best.y - player.y);
  return true;
}
