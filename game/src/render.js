// LUMEN DRIFT — rendering.
// One job: draw the whole game on one canvas (space, ship, HUD, log, screens)
// so every frame reads as a place and every screenshot reads at a glance.

import { CONFIG, PALETTE, GAME_TITLE, GAME_SUBTITLE, SHIP_NAME, SECTOR_NAME } from './config.js';
import { quotaMet } from './resources.js';

/** The camera: where the view sits in the sector, and how close it looks. */
export function createCamera() {
  return { x: 0, y: 0, zoom: 1 };
}

/** Follow the ship smoothly, keeping the view inside the sector. */
export function followShip(camera, ship, dt) {
  const viewW = CONFIG.viewWidth / camera.zoom;
  const viewH = CONFIG.viewHeight / camera.zoom;
  const targetX = Math.max(viewW / 2, Math.min(CONFIG.worldWidth - viewW / 2, ship.x));
  const targetY = Math.max(viewH / 2, Math.min(CONFIG.worldHeight - viewH / 2, ship.y));
  const k = 1 - Math.exp(-5 * dt);
  camera.x += (targetX - camera.x) * k;
  camera.y += (targetY - camera.y) * k;
}

/** World point to screen point, through the camera. */
export function worldToScreen(camera, wx, wy) {
  return {
    x: (wx - camera.x) * camera.zoom + CONFIG.viewWidth / 2,
    y: (wy - camera.y) * camera.zoom + CONFIG.viewHeight / 2,
  };
}

