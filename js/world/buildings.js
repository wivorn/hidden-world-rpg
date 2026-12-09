// Buildings and their rooms: which room the player is in, the doors in and out (with a fade), who comes along, and
// masking the world outside the room's walls.

// The room the player is in, or null outdoors. The game starts at home.
let indoors = ROOMS.home;
let fade = null;
const FADE = 0.22;
const buildings = objects.filter((o) => o.room);
for (const b of buildings) ROOMS[b.room].building = b;

const doorX = (b) => b.x + SPR[b.key].door.dx;
const inRoom = (r, e) => e.x > r.px.x0 && e.x < r.px.x1 && e.y > r.px.y0 && e.y < r.px.y1;
// Whether the player could see or hear `e`: both outdoors, or both in the same room.
const sameSpace = (e) => (indoors ? inRoom(indoors, e) : e.y < MAP_H * TILE);
// The grotto has no door: the way out of it is the maelstrom.
const outsideDoor = (r) =>
  r.building ? standSpotNear(player, doorX(r.building), r.building.y + 12) : { x: WHIRL.x, y: WHIRL.y };
// Where the player's grown dragon waits: by the door while they are inside.
const leadSpot = () => (indoors ? outsideDoor(indoors) : player);

// The building whose door the player is standing at, on foot outside.
function doorAhead() {
  if (indoors || fade || flight || sail || hop || player.swimming || player.jumpT >= 0) return null;
  return (
    buildings.find(
      (b) => Math.abs(player.x - doorX(b)) <= SPR[b.key].door.w / 2 + 1 && player.y > b.y && player.y < b.y + 10,
    ) || null
  );
}

function fadeTo(act) {
  if (fade) return;
  fade = { t: 0, act };
  Sfx.door();
}

function updateFade(dt) {
  const len = fade.len || FADE;
  fade.t += dt;
  if (fade.act && fade.t >= len) {
    fade.act();
    fade.act = null;
    zoom = zoomTarget();
    applyView();
    updateCamera(0, true);
  }
  if (fade.t >= len * 2) fade = null;
}

// A young follower and any villagers tagging along come through the door too.
function bringAlong() {
  const f = follower;
  if (f && f.stage < GROWN && !f.swoop) {
    Object.assign(f, standSpotNear(f, player.x + 14, player.y - 2), { alt: 0, flying: false, stuck: 0, jumpT: -1 });
  }
  for (const n of npcs)
    if (n.followT > 0) Object.assign(n, standSpotNear(n, player.x - 14, player.y - 2), { stuck: 0 });
}

function enterBuilding(b) {
  fadeTo(() => {
    const r = ROOMS[b.room];
    indoors = r;
    if (r === ROOMS.home) momSession = null;
    Object.assign(player, { x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 2, dir: 'up' });
    bringAlong();
  });
}

function leaveRoom() {
  if (momStopsLeaving()) return;
  fadeTo(() => {
    for (const n of npcs) {
      const left = inRoom(indoors, n) && !(n.followT > 0) && !n.inside && !inRoom(indoors, n.origin);
      if (left) Object.assign(n, n.origin, { home: { ...n.origin }, trip: null });
    }
    Object.assign(player, outsideDoor(indoors), { dir: 'down' });
    if (indoors === ROOMS.home) endMomSession();
    indoors = null;
    bringAlong();
  });
}

function updateDoors(iy) {
  if (fade) return;
  if (indoors) {
    if (tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)) === T.DOOR) leaveRoom();
  } else if (iy < -0.5 && doorAhead()) {
    enterBuilding(doorAhead());
  }
}

// Paints over everything outside the room's walls.
function maskRoom(cx, cy) {
  const { x0, y0, x1, y1 } = indoors.px;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, viewW, y0 - cy);
  ctx.fillRect(0, y1 - cy, viewW, viewH);
  ctx.fillRect(0, 0, x0 - cx, viewH);
  ctx.fillRect(x1 - cx, 0, viewW, viewH);
}
