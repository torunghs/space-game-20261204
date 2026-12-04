// LUMEN DRIFT — tuning, palette and fiction tables.
// One job: every number and name the rest of the game reads, in one place.

export const CONFIG = {
  // Canvas the game draws into (fixed internal resolution; CSS scales it).
  viewWidth: 1280,
  viewHeight: 720,

  // The sector is one big map; the camera follows the ship inside it.
  worldWidth: 4200,
  worldHeight: 3000,

  // Ship flight model: thrust you can feel, drift you must manage.
  thrustAccel: 300,
  maxSpeed: 430,
  dragPerSecond: 0.10,
  turnAssist: 0.0,

  // Fuel: thrust is the only thing that spends it, so every burn is a choice.
  fuelMax: 100,
  fuelBurnPerSecond: 5.5,
  fuelScoopComet: 45,
  fuelDockRefill: 100,

  // The storm is the clock: when it arrives the survey ends.
  stormSeconds: 360,
  stormWarningSeconds: 60,

  // Win: chart this much survey data, then bring it home to Hearthgate.
  dataQuota: 100,

  // Scan: hold still-ish near a site and the ring fills.
  scanRange: 320,
  scanSeconds: 2.6,

  // Docking: slow and close to the station.
  dockRange: 150,
  dockMaxSpeed: 90,

  // A planet's gravity well is soft: it tugs, it never traps.
  planetPull: 26,
};

export const PALETTE = {
  deepSpace: '#070b1a',
  panel: 'rgba(8, 16, 34, 0.82)',
  panelBorder: '#2e4a7a',
  text: '#dce9ff',
  dimText: '#8fa8cc',
  gold: '#ffc857',
  fuel: '#4dd8a6',
  fuelLow: '#ff5d5d',
  data: '#6ec1ff',
  ore: '#ffb347',
  bio: '#7be495',
  scan: '#7be9ff',
  banner: '#ffe9a8',
};

// Planets worth reaching: name, look and what a scan of it is worth.
// Names are invented for this game; none is borrowed from another game.
export const PLANET_TYPES = [
  { kind: 'ember',   name: 'Pyrrhos',  base: '#c1440e', light: '#ff8c42', data: 14, ore: 6,  bio: 0, radius: 64, blurb: 'a scorched ember world, its canyons glowing with ore veins' },
  { kind: 'ocean',   name: 'Veyra',    base: '#14558f', light: '#4db2ff', data: 16, ore: 0,  bio: 8, radius: 72, blurb: 'a blue ocean world, plankton blooms visible from orbit' },
  { kind: 'ice',     name: 'Ondrel',   base: '#9fc4d8', light: '#e8f6ff', data: 12, ore: 2,  bio: 2, radius: 58, blurb: 'a frozen moon, geysers venting into the black' },
  { kind: 'gas',     name: 'Kharuun',  base: '#b98a4a', light: '#ffd9a0', data: 10, ore: 0,  bio: 0, radius: 96, blurb: 'a banded gas giant, hydrogen thick enough to scoop' },
  { kind: 'verdant', name: 'Solmara',  base: '#2e7d4f', light: '#7be495', data: 18, ore: 0,  bio: 10, radius: 66, blurb: 'a green world, forests breathing under thin cloud' },
  { kind: 'barren',  name: 'Nerys',    base: '#8a7a6a', light: '#d8c4a8', data: 12, ore: 8,  bio: 0, radius: 60, blurb: 'a dust-grey rock, old craters hiding older ruins' },
  { kind: 'ringed',  name: 'Drex',     base: '#7a6aa8', light: '#c4b5fd', data: 15, ore: 4,  bio: 0, radius: 70, blurb: 'a ringed giant, ice shards glittering in its bands' },
  { kind: 'toxic',   name: 'Qal',      base: '#6a8a2e', light: '#c8f169', data: 13, ore: 3,  bio: 4, radius: 56, blurb: 'a sour-green world, clouds that eat paint and patience' },
];

// Anomalies: the strange sites. Scanning one changes what you do next.
export const ANOMALY_TYPES = [
  { kind: 'beacon',   name: 'Relay Beacon K-7', data: 12, blurb: 'a dead relay, still blinking its survey key' },
  { kind: 'vault',    name: 'The Humming Vault', data: 26, blurb: 'a sealed vault, humming a tune no one wrote' },
  { kind: 'derelict', name: "Derelict 'Marrow'", data: 10, blurb: 'a hollowed freighter, cargo holds full of ore' },
  { kind: 'ruins',    name: 'Ruins of Nerys', data: 20, blurb: 'stone arches on a dead world, older than the station' },
];

export const COMET_NAMES = ['Comet Ilya', 'Comet Senn'];

export const SHIP_NAME = 'Kestrel-9';
export const SECTOR_NAME = 'The Pale Reach';
export const STATION_NAME = 'Hearthgate Station';
export const GAME_TITLE = 'LUMEN DRIFT';
export const GAME_SUBTITLE = 'Surveyor of the Pale Reach';
