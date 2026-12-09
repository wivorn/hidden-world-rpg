// Buildings and their rooms: which room the player is in, the doors in and out (with a fade), who comes along, and
// masking the world outside the room's walls.

import {
  GROWN,
  MAP_H,
  ROOMS,
  SPR,
  Sfx,
  T,
  TILE,
  WHIRL,
  applyView,
  ctx,
  endMomSession,
  momStopsLeaving,
  npcs,
  objects,
  player,
  standSpotNear,
  state,
  tileAt,
  updateCamera,
  zoomTarget,
} from '../game.js';

// The room the player is in, or null outdoors. The game starts at home.
state.indoors = ROOMS.home;
state.fade = null;
export const FADE = 0.22;
export const buildings = objects.filter((o) => o.room);
for (const b of buildings) ROOMS[b.room].building = b;

export const doorX = (b) => b.x + SPR[b.key].door.dx;
export const inRoom = (r, e) => e.x > r.px.x0 && e.x < r.px.x1 && e.y > r.px.y0 && e.y < r.px.y1;
// Whether the player could see or hear `e`: both outdoors, or both in the same room.
export const sameSpace = (e) => (state.indoors ? inRoom(state.indoors, e) : e.y < MAP_H * TILE);
// The grotto has no door: the way out of it is the maelstrom.
export const outsideDoor = (r) =>
  r.building ? standSpotNear(player, doorX(r.building), r.building.y + 12) : { x: WHIRL.x, y: WHIRL.y };
// Where the player's grown dragon waits: by the door while they are inside.
export const leadSpot = () => (state.indoors ? outsideDoor(state.indoors) : player);

// The building whose door the player is standing at, on foot outside.
export function doorAhead() {
  if (state.indoors || state.fade || state.flight || state.sail || state.hop || player.swimming || player.jumpT >= 0)
    return null;
  return (
    buildings.find(
      (b) => Math.abs(player.x - doorX(b)) <= SPR[b.key].door.w / 2 + 1 && player.y > b.y && player.y < b.y + 10,
    ) || null
  );
}

export function fadeTo(act) {
  if (state.fade) return;
  state.fade = { t: 0, act };
  Sfx.door();
}

export function updateFade(dt) {
  const len = state.fade.len || FADE;
  state.fade.t += dt;
  if (state.fade.act && state.fade.t >= len) {
    state.fade.act();
    state.fade.act = null;
    state.zoom = zoomTarget();
    applyView();
    updateCamera(0, true);
  }
  if (state.fade.t >= len * 2) state.fade = null;
}

// A young follower and any villagers tagging along come through the door too.
export function bringAlong() {
  const f = state.follower;
  if (f && f.stage < GROWN && !f.swoop) {
    Object.assign(f, standSpotNear(f, player.x + 14, player.y - 2), { alt: 0, flying: false, stuck: 0, jumpT: -1 });
  }
  for (const n of npcs)
    if (n.followT > 0) Object.assign(n, standSpotNear(n, player.x - 14, player.y - 2), { stuck: 0 });
}

export function enterBuilding(b) {
  fadeTo(() => {
    const r = ROOMS[b.room];
    state.indoors = r;
    if (r === ROOMS.home) state.momSession = null;
    Object.assign(player, { x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 2, dir: 'up' });
    bringAlong();
  });
}

export function leaveRoom() {
  if (momStopsLeaving()) return;
  fadeTo(() => {
    for (const n of npcs) {
      const left = inRoom(state.indoors, n) && !(n.followT > 0) && !n.inside && !inRoom(state.indoors, n.origin);
      if (left) Object.assign(n, n.origin, { home: { ...n.origin }, trip: null });
    }
    Object.assign(player, outsideDoor(state.indoors), { dir: 'down' });
    if (state.indoors === ROOMS.home) endMomSession();
    state.indoors = null;
    bringAlong();
  });
}

export function updateDoors(iy) {
  if (state.fade) return;
  if (state.indoors) {
    if (tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)) === T.DOOR) leaveRoom();
  } else if (iy < -0.5 && doorAhead()) {
    enterBuilding(doorAhead());
  }
}

// Paints over everything outside the room's walls.
export function maskRoom(cx, cy) {
  const { x0, y0, x1, y1 } = state.indoors.px;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, state.viewW, y0 - cy);
  ctx.fillRect(0, y1 - cy, state.viewW, state.viewH);
  ctx.fillRect(0, 0, x0 - cx, state.viewH);
  ctx.fillRect(x1 - cx, 0, state.viewW, state.viewH);
}