/** Screen point back to a world point (for mouse clicks on the map). */
export function screenToWorld(camera, sx, sy) {
  return {
    x: (sx - CONFIG.viewWidth / 2) / camera.zoom + camera.x,
    y: (sy - CONFIG.viewHeight / 2) / camera.zoom + camera.y,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

/** The backdrop: deep space, soft nebulae, twinkling parallax stars. */
export function drawBackdrop(ctx, camera, sector, time) {
  ctx.fillStyle = PALETTE.deepSpace;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  for (const nebula of sector.nebulae) {
    const p = worldToScreen(camera, nebula.x, nebula.y);
    const r = nebula.radius * camera.zoom;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    grad.addColorStop(0, nebula.color + '55');
    grad.addColorStop(1, nebula.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of sector.stars) {
    const parallax = 1 - star.layer * 0.18;
    const p = worldToScreen(camera, star.x * parallax + camera.x * (1 - parallax), star.y * parallax + camera.y * (1 - parallax));
    if (p.x < -4 || p.x > CONFIG.viewWidth + 4 || p.y < -4 || p.y > CONFIG.viewHeight + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.layer === 2 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** One planet: a shaded sphere with bands, craters or a ring, and its name. */
export function drawPlanet(ctx, camera, planet, time, labels = true) {
  const p = worldToScreen(camera, planet.x, planet.y);
  const r = planet.radius * camera.zoom;
  if (p.x < -r - 80 || p.x > CONFIG.viewWidth + r + 80 || p.y < -r - 80 || p.y > CONFIG.viewHeight + r + 80) return;
  const grad = ctx.createRadialGradient(
    p.x - r * 0.35, p.y - r * 0.4, r * 0.1,
    p.x, p.y, r,
  );
  grad.addColorStop(0, planet.light);
  grad.addColorStop(0.55, planet.base);
  grad.addColorStop(1, '#05070f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  if (planet.bands) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = planet.light;
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(p.x - r, p.y + i * r * 0.32 + Math.sin(time * 0.2 + i) * 2, r * 2, r * 0.14);
    }
    ctx.restore();
  }
  if (planet.kind === 'barren' || planet.kind === 'ice') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    const craters = [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.4, -0.35, 0.09], [-0.05, 0.35, 0.13]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(p.x + cx * r, p.y + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (planet.ringed) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.75)';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Rim light so the sphere reads at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Name + charted mark, only when the label sits inside the frame.
  const labelY = p.y + r + 22;
  if (labels && labelY > 12 && labelY + 18 < CONFIG.viewHeight && p.x > 70 && p.x < CONFIG.viewWidth - 70) {
    ctx.fillStyle = planet.scanned ? PALETTE.gold : PALETTE.text;
    ctx.font = `600 ${Math.max(13, 15 * camera.zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(planet.scanned ? `✓ ${planet.name}` : planet.name, p.x, labelY);
    if (!planet.scanned && camera.zoom > 0.5) {
      ctx.fillStyle = PALETTE.dimText;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('unscanned', p.x, labelY + 16);
    }
  }
}

/** The home station: a ring with docking arms and a beacon light. */
export function drawStation(ctx, camera, station, time, labels = true) {
  const p = worldToScreen(camera, station.x, station.y);
  const r = station.radius * camera.zoom;
  ctx.strokeStyle = '#9fb8dd';
  ctx.lineWidth = Math.max(2, 5 * camera.zoom);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5a7396';
  ctx.lineWidth = Math.max(1.5, 3 * camera.zoom);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + time * 0.08;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * r * 0.62, p.y + Math.sin(a) * r * 0.62);
    ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    ctx.stroke();
  }
  const blink = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255, 200, 87, ${0.4 + blink * 0.6})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4 + blink * 2, 0, Math.PI * 2);
  ctx.fill();
  const labelY = p.y + r + 22;
  if (labels && labelY > 12 && labelY + 18 < CONFIG.viewHeight && p.x > 120 && p.x < CONFIG.viewWidth - 120) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 ${Math.max(13, 15 * camera.zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(station.name, p.x, labelY);
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('dock here to refuel — bring the survey home', p.x, labelY + 16);
  }
}

/** Anomalies and comets: pulsing markers that beg to be scanned. */
export function drawSiteMarker(ctx, camera, site, time, labels = true) {
  const p = worldToScreen(camera, site.x, site.y);
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  const color = site.kind === 'comet' ? '#9fd8ff' : '#ff9de2';
  const r = (site.scanned ? 16 : 22 + pulse * 6) * camera.zoom;
  ctx.strokeStyle = site.scanned ? 'rgba(255,200,87,0.7)' : color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = site.scanned ? PALETTE.gold : color;
  const s = 7 * camera.zoom;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.restore();
  if (site.scanProgress > 0 && site.scanProgress < 1) {
    ctx.strokeStyle = PALETTE.scan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 10, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
  const labelY = p.y - r - 12;
  if (labels && labelY > 12 && p.x > 80 && p.x < CONFIG.viewWidth - 80) {
    ctx.fillStyle = site.scanned ? PALETTE.gold : PALETTE.text;
    ctx.font = `600 ${Math.max(13, 14 * camera.zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(site.scanned ? `✓ ${site.name}` : site.name, p.x, labelY);
  }
}

/** The survey ship: a dart silhouette with a visible engine flame and drift trail. */
export function drawShip(ctx, camera, ship, trail) {
  const p = worldToScreen(camera, ship.x, ship.y);
  // Drift trail: the last seconds of flight, fading behind the hull.
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const tp = worldToScreen(camera, t.x, t.y);
    ctx.globalAlpha = (i / trail.length) * 0.35;
    ctx.fillStyle = '#7be9ff';
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, 2.5 * camera.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  const s = 15 * camera.zoom;
  if (ship.thrusting && ship.flame > 0.05) {
    const flameLen = s * (1.1 + ship.flame * 1.1 + Math.random() * 0.35);
    const grad = ctx.createLinearGradient(0, s * 0.8, 0, s * 0.8 + flameLen);
    grad.addColorStop(0, '#ffe9a8');
    grad.addColorStop(0.5, '#ff8c42');
    grad.addColorStop(1, 'rgba(255, 92, 42, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, s * 0.75);
    ctx.lineTo(0, s * 0.8 + flameLen);
    ctx.lineTo(s * 0.34, s * 0.75);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f1ff';
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.35);
  ctx.lineTo(s * 0.85, s * 0.9);
  ctx.lineTo(s * 0.28, s * 0.45);
  ctx.lineTo(-s * 0.28, s * 0.45);
  ctx.lineTo(-s * 0.85, s * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7be9ff';
  ctx.beginPath();
  ctx.arc(0, -s * 0.35, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ship label.
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(SHIP_NAME, p.x, p.y + 30);
}

/** The dotted route line to the autopilot's target. */
export function drawRouteLine(ctx, camera, ship, target) {
  if (!target) return;
  const a = worldToScreen(camera, ship.x, ship.y);
  const b = worldToScreen(camera, target.x, target.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(123, 233, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

/** The top-left mission panel: fuel, data quota, ore, bio, storm clock. */
export function drawHud(ctx, resources, stormSecondsLeft, speed, state) {
  const x = 16;
  const y = 16;
  drawPanel(ctx, x, y, 300, 132);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`${SECTOR_NAME}  ·  ${SHIP_NAME}`, x + 14, y + 26);
  // Fuel bar.
  const fuelFrac = resources.fuel / 100;
  ctx.fillStyle = '#16233d';
  roundRect(ctx, x + 14, y + 38, 200, 16, 8);
  ctx.fill();
  ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.fuel;
  if (fuelFrac > 0) {
    roundRect(ctx, x + 14, y + 38, 200 * fuelFrac, 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`FUEL ${Math.ceil(resources.fuel)}`, x + 222, y + 51);
  // Data quota.
  ctx.fillStyle = '#16233d';
  roundRect(ctx, x + 14, y + 62, 200, 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.data;
  const dataFrac = Math.min(1, resources.data / 100);
  if (dataFrac > 0) {
    roundRect(ctx, x + 14, y + 62, 200 * dataFrac, 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`DATA ${resources.data}/100`, x + 222, y + 75);
  // Ore, bio, speed, storm.
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ore;
  ctx.fillText(`◆ ORE ${resources.ore}`, x + 14, y + 102);
  ctx.fillStyle = PALETTE.bio;
  ctx.fillText(`❖ BIO ${resources.bio}`, x + 108, y + 102);
  const stormMin = Math.floor(Math.max(0, stormSecondsLeft) / 60);
  const stormSec = Math.floor(Math.max(0, stormSecondsLeft) % 60);
  const stormText = `STORM ${String(stormMin).padStart(2, '0')}:${String(stormSec).padStart(2, '0')}`;
  ctx.fillStyle = stormSecondsLeft < CONFIG.stormWarningSeconds ? '#ff8a7a' : PALETTE.dimText;
  ctx.fillText(stormText, x + 200, y + 102);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`speed ${Math.round(speed)} kn`, x + 14, y + 122);
  ctx.fillText(quotaMet(resources) ? 'QUOTA MET — dock at Hearthgate!' : 'chart 100 DATA, then dock home', x + 108, y + 122);
}

/** The minimap: the whole sector, the ship, and every site worth reaching. */
export function drawMinimap(ctx, sector, ship, camera) {
  const w = 216;
  const h = 154;
  const x = CONFIG.viewWidth - w - 16;
  const y = 16;
  drawPanel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 10, y + 18);
  const sx = (wx) => x + 10 + (wx / CONFIG.worldWidth) * (w - 20);
  const sy = (wy) => y + 26 + (wy / CONFIG.worldHeight) * (h - 36);
  for (const planet of sector.planets) {
    ctx.fillStyle = planet.scanned ? PALETTE.gold : planet.base;
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.scanned ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const site of sector.anomalies) {
    if (site.revealed === false) continue;
    ctx.fillStyle = site.scanned ? PALETTE.gold : '#ff9de2';
    ctx.fillRect(sx(site.x) - 3, sy(site.y) - 3, 6, 6);
  }
  for (const site of sector.comets) {
    ctx.fillStyle = site.scanned ? PALETTE.gold : '#9fd8ff';
    ctx.fillRect(sx(site.x) - 3, sy(site.y) - 3, 6, 6);
  }
  ctx.fillStyle = '#9fb8dd';
  ctx.beginPath();
  ctx.arc(sx(sector.station.x), sy(sector.station.y), 5, 0, Math.PI * 2);
  ctx.fill();
  // View rectangle + ship.
  const vx = x + 10 + ((camera.x - CONFIG.viewWidth / camera.zoom / 2) / CONFIG.worldWidth) * (w - 20);
  const vy = y + 26 + ((camera.y - CONFIG.viewHeight / camera.zoom / 2) / CONFIG.worldHeight) * (h - 36);
  const vw = (CONFIG.viewWidth / camera.zoom / CONFIG.worldWidth) * (w - 20);
  const vh = (CONFIG.viewHeight / camera.zoom / CONFIG.worldHeight) * (h - 36);
  ctx.strokeStyle = 'rgba(220, 233, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(vx, vy, vw, vh);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 4, 0, Math.PI * 2);
  ctx.fill();
}

/** The discovery log: the right-hand journal of what the survey found. */
export function drawLogPanel(ctx, log) {
  const w = 300;
  const h = 210;
  const x = CONFIG.viewWidth - w - 16;
  const y = 186;
  drawPanel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 14, y + 26);
  ctx.font = '13px system-ui, sans-serif';
  let lineY = y + 50;
  for (const entry of log.entries) {
    ctx.fillStyle = '#5a7396';
    ctx.fillText(entry.stamp, x + 14, lineY);
    ctx.fillStyle = entry.kind === 'discovery' ? PALETTE.banner
      : entry.kind === 'warning' ? '#ff8a7a'
      : entry.kind === 'good' ? PALETTE.bio : PALETTE.text;
    wrapText(ctx, entry.text, x + 58, lineY, w - 72, 16);
    lineY += 26;
  }
  if (log.entries.length === 0) {
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('Nothing charted yet — fly to a site and scan it.', x + 14, lineY);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, ly);
}

/** The bottom hint bar: what to press, and the big SCAN button. */
export function drawControlsBar(ctx, scanning, nearestSite) {
  const y = CONFIG.viewHeight - 52;
  drawPanel(ctx, 16, y, 560, 36);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — thrust    ·    click a planet — set course    ·    E — scan    ·    P — pause    ·    M — mute', 30, y + 23);
  // SCAN button (also clickable).
  const bx = CONFIG.viewWidth - 216;
  const by = CONFIG.viewHeight - 56;
  const active = nearestSite && !nearestSite.scanned;
  ctx.fillStyle = active ? (scanning ? '#2e7d8a' : '#1d5a7a') : '#22304a';
  ctx.strokeStyle = active ? PALETTE.scan : '#3a4a66';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, 200, 44, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = active ? '#ffffff' : PALETTE.dimText;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(scanning ? 'SCANNING…' : '◉  SCAN  [E]', bx + 100, by + 28);
  return { x: bx, y: by, w: 200, h: 44 };
}

/** A big centre banner when a discovery lands. */
export function drawBanner(ctx, banner) {
  if (!banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, banner.alpha);
  const w = 640;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = 150;
  drawPanel(ctx, x, y, w, 86);
  ctx.fillStyle = PALETTE.banner;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, CONFIG.viewWidth / 2, y + 36);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(banner.sub, CONFIG.viewWidth / 2, y + 64);
  ctx.restore();
}

/** A red vignette as the storm closes in. */
export function drawStormWarning(ctx, stormSecondsLeft) {
  if (stormSecondsLeft >= CONFIG.stormWarningSeconds) return;
  const pulse = 0.10 + 0.08 * Math.sin(Date.now() / 240);
  const grad = ctx.createRadialGradient(
    CONFIG.viewWidth / 2, CONFIG.viewHeight / 2, CONFIG.viewHeight * 0.32,
    CONFIG.viewWidth / 2, CONFIG.viewHeight / 2, CONFIG.viewHeight * 0.75,
  );
  grad.addColorStop(0, 'rgba(255, 40, 40, 0)');
  grad.addColorStop(1, `rgba(255, 40, 40, ${pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ SOLAR STORM APPROACHING — finish the survey and dock!', CONFIG.viewWidth / 2, 108);
}

/** The title screen: the game over a zoomed-out sector map. */
export function drawTitleScreen(ctx, sector, camera, time) {
  drawBackdrop(ctx, camera, sector, time);
  for (const planet of sector.planets) drawPlanet(ctx, camera, planet, time, false);
  drawStation(ctx, camera, sector.station, time, false);
  for (const site of sector.anomalies) {
    if (site.revealed === false) continue;
    drawSiteMarker(ctx, camera, site, time, false);
  }
  for (const site of sector.comets) drawSiteMarker(ctx, camera, site, time, false);
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = '800 76px system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, CONFIG.viewWidth / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(GAME_SUBTITLE, CONFIG.viewWidth / 2, 292);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Chart 100 DATA across the Pale Reach, then bring it home before the storm.', CONFIG.viewWidth / 2, 340);
  ctx.fillText('Fuel is life. Distance pays. The beacon knows where the far sites hide.', CONFIG.viewWidth / 2, 366);
  const blink = 0.55 + 0.45 * Math.sin(time * 2.5);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('— click or press ENTER to launch —', CONFIG.viewWidth / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows thrust  ·  click a planet to set course  ·  E scans a site  ·  dock at Hearthgate to refuel', CONFIG.viewWidth / 2, 500);
  ctx.fillText('8 planets  ·  3 anomalies  ·  2 comets  ·  1 storm on the way', CONFIG.viewWidth / 2, 524);
}

/** The end screen: victory or loss, with the mission tally. */
export function drawEndScreen(ctx, outcome, resources, score, secondsLeft, reason) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  const won = outcome === 'victory';
  ctx.fillStyle = won ? PALETTE.banner : '#ff8a7a';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION LOST', CONFIG.viewWidth / 2, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(reason, CONFIG.viewWidth / 2, 284);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.data;
  ctx.fillText(`DATA ${resources.data}   ◆ ORE ${resources.ore}   ❖ BIO ${resources.bio}`, CONFIG.viewWidth / 2, 340);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`MISSION SCORE  ${score}`, CONFIG.viewWidth / 2, 384);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`storm clock: ${Math.max(0, Math.floor(secondsLeft))}s left  ·  sites charted: ${resources.scannedCount}`, CONFIG.viewWidth / 2, 420);
  const blink = 0.55 + 0.45 * Math.sin(Date.now() / 400);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('— press R to fly again —', CONFIG.viewWidth / 2, 480);
  ctx.globalAlpha = 1;
}
