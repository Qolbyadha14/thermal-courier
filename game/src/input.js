// Keyboard and mouse flight controls. Hold to climb (in a thermal),
// release to dive, bank with arrows or mouse position, Shift airbrake.
// One hand is enough: the mouse alone banks, holding the button climbs.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0.5, down: false, active: false };
  const input = { bank: 0, pitch: 0, brake: false, launch: false, mute: false };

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

  input.poll = () => {
    let bank = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) bank -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) bank += 1;
    if (bank === 0 && mouse.active) {
      bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
      if (Math.abs(bank) < 0.08) bank = 0;
    }
    let pitch = 0;
    if (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Space') || mouse.down) pitch = 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) pitch = -1;
    input.bank = bank;
    input.pitch = pitch;
    input.brake = keys.has('ShiftLeft') || keys.has('ShiftRight');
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
