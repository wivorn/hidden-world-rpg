const bubbleLayer = document.getElementById('bubbles');
const promptEl = document.getElementById('prompt');
const chatForm = document.getElementById('chat');
const chatInput = document.getElementById('chat-input');

let time = 0;

buildSprites();
generateMap();
placeObjects();
buildColliders();
initGround();
const shipObj = objects.find((o) => o.key === 'ship');
shipObj.facing = shipObj.dir;
// state: wild, carried, warming or hatched
const eggs = objects.filter((o) => o.species).map((o) => Object.assign(o, { state: 'wild', crack: 0, hatchT: 0 }));
const villageFire = objects.find((o) => o.key === 'bonfire');
initSea();
initCrafting();

// 0..1 loudness for a sound at a world position, fading out past the edge of the view.
function earshot(x, y) {
  const d = Math.hypot(x - (cam.x + viewW / 2), y - (cam.y + viewH / 2));
  return Math.max(0, Math.min(1, 1.3 - d / (viewW * 0.6)));
}

const VOICES = {
  male: 330,
  female: 460,
  chief: 150,
  smith: 120,
  baker: 380,
  weaver: 420,
  seamstress: 500,
  tanner: 170,
  carpenter: 200,
  gardener: 440,
  kid: 620,
  girl: 520,
  archer: 300,
  guard: 140,
  villager: 260,
  fisher: 190,
  hermit: 110,
  mom: 400,
  merchant: 230,
};

function surfaceUnder(x, y) {
  const t = tileAt(Math.floor(x / TILE), Math.floor((y - 1) / TILE));
  if (t === T.WOOD) return 'wood';
  if (t === T.PATH || t === T.STAIRS || t === T.ROCK || t === T.ICE) return 'stone';
  if (t === T.SAND || t === T.SNOW || t === T.ASH) return 'sand';
  return 'grass';
}

const FLY_ALT = 46;
let flight = null;
// the villager riding behind the player, while there's a flight to ride
let passenger = null;
const riding = (n) => !!n && n === passenger && !!flight;
let sail = null;
let hop = null;
// How far the dragon story has got, for NPC talk: ruin, carried, warming, hatched, grown. Never goes back.
let eggStage = 'ruin';
let carried = null;
// Every hatched dragon; at most one of them, the `follower`, goes along with the player.
const dragons = [];
let follower = null;
const JUMP_TIME = 0.42;
const JUMP_HEIGHT = 12;

function makeEntity(look, x, y) {
  return { isEntity: true, look, x, y, dir: 'down', frame: 0, anim: 0, flying: false, jumpT: -1, jumpDelay: 0 };
}

const player = makeEntity(PLAYER_LOOKS.male, PLAYER_START.x * TILE, PLAYER_START.y * TILE);
player.name = 'Eli';
player.dir = 'up';
player.stroke = 0;
player.sprinting = false;
player.running = false;
player.stamina = 1;
player.winded = false;

const npcs = NPCS.map((d) =>
  Object.assign(makeEntity(LOOKS[d.look], d.x * TILE, d.y * TILE), {
    home: { x: d.x * TILE, y: d.y * TILE },
    origin: { x: d.x * TILE, y: d.y * TILE },
    roam: (d.roam || 0) * TILE,
    fixed: d.fixed,
    stays: d.stays,
    job: d.job && {
      station: { x: d.job.station[0] * TILE, y: d.job.station[1] * TILE },
      face: d.job.face,
      prop: objects.find((o) => o.key === d.job.prop),
      working: false,
      effectT: 0,
    },
    lines: d.lines,
    nightLines: d.nightLines || d.lines,
    line: null,
    lineI: 0,
    dir: d.fixed || 'down',
    state: 'idle',
    timer: 1 + Math.random() * 3,
    target: null,
    stuck: 0,
    talkT: 0,
    bubble: null,
  }),
);

const entities = [player, ...npcs];

initHens();
initTrade();
initCave();
initRuin();
initTor();
initDunes();
initTinker();
initBuild();
initIce();
initPeak();
initSkyIsle();
initRoost();
initNursery();
initWildlife();

const cloudRng = mulberry32(42);
const clouds = Array.from({ length: 9 }, (_, i) => ({
  x: cloudRng() * 1600,
  y: cloudRng() * 900,
  v: 5 + cloudRng() * 6,
  img: SPR.clouds[i % SPR.clouds.length],
}));

// ---------- particles ----------

function emitParticles(dt) {
  for (const o of objects) {
    if (o.key !== 'forge' && o.key !== 'bonfire' && o.key !== 'campfire' && o.key !== 'oven' && o.key !== 'vat')
      continue;
    if (o.blaze) o.blaze = Math.max(0, o.blaze - dt * BLAZE_FADE);
    o.emitT = (o.emitT ?? 0) - dt;
    if (o.emitT > 0) continue;
    if (o.key === 'oven') {
      o.emitT = 0.3;
      particles.push({
        type: 'smoke',
        x: o.x + (Math.random() - 0.5) * 3,
        y: o.y - 28,
        vx: 4 + Math.random() * 4,
        vy: -12 - Math.random() * 5,
        life: 0,
        max: 1.8 + Math.random(),
      });
    } else if (o.key === 'vat') {
      o.emitT = 0.9 + Math.random() * 0.6;
      particles.push({
        type: 'stink',
        x: o.x + (Math.random() - 0.5) * 10,
        y: o.y - 8,
        vx: 0,
        vy: -9,
        life: 0,
        max: 1.6,
      });
    } else if (o.key === 'forge') {
      o.emitT = 0.18;
      particles.push({
        type: 'smoke',
        x: o.x - 28 + (Math.random() - 0.5) * 6,
        y: o.y - 76,
        vx: 5 + Math.random() * 6,
        vy: -14 - Math.random() * 6,
        life: 0,
        max: 2.4 + Math.random(),
      });
    } else {
      const k = o.blaze || 0;
      o.emitT = 0.07 / (1 + k * 2.5);
      particles.push({
        type: 'ember',
        x: o.x + (Math.random() - 0.5) * (12 + k * 12),
        y: o.y - 10 - k * 8,
        vx: (Math.random() - 0.5) * (10 + k * 20),
        vy: -22 - Math.random() * (18 + k * 30),
        life: 0,
        max: 0.8 + Math.random() * (0.7 + k),
      });
      if (Math.random() < 0.12 + k * 0.1)
        particles.push({
          type: 'smoke',
          x: o.x,
          y: o.y - 22 - k * 16,
          vx: 3 + Math.random() * 4,
          vy: -12 - k * 6,
          life: 0,
          max: 1.8 + k,
        });
    }
  }
  for (const e of eggs) {
    e.emitT = (e.emitT ?? 0) - dt;
    if (e.hidden || e.emitT > 0) continue;
    const warm = e.state === 'warming';
    e.emitT = warm ? 0.08 + Math.random() * 0.1 : 0.35 + Math.random() * 0.4;
    particles.push({
      type: 'sparkle',
      x: e.x + (Math.random() - 0.5) * (warm ? 24 : 18),
      y: e.y - 4 - Math.random() * 18,
      vx: 0,
      vy: -6,
      life: 0,
      max: 0.7,
    });
  }
  emitWorld(dt);
}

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

function update(dt) {
  time += dt;
  updateSchedule(dt);
  if (momNagT > 0) momNagT -= dt;
  if (fade) updateFade(dt);
  if (started && (hop || sail || flight || fade)) updateStamina(dt, false, false);
  if (hop) updateHop(dt);
  else if (plunder) player.anim = player.frame = 0;
  else if (sail) updateSail(dt);
  else if (flight) updateFlight(dt);
  else if (fade) player.anim = player.frame = 0;
  else if (deep.on) updateDeep(dt);
  else if (player.seat) updateSeat(dt);
  else updatePlayer(dt);
  for (const n of npcs) updateNpc(n, dt);
  updateEggs(dt);
  for (const o of objects) if (o.shakeT > 0) o.shakeT -= dt;
  updateChopping(dt);
  updateDrops(dt);
  updateFarm(dt);
  updateHens(dt);
  updateMerchant(dt);
  updateCave(dt);
  updateTorch(dt);
  if (started && !bagOpen) updateExposure(dt);
  updateSinged(dt);
  updateRuin();
  updateTor(dt);
  updateWhirlpool(dt);
  updateSkyIsle(dt);
  updateUnderwater(dt);
  updateDunes(dt);
  updatePeak(dt);
  updateTinker();
  updateActions();
  updateBuild(dt);
  updateIce(dt);
  updateRoost(dt);
  updateNursery();
  updatePens(dt);
  updateWildlife(dt);
  updateBirds(dt);
  updateMap();
  for (const d of dragons) {
    if (started) updateMood(d, dt);
    updateBaby(d, dt);
    updateDragonFace(d, dt);
  }
  if (playerSayT > 0) {
    playerSayT -= dt;
    if (playerSayT <= 0) playerBubble.classList.remove('show');
  }
  for (const c of clouds) c.x += c.v * dt;
  if (started) updateClock(dt);
  updateWeather(dt);
  updateCooking(dt);
  updateFeatures(dt);
  updateJournal(dt);
  updateSea(dt);
  updatePirates(dt);
  updateFireballs(dt);
  updateRainbowTrails(dt);
  updateAmbience(dt);
  emitParticles(dt);
  updateParticles(dt);
  updateZoom(dt);
  updateCamera(dt, false);
}

