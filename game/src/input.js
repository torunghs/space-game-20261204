// LUMEN DRIFT — input.
// One job: read the keyboard and the mouse, and hand the game clean intents
// (a thrust direction, a click in canvas space, a pressed key).

/** Listen on the canvas and the window; call pollInput each frame. */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    clickX: null,
    clickY: null,
    justPressed: new Set(),
    canvas,
  };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.justPressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseX = input.clickX;
    input.mouseY = input.clickY;
  });
  return input;
}

/** True while a key is held down. */
export function keyDown(input, key) {
  return input.keys.has(key);
}

/** True once, on the frame the key went down. */
export function keyPressed(input, key) {
  return input.justPressed.has(key);
}

/** The thrust direction from WASD or the arrow keys, or null when idle. */
export function thrustDirection(input) {
  let x = 0;
  let y = 0;
  if (keyDown(input, 'a') || keyDown(input, 'arrowleft')) x -= 1;
  if (keyDown(input, 'd') || keyDown(input, 'arrowright')) x += 1;
  if (keyDown(input, 'w') || keyDown(input, 'arrowup')) y -= 1;
  if (keyDown(input, 's') || keyDown(input, 'arrowdown')) y += 1;
  if (x === 0 && y === 0) return null;
  const mag = Math.hypot(x, y);
  return { x: x / mag, y: y / mag };
}

/** Take this frame's click (if any) and clear it, so one click fires once. */
export function takeClick(input) {
  if (input.clickX === null) return null;
  const click = { x: input.clickX, y: input.clickY };
  input.clickX = null;
  input.clickY = null;
  return click;
}

/** Clear the per-frame pressed set; call at the end of each frame. */
export function endFrameInput(input) {
  input.justPressed.clear();
}
