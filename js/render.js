// Drawing a frame: the world (ground, shadows, everything sorted by how far down the screen it stands), people and
// dragons, lights, the sky, then the speech bubbles, emotes and the prompt.

import {
  CHAR_LIFT,
  DRAGON_FLAP,
  DRAGON_FLAP_FRAMES,
  DRAGON_POSES,
  DRAGON_SCALES,
  FADE,
  FLY_ALT,
  FLY_PAD,
  GROWN,
  JUMP_HEIGHT,
  MAP_H,
  MAP_W,
  PAL,
  PAT_ANIM,
  PAT_BOBS,
  PAT_EXTEND,
  ROWS,
  SPR,
  T,
  TILE,
  alive,
  aloft,
  animTile,
  animals,
  armDrawnApart,
  armsTaken,
  babyLift,
  babyShown,
  beginWorldView,
  buffer,
  cam,
  carriedOut,
  carrying,
  charSprite,
  clamp01,
  climbPhase,
  clouds,
  clutched,
  cropItems,
  ctx,
  currentAt,
  deep,
  digBodyDip,
  dpr,
  dragonView,
  dragons,
  drawAfloat,
  drawArrows,
  drawBaby,
  drawBirds,
  drawBurning,
  drawCarriedItem,
  drawCharred,
  drawClutched,
  drawCooking,
  drawCurrents,
  drawDeck,
  drawDeep,
  drawDeepHud,
  drawDrawMeter,
  drawDrop,
  drawFallingTree,
  drawFeatureShadows,
  drawFeaturesOver,
  drawFestival,
  drawFireballs,
  drawFishingLine,
  drawGrapple,
  drawGround,
  drawGroundShade,
  drawHeldEgg,
  drawHeldTool,
  drawHen,
  drawLightning,
  drawMarks,
  drawNight,
  drawObjectFire,
  drawParticles,
  drawPirateAim,
  drawPirateArrows,
  drawPirateTalk,
  drawPlots,
  drawPushArms,
  drawRainbowTrails,
  drawRushLines,
  drawSeaSky,
  drawSeaUnder,
  drawSeated,
  drawShootingLine,
  drawSkyHigh,
  drawSkyHint,
  drawSkyLayer,
  drawSmithHammer,
  drawSphinxBubble,
  drawTitle,
  drawTorBolts,
  drawWeather,
  drawWhirlpool,
  drops,
  ellipse,
  endWorldView,
  entities,
  featureWorldItems,
  flightBob,
  flySet,
  hash,
  heldImg,
  hens,
  hexToRgb,
  inSkyPose,
  inWater,
  inland,
  isPushing,
  jumpLift,
  lampBoost,
  layArmPath,
  likeOf,
  line,
  loopPose,
  lowSun,
  makeCanvas,
  map,
  maskRoom,
  mixedAt,
  npcs,
  objects,
  offBody,
  onBody,
  onScreen,
  outlineArm,
  paintArm,
  pal,
  passengerHead,
  patting,
  pirateSprites,
  player,
  playerBubble,
  playerHead,
  px,
  rect,
  riding,
  river,
  rushShake,
  sameSpace,
  screenCtx,
  seaSprites,
  seasonalImg,
  shade,
  shipObj,
  sky,
  skyFade,
  skyPose,
  skyRain,
  sleeveColour,
  snowyImg,
  started,
  state,
  strokeArm,
  sunSide,
  tileAt,
  tiltNose,
  twoHanded,
  unseen,
  viewer,
  walkArms,
  waterDepth,
  waterDepthAt,
  wildItems,
  worldScale,
} from './game.js';

const glowCache = new Map();