// ---------- render ----------

const glowCache = new Map();

function glowSprite(r, color) {
  const key = r + color;
  let c = glowCache.get(key);
  if (!c) {
    c = makeCanvas(r * 2, r * 2);
    const g = c.getContext('2d');
    const rgb = hexToRgb(color).join(',');
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, `rgba(${rgb},0.45)`);
    grd.addColorStop(0.45, `rgba(${rgb},0.15)`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, r * 2, r * 2);
    glowCache.set(key, c);
  }
  return c;
}

// Warm flickering glows round fires, torches and the like; brighter after dark.
function drawLights(cx, cy, visible) {
  // glows on the ground fade under the cloud going up through it
  const boost = lampBoost() * (1 - skyFade());
  if (!boost) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const o of visible) {
    const l = SPR[o.key].light;
    if (!l) continue;
    const r = o.blaze ? Math.round((l.r * (1 + o.blaze * 0.7)) / 4) * 4 : o.lit ? l.r * 2 : l.r;
    ctx.globalAlpha = Math.min(1, boost * (0.8 + 0.2 * Math.sin(time * 9 + o.phase) * Math.sin(time * 5.7 + o.phase)));
    ctx.drawImage(
      glowSprite(r, l.color),
      Math.round(o.x + l.dx - r - cx),
      Math.round(o.y + l.dy - (o.blaze || 0) * 10 - r - cy),
    );
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function clippedStreak(X, Y, i, wy0, sy, len, color) {
  const s0 = Math.max(sy, wy0);
  const s1 = Math.min(sy + len, wy0 + TILE);
  if (s1 > s0) rect(ctx, X + i, Y + (s0 - wy0), 2, s1 - s0, color);
}

function drawAnimatedTiles(cx, cy) {
  const x0 = Math.max(0, Math.floor(cx / TILE));
  const y0 = Math.max(0, Math.floor(cy / TILE));
  const x1 = Math.min(MAP_W - 1, Math.floor((cx + viewW) / TILE));
  const y1 = Math.min((indoors ? ROWS : MAP_H) - 1, Math.floor((cy + viewH) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = map[y * MAP_W + x];
      const X = x * TILE - cx;
      const Y = y * TILE - cy;
      if (t === T.WATER) {
        const h = hash(x, y, 21);
        const s = Math.sin(time * 1.6 + h * 40);
        if (s > 0.55 && !mixedAt(x, y)) {
          ctx.globalAlpha = Math.min(1, (s - 0.55) * 1.8);
          rect(ctx, X + 2 + Math.floor(h * 9), Y + 2 + Math.floor(hash(x, y, 22) * 11), s > 0.85 ? 4 : 3, 1, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (tileAt(x, y - 1) === T.FALL) {
          for (let k = 0; k < 4; k++) {
            const ph = (time * 1.5 + k * 0.25 + hash(x, k, 3)) % 1;
            ctx.globalAlpha = 0.9 * (1 - ph);
            ellipse(ctx, X + 3 + k * 3.5, Y + 2 + ph * 3, 1 + ph * 3, 1 + ph * 1.5, '#ffffff');
          }
          ctx.globalAlpha = 1;
        }
      } else if (t === T.FALL) {
        rect(ctx, X, Y, TILE, TILE, '#5aa6ec');
        const wy0 = y * TILE;
        for (let i = 0; i < TILE; i += 2) {
          const h = hash(x * 16 + i, 5, 23);
          const period = 10 + Math.floor(h * 6);
          const off = (time * (45 + h * 30) + h * 100) % period;
          const base = wy0 - (wy0 % period) + off;
          for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
            clippedStreak(X, Y, i, wy0, base + k * period, period * 0.6, h < 0.5 ? '#a8d6fa' : '#e6f6ff');
          }
        }
      } else if ((t === T.SPRING || t === T.LAVA) && !mixedAt(x, y)) {
        animTile(t, x, y, X, Y);
      }
    }
  }
}

// Shadows stretch out long, away from the sun, when it's low at either end of the day.
function drawShadow(x, y, rx, ry, alpha = 0.22) {
  const k = lowSun();
  ellipse(ctx, x - sunSide() * rx * 0.8 * k, y - 1, rx * (1 + k), ry, `rgba(0,0,0,${alpha})`);
}

function drawObject(o, cx, cy) {
  const s = SPR[o.key];
  const view = s.dirs ? s.dirs[o.facing || o.dir] : s;
  let img = view.img;
  if (s.pick) img = s.pick(time, o);
  else if (s.frames) img = s.frames[Math.floor(time * s.fps + o.phase) % s.frames.length];
  img = seasonalImg(img, o);
  if (o.snowy > 0) img = snowyImg(img);
  const dy = s.bob ? Math.round(Math.sin(time * 1.4 + o.phase) * s.bob) : 0;
  const shake = o.shakeT > 0 ? Math.sin(o.shakeT * 70) * 1.5 : 0;
  const sx = Math.round(o.x - view.ox - cx + shake);
  const sy = Math.round(o.y - view.oy - cy + dy - (o.lift || 0));
  // a canopy in front of the player thins out so they can see where they're going
  const thin = s.fade && o.y > player.y && o.y - player.y < view.oy + 4 && Math.abs(o.x - player.x) < 24;
  if (thin) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, sx, sy);
  if (o.burnT >= 0 || o.charred) drawCharred(o, img, sx, sy);
  ctx.globalAlpha = 1;
  if (o.rider) {
    const carry = o === shipObj && carrying();
    if (carry) drawHeldEgg(sx + view.seat[0], sy + view.seat[1] - 15);
    const rider = charSprite(o.rider, o.dir, 0, carry);
    ctx.drawImage(rider, 0, 0, 16, 15, sx + view.seat[0] - 8, sy + view.seat[1] - 15, 16, 15);
    const f = o === shipObj && player.fishing;
    if (f)
      drawFishingLine(
        { dir: o.dir, fishing: f },
        sx + view.seat[0],
        sy + view.seat[1] - 15,
        Math.round(f.x) - cx,
        Math.round(f.y) - cy,
      );
  }
  if (s.after) s.after(ctx, o.x - cx, o.y - cy + dy, time, o);
  if (o.fall) drawFallingTree(o, cx, cy);
}

function drawSwimmer(e, cx, cy) {
  const x = Math.round(e.x) - cx;
  const y = Math.round(e.y + Math.sin(time * 3) * 0.8) - cy - 3;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.45;
  ellipse(ctx, x, y, 7 + Math.sin(time * 4), 2.5, PAL.foam);
  ctx.globalAlpha = alpha;
  const carry = e === player && carrying();
  // The far arm in side views passes behind the head.
  const arms = e.sprinting
    ? [
        [-1, e.stroke % 1],
        [1, (e.stroke + 0.5) % 1],
      ].filter(([, p]) => p < 0.5)
    : [];
  const behind = (side) => side > 0 && (e.dir === 'left' || e.dir === 'right');
  for (const [side, p] of arms) if (behind(side)) drawStrokeArm(e, x, y, side, p * 2);
  if (carry) drawHeldEgg(x, y - 14);
  ctx.drawImage(charSprite(e.look, e.dir, e.frame % 2, carry), 0, 0, 16, 14, x - 8, y - 14, 16, 14);
  ctx.globalAlpha = alpha * 0.8;
  rect(ctx, x - 5, y - 1, 10, 1, PAL.foam);
  ctx.globalAlpha = alpha;
  for (const [side, p] of arms) if (!behind(side)) drawStrokeArm(e, x, y, side, p * 2);
}

function drawStrokeArm(e, x, y, side, u) {
  const [sx, sy, hx, hy] = strokeArm(e.dir, side, u).map((v) => Math.round(v));
  line(ctx, x + sx, y + sy, x + hx, y + hy, '#22160f', 3);
  line(ctx, x + sx, y + sy, x + hx, y + hy, shade(e.look.tunic, -0.25));
  rect(ctx, x + hx - 2, y + hy - 2, 4, 4, '#22160f');
  rect(ctx, x + hx - 1, y + hy - 1, 2, 2, e.look.skin || PAL.skin);
}

// In the invisible cloak the player is only a faint shimmer.
// How much of the player still shows through the veil cloak.
const shimmer = () => 0.3 + 0.12 * Math.sin(time * 3);

function drawEntity(e, cx, cy, lift = 0) {
  if (e !== player || !unseen()) return drawBody(e, cx, cy, lift);
  ctx.globalAlpha = shimmer();
  drawBody(e, cx, cy, lift);
  ctx.globalAlpha = 1;
}

function drawBody(e, cx, cy, lift) {
  // on the orca's back the player is drawn along with it
  if (e === player && pal.surf && !hop) return;
  if (e === player && e.seat) return drawSeated(e, cx, cy);
  if (e.swimming && inWater(e.x, e.y)) return drawSwimmer(e, cx, cy);
  if (e.downT > 0) return drawFallen(e, cx, cy);
  const x = Math.round(e.x) - cx;
  const top = Math.round(e.y - lift) - 20 - cy;
  const item = e === player && !hop?.climb && carriedOut();
  const carry = e === player && (carrying() || !!item);
  const run = e.running && !hop;
  const climb = e === player && hop?.climb && !carry;
  const pat = e === player && !carry && !run && !climb && patting(e);
  // what's in hand still shows under the veil cloak
  const faded = ctx.globalAlpha;
  const held = e === player && unseen() ? 1 : faded;
  ctx.globalAlpha = held;
  if (item) drawCarriedItem(item, x, top);
  else if (carry) drawHeldEgg(x, top);
  drawHeldTool(e, x, top, true);
  ctx.globalAlpha = faded;
  const spr = charSprite(e.look, e.dir, e.jumpT >= 0 ? 1 : e.frame, carry, run, climb, pat);
  if (e.craft && e.craft.atAnvil) {
    // leave out the hanging right arm; drawSmithHammer draws it swinging
    ctx.drawImage(spr, 0, 0, 12, 24, x - 8, top, 12, 24);
    ctx.drawImage(spr, 12, 0, 4, 11, x + 4, top, 4, 11);
    ctx.drawImage(spr, 12, 16, 4, 8, x + 4, top + 16, 4, 8);
  } else {
    ctx.drawImage(spr, x - 8, top);
  }
  ctx.globalAlpha = held;
  drawHeldTool(e, x, top, false);
  ctx.globalAlpha = faded;
  drawSmithHammer(e, x, top);
  if (climb) drawClimbArms(e, x, top);
  if (pat) drawPatArm(e, x, top);
}

// The near arm reaches out toward the dragon being patted, and the hand rises and comes down on it PAT_BOBS times.
// Side on it reaches straight ahead; from in front it reaches down toward the viewer, from behind up and away.
function drawPatArm(e, x, top) {
  const u = time - e.patAt;
  const out = Math.max(0, Math.min(1, u / PAT_EXTEND, (PAT_ANIM - u) / PAT_EXTEND));
  const lift = Math.round(Math.abs(Math.sin((u / PAT_ANIM) * Math.PI * PAT_BOBS)) * 2 * out);
  const f = e.jumpT >= 0 ? 1 : e.frame;
  const b = f === 1 || f === 3 ? 1 : 0;
  const sleeve = e.look.coat ? e.look.coat.dark : shade(e.look.tunic, -0.25);
  const skin = e.look.skin || PAL.skin;
  if (e.dir === 'left' || e.dir === 'right') {
    const s = e.dir === 'right' ? 1 : -1;
    const hx = x + s * Math.round(1 + 4 * out);
    const hy = top + 12 + b - lift;
    line(ctx, x, top + 12 + b, hx, hy, sleeve, 2);
    rect(ctx, s > 0 ? hx + 1 : hx - 2, hy - 1, 2, 2, skin);
    return;
  }
  const up = e.dir === 'up';
  const hx = x + 4 + Math.round(2 * out);
  const hy = up ? top + 10 + b - Math.round(2 * out) - lift : top + 13 + b + Math.round(2 * out) - lift;
  line(ctx, x + 4, top + 11 + b, hx, up ? hy + 1 : hy - 1, sleeve);
  rect(ctx, hx, hy, 2, 1, skin);
}

// The foot opposite the reaching hand steps up onto a hold, and pushes until the body has pulled up over it.
const climbFeet = ({ m, pull }) => (pull < 0.7 ? (m % 2 ? 1 : 3) : 0);

// Hand over hand up the rock, seen from behind. Each move one hand lets go and reaches up to the next hold by the
// crown of the head while the body hangs; then the body pulls up, and both gripping hands sink toward the
// shoulders as it rises past them, elbows bending out.
function drawClimbArms(e, x, top) {
  const { m, reach, pull } = climbPhase(hop.t, hop.moves);
  const b = e.frame === 1 || e.frame === 3 ? 1 : 0;
  const sleeve = e.look.coat ? e.look.coat.dark : shade(e.look.tunic, -0.25);
  for (const side of [-1, 1]) {
    const mover = side === (m % 2 ? 1 : -1);
    // 0 at the highest hold, 1 down by the shoulder
    const h = mover ? 1 - reach + 0.5 * pull : 0.5 + 0.5 * pull;
    const sx = x + (side < 0 ? -5 : 4);
    const sy = top + 11 + b;
    const hx = sx + side * (1 + (mover && pull === 0 ? Math.round(Math.sin(reach * Math.PI) * 1.5) : 0));
    const hy = top + 4 + Math.round(h * 6);
    const ex = sx + side * (1 + Math.round(h * 2));
    const ey = Math.round((sy + hy) / 2 + h);
    for (const [w, c] of [
      [3, '#22160f'],
      [1, sleeve],
    ]) {
      line(ctx, sx, sy, ex, ey, c, w);
      line(ctx, ex, ey, hx, hy, c, w);
    }
    rect(ctx, hx - 1, hy - 1, 3, 3, '#22160f');
    px(ctx, hx, hy, e.look.skin || PAL.skin);
  }
}

// Knocked flat on the ground, head to the side they were facing.
function drawFallen(e, cx, cy) {
  const carry = e === player && carrying();
  ctx.save();
  ctx.translate(Math.round(e.x) - cx, Math.round(e.y) - cy - 4);
  ctx.rotate(e.dir === 'left' ? -Math.PI / 2 : Math.PI / 2);
  ctx.drawImage(charSprite(e.look, 'down', 0, carry, false), -8, -12);
  ctx.restore();
}

// The dragon in flight as it's drawn this frame: its pose going through the deck, facing and wing frame.
function flightLook(f) {
  const pose = skyPose();
  const face = pose?.face || f.face || f.dir;
  if (pose) f.turn = null;
  const view = dragonView(f, face);
  return { pose, face, view, fr: flySet(f.dragon)[view][pose?.glide ? 1 : Math.floor(f.flap) % 4] };
}

// Where a passenger sits from the rider's seat, by which way the rider is seen.
const BACK_SEAT = { right: [-7, -1], left: [7, -1], down: [0, -7], up: [0, 7] };

// Dragon, rider, passenger and anything carried, about the dragon's body centre.
function paintFlight(g, { view, fr }) {
  g.drawImage(fr.under, -36 - FLY_PAD, -29 - FLY_PAD);
  const carry = carrying();
  if (carry) g.drawImage(heldImg(), fr.seat[0] - 42, fr.seat[1] - 52);
  // on anything but straight toward or away the rider is seen side on
  const side = view === 'right' || view.endsWith('e') ? 'right' : view === 'left' || view.endsWith('w') ? 'left' : view;
  const rider = charSprite(player.look, side, 0, carry);
  const back = riding(passenger) && charSprite(passenger.look, side, 0, false);
  const [bx, by] = BACK_SEAT[side];
  // flying away from the eye the one behind is the nearer, so drawn over the rider
  if (back && side !== 'up') g.drawImage(back, 0, 0, 16, 15, fr.seat[0] - 44 + bx, fr.seat[1] - 41 + by, 16, 15);
  const alpha = g.globalAlpha;
  if (unseen()) g.globalAlpha = alpha * shimmer();
  g.drawImage(rider, 0, 0, 16, 15, fr.seat[0] - 44, fr.seat[1] - 41, 16, 15);
  g.globalAlpha = alpha;
  if (back && side === 'up') g.drawImage(back, 0, 0, 16, 15, fr.seat[0] - 44 + bx, fr.seat[1] - 41 + by, 16, 15);
  if (fr.over) g.drawImage(fr.over, -36 - FLY_PAD, -29 - FLY_PAD);
}

function drawFlight(cx, cy) {
  const f = flight;
  const look = flightLook(f);
  const [ox, oy, rot] = loopPose(f);
  ctx.save();
  ctx.translate(Math.round(f.x + ox) - cx, Math.round(f.y - f.alt - flightBob(f) + oy) - 11 - cy);
  if (rot) ctx.rotate(rot);
  if (look.pose?.pitch) tiltNose(ctx, look.face, look.pose.pitch);
  paintFlight(ctx, look);
  ctx.restore();
}

function drawSky(cx, cy) {
  const a = flight ? (sky.shift ? 1 : clamp01(flight.alt / FLY_ALT)) : 0;
  if (!a) return;
  const P = 1.35;
  const spanX = viewW + 200;
  const spanY = viewH + 120;
  const list = clouds.map((c) => [
    c.img,
    ((((c.x - cx * P) % spanX) + spanX) % spanX) - 100,
    ((((c.y - cy * P) % spanY) + spanY) % spanY) - 60,
  ]);
  drawDeck(list, 0.5 * a, skyRain());
}

function drawTalkHint(n, cx, cy) {
  const x = Math.round(n.x) - cx;
  const y = Math.round(n.y) - cy - 28 + Math.round(Math.sin(time * 4));
  rect(ctx, x - 6, y, 13, 7, '#3a2414');
  rect(ctx, x - 5, y + 1, 11, 5, '#fff8e7');
  px(ctx, x, y + 7, '#3a2414');
  for (let i = 0; i < 3; i++) px(ctx, x - 3 + i * 3, y + 3, '#3a2414');
}

const EMOTE_ICONS = {
  exclaim: ['..#..', '..#..', '..#..', '.....', '..#..'],
  question: ['.###.', '...#.', '..#..', '.....', '..#..'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  angry: ['.#.#.', '##.##', '.....', '##.##', '.#.#.'],
  note: ['..##.', '..#.#', '..#..', '###..', '##...'],
  smile: ['.#.#.', '.#.#.', '.....', '#...#', '.###.'],
  dots: ['.....', '.....', '#.#.#', '.....', '.....'],
  sad: ['..#..', '..#..', '.###.', '#####', '.###.'],
  zzz: ['#####', '...#.', '..#..', '.#...', '#####'],
};
const EMOTE_COLORS = { heart: '#d83a3a', angry: '#d83a3a', sad: '#3a7ad8', zzz: '#5a5ab0' };

function drawEmote(n, cx, cy, above = 30) {
  // an emote with no icon of its own shows the default "..."
  const icon = EMOTE_ICONS[n.emote] || EMOTE_ICONS.dots;
  const pop = Math.min(1, (1.8 - n.emoteT) * 8);
  const x = Math.round(n.x) - cx - 4;
  const y = Math.round(n.y - above - pop * 2 + Math.sin(time * 5)) - cy;
  const color = EMOTE_COLORS[n.emote] || '#3a2414';
  ctx.globalAlpha = Math.min(1, n.emoteT * 3);
  rect(ctx, x, y, 9, 9, '#3a2414');
  rect(ctx, x + 1, y + 1, 7, 7, '#fff8e7');
  px(ctx, x + 4, y + 9, '#3a2414');
  icon.forEach((row, j) => {
    for (let i = 0; i < 5; i++) if (row[i] === '#') px(ctx, x + 2 + i, y + 2 + j, color);
  });
  ctx.globalAlpha = 1;
}

// ---------- touch screens ----------

// With no keyboard, a tap on the world does what SPACE does, a press on a tool's slot what F does, and the buttons
// stand in for their letter keys. Hints that name a key are reworded to match. Prompts for SHIFT, G, R and X go, as
// the action buttons at the bottom right come and go with them and say the same.
const touchScreen = matchMedia('(hover: none) and (pointer: coarse)');
const KEY_BUTTONS = {
  B: 'backpack',
  C: 'craft',
  E: 'equipments',
  H: 'hints',
  J: 'journal',
  L: 'fish log',
  M: 'map',
  P: 'sound',
};
const PROMPT_KEY = /^((?:SPACE|SHIFT|ENTER|[A-Z]|\d+)(?:\s*(?:\+|or)\s*(?:SPACE|SHIFT|ENTER|[A-Z]))*) {2,}(.+)$/;
const NO_TOUCH_KEY = /SHIFT|^[GRX]$/;
// `word` capitalised if the `p` of the "Press" it replaces was.
const likeCase = (p, word) => (p === p.toUpperCase() ? cap(word) : word);
const TOUCH_WORDS = [
  [/\b([Hh])old Shift for full sail\b/g, '$1old FULL SAIL'],
  [/\b([Ll])et go of F\b/g, '$1et go'],
  [/\b([Hh]old|[Tt]ap) F\b/g, '$1 the tool'],
  [/\b([Pp])ress F\b/g, (m, p) => likeCase(p, 'tap the tool')],
  [/\bthen F to\b/g, 'then tap it to'],
  [/,? and F again\b/g, ' and again'],
  [/\b([Pp])ress SPACE\b/g, (m, p) => likeCase(p, 'tap')],
  [/\bwith SPACE\b/g, 'with a tap'],
  [/\b([Pp])ress ENTER\b/g, (m, p) => likeCase(p, 'use the chat')],
  [/\b([Pp])ress ([A-Z])\b/g, (m, p, k) => (KEY_BUTTONS[k] ? likeCase(p, `tap the ${KEY_BUTTONS[k]} button`) : m)],
  [/(^|[.!?] )([A-Z]) opens\b/g, (m, s, k) => (KEY_BUTTONS[k] ? `${s}The ${KEY_BUTTONS[k]} button opens` : m)],
  [/ \([A-Z/]\)/g, ''],
];

// Text for the player to read, as it should read on a touch screen.
function touchWords(text) {
  if (!touchScreen.matches) return text;
  const worded = TOUCH_WORDS.reduce((t, [re, to]) => t.replace(re, to), text);
  return worded
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !/\bshift\b/i.test(s))
    .join(' ');
}

// A prompt is `KEY  action` parts strung together with dots; each loses its key, or goes if it has no stand-in.
function touchPrompt(text) {
  if (!touchScreen.matches) return text;
  return text
    .split(/\s+·\s+/)
    .flatMap((part) => {
      const m = part.match(PROMPT_KEY);
      if (m && m[1] === 'SHIFT + SPACE') return [`Hold RUN, then tap, to ${m[2][0].toLowerCase()}${m[2].slice(1)}`];
      if (m && NO_TOUCH_KEY.test(m[1])) return [];
      const words = touchWords(m ? m[2] : part);
      return words ? [words] : [];
    })
    .join('   ·   ');
}

if (touchScreen.matches) chatInput.placeholder = 'Tap here to chat';

let promptText = null;
// On by default, but not on a touch screen, where the action buttons already show what can be done.
let hintsOn = !touchScreen.matches;

// `text`, and T to pat the dragon beside the player, or else pet a small critter, if there is one.
function withPat(text) {
  const d = nearPet();
  const c = !d && nearCritter();
  return [text, d ? `T  Pat ${d.name}` : c && `T  Pet the ${WILD[c.kind].name}`].filter(Boolean).join('   ·   ');
}

function patNear() {
  const d = nearPet();
  if (d) return patDragon(d);
  const c = nearCritter();
  if (c) petCritter(c);
}

// A new hint swaps straight in; a hint going away keeps its words while it fades out, rather than emptying first.
function setPrompt(text) {
  if (text === promptText) return;
  promptText = text;
  const words = touchPrompt(text);
  if (words) promptEl.textContent = words;
  promptEl.classList.toggle('show', !!words && hintsOn);
}

// The world from above, drawn under the clouds; underwater drawDeep stands in for it.
function drawWorld(cx, cy) {
  ctx.fillStyle = PAL.ocean;
  ctx.fillRect(0, 0, viewW, viewH);
  drawGround(ctx, cx, cy, viewW, viewH);
  drawAnimatedTiles(cx, cy);
  drawPlots(cx, cy);
  drawRapids(cx, cy);
  drawWhirlpool(cx, cy);
  drawParticles(cx, cy, 'water');
  drawMarks(cx, cy);
  drawSeaUnder(cx, cy);
  drawShootingLine(cx, cy);

  const visible = objects.filter(
    (o) => !o.hidden && o.x > cx - 90 && o.x < cx + viewW + 90 && o.y > cy - 10 && o.y < cy + viewH + 120,
  );
  const walkers = entities.filter((e) => !e.flying && !riding(e));
  for (const o of visible) if (SPR[o.key].flat) drawObject(o, cx, cy);
  for (const o of visible) {
    const sh = SPR[o.key].shadow;
    if (sh) drawShadow(o.x - cx, o.y - cy, sh.rx, sh.ry);
  }
  for (const e of walkers) {
    if (e.swimming) continue;
    const k = jumpLift(e) / JUMP_HEIGHT;
    drawShadow(Math.round(e.x) - cx, Math.round(e.y) - cy, 5 - k * 2, 2 - k * 0.5);
  }
  if (hop && !hop.climb) drawShadow(Math.round(player.x) - cx, Math.round(player.y) - cy, 5, 2);
  if (flight && !aloft()) drawGroundShade(cx, cy);
  // a baby tagging along on the wing goes up through the clouds with the dragon, so it's drawn over them
  const skyBaby = flight && skyFade() && follower && follower.flying && babyShown(follower) ? follower : null;
  const shownDragons = dragons.filter((d) => d !== skyBaby && babyShown(d) && onScreen(d.x, d.y, cx, cy, 80));
  const highDragons = shownDragons.filter((d) => babyLift(d) > 20);
  for (const d of shownDragons) {
    const k = Math.min(1, babyLift(d) / 50);
    const s = 3 * (d.stage === GROWN ? 1 : DRAGON_SCALES[d.stage]);
    drawShadow(Math.round(d.x) - cx, Math.round(d.y) - cy, (6 - k * 2) * s, (2 - k * 0.5) * s, 0.22 - k * 0.06);
  }

  const flock = sheep.filter((s) => s.x > cx - 20 && s.x < cx + viewW + 20 && s.y > cy - 10 && s.y < cy + viewH + 30);
  for (const s of flock) drawShadow(Math.round(s.x) - cx, Math.round(s.y) - cy, 8, 2);

  const dragonItems = shownDragons
    .filter((d) => !highDragons.includes(d))
    .map((d) => ({ y: d.y, draw: () => drawBaby(d, cx, cy) }));
  const sheepItems = flock.map((s) => ({ y: s.y, draw: () => drawSheep(s, cx, cy) }));
  const dropItems = drops
    .filter((d) => onScreen(d.x, d.y, cx, cy, 20))
    .map((d) => ({ y: d.y - 2, draw: () => drawDrop(d, cx, cy) }));
  const dogItems =
    dog.state !== 'carried' && !indoors && onScreen(dog.x, dog.y, cx, cy, 20)
      ? [{ y: dog.y, draw: () => drawDog(cx, cy) }]
      : [];
  const henItems = indoors
    ? []
    : hens.filter((h) => onScreen(h.x, h.y, cx, cy, 20)).map((h) => ({ y: h.y, draw: () => drawHen(h, cx, cy) }));
  const list = visible
    .filter((o) => !SPR[o.key].flat)
    .concat(
      walkers,
      seaSprites(cx, cy),
      pirateSprites(cx, cy),
      dragonItems,
      sheepItems,
      dropItems,
      dogItems,
      henItems,
      wildItems(cx, cy),
      cropItems(cx, cy),
      featureWorldItems(cx, cy),
    )
    .sort((a, b) => (a.sortY ?? a.y) - (b.sortY ?? b.y));
  for (const it of list) {
    if (it.draw) it.draw();
    else if (it.isEntity)
      drawEntity(
        it,
        cx,
        cy,
        it.jumpT >= 0 ? Math.round(jumpLift(it)) : it.danceT > 0 ? Math.round(Math.abs(Math.sin(time * 10)) * 4) : 0,
      );
    else drawObject(it, cx, cy);
  }
  drawFestival(cx, cy);

  drawParticles(cx, cy, 'world');
  drawBurning(cx, cy);
  drawGrapple(cx, cy);

  if (hop) {
    const lift = hop.climb
      ? 0
      : hop.lift0 + (hop.lift1 - hop.lift0) * hop.t + Math.sin(hop.t * Math.PI) * (hop.arc ?? 16);
    player.frame = hop.climb ? climbFeet(climbPhase(hop.t, hop.moves)) : 1;
    drawEntity(player, cx, cy, lift);
  }
  for (const d of highDragons) drawBaby(d, cx, cy);
  drawSeaSky(cx, cy);
  return { visible, flock, skyBaby };
}

function render() {
  if (!started) {
    drawTitle(time);
    screenCtx.drawImage(buffer, 0, 0, viewW, viewH, 0, 0, viewW * zoom * dpr, viewH * zoom * dpr);
    return;
  }
  const [sx, sy] = rushShake();
  const camX = Math.round(cam.x) + sx;
  const camY = Math.round(cam.y) + sy;
  // the world below is drawn shrunk away when the dragon is high over it; everything from the clouds up isn't
  let [cx, cy] = beginWorldView(camX, camY);
  const { visible, flock, skyBaby } = deep.on ? drawDeep(cx, cy) : drawWorld(cx, cy);
  endWorldView();
  [cx, cy] = [camX, camY];
  drawSkyLayer(cx, cy);
  drawBirds(cx, cy);
  drawRainbowTrails(cx, cy);
  inSkyPose(cx, cy, () => {
    if (skyBaby) drawBaby(skyBaby, cx, cy);
    if (flight) drawFlight(cx, cy);
    if (flight && clutched) drawClutched(cx, cy);
  });
  drawSkyHigh(cx, cy);
  drawRushLines();
  drawFireballs(cx, cy);
  drawPirateAim(cx, cy);
  drawArrows(cx, cy);
  drawPirateArrows(cx, cy);
  drawDrawMeter(cx, cy);
  drawCooking(cx, cy);
  drawSkyHint(cx, cy);
  drawSky(cx, cy);
  drawParticles(cx, cy, 'sky');
  drawWeather(cx, cy);
  drawNight(cx, cy, visible);
  if (!aloft() && !deep.on) {
    const [wx, wy] = beginWorldView(camX, camY);
    drawCurrents(wx, wy);
    drawLights(wx, wy, visible);
    drawTorBolts(wx, wy);
    endWorldView();
  }
  drawLightning();
  drawDeepHud();
  if (indoors) maskRoom(cx, cy);
  // the dev console's debug overlay (js/dev.js, with ?dev)
  if (window.devDraw) window.devDraw(cx, cy);

  for (const n of npcs) {
    const aboard = riding(n);
    const seen = aboard || (sameSpace(n) && !aloft() && !deep.on && worldScale() === 1);
    if (n.bubble) n.bubble.hidden = !seen;
    if (!seen) continue;
    const [hx, hy] = aboard ? passengerHead() : [n.x, n.y - 24];
    if (n.talkT > 0) {
      n.bubble.style.left = `${(Math.round(hx) - cx) * zoom}px`;
      n.bubble.style.top = `${(Math.round(hy) - cy) * zoom}px`;
    } else if (n.emoteT > 0) {
      drawEmote(n, cx, cy, aboard ? n.y - hy - 6 : 30);
    } else if (!player.flying && !unseen() && Math.hypot(player.x - n.x, player.y - n.y) < 36) {
      drawTalkHint(n, cx, cy);
    }
  }
  drawSphinxBubble(cx, cy);
  drawPirateTalk(cx, cy);
  for (const d of dragons) {
    if (d.emoteT <= 0 || (flight && flight.dragon === d) || aloft() || deep.on) continue;
    const h =
      d.stage === GROWN
        ? d.perched
          ? 44 + (d.obj.lift || 0) - DRAGON_POSES[d.obj.pose || 'stand'].sink * 2
          : 52
        : SPR.babyDragon[d.species][d.stage].top + 4;
    drawEmote(d, cx, cy, h + babyLift(d));
  }
  for (const s of flock) if (s.emoteT > 0 && !aloft()) drawEmote(s, cx, cy, 24);
  if (!indoors && !aloft() && !deep.on)
    for (const a of animals)
      if (a.emoteT > 0 && alive(a)) drawEmote(a, cx, cy, SPR.wild[a.look][a.dir][0].height + 4 + a.lift);
  if (dog.emoteT > 0 && dog.state !== 'carried' && !indoors && !aloft() && !deep.on) drawEmote(dog, cx, cy, 20);
  if (playerSayT > 0) {
    const [hx, hy] = playerHead();
    playerBubble.style.left = `${(Math.round(hx) - cx) * zoom}px`;
    playerBubble.style.top = `${(Math.round(hy) - cy) * zoom}px`;
  }

  if (deep.on) {
    setPrompt(deepPrompt());
  } else if (player.seat) {
    setPrompt(seatPrompt());
  } else if (flight && flight.mode === 'fly' && sky.shift) {
    setPrompt(sky.shift.up ? 'Climbing up through the clouds...' : 'Dropping down through the clouds...');
  } else if (flight && flight.mode === 'fly') {
    const space = aloft()
      ? skySpacePrompt()
      : pirateFlightPrompt()
        ? pirateFlightPrompt()
        : wreckBelow()
          ? 'SPACE  Jump off and dive for the wreck'
          : swoopable(flight)
            ? `SPACE  ${swoopLabel(flight)}`
            : landingSpot()
              ? 'SPACE  Land'
              : overWater(flight)
                ? 'SPACE  Splash dive'
                : 'Find open ground to land';
    const up = aloft() ? '' : canRise() ? '  ·  U  Fly up above the clouds' : '';
    const egg = (carried && !overCrater() ? '  ·  Fly over the volcano to drop the egg in' : '') + up;
    const breath =
      BREATH === 'lightning'
        ? flight.charge == null
          ? 'F  Beam (hold to charge)'
          : flight.charge < 1
            ? 'Charging...   ·   Let go of F to strike'
            : 'Full charge! Let go of F for a storm'
        : flight.charge == null
          ? 'F  Beam (hold to charge)'
          : flight.charge < 1
            ? 'Charging...   ·   Let go of F to fire'
            : 'Full charge! Let go of F for a beam';
    setPrompt(
      `${overCrater() ? 'SPACE  Drop the egg into the volcano' : space}  ·  ${breath}  ·  R  Loop  ·  SHIFT  Boost${egg}`,
    );
  } else if (player.downT > 0) {
    setPrompt("Bitten! You can't move until the venom wears off...");
  } else if (plunder) {
    setPrompt(plunderPrompt());
  } else if (sail && player.fishing) {
    setPrompt(toolHint());
  } else if (sail) {
    const shore =
      [shipSpaceHint(), diveAct() && `U  ${diveAct()[0]}`].filter(Boolean).join('   ·   ') ||
      'Sail close to land to go ashore';
    const rod = toolHint();
    const fish =
      !rod && follower && follower.stage < GROWN && has('rod')
        ? `   ·   Stop the ship and fish to feed ${follower.name}`
        : '';
    setPrompt(`${shore}   ·   SHIFT  Full sail${bellHint()}${rod ? `   ·   ${rod}` : ''}${fish}`);
  } else {
    // everything else nearby, in INTERACTIONS (js/interactions.js)
    setPrompt(interactionPrompt());
  }

  if (fade) {
    // a long fade (sleeping) stays black for a while in the middle
    const len = fade.len || FADE;
    const hold = fade.len ? 1.6 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, hold * (1 - Math.abs(fade.t - len) / len)));
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalAlpha = 1;
  }
  const s = zoom * dpr;
  screenCtx.drawImage(buffer, 0, 0, viewW, viewH, 0, 0, viewW * s, viewH * s);
}

