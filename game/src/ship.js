// LUMEN DRIFT — the ship.
// One job: the survey vessel's flight model (thrust, drift, autopilot, docking).

import { CONFIG } from './config.js';

/** A fresh ship, parked at the home station with a full tank. */
export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    autopilotTarget: null,
    docked: false,
    flame: 0,
  };
}

/** Steer the ship toward a point: the autopilot's thrust direction. */
export function autopilotSteer(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 130) return null;
  // Brake as we close in, so the ship arrives instead of overshooting.
  const want = Math.min(CONFIG.maxSpeed, dist * 0.55);
  const tx = (dx / dist) * want - ship.vx;
  const ty = (dy / dist) * want - ship.vy;
  const mag = Math.hypot(tx, ty);
  if (mag < 12) return null;
  return { x: tx / mag, y: ty / mag, strength: Math.min(1, mag / 160) };
}

/**
 * One physics step. `thrust` is a unit direction (or null) and `power` 0..1;
 * thrust burns fuel, and the ship keeps drifting after the burn ends.
 */
export function updateShip(ship, thrust, power, dt) {
  ship.thrusting = false;
  if (thrust && power > 0) {
    ship.vx += thrust.x * CONFIG.thrustAccel * power * dt;
    ship.vy += thrust.y * CONFIG.thrustAccel * power * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
    ship.thrusting = true;
    ship.flame = Math.min(1, ship.flame + dt * 8);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 5);
  }
  // Mild drag so the ship settles; space here is not quite empty.
  const drag = Math.exp(-CONFIG.dragPerSecond * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector's edge is a soft wall: bounce, don't trap.
  const margin = 60;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldWidth - margin) { ship.x = CONFIG.worldWidth - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldHeight - margin) { ship.y = CONFIG.worldHeight - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }
  return speed;
}

/** A planet's soft pull on the ship, so flying close bends the route. */
export function applyPlanetGravity(ship, planets, dt) {
  for (const planet of planets) {
    const dx = planet.x - ship.x;
    const dy = planet.y - ship.y;
    const d = Math.hypot(dx, dy);
    const edge = planet.radius + 130;
    if (d > planet.radius + 8 && d < edge) {
      const pull = CONFIG.planetPull * (1 - (d - planet.radius) / (edge - planet.radius));
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
  }
}

/** Bounce off a planet's surface instead of flying through it. */
export function collidePlanets(ship, planets) {
  for (const planet of planets) {
    const dx = ship.x - planet.x;
    const dy = ship.y - planet.y;
    const d = Math.hypot(dx, dy);
    const min = planet.radius + 12;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = planet.x + nx * min;
      ship.y = planet.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        return planet;
      }
    }
  }
  return null;
}

/** True when the ship is slow and close enough to dock at the station. */
export function canDock(ship, station) {
  const d = Math.hypot(ship.x - station.x, ship.y - station.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  return d < station.radius + CONFIG.dockRange && speed < CONFIG.dockMaxSpeed;
}

/** The ship's speed in knots, for the HUD. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
