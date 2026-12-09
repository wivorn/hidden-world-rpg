// The frame loop: every frame, update the game by the time since the last one (at most a twentieth of a second, so a
// stall doesn't throw everything forward), then draw it. An error stops the loop on the crash screen. js/boot.js
// starts it, once every script has loaded.

let last = performance.now();

function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  try {
    update(dt);
    render();
    if (!started) drawHeroPreviews();
    if (naming) drawNamingPreview();
    if (mapOpen) drawMap();
  } catch (e) {
    // the world may be half updated, so stop here rather than carry on from it
    crashGame(e);
    return;
  }
  gameRunning = true;
  requestAnimationFrame(frame);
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
