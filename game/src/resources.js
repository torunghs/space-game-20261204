// LUMEN DRIFT — resources.
// One job: the four numbers the mission turns on (fuel, data, ore, bio-samples)
// and the quota that decides whether the survey is worth bringing home.

import { CONFIG } from './config.js';

/** A fresh manifest: full tank, empty holds. */
export function createResources() {
  return {
    fuel: CONFIG.fuelMax,
    data: 0,
    ore: 0,
    bio: 0,
    scannedCount: 0,
  };
}

/** Burn fuel for one thrust step; returns false when the tank runs dry. */
export function burnFuel(resources, dt) {
  resources.fuel = Math.max(0, resources.fuel - CONFIG.fuelBurnPerSecond * dt);
  return resources.fuel > 0;
}

/** Add fuel, never above the tank's brim. Returns how much actually went in. */
export function addFuel(resources, amount) {
  const before = resources.fuel;
  resources.fuel = Math.min(CONFIG.fuelMax, resources.fuel + amount);
  return resources.fuel - before;
}

/** Bank what a completed scan found. */
export function bankDiscovery(resources, site) {
  resources.data += site.data || 0;
  resources.ore += site.ore || 0;
  resources.bio += site.bio || 0;
  resources.scannedCount += 1;
}

/** True once the survey quota is met and the run home is worth making. */
export function quotaMet(resources) {
  return resources.data >= CONFIG.dataQuota;
}

/** Points for the final tally: data leads, ore and bio-samples follow. */
export function missionScore(resources, secondsLeft) {
  return Math.round(
    resources.data * 10 + resources.ore * 4 + resources.bio * 6 + Math.max(0, secondsLeft) * 2,
  );
}
