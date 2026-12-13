// What the villagers do all day: wander near home, work at their jobs, head indoors at night (and out again in the
// morning), and talk when the player talks to them.

import {
  ROOMS,
  Sfx,
  TILE,
  aloft,
  archerTalk,
  bumped,
  canStand,
  chatted,
  defineFeature,
  dog,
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
  weather,
  welcomeGift,
  withinMomEarshot,
} from '../game.js';

export function updateNpc(n, dt) {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (n.talkT > 0) {
    n.talkT -= dt;
    if (n.talkT <= 0) {
      n.bubble.classList.remove('show');
      n.banterWith = null;
    }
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
  if (near || (n.talkT > 0 && !n.trip)) {
    const face = !near && n.banterWith ? n.banterWith : player;
    faceToward(n, face.x - n.x, face.y - n.y);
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
const STORM_SHELTER = new Set(['kid', 'girl']);
const STORM_SHOUT = {
  kid: 'Thunder! Race you inside!',
  girl: 'Storm coming! Come on, Fred!',
};

// True when `n` is indoors in their own home at night (off duty, away from their shop).
export function inNightHome(n) {
  const key = NIGHT_HOMES[n.look.id];
  return !!key && isNight() && inRoom(ROOMS[key], n);
}

const wantsIndoors = (n) =>
  isNight() || (STORM_SHELTER.has(n.look.id) && weather.kind === 'storm' && weather.level > 0.45);

function nightHome(n) {
  const key = NIGHT_HOMES[n.look.id];
  if (!key || n.followT > 0 || fest.on || n.festGoing) return;
  const want = wantsIndoors(n);
  if (want === !!n.inside) return;
  const r = ROOMS[key];
  const out = standSpotNear(n, doorX(r.building), r.building.y + 12);
  if (n.job) Object.assign(n.job, { working: false }).prop.active = false;
  if (n.inside) {
    n.inside = null;
    n.hurry = false;
    n.home = { ...n.origin };
    n.trip = [{ ...roomDoor(r), through: out }, n.home];
  } else {
    const beds = objects.filter((o) => o.key === 'bed' && inRoom(r, o));
    const bed = (n.look.id === 'kid' || n.look.id === 'girl') && beds[1] ? beds[1] : beds[0];
    const side = bed.x > (r.px.x0 + r.px.x1) / 2 ? -18 : 18;
    const storm = !isNight();
    n.inside = key;
    n.hurry = storm;
    n.home = standSpotNear(n, bed.x + side, bed.y + 4);
    n.trip = [{ ...out, through: roomDoor(r) }, n.home];
    if (storm && sameSpace(n) && !(n.talkT > 0) && Math.hypot(player.x - n.x, player.y - n.y) < 180)
      npcSay(n, STORM_SHOUT[n.look.id]);
  }
}

// Walks `n` leg by leg along `n.trip`, stepping through the door at the end of a leg that has one.
function nightTrip(n, dt) {
  const leg = n.trip[0];
  if (!stroll(n, leg.x, leg.y, dt, n.hurry ? 68 : 46)) return;
  n.trip.shift();
  if (leg.through) Object.assign(n, leg.through, { route: null, routeTo: null, strollStuck: 0 });
  if (!n.trip.length)
    Object.assign(n, { trip: null, hurry: false, state: 'idle', timer: 1, frame: 0, stuck: 0, dir: 'down' });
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
  best.banterWith = null;
  if (unseen()) {
    spook(best, true);
    return true;
  }
  chatted(best);
  if (handOver(best)) return true;
  if (inNightHome(best)) {
    if (!(dog.state === 'carried' && dogTalk(best))) npcSay(best, nextLine(best));
    faceToward(player, best.x - player.x, best.y - player.y);
    return true;
  }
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

// ---------- ambient villager banter ----------

// Short two-line exchanges between nearby family members and neighbours within earshot of the player.
const BANTER = [
  {
    pair: ['girl', 'sailor'],
    lines: [
      ['Papa, I saw a cloud shaped like a dragon today!', 'Aye? Keep watching the skies, lass.'],
      ['Did you really sail all the way to the volcano isle?', 'Twice! Singed my boots the second time.'],
      ['Fred tracked mud by the hearth again...', 'He gets that from chasing squirrels, not from me!'],
    ],
  },
  {
    pair: ['kid', 'shepherdWife'],
    lines: [
      ["Five more minutes, Mom! I'm not even sleepy!", 'You yawned three times just walking through the door!'],
      ["I'm gonna be the fastest dragon rider in Numina!", 'Start by hanging up your muddy boots, rider.'],
      ['Did you save me a slice of apple pie?', 'After breakfast, if you actually sleep tonight!'],
    ],
  },
  {
    pair: ['villager', 'shepherdWife'],
    lines: [
      ['All four sheep tucked into the pen for the night.', 'Good! Come warm your hands by the fire.'],
      ['I swear those sheep know when a storm is coming.', 'Better than the weathervane, dear.'],
    ],
  },
  {
    pair: ['chief', 'skald'],
    lines: [
      ['All quiet by the great hall tonight.', 'I should hope so — you stood out there till the stars came out!'],
      ['Have you finished the new verse for the festival?', 'Waiting to see what young {name} gets up to first.'],
    ],
  },
  {
    pair: ['kid', 'girl'],
    lines: [
      ['Bet I can race you to the bonfire and back!', "Only if you don't trip over Fred!"],
      ["Do you think we'll see a real dragon fly over the square?", "I'm keeping my eyes on the clouds."],
    ],
  },
  {
    pair: ['guard', 'guard'],
    lines: [
      ['All quiet down by the harbour?', 'Quiet as a sleeping herring.'],
      ["Reckon the watchman's still snoring in the barracks?", 'Let him sleep — our turn at dawn.'],
      ['Spotted any black sails out past the bay?', 'None today. Keep that spear handy all the same.'],
    ],
  },
  {
    pair: ['weaver', 'seamstress'],
    lines: [
      ['Got a fresh bolt of wool spun for you!', 'Lovely — bring it over before the light fades.'],
      ['Busy morning at the loom?', 'Clack, clack, clack since sunrise!'],
    ],
  },
];

const BANTER_EVERY = 24;
const banterState = { cd: 12, reply: null, last: -1 };

const banterFree = (n) => !n.trip && !n.craft && !n.pending && !(n.followT > 0) && !(n.talkT > 0);

export function updateBanter(dt) {
  if (state.level || state.sail || state.flight || aloft() || player.flying || unseen()) {
    banterState.reply = null;
    return;
  }
  if (banterState.reply) {
    const r = banterState.reply;
    r.t -= dt;
    if (r.t > 0) return;
    banterState.reply = null;
    if (sameSpace(r.a) && sameSpace(r.b) && banterFree(r.b) && Math.hypot(player.x - r.b.x, player.y - r.b.y) < 200) {
      r.b.banterWith = r.a;
      faceToward(r.b, r.a.x - r.b.x, r.a.y - r.b.y);
      npcSay(r.b, r.text);
    }
    return;
  }
  banterState.cd -= dt;
  if (banterState.cd > 0) return;
  if (npcs.some((n) => sameSpace(n) && (n.talkT > 0 || n.pending))) {
    banterState.cd = 4;
    return;
  }
  const nearby = npcs.filter((n) => sameSpace(n) && banterFree(n) && Math.hypot(player.x - n.x, player.y - n.y) < 175);
  if (nearby.length < 2) {
    banterState.cd = 3;
    return;
  }
  const choices = [];
  BANTER.forEach((entry, ei) => {
    const [idA, idB] = entry.pair;
    for (const a of nearby) {
      if (a.look.id !== idA) continue;
      for (const b of nearby) {
        if (b === a || b.look.id !== idB) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 130) choices.push({ ei, entry, a, b });
      }
    }
  });
  if (!choices.length) {
    banterState.cd = 4;
    return;
  }
  const fresh = choices.filter((c) => c.ei !== banterState.last);
  const pick = (fresh.length ? fresh : choices)[Math.floor(rand() * (fresh.length || choices.length))];
  const pairLines = pick.entry.lines;
  const lineIdx = (pick.entry.i = ((pick.entry.i ?? -1) + 1) % pairLines.length);
  const [first, second] = pairLines[lineIdx];
  pick.a.banterWith = pick.b;
  faceToward(pick.a, pick.b.x - pick.a.x, pick.b.y - pick.a.y);
  faceToward(pick.b, pick.a.x - pick.b.x, pick.a.y - pick.b.y);
  npcSay(pick.a, first);
  banterState.last = pick.ei;
  banterState.cd = BANTER_EVERY;
  banterState.reply = { a: pick.a, b: pick.b, text: second, t: Math.max(2, pick.a.talkT - 0.3) };
}

defineFeature({ id: 'banter', update: updateBanter });