export function glowSprite(r, color) {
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
    if (!l || o.out) continue;
    const r = o.blaze ? Math.round((l.r * (1 + o.blaze * 0.7)) / 4) * 4 : o.lit ? l.r * 2 : l.r;
    ctx.globalAlpha = Math.min(
      1,
      boost * (0.8 + 0.2 * Math.sin(state.time * 9 + o.phase) * Math.sin(state.time * 5.7 + o.phase)),
    );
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

// Pale pebbles show through the shallows. A moving dash of foam follows the actual current.
function drawRiverTile(i, X, Y) {
  const depth = waterDepth(i);
  const h = hash(i, 2, 27);
  if (depth <= 5) {
    if (!river[i]) {
      ctx.globalAlpha = depth <= 3 ? 0.36 : 0.15;
      rect(ctx, X, Y, TILE, TILE, '#84e7cc');
    }
    ctx.globalAlpha = 0.36;
    if (depth <= 3) {
      for (let k = 0; k < 3; k++) {
        const x = X + 2 + Math.floor(hash(i, k, 40) * 11);
        const y = Y + 2 + Math.floor(hash(i, k, 41) * 11);
        rect(ctx, x, y, 2, 2, '#397e92');
        rect(ctx, x, y, 2, 1, '#dcf6c0');
      }
    }
    ctx.globalAlpha = 1;
  }
  const [vx, vy] = currentAt(((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE);
  const speed = Math.hypot(vx, vy);
  if (speed < 1) return;
  const dx = vx / speed,
    dy = vy / speed;
  const count = speed > 60 ? 3 : 1;
  for (let k = 0; k < count; k++) {
    const phase = (state.time * Math.min(2.5, speed / 16) + h + k / 3) % 1;
    const offset = count === 1 ? (h - 0.5) * 8 : (k - 1) * 5;
    const x = X + 8 + dx * (phase - 0.5) * 12 - dy * offset;
    const y = Y + 8 + dy * (phase - 0.5) * 12 + dx * offset;
    ctx.globalAlpha = 0.8 * Math.sin(phase * Math.PI);
    const len = count === 1 ? 3 : 6;
    line(ctx, Math.round(x - len * dx), Math.round(y - len * dy), Math.round(x), Math.round(y), PAL.foam);
  }
  ctx.globalAlpha = 1;
}

function drawAnimatedTiles(cx, cy) {
  const x0 = Math.max(0, Math.floor(cx / TILE));
  const y0 = Math.max(0, Math.floor(cy / TILE));
  const x1 = Math.min(MAP_W - 1, Math.floor((cx + viewer.w) / TILE));
  const y1 = Math.min((state.indoors ? ROWS : MAP_H) - 1, Math.floor((cy + viewer.h) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = map[y * MAP_W + x];
      const X = x * TILE - cx;
      const Y = y * TILE - cy;
      if (t === T.WATER) {
        const i = y * MAP_W + x;
        if (inland[i] && !mixedAt(x, y)) drawRiverTile(i, X, Y);
        const h = hash(x, y, 21);
        const s = Math.sin(state.time * 1.6 + h * 40);
        if (s > 0.55 && !mixedAt(x, y)) {
          ctx.globalAlpha = Math.min(1, (s - 0.55) * 1.8);
          rect(ctx, X + 2 + Math.floor(h * 9), Y + 2 + Math.floor(hash(x, y, 22) * 11), s > 0.85 ? 4 : 3, 1, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (tileAt(x, y - 1) === T.FALL || tileAt(x - 1, y) === T.FALL) {
          const east = tileAt(x - 1, y) === T.FALL;
          for (let k = 0; k < 4; k++) {
            const ph = (state.time * 1.5 + k * 0.25 + hash(x, k, 3)) % 1;
            ctx.globalAlpha = 0.9 * (1 - ph);
            ellipse(
              ctx,
              X + (east ? 2 + ph * 3 : 3 + k * 3.5),
              Y + (east ? 3 + k * 3.5 : 2 + ph * 3),
              1 + ph * 3,
              1 + ph * 1.5,
              '#ffffff',
            );
          }
          ctx.globalAlpha = 1;
        }
      } else if (t === T.FALL) {
        rect(ctx, X, Y, TILE, TILE, '#5aa6ec');
        const wy0 = y * TILE;
        for (let i = 0; i < TILE; i += 2) {
          const h = hash(x * 16 + i, 5, 23);
          const period = 10 + Math.floor(h * 6);
          const off = (state.time * (45 + h * 30) + h * 100) % period;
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
export function drawShadow(x, y, rx, ry, alpha = 0.22) {
  const k = lowSun();
  ellipse(ctx, x - sunSide() * rx * 0.8 * k, y - 1, rx * (1 + k), ry, `rgba(0,0,0,${alpha})`);
}

export function drawObject(o, cx, cy) {
  const s = SPR[o.key];
  const view = s.dirs ? s.dirs[o.facing || o.dir] : s;
  let img = view.img;
  if (s.pick) img = s.pick(state.time, o);
  else if (s.frames) img = s.frames[Math.floor(state.time * s.fps + o.phase) % s.frames.length];
  img = seasonalImg(img, o);
  if (o.snowy > 0) img = snowyImg(img);
  const dy = s.bob ? Math.round(Math.sin(state.time * 1.4 + o.phase) * s.bob) : 0;
  const shake = o.shakeT > 0 ? Math.sin(o.shakeT * 70) * 1.5 : 0;
  const sx = Math.round(o.x - view.ox - cx + shake);
  const sy = Math.round(o.y - view.oy - cy + dy - (o.lift || 0));
  if (o.afloat || (o.plunge && likeOf(o).floats)) return drawAfloat(o, img, sx, sy);
  // a canopy in front of the player thins out so they can see where they're going
  const thin = s.fade && o.y > player.y && o.y - player.y < view.oy + 4 && Math.abs(o.x - player.x) < 24;
  if (thin) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, sx, sy);
  if (o.burnT >= 0 || o.charred) drawCharred(o, img, sx, sy);
  ctx.globalAlpha = 1;
  if (o.burnT >= 0) drawObjectFire(o, cx, cy);
  if (o.rider) {
    const carry = o === shipObj && carrying();
    if (carry) drawHeldEgg(sx + view.seat[0], sy + view.seat[1] - 15);
    const rider = charSprite(o.rider, o.dir, 0, carry);
    // the upper body, and the room above the head (CHAR_LIFT) for tall hair and helmets
    const rh = 15 + CHAR_LIFT;
    ctx.drawImage(rider, 0, 0, 16, rh, sx + view.seat[0] - 8, sy + view.seat[1] - rh, 16, rh);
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
  if (s.after) s.after(ctx, o.x - cx, o.y - cy + dy, state.time, o);
  if (o.fall) drawFallingTree(o, cx, cy);
}

export function drawSwimmer(e, cx, cy) {
  const x = Math.round(e.x) - cx;
  const y = Math.round(e.y + Math.sin(state.time * 3) * 0.8) - cy - 3;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.45;
  ellipse(ctx, x, y, 7 + Math.sin(state.time * 4), 2.5, PAL.foam);
  ctx.globalAlpha = alpha;
  const carry = e === player && carrying();
  const depth = waterDepthAt(e.x, e.y - 1);
  if (depth >= 2 && depth <= 5) {
    const sh = (depth <= 3 ? 19 : 16) + CHAR_LIFT;
    if (carry) drawHeldEgg(x, y - sh + CHAR_LIFT);
    ctx.drawImage(charSprite(e.look, e.dir, e.frame, carry), 0, 0, 16, sh, x - 8, y - sh, 16, sh);
    rect(ctx, x - 5, y, 10, 1, PAL.foam);
    return;
  }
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
  const sh = 14 + CHAR_LIFT;
  ctx.drawImage(charSprite(e.look, e.dir, e.frame % 2, carry), 0, 0, 16, sh, x - 8, y - sh, 16, sh);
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
const shimmer = () => 0.3 + 0.12 * Math.sin(state.time * 3);

export function drawEntity(e, cx, cy, lift = 0) {
  if (e !== player || !unseen()) return drawBody(e, cx, cy, lift);
  ctx.globalAlpha = shimmer();
  drawBody(e, cx, cy, lift);
  ctx.globalAlpha = 1;
}

function drawBody(e, cx, cy, lift) {
  // on the orca's back the player is drawn along with it
  if (e === player && pal.surf && !state.hop) return;
  if (e === player && e.seat) return drawSeated(e, cx, cy);
  if (e.swimming && inWater(e.x, e.y)) return drawSwimmer(e, cx, cy);
  if (e.downT > 0) return drawFallen(e, cx, cy);
  const x = Math.round(e.x) - cx;
  const top = Math.round(e.y - lift) - 20 - cy;
  const item = e === player && !state.hop?.climb && carriedOut();
  const carry = e === player && (carrying() || !!item);
  const run = e.running && !state.hop;
  const climb = e === player && state.hop?.climb && !carry;
  const pat = e === player && !carry && !run && !climb && patting(e);
  // what's in hand still shows under the veil cloak
  const faded = ctx.globalAlpha;
  const held = e === player && unseen() ? 1 : faded;
  const frame = e.jumpT >= 0 ? 1 : e.frame;
  // the arms swing as they walk, drawn apart from the body; a tool in hand draws its own arm (or both) where it needs
  // it, and the others go on swinging (js/art/arms.js)
  const taken = armDrawnApart(e) ? armsTaken(e, twoHanded(e)) : [];
  const arms = !carry && !climb && !pat && !e.craft?.atAnvil && swingingArms(e, frame, run, taken);
  const spr = charSprite(e.look, e.dir, frame, carry, run, climb, pat, !!arms);
  const dip = digBodyDip(e);
  onBody(spr, x - 8, top - CHAR_LIFT + dip);
  ctx.globalAlpha = held;
  if (item) drawCarriedItem(item, x, top);
  else if (carry) drawHeldEgg(x, top);
  drawHeldTool(e, x, top, true);
  ctx.globalAlpha = faded;
  if (arms) layArms(e, arms, x, top, 'under');
  if (e.craft && e.craft.atAnvil) {
    // leave out the hanging right arm; drawSmithHammer draws it swinging
    ctx.drawImage(spr, 0, 0, 12, 24, x - 8, top - CHAR_LIFT, 12, 24);
    ctx.drawImage(spr, 12, 0, 4, 11 + CHAR_LIFT, x + 4, top - CHAR_LIFT, 4, 11 + CHAR_LIFT);
    ctx.drawImage(spr, 12, 16 + CHAR_LIFT, 4, 8 - CHAR_LIFT, x + 4, top + 16, 4, 8 - CHAR_LIFT);
  } else {
    const img = spr;
    if (dip) {
      // boots stay planted while the upper body dips into the shovel thrust
      ctx.drawImage(img, 0, 17 + CHAR_LIFT, 16, 7 - CHAR_LIFT, x - 8, top + 17, 16, 7 - CHAR_LIFT);
      ctx.drawImage(img, 0, 0, 16, 17 + CHAR_LIFT, x - 8, top - CHAR_LIFT + dip, 16, 17 + CHAR_LIFT);
    } else {
      ctx.drawImage(img, x - 8, top - CHAR_LIFT);
    }
  }
  if (arms) layArms(e, arms, x, top, 'over');
  ctx.globalAlpha = held;
  drawHeldTool(e, x, top, false);
  if (isPushing(e) && !e.thrust) drawPushArms(e, x, top);
  ctx.globalAlpha = faded;
  drawSmithHammer(e, x, top);
  if (climb) drawClimbArms(e, x, top);
  if (pat) drawPatArm(e, x, top);
  offBody();
}

// The arms swinging with the steps: from a phase that runs on between the leg frames while the character is moving,
// and hanging still while they stand.
function swingingArms(e, frame, run, taken = []) {
  if (e.anim !== e.armsAnim) {
    e.armsAnim = e.anim;
    e.armsMovedAt = state.time;
  }
  const stepping = state.time - (e.armsMovedAt ?? -1) < 0.15;
  // moving on its own frames (a stride with nothing counting the steps), the swing follows the frame
  const striding = frame === 1 || frame === 3;
  const moving = stepping || striding;
  const phase = stepping ? (((((e.anim || 0) - 0.5) % 4) + 4) % 4) / 4 : striding ? frame / 4 : 0;
  const bw = e.look.build === 'slim' ? -1 : e.look.build === 'broad' ? 1 : 0;
  return walkArms(e.dir, phase, { run, moving, bw, frame }).filter((arm) => !taken.includes(arm.side));
}

// Lays `arms` on the character drawn at (x, top): 'under' before the body (the arms behind it, and the outline of
// those in front), 'over' after it (those in front).
function layArms(e, arms, x, top, when) {
  const mirrored = e.dir === 'left';
  const [sleeve, skin] = [sleeveColour(e.look), e.look.skin || PAL.skin];
  for (const arm of arms) {
    const behind = !!arm.back;
    if (when === 'under') outlineArm(ctx, arm, x - 8, top, mirrored);
    if (behind === (when === 'under')) paintArm(ctx, arm, sleeve, skin, x - 8, top, mirrored);
  }
}

// The near arm reaches out toward the dragon being patted, and the hand rises and comes down on it PAT_BOBS times.
// Side on it reaches straight ahead; from in front it reaches down toward the viewer, from behind up and away.
function drawPatArm(e, x, top) {
  const u = state.time - e.patAt;
  const out = Math.max(0, Math.min(1, u / PAT_EXTEND, (PAT_ANIM - u) / PAT_EXTEND));
  const lift = Math.round(Math.abs(Math.sin((u / PAT_ANIM) * Math.PI * PAT_BOBS)) * 2 * out);
  const f = e.jumpT >= 0 ? 1 : e.frame;
  const b = f === 1 || f === 3 ? 1 : 0;
  if (e.dir === 'left' || e.dir === 'right') {
    const s = e.dir === 'right' ? 1 : -1;
    layArmPath(e, [
      [x, top + 11 + b],
      [x + s * Math.round(2 + 4 * out), top + 12 + b - lift],
    ]);
    return;
  }
  const up = e.dir === 'up';
  const hx = x + 4 + Math.round(2 * out);
  const hy = up ? top + 10 + b - Math.round(2 * out) - lift : top + 13 + b + Math.round(2 * out) - lift;
  layArmPath(e, [
    [x + 4, top + 11 + b],
    [hx, hy],
  ]);
}

// The foot opposite the reaching hand steps up onto a hold, and pushes until the body has pulled up over it.
const climbFeet = ({ m, pull }) => (pull < 0.7 ? (m % 2 ? 1 : 3) : 0);

// Hand over hand up the rock, seen from behind. Each move one hand lets go and reaches up to the next hold by the
// crown of the head while the body hangs; then the body pulls up, and both gripping hands sink toward the
// shoulders as it rises past them, elbows bending out.
function drawClimbArms(e, x, top) {
  const { m, reach, pull } = climbPhase(state.hop.t, state.hop.moves);
  const b = e.frame === 1 || e.frame === 3 ? 1 : 0;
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
    layArmPath(e, [
      [sx, sy],
      [ex, ey],
      [hx, hy],
    ]);
  }
}

// Knocked flat on the ground, head to the side they were facing.
function drawFallen(e, cx, cy) {
  const carry = e === player && carrying();
  ctx.save();
  ctx.translate(Math.round(e.x) - cx, Math.round(e.y) - cy - 4);
  ctx.rotate(e.dir === 'left' ? -Math.PI / 2 : Math.PI / 2);
  ctx.drawImage(charSprite(e.look, 'down', 0, carry, false), -8, -12 - CHAR_LIFT);
  ctx.restore();
}

// The dragon in flight as it's drawn this frame: its pose going through the deck, facing and wing frame.
export function flightLook(f) {
  const pose = skyPose();
  const face = pose?.face || f.face || f.dir;
  if (pose) f.turn = null;
  const view = dragonView(f, face);
  return {
    pose,
    face,
    view,
    fr: flySet(f.dragon)[view][pose?.glide ? DRAGON_FLAP.glide : Math.floor(f.flap * 2) % DRAGON_FLAP_FRAMES],
  };
}

// Where a passenger sits from the rider's seat, by which way the rider is seen.
const BACK_SEAT = { right: [-7, -1], left: [7, -1], down: [0, -7], up: [0, 7] };

// Dragon, rider, passenger and anything carried, about the dragon's body centre.
export function paintFlight(g, { view, fr }) {
  g.drawImage(fr.under, -36 - FLY_PAD, -29 - FLY_PAD);
  const carry = carrying();
  if (carry) g.drawImage(heldImg(), fr.seat[0] - 42, fr.seat[1] - 52);
  // on anything but straight toward or away the rider is seen side on
  const side = view === 'right' || view.endsWith('e') ? 'right' : view === 'left' || view.endsWith('w') ? 'left' : view;
  const rider = charSprite(player.look, side, 0, carry);
  const back = riding(state.passenger) && charSprite(state.passenger.look, side, 0, false);
  const [bx, by] = BACK_SEAT[side];
  // flying away from the eye the one behind is the nearer, so drawn over the rider
  // the upper body, and the room above the head (CHAR_LIFT)
  const rh = 15 + CHAR_LIFT;
  const seat = (img, ox, oy) =>
    g.drawImage(img, 0, 0, 16, rh, fr.seat[0] - 44 + ox, fr.seat[1] - 41 - CHAR_LIFT + oy, 16, rh);
  if (back && side !== 'up') seat(back, bx, by);
  const alpha = g.globalAlpha;
  if (unseen()) g.globalAlpha = alpha * shimmer();
  seat(rider, 0, 0);
  g.globalAlpha = alpha;
  if (back && side === 'up') seat(back, bx, by);
  if (fr.over) g.drawImage(fr.over, -36 - FLY_PAD, -29 - FLY_PAD);
}

function drawFlight(cx, cy) {
  const f = state.flight;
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
  const a = state.flight ? (sky.shift ? 1 : clamp01(state.flight.alt / FLY_ALT)) : 0;
  if (!a) return;
  const P = 1.35;
  const spanX = viewer.w + 200;
  const spanY = viewer.h + 120;
  const list = clouds.map((c) => [
    c.img,
    ((((c.x - cx * P) % spanX) + spanX) % spanX) - 100,
    ((((c.y - cy * P) % spanY) + spanY) % spanY) - 60,
  ]);
  drawDeck(list, 0.5 * a, skyRain());
}

function drawTalkHint(n, cx, cy) {
  const x = Math.round(n.x) - cx;
  const y = Math.round(n.y) - cy - 28 + Math.round(Math.sin(state.time * 4));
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

export function drawEmote(n, cx, cy, above = 30) {
  // an emote with no icon of its own shows the default "..."
  const icon = EMOTE_ICONS[n.emote] || EMOTE_ICONS.dots;
  const pop = Math.min(1, (1.8 - n.emoteT) * 8);
  const x = Math.round(n.x) - cx - 4;
  const y = Math.round(n.y - above - pop * 2 + Math.sin(state.time * 5)) - cy;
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

// The world from above, drawn under the clouds; underwater drawDeep stands in for it.
function drawWorld(cx, cy) {
  ctx.fillStyle = PAL.ocean;
  ctx.fillRect(0, 0, viewer.w, viewer.h);
  drawGround(ctx, cx, cy, viewer.w, viewer.h);
  drawAnimatedTiles(cx, cy);
  drawPlots(cx, cy);

  drawWhirlpool(cx, cy);
  drawParticles(cx, cy, 'water');
  drawMarks(cx, cy);
  drawSeaUnder(cx, cy);
  drawShootingLine(cx, cy);

  const visible = objects.filter(
    (o) => !o.hidden && o.x > cx - 90 && o.x < cx + viewer.w + 90 && o.y > cy - 10 && o.y < cy + viewer.h + 120,
  );
  const walkers = entities.filter((e) => !e.flying && !riding(e));
  for (const o of visible) if (SPR[o.key].flat) drawObject(o, cx, cy);
  for (const o of visible) {
    const sh = SPR[o.key].shadow;
    if (sh && !o.afloat) drawShadow(o.x - cx, o.y - cy, sh.rx, sh.ry);
  }
  for (const e of walkers) {
    if (e.swimming) continue;
    const k = jumpLift(e) / JUMP_HEIGHT;
    drawShadow(Math.round(e.x) - cx, Math.round(e.y) - cy, 5 - k * 2, 2 - k * 0.5);
  }
  if (state.hop && !state.hop.climb) drawShadow(Math.round(player.x) - cx, Math.round(player.y) - cy, 5, 2);
  if (state.flight && !aloft()) drawGroundShade(cx, cy);
  // a baby tagging along on the wing goes up through the clouds with the dragon, so it's drawn over them
  const skyBaby =
    state.flight && skyFade() && state.follower && state.follower.flying && babyShown(state.follower)
      ? state.follower
      : null;
  const shownDragons = dragons.filter((d) => d !== skyBaby && babyShown(d) && onScreen(d.x, d.y, cx, cy, 80));
  const highDragons = shownDragons.filter((d) => babyLift(d) > 20);
  for (const d of shownDragons) {
    const k = Math.min(1, babyLift(d) / 50);
    const s = 3 * (d.stage === GROWN ? 1 : DRAGON_SCALES[d.stage]);
    drawShadow(Math.round(d.x) - cx, Math.round(d.y) - cy, (6 - k * 2) * s, (2 - k * 0.5) * s, 0.22 - k * 0.06);
  }

  drawFeatureShadows(cx, cy);

  const dragonItems = shownDragons
    .filter((d) => !highDragons.includes(d))
    .map((d) => ({ y: d.y, draw: () => drawBaby(d, cx, cy) }));
  const dropItems = drops
    .filter((d) => onScreen(d.x, d.y, cx, cy, 20))
    .map((d) => ({ y: d.y - 2, draw: () => drawDrop(d, cx, cy) }));
  const henItems = state.indoors
    ? []
    : hens.filter((h) => onScreen(h.x, h.y, cx, cy, 20)).map((h) => ({ y: h.y, draw: () => drawHen(h, cx, cy) }));
  const list = visible
    .filter((o) => !SPR[o.key].flat)
    .concat(
      walkers,
      seaSprites(cx, cy),
      pirateSprites(cx, cy),
      dragonItems,
      dropItems,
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
        it.jumpT >= 0
          ? Math.round(jumpLift(it))
          : it.danceT > 0
            ? Math.round(Math.abs(Math.sin(state.time * 10)) * 4)
            : 0,
      );
    else drawObject(it, cx, cy);
  }
  drawFestival(cx, cy);

  drawParticles(cx, cy, 'world');
  drawBurning(cx, cy);
  drawGrapple(cx, cy);

  if (state.hop) {
    const lift = state.hop.climb
      ? 0
      : state.hop.lift0 +
        (state.hop.lift1 - state.hop.lift0) * state.hop.t +
        Math.sin(state.hop.t * Math.PI) * (state.hop.arc ?? 16);
    player.frame = state.hop.climb ? climbFeet(climbPhase(state.hop.t, state.hop.moves)) : 1;
    drawEntity(player, cx, cy, lift);
  }
  for (const d of highDragons) drawBaby(d, cx, cy);
  drawSeaSky(cx, cy);
  return { visible, skyBaby };
}

export function render() {
  if (!started) {
    drawTitle(state.time);
    screenCtx.drawImage(
      buffer,
      0,
      0,
      viewer.w,
      viewer.h,
      0,
      0,
      viewer.w * viewer.zoom * dpr,
      viewer.h * viewer.zoom * dpr,
    );
    return;
  }
  const [sx, sy] = rushShake();
  const camX = Math.round(cam.x) + sx;
  const camY = Math.round(cam.y) + sy;
  // the world below is drawn shrunk away when the dragon is high over it; everything from the clouds up isn't
  let [cx, cy] = beginWorldView(camX, camY);
  const { visible, skyBaby } = deep.on ? drawDeep(cx, cy) : drawWorld(cx, cy);
  endWorldView();
  [cx, cy] = [camX, camY];
  drawSkyLayer(cx, cy);
  drawBirds(cx, cy);
  drawRainbowTrails(cx, cy);
  inSkyPose(cx, cy, () => {
    if (skyBaby) drawBaby(skyBaby, cx, cy);
    if (state.flight) drawFlight(cx, cy);
    if (state.flight && clutched) drawClutched(cx, cy);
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
  if (state.indoors) maskRoom(cx, cy);
  // the dev console's debug overlay (js/dev/dev.js, with ?dev)
  if (window.devDraw) window.devDraw(cx, cy);

  for (const n of npcs) {
    const aboard = riding(n);
    const seen = aboard || (sameSpace(n) && !aloft() && !deep.on && worldScale() === 1);
    if (n.bubble) n.bubble.hidden = !seen;
    if (!seen) continue;
    const [hx, hy] = aboard ? passengerHead() : [n.x, n.y - 24];
    if (n.talkT > 0) {
      n.bubble.style.left = `${(Math.round(hx) - cx) * viewer.zoom}px`;
      n.bubble.style.top = `${(Math.round(hy) - cy) * viewer.zoom}px`;
    } else if (n.emoteT > 0) {
      drawEmote(n, cx, cy, aboard ? n.y - hy - 6 : 30);
    } else if (!player.flying && !unseen() && Math.hypot(player.x - n.x, player.y - n.y) < 36) {
      drawTalkHint(n, cx, cy);
    }
  }
  drawSphinxBubble(cx, cy);
  drawPirateTalk(cx, cy);
  for (const d of dragons) {
    if (d.emoteT <= 0 || (state.flight && state.flight.dragon === d) || aloft() || deep.on) continue;
    const h =
      d.stage === GROWN
        ? d.perched
          ? 44 + (d.obj.lift || 0) - DRAGON_POSES[d.obj.pose || 'stand'].sink * 2
          : 52
        : SPR.babyDragon[d.species][d.stage].top + 4;
    drawEmote(d, cx, cy, h + babyLift(d));
  }
  if (!deep.on) drawFeaturesOver(cx, cy);
  if (!state.indoors && !aloft() && !deep.on)
    for (const a of animals)
      if (a.emoteT > 0 && alive(a)) drawEmote(a, cx, cy, SPR.wild[a.look][a.dir][0].height + 4 + a.lift);
  if (state.playerSayT > 0) {
    const [hx, hy] = playerHead();
    playerBubble.style.left = `${(Math.round(hx) - cx) * viewer.zoom}px`;
    playerBubble.style.top = `${(Math.round(hy) - cy) * viewer.zoom}px`;
  }

  if (state.fade) {
    // a long fade (sleeping) stays black for a while in the middle
    const len = state.fade.len || FADE;
    const hold = state.fade.len ? 1.6 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, hold * (1 - Math.abs(state.fade.t - len) / len)));
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewer.w, viewer.h);
    ctx.globalAlpha = 1;
  }
  const s = viewer.zoom * dpr;
  screenCtx.drawImage(buffer, 0, 0, viewer.w, viewer.h, 0, 0, viewer.w * s, viewer.h * s);
}