// ---------- setup ----------

// Turning a phone or tablet can change the button size; the pixel art is blown up again to match.
function fitHud() {
  const art = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-art')) || 36;
  const pixel = art < 36 ? dpr : 1;
  if (art === hudArt && pixel === hudPixel) return;
  hudArt = art;
  hudPixel = pixel;
  for (const btn of document.querySelectorAll('[data-icon]')) toggleIcon(btn, btn.dataset.icon);
  const bagImg = bagBtn.querySelector('img');
  if (bagImg.src) bagImg.style.width = `${iconOf('backpack').width * hudScale(iconOf('backpack'))}px`;
  renderInventory();
}

// Held down, these keep stepping, a little slower than the keyboard repeats.
const PICK_KEYS = { Tab: (e) => (trayOpen ? cycleCarried : cycleSelection)(e.shiftKey ? -1 : 1) };
const PICK_REPEAT_MS = 140;
let pickRepeatAt = 0;
const BLOCKED_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

const soundBtn = document.getElementById('sound');

// `scale`, if given, stays fixed; otherwise the art follows the button size.
function toggleIcon(btn, key, scale) {
  btn.dataset.icon = key;
  if (scale) btn.dataset.iconScale = scale;
  const img = btn.querySelector('img');
  img.src = iconUrls[`ui-${key}`] ||= SPR.ui[key].toDataURL();
  img.style.width = `${SPR.ui[key].width * (+btn.dataset.iconScale || hudScale(SPR.ui[key]))}px`;
}

