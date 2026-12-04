// LUMEN DRIFT — the sector.
// One job: build the map the ship explores (stars, nebulae, planets, anomalies,
// comets, the home station) from a seed, and say how far out a site sits.

import { CONFIG, PLANET_TYPES, ANOMALY_TYPES, COMET_NAMES, STATION_NAME } from './config.js';
import { mulberry32, randomRange, randomInt } from './random.js';

/** Distance from the home station, in three bands: near, mid, far. */
export function distanceBand(x, y, station) {
  const d = Math.hypot(x - station.x, y - station.y);
  if (d < 1100) return 'near';
  if (d < 2100) return 'mid';
  return 'far';
}

/**
 * Build one sector. Planets sit further out the richer they are, so the map
 * rewards going further; the two hidden sites stay unrevealed until the
 * relay beacon is scanned.
 */
export function generateSector(seed) {
  const rng = mulberry32(seed);
  const station = { x: 420, y: 1500, radius: 46, name: STATION_NAME };

  // Backdrop: three parallax layers of stars plus soft nebula blobs.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [150, 90, 45][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * CONFIG.worldWidth,
        y: rng() * CONFIG.worldHeight,
        radius: randomRange(rng, 0.6, 1.4 + layer * 0.7),
        layer,
        twinkle: randomRange(rng, 0, Math.PI * 2),
      });
    }
  }
  const nebulae = [];
  const nebulaColors = ['#1d3a6e', '#3a1d5e', '#0e4a4a', '#5e2a1d'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      radius: randomRange(rng, 320, 640),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  // Planets: placed on a loose arc outward from the station, richest furthest.
  const planets = [];
  const placed = [{ x: station.x, y: station.y, radius: 160 }];
  const spread = [
    { x: 950, y: 700 }, { x: 1450, y: 1250 }, { x: 1150, y: 2150 },
    { x: 2050, y: 600 }, { x: 2350, y: 1650 }, { x: 1950, y: 2450 },
    { x: 3050, y: 950 }, { x: 3350, y: 2050 }, { x: 3750, y: 1500 },
  ];
  PLANET_TYPES.forEach((type, i) => {
    const spot = spread[i % spread.length];
    const x = spot.x + randomRange(rng, -90, 90);
    const y = spot.y + randomRange(rng, -90, 90);
    placed.push({ x, y, radius: type.radius + 90 });
    planets.push({
      id: `planet-${type.kind}`,
      kind: type.kind,
      name: type.name,
      x, y,
      radius: type.radius,
      base: type.base,
      light: type.light,
      data: type.data,
      ore: type.ore,
      bio: type.bio,
      blurb: type.blurb,
      scanned: false,
      scanProgress: 0,
      ringed: type.kind === 'ringed',
      bands: type.kind === 'gas',
    });
  });

  // Anomalies: three visible, two hidden until the beacon is scanned.
  const anomalies = [];
  const anomalySpots = [
    { x: 2650, y: 1150, hidden: false },
    { x: 3550, y: 650, hidden: false },
    { x: 1500, y: 2700, hidden: false },
    { x: 3900, y: 2350, hidden: true },
    { x: 3200, y: 2700, hidden: true },
  ];
  ANOMALY_TYPES.forEach((type, i) => {
    const spot = anomalySpots[i % anomalySpots.length];
    anomalies.push({
      id: `anomaly-${type.kind}`,
      kind: type.kind,
      name: type.name,
      x: spot.x + randomRange(rng, -40, 40),
      y: spot.y + randomRange(rng, -40, 40),
      radius: 34,
      data: type.data,
      blurb: type.blurb,
      hidden: spot.hidden,
      revealed: !spot.hidden,
      scanned: false,
      scanProgress: 0,
    });
  });

  // Comets drift slowly; scooping one refuels the ship.
  const comets = COMET_NAMES.map((name, i) => ({
    id: `comet-${i}`,
    kind: 'comet',
    name,
    x: 1750 + i * 1100,
    y: 350 + i * 500,
    radius: 30,
    data: 6,
    blurb: 'a dirty snowball, hydrogen ice thick enough to scoop for fuel',
    scanned: false,
    scanProgress: 0,
    scooped: false,
    driftAngle: randomRange(rng, 0, Math.PI * 2),
    driftSpeed: randomRange(rng, 4, 9),
  }));

  return { seed, stars, nebulae, planets, anomalies, comets, station };
}

/** Every scannable site in the sector, planets and anomalies and comets alike. */
export function allSites(sector) {
  return [...sector.planets, ...sector.anomalies, ...sector.comets];
}

/** Only the sites the player can see right now (hidden ones stay off the map). */
export function visibleSites(sector) {
  return allSites(sector).filter((site) => site.revealed !== false);
}

/** How many sites are charted, of how many visible. */
export function surveyProgress(sector) {
  const sites = visibleSites(sector);
  const charted = sites.filter((site) => site.scanned).length;
  return { charted, total: sites.length };
}

/** Reveal the sector's hidden sites (the relay beacon's reward). */
export function revealHiddenSites(sector) {
  let revealed = 0;
  for (const site of sector.anomalies) {
    if (site.hidden && !site.revealed) {
      site.revealed = true;
      revealed++;
    }
  }
  return revealed;
}

/** A site's band label for the log, so distance reads as a decision. */
export function siteBandLabel(site, sector) {
  return distanceBand(site.x, site.y, sector.station);
}
