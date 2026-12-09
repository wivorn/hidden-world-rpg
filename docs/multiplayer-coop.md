# Co-op multiplayer, Stage 1: host a world, friends join and explore it

## Context

Numina is single-player: every system lives in one browser and saves to `localStorage['hw-save']`. The user wants
multiplayer where **one player hosts, others join, and everything happens in the host's save** — the
host-and-join co-op model (Stardew Valley / Terraria / Valheim). Decided with the user:

- **Model:** host-authoritative. The host's browser is the world's authority and only save; the server only relays messages.
  Each player's own movement is trusted (no lag); world changes come from the host.
- **Stage 1 only (this plan):** host shares a room code; up to **3 guests (4 players)** join the host's world, explore it,
  and everyone sees everyone move, change rooms and talk. **Guests can't change the world yet** (Stage 2: chopping,
  pickups, chests, guest backpacks stored in the host's save).
- Why staged: the game assumes one `player` (~700 `player.` refs, plus globals `bag`, `coins`, `hand`, `flight`, `sail`,
  `indoors`), so every world-changing action has to be reworked one by one to run for a guest.

## Architecture

```
host browser ──ws──┐                         ┌──ws── guest browser(s)
 (authority, save) └── Cloud Run relay ──────┘  (load host snapshot, no saving)
                       /api/play, rooms in memory (max-instances 1 already)
```

- **Transport:** WebSocket at `/api/play` on the existing Node server (`server.mjs`), using the `ws` npm package
  (first runtime dependency). Rooms live in memory — fine because the deploy runs `--max-instances 1`.
- **Firebase Hosting can't proxy WebSockets**, so on `numina-rpg.web.app` / `.firebaseapp.com` the client connects straight to
  `wss://numina-zijyzhllfq-uc.a.run.app/api/play`; locally (and on run.app itself) it uses `location.host`.
- **Cloud Run request timeout is 300 s** (checked), which also cuts WebSockets. Add `--timeout 3600` to `npm run deploy`, and the
  client reconnects automatically (same room code + player id) on any drop, including deploy restarts.
- The server is a dumb relay, so a restart loses nothing: the host reconnects and re-claims its code, guests rejoin and get a fresh snapshot.

## Protocol (JSON messages)

| From → To | Message | Purpose |
|---|---|---|
| host → server | `host {code?, id}` | create room (or re-claim code after reconnect) → `room {code}` |
| guest → server → host | `join {code, id, name, look}` | server checks room exists and < 4 players; else `full` / `nope` |
| host → guest | `welcome {snapshot, players}` | host's `snapshot()` with player-specific parts stripped (below) |
| anyone → all | `pos {x,y,dir,frame,run,swim,seat,jump,room,mode}` | ~12 Hz, only when changed |
| anyone → all | `say {text}` | chat bubble over that player |
| host → guests | `world {clock, day, weather, objs, drops}` | ~4 Hz, only diffs |
| server → all | `left {id}` / `closed` | player gone / host gone (30 s grace for host reconnect) |

Server limits: 4 players per room, 5-letter codes from an unambiguous alphabet, 256 KB max message (welcome) / 2 KB others,
simple per-socket rate limit, same Origin check as the API routes plus `numina-rpg.web.app` and `numina-rpg.firebaseapp.com`.

## Changes

### Server — `server.mjs`, `vite.config.mjs`, `package.json`
- New exported `attachPlay(httpServer)`: `new WebSocketServer({ noServer: true })`, handles `upgrade` only for `/api/play`, rooms
  `Map<code, {host, guests: Map}>`, routing by `to` or broadcast, the limits above, host-gone grace timer.