// The menu down the right folds away behind its top button (O). While folded, that button bumps for whatever
// inside it wants noticing.
const menuBtn = document.getElementById('menu-btn');
const menuItems = document.getElementById('menu-items');
let menuFolded = localStorage.getItem('hw-menu-folded') === '1';

function renderMenu() {
  menuItems.hidden = menuFolded;
  menuBtn.setAttribute('aria-expanded', String(!menuFolded));
  menuBtn.setAttribute('aria-label', menuFolded ? 'Open the menu' : 'Fold the menu away');
}

function toggleMenu() {
  menuFolded = !menuFolded;
  localStorage.setItem('hw-menu-folded', menuFolded ? '1' : '0');
  renderMenu();
  Sfx.drop();
}

function flashMenu() {
  if (!menuFolded) return;
  menuBtn.classList.remove('bump');
  void menuBtn.offsetWidth;
  menuBtn.classList.add('bump');
}

menuBtn.addEventListener('click', () => {
  toggleMenu();
  menuBtn.blur();
});
renderMenu();

function toggleSound() {
  Sfx.init();
  const muted = Sfx.toggleMute();
  toggleIcon(soundBtn, muted ? 'soundOff' : 'soundOn');
  soundBtn.setAttribute('aria-pressed', String(!muted));
}

