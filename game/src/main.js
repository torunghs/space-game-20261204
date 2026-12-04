// LUMEN DRIFT — the game loop.
// One job: own the game state (title, play, victory, lost), run each frame
// (input, physics, scanning, docking, the storm clock) and draw it.

import { CONFIG } from './config.js';
import { generateSector, visibleSites, revealHiddenSites } from './world.js';
import { createShip, updateShip, applyPlanetGravity, collidePlanets, canDock, autopilotSteer, shipSpeed } from './ship.js';
import { createResources, burnFuel, addFuel, bankDiscovery, quotaMet, missionScore } from './resources.js';
import { createLog, addLogEntry } from './log.js';
import { createAudio, ensureAudio, setMuted, playScanPing, playDiscoveryChime, playClick, playAlarm, playDock, setThrustHum, startAmbientDrone } from './audio.js';
import { createInput, keyDown, keyPressed, thrustDirection, takeClick, endFrameInput } from './input.js';
import {
  createCamera, followShip, worldToScreen, screenToWorld,
  drawBackdrop, drawPlanet, drawStation, drawSiteMarker, drawShip, drawRouteLine,
  drawHud, drawMinimap, drawLogPanel, drawControlsBar, drawBanner,
  drawStormWarning, drawTitleScreen, drawEndScreen,
} from './render.js';
import { shotFromUrl, seedFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debug = document.getElementById('debug');

function resizeCanvas() {
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
}

/** A fresh game: sector, ship, manifest, log and clock, all from one seed. */
export function newGame(seed) {
  const sector = generateSector(seed);
  const ship = createShip(sector.station.x + 120, sector.station.y + 40);
  return {
    seed,
    sector,
    ship,
    resources: createResources(),
    log: createLog(),
    camera: createCamera(),
    mode: 'title', // title | play | victory | lost
    paused: false,
    clock: 0,
    stormLeft: CONFIG.stormSeconds,
    scanning: null,
    scanTarget: null,
    autopilotTarget: null,
    banner: null,
    trail: [],
    endReason: '',
    score: 0,
    lowFuelWarned: false,
    stormWarned: false,
    lastPingAt: 0,
  };
}

const state = newGame(seedFromUrl());
const input = createInput(canvas);
const audio = createAudio();
resizeCanvas();
state.camera.x = state.sector.station.x;
state.camera.y = state.sector.station.y;

// A staged screenshot pose, when the URL asks for one.
const shot = shotFromUrl();
if (shot) applyShot(state, shot);
window.__lumen = { state, shot };
window.__lumenErrors = [];
window.addEventListener('error', (event) => {
  window.__lumenErrors.push(String(event.message || event.error));
});

/** The nearest visible, unscanned site inside scan range of the ship. */
function nearestScannableSite(state) {
  let best = null;
  let bestDist = CONFIG.scanRange;
  for (const site of visibleSites(state.sector)) {
    if (site.scanned) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    const reach = site.kind === 'planet' ? CONFIG.scanRange + site.radius : CONFIG.scanRange;
    if (d < reach && d < bestDist + (site.kind === 'planet' ? site.radius : 0)) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

/** What a finished scan pays, and what it changes about the next move. */
function finishScan(state, site) {
  site.scanned = true;
  site.scanProgress = 0;
  bankDiscovery(state.resources, site);
  const band = site.x > 2600 ? 'far out' : site.x > 1400 ? 'mid-sector' : 'close in';
  if (site.kind === 'comet' && !site.scooped) {
    site.scooped = true;
    const gained = addFuel(state.resources, CONFIG.fuelScoopComet);
    addLogEntry(state.log, `Scooped ${site.name} — +${Math.round(gained)} FUEL`, 'good', state.clock);
  } else {
    addLogEntry(state.log, `Charted ${site.name} (${band}) — +${site.data} DATA`, 'discovery', state.clock);
  }
  if (site.kind === 'beacon') {
    const revealed = revealHiddenSites(state.sector);
    if (revealed > 0) {
      addLogEntry(state.log, `Beacon key decoded: ${revealed} hidden sites on the map`, 'info', state.clock);
    }
  }
  if (site.kind === 'vault') {
    state.stormLeft = Math.max(15, state.stormLeft - 20);
    addLogEntry(state.log, 'The Vault drank 20s of storm time — worth it', 'warning', state.clock);
  }
  if (site.kind === 'derelict') {
    state.resources.ore += 15;
    addLogEntry(state.log, "Salvaged the Marrow's holds — +15 ORE", 'good', state.clock);
  }
  if (site.kind === 'ruins') {
    addLogEntry(state.log, 'The arches predate the station. The survey will want this.', 'info', state.clock);
  }
  state.banner = {
    title: `✦ DISCOVERED — ${site.name.toUpperCase()}`,
    sub: site.blurb,
    alpha: 1,
    ttl: 4.5,
  };
  playDiscoveryChime(audio);
}

/** One play frame: fly, scan, dock, and count the storm down. */
function updatePlay(state, dt) {
  const ship = state.ship;
  state.clock += dt;
  state.stormLeft = Math.max(0, state.stormLeft - dt);

  // Storm arrived: the survey ends where the ship is.
  if (state.stormLeft <= 0) {
    state.mode = 'lost';
    state.endReason = 'The solar storm swept the Reach. The survey is unfinished.';
    state.score = missionScore(state.resources, 0);
    setThrustHum(audio, false);
    playAlarm(audio);
    return;
  }
  if (!state.stormWarned && state.stormLeft <= CONFIG.stormWarningSeconds) {
    state.stormWarned = true;
    addLogEntry(state.log, 'Storm front on the scope — 60s left. Finish and dock!', 'warning', state.clock);
    playAlarm(audio);
  }

  // Input: manual thrust wins over the autopilot; any manual key cancels it.
  const manual = thrustDirection(input);
  let thrust = manual;
  let power = 1;
  if (manual) {
    state.autopilotTarget = null;
    ship.autopilotTarget = null;
  } else if (state.autopilotTarget) {
    const steer = autopilotSteer(ship, state.autopilotTarget);
    if (steer) {
      thrust = { x: steer.x, y: steer.y };
      power = steer.strength;
    } else {
      state.autopilotTarget = null;
    }
  }
  if (thrust && state.resources.fuel <= 0) thrust = null;

  const speed = updateShip(ship, thrust, power, dt);
  applyPlanetGravity(ship, state.sector.planets, dt);
  const bumped = collidePlanets(ship, state.sector.planets);
  if (bumped) {
    addLogEntry(state.log, `Bounced off ${bumped.name} — mind the gravity well`, 'info', state.clock);
  }
  if (thrust) {
    if (!burnFuel(state.resources, dt)) {
      state.mode = 'lost';
      state.endReason = 'Out of fuel, adrift between the stars. The Kestrel-9 is silent.';
      state.score = missionScore(state.resources, state.stormLeft);
      setThrustHum(audio, false);
      playAlarm(audio);
      return;
    }
    setThrustHum(audio, true);
  } else {
    setThrustHum(audio, false);
  }
  if (!state.lowFuelWarned && state.resources.fuel < 20 && state.resources.fuel > 0) {
    state.lowFuelWarned = true;
    addLogEntry(state.log, 'FUEL LOW — scoop a comet or dock at Hearthgate', 'warning', state.clock);
    playAlarm(audio);
  }

  // Drift trail for the renderer's thrust feel.
  state.trail.push({ x: ship.x, y: ship.y });
  if (state.trail.length > 26) state.trail.shift();

  // Comets drift across the sector.
  for (const comet of state.sector.comets) {
    comet.driftAngle += dt * 0.02;
    comet.x += Math.cos(comet.driftAngle) * comet.driftSpeed * dt;
    comet.y += Math.sin(comet.driftAngle) * comet.driftSpeed * dt;
  }

  // Scanning: E (or the SCAN button) while a site is in range fills the ring.
  const nearest = nearestScannableSite(state);
  state.scanTarget = nearest;
  const wantScan = keyDown(input, 'e') || state.scanButtonHeld;
  if (wantScan && nearest) {
    state.scanning = nearest;
    nearest.scanProgress += dt / CONFIG.scanSeconds;
    if (state.clock - state.lastPingAt > 0.45) {
      state.lastPingAt = state.clock;
      playScanPing(audio, nearest.scanProgress);
    }
    if (nearest.scanProgress >= 1) {
      state.scanning = null;
      finishScan(state, nearest);
    }
  } else {
    if (state.scanning) state.scanning.scanProgress = Math.max(0, state.scanning.scanProgress - dt * 0.4);
    state.scanning = null;
  }

  // Docking: slow and close at Hearthgate refuels; with the quota, it ends the run.
  if (canDock(ship, state.sector.station)) {
    if (!ship.docked) {
      ship.docked = true;
      ship.vx = 0;
      ship.vy = 0;
      const gained = addFuel(state.resources, CONFIG.fuelDockRefill);
      addLogEntry(state.log, `Docked at Hearthgate — tank refilled (+${Math.round(gained)} FUEL)`, 'good', state.clock);
      playDock(audio);
      if (quotaMet(state.resources)) {
        state.mode = 'victory';
        state.endReason = `Survey data delivered to Hearthgate with ${Math.floor(state.stormLeft)}s to spare.`;
        state.score = missionScore(state.resources, state.stormLeft);
        setThrustHum(audio, false);
        return;
      }
    }
  } else {
    ship.docked = false;
  }

  followShip(state.camera, ship, dt);
  state.speed = speed;
}

/** Clicks: the SCAN button, a site on the map (set course), or the title to launch. */
function handleClicks(state) {
  const click = takeClick(input);
  if (!click) return;
  ensureAudio(audio);
  startAmbientDrone(audio);
  if (state.mode === 'title') {
    state.mode = 'play';
    addLogEntry(state.log, 'Launched from Hearthgate — survey the Reach', 'info', state.clock);
    playClick(audio);
    return;
  }
  if (state.mode === 'victory' || state.mode === 'lost') return;
  if (state.paused) return;
  // The SCAN button lives bottom-right; a click there holds a scan this frame.
  if (state.scanButtonRect
    && click.x >= state.scanButtonRect.x && click.x <= state.scanButtonRect.x + state.scanButtonRect.w
    && click.y >= state.scanButtonRect.y && click.y <= state.scanButtonRect.y + state.scanButtonRect.h) {
    state.scanButtonHeld = true;
    return;
  }
  // Otherwise the click is a course: the nearest site to the clicked point.
  const world = screenToWorld(state.camera, click.x, click.y);
  let best = null;
  let bestDist = 320 / state.camera.zoom;
  for (const site of visibleSites(state.sector)) {
    const d = Math.hypot(site.x - world.x, site.y - world.y);
    if (d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  if (best) {
    state.autopilotTarget = best;
    addLogEntry(state.log, `Course set: ${best.name}`, 'info', state.clock);
    playClick(audio);
  }
}

function drawFrame(state, time) {
  const { sector, ship } = state;
  if (state.mode === 'title') {
    // Title: the whole sector, zoomed out, behind the words.
    const titleCam = {
      x: CONFIG.worldWidth / 2,
      y: CONFIG.worldHeight / 2,
      zoom: Math.min(CONFIG.viewWidth / CONFIG.worldWidth, CONFIG.viewHeight / CONFIG.worldHeight) * 0.96,
    };
    drawTitleScreen(ctx, sector, titleCam, time);
    return;
  }
  drawBackdrop(ctx, state.camera, sector, time);
  for (const planet of sector.planets) drawPlanet(ctx, state.camera, planet, time);
  drawStation(ctx, state.camera, sector.station, time);
  for (const site of sector.anomalies) {
    if (site.revealed === false) continue;
    drawSiteMarker(ctx, state.camera, site, time);
  }
  for (const site of sector.comets) drawSiteMarker(ctx, state.camera, site, time);
  drawRouteLine(ctx, state.camera, ship, state.autopilotTarget);
  drawShip(ctx, state.camera, ship, state.trail);
  drawHud(ctx, state.resources, state.stormLeft, state.speed || 0, state.mode);
  drawMinimap(ctx, sector, ship, state.camera);
  drawLogPanel(ctx, state.log);
  state.scanButtonRect = drawControlsBar(ctx, !!state.scanning, state.scanTarget);
  if (state.banner) drawBanner(ctx, state.banner);
  if (state.mode === 'play') drawStormWarning(ctx, state.stormLeft);
  if (state.mode === 'victory' || state.mode === 'lost') {
    drawEndScreen(ctx, state.mode, state.resources, state.score, state.stormLeft, state.endReason);
  }
  if (state.paused && state.mode === 'play') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', CONFIG.viewWidth / 2, CONFIG.viewHeight / 2);
  }
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  const time = now / 1000;
  state.scanButtonHeld = false;

  handleClicks(state);
  if (keyPressed(input, 'enter') && state.mode === 'title') {
    ensureAudio(audio);
    startAmbientDrone(audio);
    state.mode = 'play';
    addLogEntry(state.log, 'Launched from Hearthgate — survey the Reach', 'info', state.clock);
    playClick(audio);
  }
  if (keyPressed(input, 'm')) setMuted(audio, !audio.muted);
  if (keyPressed(input, 'p') && state.mode === 'play') {
    state.paused = !state.paused;
    playClick(audio);
  }
  if (keyPressed(input, 'r') && (state.mode === 'victory' || state.mode === 'lost')) {
    const seed = state.seed;
    const fresh = newGame(seed);
    Object.assign(state, fresh);
    state.camera.x = state.sector.station.x;
    state.camera.y = state.sector.station.y;
    state.mode = 'play';
    addLogEntry(state.log, 'Launched from Hearthgate — survey the Reach', 'info', state.clock);
  }
  if (state.mode === 'play' && !state.paused && !state.staged) updatePlay(state, dt);
  if (state.banner && !state.staged) {
    state.banner.ttl -= dt;
    state.banner.alpha = Math.min(1, state.banner.ttl);
    if (state.banner.ttl <= 0) state.banner = null;
  }
  drawFrame(state, time);
  if (debug) {
    debug.textContent = JSON.stringify({
      mode: state.mode,
      fuel: Math.round(state.resources.fuel),
      data: state.resources.data,
      errors: window.__lumenErrors.length,
      shot: state.shot || shot,
    });
  }
  endFrameInput(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