- Call it next to `http.createServer(handleRequest)`; in `vite.config.mjs` `configureServer`, call `attachPlay(server.httpServer)`
  (it ignores other paths, so Vite's HMR socket is untouched).
- `package.json`: add `"ws"` to `dependencies`; add `--timeout 3600` to the `deploy` script.

### Client — new `js/coop.js` (load after `save.js` in `index.html`)
All top-level names prefixed `coop…` (checked: `coop`, `net`, `peers`, `remotes` unused; run `npm test` for clashes).
- `coop` state: `{ role: null|'host'|'guest', code, id, ws, players: Map }`; player id = random UUID kept in `sessionStorage`.
- **Connection:** `coopConnect()`, auto-reconnect with backoff, `coopSend()`.
- **Remote avatars:** each remote player is a `makeEntity(look, x, y)` (`js/main.js:72`) plus `name`, `room`, `mode`, and a
  ~100 ms interpolation buffer. `coopWalkers()` returns those in the same place as the local player (`roomId()` in
  `js/save.js:28`, both outdoors on foot/swimming).
- **Sending own state:** each frame from `update()` (`js/main.js:4036`), throttled, send `pos` when changed. `mode` = `foot` / `sail` /
  `fly` / `deep` / `isle`; Stage 1 draws non-foot modes as a name marker only.
- **Host world diffs** (`coopWorldTick`, host only):
  - `clock` / `dayCount` / `weather.want`.
  - `objs`: index → `{key, hidden, broken}` for entries of `objects` (`js/world.js:1969`) that changed since the last tick, kept in a shadow array. Each diff carries the key so a mismatch is ignored.
  - `drops`: `[item, x, y, z]` list when changed.
- **Guest applies diffs:** sets the object fields (`placeCollider(o)` when the key changes, so stumps stop blocking), replaces
  `drops`, and sets `clock`/`dayCount` and calls `setWeather`.
- **Chat:** hook `say(text)` (chat form submit, `js/main.js` ~5173) to also `coopSend('say')`; incoming `say` shows via
  `npcSay(remote, text, true)` (`js/main.js:940`; `generated=true` skips NPC learning). It needs the bubble-positioning loop to include remotes.

### Draw — `js/main.js`
- `drawWorld` (`js/main.js:4652`): `walkers = entities.filter(...).concat(coopWalkers())`.
- `drawBody` (`js/main.js:4272`): seated check `e.seat` for any entity (it's `e === player && e.seat` now). `drawSeated` already takes `e`.
- Name tag above remote players (small Press Start text, like the bubbles), and their bubbles.

### Hosting and joining UI — `index.html`, `style.css`, `js/coop.js`
- **Host:** new menu toggle `#coop-btn` "Play together" (`data-key` free letter, e.g. `G`) opens a panel:
  - The room code and a "Copy link" button (`?join=CODE`).
  - The list of players.
  - "Stop hosting".
  - Toast when someone joins or leaves.
- **Guest:** page opened with `?join=CODE` → start screen title "JOIN <CODE>", hero/name form kept, START → JOIN, CONTINUE
  hidden. Submit connects, waits for `welcome`, then runs the guest start (below) and `beginGame()` (`js/main.js:5603`).
- Host gone / room closed / full → message on start screen or toast, then back to the title (reload without `?join`).

### Guest mode guards
- `restore()` (`js/save.js:158`) is additive and meant for a fresh page, so the guest calls it once on the welcome
  snapshot, in a fresh page load.
- Before restoring, the host strips its own player parts:
  - `bag`, `pack`, `hand`, `coins`, `outfit` → empty or default.
  - `player.flight` → null and `player.sail` → false.
  - `conversationId` → null.
  - `player` spot → the host's current position if on foot, else the snapshot's safe spot.
- Then the guest's own `hero` name/look is applied.
- `saveGame()` (`js/save.js:148`): return early when `coop.role === 'guest'` (covers autosave, pagehide, sleep).
- `action()` (`js/main.js:3805`): when guest, only allow `standUp`/`sitOnStool`, `climbLadder`, reading
  (`readCarving`, `readLookout`, `openBoard`), talking to NPCs (scripted lines), and doors (`enterBuilding`). Everything
  else shows a toast once: "Only the host can do that for now."
- Also block for guests:
  - `useTool` (`js/player/craft.js:1118`), F throw/eat, bag drop keys, chests, crafting, trade, sleep, boarding, dragons.
  - The `leaveRoom` gates (backpack/belt/stew), so guests can walk out of the house.
- Guests also skip local spawners that duplicate host state, such as `spawnDrop` from local `landTree`/regrow: guard `spawnDrop` and
  `fell`'s timber drops when guest.
- Mom's live LLM: guests always get scripted lines (skip the `/api/npcs/mom/chat` call).
- Ambient life (sheep, wildlife, NPC wandering, Mom's chores) runs locally per screen in Stage 1 and may differ between players — accepted.

### Docs
- `CLAUDE.md`: a short "Co-op" section covering three points:
  - The relay is in `server.mjs`.
  - Guests never save.
  - A new world-changing action must either be blocked for guests or synced through the host.

## Verification
1. `npm test`. Run the existing name-clash test, and add `test/play-relay.test.mjs`:
   - Start `attachPlay` on an ephemeral port, then connect a host and three guests with `ws`.
   - A 5th player gets `full`, and routing works for both broadcast and `to`.
   - A guest's message goes to everyone except itself.
   - `closed` arrives after the host's grace period, and an oversize message is dropped.
2. Headless Chrome (scratchpad `base.mjs` harness, extended to open two page targets) against `PORT=3123 node server.mjs`:
   - The host starts a game and hosts, and the guest opens `?join=CODE` and joins. Screenshot both screens.
   - Each sees the other at the right spot, and moving the host moves its avatar on the guest's screen.
   - Entering the house shows them together indoors, and a stool sit is seen by the other.
   - The host chops a tree, and it becomes a stump with wood drops on the guest's screen.
   - Clock and weather match, chat bubbles appear on both, and a guest SPACE on a chest gives the host-only toast.
   - The guest's `localStorage['hw-save']` is unchanged.
   - Closing the host tab sends the guest back to the title.
   - Killing and restarting the server leads to an auto-reconnect.
3. After pushing (the Action deploys), check on a phone and a desktop that a link from `numina-rpg.web.app` joins
   through the run.app socket.