soundBtn.addEventListener('click', () => {
  toggleSound();
  soundBtn.blur();
});

const hintsBtn = document.getElementById('hints');
hintsBtn.setAttribute('aria-pressed', String(hintsOn));
// a touch screen has the action buttons instead, so no hints and no button for them
hintsBtn.hidden = touchScreen.matches;

function toggleHints() {
  hintsOn = !hintsOn;
  hintsBtn.setAttribute('aria-pressed', String(hintsOn));
  promptEl.classList.toggle('show', !!touchPrompt(promptText || '') && hintsOn);
}

const autoPickBtn = document.getElementById('autopick');

function toggleAutoPick() {
  autoPick = !autoPick;
  autoPickBtn.setAttribute('aria-pressed', String(autoPick));
  try {
    localStorage.setItem('hw-autopick', autoPick ? '1' : '0');
  } catch (e) {
    /* storage unavailable */
  }
  toast('AUTO PICK UP', autoPick ? 'On: walk over things to pick them up' : 'Off: press SPACE to pick things up', true);
}

autoPickBtn.setAttribute('aria-pressed', String(autoPick));
autoPickBtn.addEventListener('click', () => {
  toggleAutoPick();
  autoPickBtn.blur();
});

toggleIcon(hintsBtn, 'hints');
toggleIcon(autoPickBtn, 'autoPick');
toggleIcon(soundBtn, 'soundOn');
toggleIcon(equipBtn, 'equip');
toggleIcon(journalBtn, 'journal');
toggleIcon(mapBtn, 'map');
toggleIcon(fishLogBtn, 'fishLog');
toggleIcon(dragonLogBtn, 'dragonLog');
toggleIcon(menuBtn, 'menu');
toggleIcon(hotbarFold, 'fold', 2);

