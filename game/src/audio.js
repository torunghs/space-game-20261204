// LUMEN DRIFT — sound.
// One job: every sound the game makes, synthesized live with WebAudio.
// No audio files: oscillators, noise and envelopes, written for this game.

/** Build the sound kit. Nothing starts until the player first interacts. */
export function createAudio() {
  return {
    context: null,
    master: null,
    thrustNodes: null,
    muted: false,
    droneStarted: false,
  };
}

/** Create the context on first gesture; safe to call before any sound. */
export function ensureAudio(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return true;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    audio.context = new Ctor();
    audio.master = audio.context.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(audio.context.destination);
    return true;
  } catch {
    return false;
  }
}

/** Mute or unmute everything at once. */
export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

/** A short tone with a shaped envelope: the atom every effect is built from. */
function blip(audio, { type, from, to, seconds, volume, delay = 0 }) {
  if (!audio.context || !audio.master) return;
  const t0 = audio.context.currentTime + delay;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

/** The scan's answering ping, rising as the ring fills. */
export function playScanPing(audio, progress) {
  blip(audio, { type: 'sine', from: 620 + progress * 420, to: 940 + progress * 500, seconds: 0.16, volume: 0.16 });
}

/** A discovery lands: a small rising arpeggio, the game's happiest sound. */
export function playDiscoveryChime(audio) {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    blip(audio, { type: 'triangle', from: freq, seconds: 0.5, volume: 0.16, delay: i * 0.09 });
  });
}

/** A soft click for buttons and docking. */
export function playClick(audio) {
  blip(audio, { type: 'square', from: 880, to: 660, seconds: 0.07, volume: 0.08 });
}

/** A low alarm when fuel runs low or the storm closes in. */
export function playAlarm(audio) {
  blip(audio, { type: 'sawtooth', from: 220, to: 180, seconds: 0.35, volume: 0.12 });
  blip(audio, { type: 'sawtooth', from: 220, to: 180, seconds: 0.35, volume: 0.12, delay: 0.4 });
}

/** The dock's clunk and the tank refilling. */
export function playDock(audio) {
  blip(audio, { type: 'sine', from: 180, to: 90, seconds: 0.25, volume: 0.2 });
  blip(audio, { type: 'sine', from: 440, to: 880, seconds: 0.4, volume: 0.1, delay: 0.2 });
}

/** The engine's hum while thrusting: a filtered sawtooth that follows the burn. */
export function setThrustHum(audio, on) {
  if (!audio.context || !audio.master) return;
  if (on && !audio.thrustNodes) {
    const osc = audio.context.createOscillator();
    const filter = audio.context.createBiquadFilter();
    const gain = audio.context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 68;
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    gain.gain.value = 0.05;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    osc.start();
    audio.thrustNodes = { osc, gain };
  } else if (!on && audio.thrustNodes) {
    try { audio.thrustNodes.osc.stop(); } catch { /* already stopped */ }
    audio.thrustNodes.gain.disconnect();
    audio.thrustNodes = null;
  }
}

/** The ambient drone: two slow detuned sines under everything, started once. */
export function startAmbientDrone(audio) {
  if (!audio.context || !audio.master || audio.droneStarted) return;
  audio.droneStarted = true;
  [55, 55.7, 110.3].forEach((freq) => {
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.018;
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start();
  });
}
