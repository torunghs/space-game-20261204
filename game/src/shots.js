// LUMEN DRIFT — screenshot staging.
// One job: put the game into a fixed, readable pose for each screenshot the
// maker takes (?shot=start|play|discovery|victory&seed=1), so the judge sees
// the game at its best without anyone playing it live.

import { CONFIG } from './config.js';
import { addLogEntry } from './log.js';
import { bankDiscovery, missionScore } from './resources.js';
import { revealHiddenSites } from './world.js';

/**
 * Read the shot name from the page URL (?shot=...). Empty string means
 * normal play.
 */
export function shotFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('shot') || '';
  } catch {
    return '';
  }
}

/** Seed from the page URL (?seed=...), defaulting to 1. */
export function seedFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const seed = Number.parseInt(params.get('seed') || '1', 10);
    return Number.isFinite(seed) ? seed : 1;
  } catch {
    return 1;
  }
}

/** Put a fresh game into the pose a screenshot needs. */
export function applyShot(state, shot) {
  const { sector, ship, resources, log } = state;
  const clock = 132; // a mission already two minutes in reads as a real run
  // A staged shot is a frozen pose: the game does not tick while it is held.
  state.staged = shot !== '';
  if (shot === 'start') {
    state.mode = 'title';
    return;
  }
  if (shot === 'play') {
    // Mid-flight between worlds: burning toward the ocean world, holds
    // filling, the log already telling a story.
    const veyra = sector.planets.find((p) => p.kind === 'ocean');
    const pyrrhos = sector.planets.find((p) => p.kind === 'ember');
    const beacon = sector.anomalies.find((a) => a.kind === 'beacon');
    ship.x = 1500;
    ship.y = 1050;
    ship.vx = 210;
    ship.vy = 130;
    ship.angle = Math.atan2(130, 210);
    ship.thrusting = true;
    ship.flame = 1;
    state.camera.x = ship.x;
    state.camera.y = ship.y;
    resources.fuel = 61;
    resources.data = 46;
    resources.ore = 9;
    resources.bio = 4;
    if (pyrrhos) { pyrrhos.scanned = true; bankDiscovery(resources, pyrrhos); }
    if (beacon) { beacon.scanned = true; bankDiscovery(resources, beacon); }
    revealHiddenSites(sector);
    resources.data = 46;
    resources.ore = 9;
    resources.bio = 4;
    state.clock = clock;
    state.stormLeft = CONFIG.stormSeconds - clock;
    state.mode = 'play';
    state.speed = Math.hypot(ship.vx, ship.vy);
    addLogEntry(log, 'Charted Relay Beacon K-7 — +12 DATA', 'discovery', 96);
    addLogEntry(log, 'Long-range sweep: 2 new sites revealed far out', 'info', 101);
    addLogEntry(log, 'Charted Pyrrhos — +14 DATA, +6 ORE', 'discovery', 74);
    addLogEntry(log, 'Scooped Comet Ilya — tank back to 61', 'good', 58);
    state.autopilotTarget = veyra;
    return;
  }
  if (shot === 'discovery') {
    // The scan ring almost full on the vault: the moment a discovery lands.
    const vault = sector.anomalies.find((a) => a.kind === 'vault');
    const solmara = sector.planets.find((p) => p.kind === 'verdant');
    ship.x = vault.x - 190;
    ship.y = vault.y + 60;
    ship.vx = 12;
    ship.vy = -8;
    ship.angle = Math.atan2(vault.y - ship.y, vault.x - ship.x);
    state.camera.x = ship.x;
    state.camera.y = ship.y;
    vault.scanProgress = 0.82;
    state.scanning = vault;
    resources.fuel = 44;
    resources.data = 71;
    resources.ore = 12;
    resources.bio = 12;
    if (solmara) solmara.scanned = true;
    state.clock = 218;
    state.stormLeft = CONFIG.stormSeconds - 218;
    state.mode = 'play';
    state.speed = Math.hypot(ship.vx, ship.vy);
    state.banner = {
      title: '◉ SCANNING — THE HUMMING VAULT',
      sub: 'Ancient signal rising… hold the ring steady',
      alpha: 1,
      ttl: 999,
    };
    addLogEntry(log, 'Charted Solmara — +18 DATA, +10 BIO', 'discovery', 204);
    addLogEntry(log, 'The Vault is humming a tune no one wrote', 'info', 211);
    addLogEntry(log, 'Scan 82% — something big is inside', 'info', 216);
    return;
  }
  if (shot === 'victory') {
    // The survey brought home: quota met, docked, tally on screen.
    resources.fuel = 38;
    resources.data = 104;
    resources.ore = 21;
    resources.bio = 18;
    resources.scannedCount = 9;
    ship.x = sector.station.x;
    ship.y = sector.station.y;
    ship.docked = true;
    state.clock = 301;
    state.stormLeft = CONFIG.stormSeconds - 301;
    state.mode = 'victory';
    state.score = missionScore(resources, state.stormLeft);
    state.endReason = 'Survey data delivered to Hearthgate with 59s to spare.';
    addLogEntry(log, 'Docked at Hearthgate — survey delivered', 'good', 301);
    addLogEntry(log, 'Charted the Ruins of Nerys — +20 DATA', 'discovery', 288);
    addLogEntry(log, 'QUOTA MET — 104 DATA. Bring it home!', 'good', 279);
    return;
  }
}