hintsBtn.addEventListener('click', () => {
  toggleHints();
  hintsBtn.blur();
});
window.addEventListener('pointerdown', () => Sfx.init());

window.addEventListener('keydown', (e) => {
  Sfx.init();
  if (
    !started ||
    naming ||
    mapOpen ||
    journalOpen ||
    fishLogOpen ||
    dragonLogOpen ||
    tradeOpen ||
    chestOpen ||
    tinkerOpen ||
    bagOpen ||
    noteOpen ||
    pileOpen ||
    dyePickOpen ||
    (flight && flight.warp) ||
    document.activeElement === chatInput
  )
    return;
  if (
    (hotbarEl.contains(document.activeElement) || packEl.contains(document.activeElement)) &&
    ['Enter', 'NumpadEnter', 'Space'].includes(e.code)
  )
    return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    e.preventDefault();
    chatInput.focus();
    return;
  }
  if (BLOCKED_KEYS.has(e.code)) e.preventDefault();
  const cycle = PICK_KEYS[e.code];
  if (cycle) {
    e.preventDefault();
    const now = performance.now();
    if (!e.repeat || now - pickRepeatAt >= PICK_REPEAT_MS) {
      pickRepeatAt = now;
      cycle(e);
    }
  }
  if (!e.repeat) pressKey(e.code, e.shiftKey);
  keys.add(e.code);
});

