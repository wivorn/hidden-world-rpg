// The frame loop: every frame, update the game by the time since the last one (at most a twentieth of a second, so a
// stall doesn't throw everything forward), then draw it. An error stops the loop on the crash screen. js/boot.js
// starts it, once every script has loaded.

import {
  bagOpen,
  clouds,
  dragons,
  drawCustomisers,
  drawHeroPreviews,
  drawMap,
  drawNamingPreview,
  emitParticles,
  mapOpen,
  modePrompt,
  npcs,
  objects,
  playerBubble,
  render,
  separateEntities,
  setPrompt,
  started,
  state,
  updateActions,
  updateAmbience,
  updateBaby,
  updateBirds,
  updateBuild,
  updateCamera,
  updateCave,
  updateChopping,
  updateClock,
  updateCooking,
  updateDragonFace,
  updateDrops,
  updateDunes,
  updateEggs,
  updateExposure,
  updateFade,
  updateFarm,
  updateFeatures,
  updateFireballs,
  updateHens,
  updateIce,
  updateJournal,
  updateMap,
  updateMerchant,
  updateMood,
  updateNpc,
  updateNursery,
  updateParticles,
  updatePeak,
  updatePens,
  updatePirates,
  updatePlayerMode,
  updateRainbowTrails,
  updateRoost,
  updateRuin,
  updateSchedule,
  updateSea,
  updateSinged,
  updateSkyIsle,
  updateStamina,
  updateTinker,
  updateTor,
  updateTorch,
  updateUnderwater,
  updateWeather,
  updateWhirlpool,
  updateWildlife,
  updateZoom,
  viewer,
} from '../game.js';

let last = performance.now();

// The longest step the game moves in: a slower frame runs as several steps, so the game plays the same at 30 frames
// a second as at 60. Faster screens step once a frame, as before.
export const MAX_STEP = 1 / 60;

// What a frame runs. The level editor (js/dev/editor.js) wraps them, for its edit mode.
export const loop = { update: (dt) => update(dt), render: () => render() };

function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  try {
    for (let left = dt; left > 1e-6; left -= MAX_STEP) loop.update(Math.min(MAX_STEP, left));
    loop.render();
    if (!started) drawHeroPreviews(state.time);
    drawCustomisers(state.time);
    if (viewer.naming) drawNamingPreview();
    if (mapOpen) drawMap();
  } catch (e) {
    // the world may be half updated, so stop here rather than carry on from it
    crashGame(e);
    return;
  }
  markGameRunning();
  requestAnimationFrame(frame);
}

export function update(dt) {
  state.time += dt;
  updateSchedule(dt);
  if (state.momNagT > 0) state.momNagT -= dt;
  if (state.fade) updateFade(dt);
  if (started && (state.hop || state.sail || state.flight || state.fade)) updateStamina(dt, false, false);
  updatePlayerMode(dt);
  for (const n of npcs) updateNpc(n, dt);
  separateEntities(dt);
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
  if (state.playerSayT > 0) {
    state.playerSayT -= dt;
    if (state.playerSayT <= 0) playerBubble.classList.remove('show');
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
  // what the player's mode says, or on foot what's nearby (js/player/modes.js), for this frame's state
  if (started) setPrompt(modePrompt());
}

// Runs the first frame; js/boot.js calls it once everything has loaded.
export function startLoop() {
  last = performance.now();
  requestAnimationFrame(frame);
}
