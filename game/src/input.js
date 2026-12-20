// Keyboard and mouse flight controls for a powered crop-duster:
//   W / S or mouse wheel   throttle lever up / down
//   ArrowUp / ArrowDown    pitch (climb / descend)
//   ArrowLeft / ArrowRight or A / D, or mouse position   bank
//   SPACE (or hold mouse)  spray booms on
//   M mute, ENTER launch
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0.5, down: false, active: false };
  let wheelThrottle = null; // set by wheel, consumed by poll
  let wheelBase = null;
  const input = {
    bank: 0, pitch: 0, throttleDelta: 0, throttleSet: null,
    spray: false, launch: false, mute: false,
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Enter') input.launch = true;
    if (e.code === 'KeyM') input.mute = true;
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.active = true;
  });
  canvas.addEventListener('mousedown', () => { mouse.down = true; input.launch = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    // The wheel moves the same lever W/S move; main.js seeds wheelBase
    // with the current throttle so the two never fight.
    if (wheelBase === null) return;
    wheelThrottle = Math.max(0, Math.min(1, wheelBase - Math.sign(e.deltaY) * 0.07));
    wheelBase = wheelThrottle;
  }, { passive: false });

  // Poll once per frame; currentThrottle seeds the wheel lever.
  input.poll = (currentThrottle) => {
    if (wheelThrottle === null) wheelBase = currentThrottle;
    let bank = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) bank -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) bank += 1;
    if (bank === 0 && mouse.active) {
      bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
      if (Math.abs(bank) < 0.08) bank = 0;
    }
    let pitch = 0;
    if (keys.has('ArrowUp')) pitch = 1;
    if (keys.has('ArrowDown')) pitch = -1;
    input.bank = bank;
    input.pitch = pitch;
    input.throttleDelta =
      (keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) +
      (keys.has('KeyS') || keys.has('ControlLeft') || keys.has('ControlRight') ? -1 : 0);
    input.throttleSet = wheelThrottle;
    wheelThrottle = null;
    input.spray = keys.has('Space') || mouse.down;
    return input;
  };
  input.consumeLaunch = () => {
    const v = input.launch;
    input.launch = false;
    return v;
  };
  input.consumeMute = () => {
    const v = input.mute;
    input.mute = false;
    return v;
  };
  return input;
}