// What a key does going down, from the keyboard or from a touch screen's action buttons.
function pressKey(code, shift) {
  if (deep.on && /^(KeyF|KeyT|KeyR|KeyX|KeyG|KeyC|Digit\d)$/.test(code)) return;
  if (code === 'Space') action();
  if (code === 'KeyF') {
    if (flight) chargeBreath();
    else if (carried) setDownEgg();
    else if (ladderKey()) return;
    // food carried out of the pack is eaten, and SHIFT+F throws one instead (to a dragon, say); anything else is thrown
    else if (carriedOut() && EDIBLE[carriedOut()]) shift ? throwItem(carriedOut()) : eatCarried(carriedOut());
    else if (carriedOut()) throwItem(carriedOut(), shift);
    else useTool();
  }
  if (code === 'KeyT' && !hop && !fade && !(player.downT > 0)) patNear();
  if (code === 'KeyR') loopTrick();
  if (code === 'KeyU') {
    if (deep.on) swimUp();
    else if (diveAct()) diveAct()[1]();
    else toggleAloft();
  }
  if (code === 'KeyP') toggleSound();
  if (code === 'KeyH') toggleHints();
  if (code === 'Slash') toggleAutoPick();
  if (code === 'KeyM') toggleMap(true);
  if (code === 'KeyJ') toggleJournal(true);
  if (code === 'KeyE') toggleBag(true);
  if (code === 'KeyI') toggleVeil();
  if (code === 'KeyB' && canLowerBell()) lowerBell();
  else if (code === 'KeyB' && has('backpack')) toggleTray();
  if (code === 'KeyL') toggleFishLog(true);
  if (code === 'KeyN') nextLure();
  if (code === 'KeyK' && dragons.length) toggleDragonLog(true);
  if (code === 'KeyC') toggleTinker(true);
  if (code === 'KeyX') {
    const id = carriedOut();
    if (id) dropItem(id);
  }
  if (code === 'KeyG') takeBack();
  if (code === 'KeyO') toggleMenu();
  if (code === 'KeyQ' && hotbar.length > 1) toggleToolsFold();
  if (/^Digit\d$/.test(code)) pickTool(+code[5] || 10);
}

// And letting go: F charges, draws and winds up while held.
function releaseKey(code) {
  keys.delete(code);
  if (code === 'KeyF') {
    releaseBreath();
    loose();
    releaseCast();
  }
}

chatInput.addEventListener('focus', () => keys.clear());
chatInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  chatInput.value = '';
  chatInput.blur();
});
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (text) say(text);
  chatInput.value = '';
  chatInput.blur();
});
window.addEventListener('keyup', (e) => releaseKey(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  player.nock = player.windup = null;
  touchBoost = false;
  endStick();
});
window.addEventListener('resize', resize);

// ---------- touch controls ----------

// Touch screens have no keys, so along the bottom right, beside the chat button, there's a button for every key that
// would do something right now: RUN, standing in for SHIFT, and whatever else the player could do where they are.
// With the joystick on, a thumb anywhere on the world steers.
const actionsEl = document.getElementById('actions');
const runBtn = document.getElementById('act-run');
const chatBtn = document.getElementById('chat-btn');
const stickBtn = document.getElementById('stick-btn');
let actionsShown = '';

// The key a prompt names, as pressed: its code and whether with SHIFT. SHIFT on its own is the RUN button's.
const ACT_KEYS = {
  SPACE: ['Space'],
  'SPACE or F': ['Space'],
  F: ['KeyF'],
  E: ['KeyE'],
  R: ['KeyR'],
  T: ['KeyT'],
  U: ['KeyU'],
  B: ['KeyB'],
  'SHIFT+F': ['KeyF', true],
  G: ['KeyG'],
  X: ['KeyX'],
  ENTER: ['Enter'],
};
// A button's name is the verb of what it does, and the little word after it, or after "it", if there is one: "Climb
// up the ladder" is CLIMB UP, "Take it down" TAKE DOWN. These read better by another name.
const ACT_NAMES = [
  [/^Ride\b/, 'MOUNT'],
  [/^Put the saddle\b/, 'SADDLE'],
  [/^See what\b/, 'SHOP'],
  [/^Splash dive\b/, 'DIVE'],
  [/^Open your equipments\b/, 'GEAR'],
  [/alight\b|^Light your torch\b/, 'BURN'],
  [/^Pick from\b/, 'PICK UP'],
  [/^Throw all\b/, 'THROW ALL'],
  [/^Sleep\b/, 'SLEEP'],
  [/^Let go\b/, 'LET GO'],
  [/^Toss a fish\b/, 'FEED'],
  [/^Prise open\b/, 'OPEN'],
  [/^Reach into\b/, 'TAKE'],
];
const ACT_PARTICLES = new Set(['up', 'down', 'in', 'into', 'out', 'over', 'on', 'off', 'back', 'ashore', 'again']);

function actName(label) {
  const named = ACT_NAMES.find(([re]) => re.test(label));
  if (named) return named[1];
  const [verb, ...rest] = label
    .replace(/\(.*?\)|[!.,]/g, '')
    .trim()
    .split(/\s+/);
  const next = rest[0] === 'it' ? rest[1] : rest[0];
  return (ACT_PARTICLES.has(next) ? `${verb} ${next}` : verb).toUpperCase();
}

// In the saddle the buttons hold still, whatever the dragon is over or doing: SPACE for what it does here, F the breath
// and R the loop, each greyed out while it can't be used, as through a dive.
function flightActions() {
  const f = flight;
  const free = f.mode === 'fly' && f.loop < 0;
  const act = (code, name, label, on) => ({ code, shift: false, name, label, off: !on });
  const space = aloft()
    ? nearSkyEgg()
      ? ['SCOOP', 'Scoop up the egg']
      : null
    : overCrater()
      ? ['DROP EGG', 'Drop the egg into the volcano']
      : clutched
        ? ['DROP', pirateFlightPrompt().replace('SPACE  ', '')]
        : snatchable()
          ? ['GRAB', pirateFlightPrompt().replace('SPACE  ', '')]
          : wreckBelow()
            ? ['JUMP OFF', 'Jump off and dive for the wreck']
            : swoopable(f)
              ? ['SWOOP', swoopLabel(f)]
              : landingSpot()
                ? ['LAND', 'Land']
                : overWater(f)
                  ? ['DIVE', 'Splash dive']
                  : null;
  return [
    act(
      'Space',
      ...(space || (aloft() ? ['SCOOP', 'Nothing to scoop up here'] : ['LAND', 'Find open ground to land'])),
      free && !!space && !sky.shift,
    ),
    act('KeyF', 'BEAM', 'Breathe (hold to charge)', canBreathe(f) && (f.fireCd <= 0 || f.charge != null)),
    act('KeyR', ...(BREATH === 'rainbow' ? ['ARC', 'Rainbow arc'] : ['LOOP', 'Loop']), free),
    act('KeyU', aloft() ? 'DOWN' : 'UP', aloft() ? 'Drop below the clouds' : 'Fly up above the clouds', canRise()),
  ];
}

