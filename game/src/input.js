// Keyboard + mouse controls: collective, coastwise, lateral, winch.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, down: false, seen: false };
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', () => { mouse.down = true; });
  addEventListener('pointerup', () => { mouse.down = false; });

  return {
    keys,
    read() {
      const axis = (neg, pos) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
      const input = {
        collective: axis('KeyS', 'KeyW') + axis('ArrowDown', 'ArrowUp'),
        forward: axis('ArrowLeft', 'ArrowRight'),
        lateral: axis('KeyA', 'KeyD'),
        winch: axis('KeyQ', 'KeyE') + (keys.has('Space') ? 1 : 0),
      };
      if (mouse.seen && !keys.size) {
        input.lateral = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.4));
        input.collective = Math.max(-1, Math.min(1, (0.5 - mouse.y) * 2.4));
        if (mouse.down) input.winch = 1;
      }
      for (const k of Object.keys(input)) {
        input[k] = Math.max(-1, Math.min(1, input[k]));
      }
      return input;
    },
  };
}