// Include the prompt's actions, plus actions for items held or set down.
function touchActions() {
  if (flight) return flightActions();
  const acts = [];
  const add = (key, label) => {
    const digit = /^\d+$/.test(key);
    const [code, shift = false] = digit ? [`Digit${key}`] : ACT_KEYS[key] || [];
    if (!code || acts.some((a) => a.code === code && a.shift === shift)) return;
    const name = digit && hotbar[key - 1] ? `READY ${ITEMS[hotbar[key - 1]].name.toUpperCase()}` : actName(label);
    acts.push({ code, shift, label, name });
  };
  // Fishing keeps its touch action even when the fight hint has no leading key.
  if (player.fishing && primary() === 'rod') add('F', 'Reel in');
  for (const part of (promptText || '').split(/\s+·\s+/)) {
    const m = part.match(PROMPT_KEY);
    if (m) add(m[1], m[2]);
  }
  const id = carriedOut();
  if (id && EDIBLE[id]) {
    add('F', `Eat the ${itemName(id)}`);
    add('SHIFT+F', `Throw the ${itemName(id)}`);
  }
  if (id) add('F', `Throw the ${itemName(id)}`);
  if (id && bag[id] > 1) add('SHIFT+F', throwAllLabel(id));
  if (id && !hop && !naming) add('X', `Drop the ${itemName(id)}`);
  const t = takeable();
  if (t && !acts.some((a) => a.name === actName(t.label))) add('G', t.label);
  return acts;
}

function updateActions() {
  if (!touchScreen.matches || !started) return;
  const run = flight ? 'BOOST' : sail ? 'FULL SAIL' : 'RUN';
  const acts = touchActions();
  const shown = [run, ...acts.map((a) => `${a.code}${a.shift}${a.name}${a.label}${!!a.off}`)].join('|');
  if (shown !== actionsShown) {
    actionsShown = shown;
    runBtn.textContent = run;
    placeActs(acts);
  }
  renderBreathCharge();
}

// A button that's still wanted stays where it is and only takes on its new look, so one held down isn't swapped out
// from under the thumb.
function placeActs(acts) {
  const old = new Map([...actionsEl.children].filter((b) => b !== runBtn).map((b) => [b.dataset.act, b]));
  const btns = acts.map((a) => {
    const key = `${a.code}${a.shift}`;
    const btn = old.get(key) || actButton();
    old.delete(key);
    btn.dataset.act = key;
    btn.act = a;
    if (btn.textContent !== a.name) btn.textContent = a.name;
    btn.disabled = !!a.off;
    btn.setAttribute('aria-label', touchWords(a.label));
    return btn;
  });
  for (const btn of old.values()) btn.remove();
  btns.forEach((btn, i) => {
    const at = actionsEl.children[i + 1] || null;
    if (at !== btn) actionsEl.insertBefore(btn, at);
  });
}

// Holding BEAM fills it from the left as the breath charges, and lights it up once it's full.
function renderBreathCharge() {
  const btn = actionsEl.querySelector('[data-act="KeyFfalse"]');
  if (!btn) return;
  const c = flight && flight.charge != null ? Math.round(flight.charge * 20) / 20 : null;
  if (btn.charge === c) return;
  btn.charge = c;
  btn.classList.toggle('charging', c != null);
  btn.classList.toggle('charged', c === 1);
  btn.style.setProperty('--charge', c ?? 0);
}

function actButton() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'act';
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (btn.act.code !== 'Enter' && !btn.act.off) pressAct(btn.act, e.pointerId);
  });
  // The chat only takes the keyboard on a click; Enter or Space on a focused button also comes this way.
  btn.addEventListener('click', (e) => {
    if (btn.act.code === 'Enter') {
      showChat(true);
      chatInput.focus();
    } else if (!e.detail && !btn.act.off) {
      pressAct(btn.act);
      releaseKey(btn.act.code);
    }
  });
  return btn;
}

// Held like the key, so F still charges, draws and winds up, until the finger that pressed it lets go, whatever the
// other fingers do; the button may be gone by then.
function pressAct(a, pointerId) {
  pressKey(a.code, a.shift);
  keys.add(a.code);
  if (pointerId == null) return;
  const up = (e) => {
    if (e.pointerId !== pointerId) return;
    releaseKey(a.code);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function holdRun(on) {
  touchBoost = on;
  runBtn.classList.toggle('held', on);
}

runBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  runBtn.setPointerCapture(e.pointerId);
  holdRun(true);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  runBtn.addEventListener(type, () => holdRun(false));

// The button opens the chat and closes it again. Pressing it can blur the chat, which closes it before the click
// lands, so whether it was open is taken on the way down.
let chatWasOpen = false;

function showChat(open) {
  chatForm.classList.toggle('open', open);
  chatBtn.setAttribute('aria-expanded', String(open));
}

chatBtn.addEventListener('pointerdown', (e) => {
  chatWasOpen = chatForm.classList.contains('open');
  e.preventDefault();
});
chatBtn.addEventListener('mousedown', (e) => e.preventDefault());
chatBtn.addEventListener('click', (e) => {
  const open = e.detail ? chatWasOpen : chatForm.classList.contains('open');
  if (open) {
    chatInput.blur();
    showChat(false);
    return;
  }
  showChat(true);
  chatInput.focus();
});
chatInput.addEventListener('blur', () => {
  showChat(false);
  window.scrollTo(0, 0);
});
// The chat bar rides on top of the on-screen keyboard.
if (window.visualViewport) {
  const vv = window.visualViewport;
  vv.addEventListener('resize', () => {
    document.documentElement.style.setProperty(
      '--kb',
      `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`,
    );
  });
}

function renderStickBtn() {
  stickBtn.hidden = !touchScreen.matches;
  stickBtn.setAttribute('aria-pressed', String(stickOn));
}

stickBtn.addEventListener('click', () => {
  stickOn = !stickOn;
  localStorage.setItem('hw-stick', stickOn ? '1' : '0');
  renderStickBtn();
  stickBtn.blur();
  toast(
    'JOYSTICK',
    stickOn ? 'On: hold anywhere on the world and drag to walk, tap to act' : 'Off: hold a finger where you want to go',
    true,
  );
});
toggleIcon(stickBtn, 'stick');
toggleIcon(chatBtn, 'chat');
renderStickBtn();

// A tap on something lying about picks it up, and on a notice board reads it.
function tapWorld(p) {
  const [wx, wy] = [p.x / zoom + Math.round(cam.x), p.y / zoom + Math.round(cam.y)];
  const d = started && !naming && dropAt(wx, wy);
  if (d) {
    pickUp(d);
    return true;
  }
  const board = started && !naming && !flight && !sail && signAt(wx, wy);
  if (board) {
    openBoard(board.shop);
    return true;
  }
  return false;
}

screenCanvas.addEventListener('pointerdown', (e) => {
  if (pileOpen) {
    e.preventDefault();
    closePile();
    return;
  }
  const p = pointerPos(e);
  if (e.pointerType === 'touch' && stickOn && started && !naming) {
    if (stick) return;
    e.preventDefault();
    screenCanvas.setPointerCapture(e.pointerId);
    startStick(e, p);
    return;
  }
  if (tapWorld(p)) {
    e.preventDefault();
    return;
  }
  if (pointer) return;
  pointer = p;
  pointerId = e.pointerId;
  pointerDownAt = time;
  screenCanvas.setPointerCapture(e.pointerId);
});
screenCanvas.addEventListener('pointermove', (e) => {
  if (stick && e.pointerId === stick.id) moveStick(pointerPos(e));
  else if (pointer && e.pointerId === pointerId) pointer = pointerPos(e);
});
// A quick tap that didn't drag acts, as SPACE does, on either half.
const endPointer = (e) => {
  if (stick && e.pointerId === stick.id) {
    const tap = e.type === 'pointerup' && time - stick.t < 0.2 && Math.hypot(stick.dx, stick.dy) < 10;
    const p = { x: stick.x0, y: stick.y0 };
    endStick();
    if (tap && !tapWorld(p)) action();
    return;
  }
  if (!pointer || e.pointerId !== pointerId) return;
  if (e.type === 'pointerup' && time - pointerDownAt < 0.2) action();
  pointer = null;
};
screenCanvas.addEventListener('pointerup', endPointer);
screenCanvas.addEventListener('pointercancel', endPointer);
screenCanvas.addEventListener('lostpointercapture', endPointer);
