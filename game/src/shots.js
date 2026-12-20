// Staged screenshot scenes (?shot=cover|title|pad|storm): real game
// state posed at the tense moments, rendered by the game's own code.
export function stageShot(state, name) {
  const h = state.heli;
  state.phase = 'flying';
  if (name === 'title') {
    state.phase = 'title';
    h.s = 520; h.lat = 4; h.alt = 86; h.vs = 16;
    state.winch.len = 30;
    state.winch.angle = 0.18;
  } else if (name === 'pad') {
    // Delivering Jonas to the lighthouse pad, cable short, load aboard.
    state.mission = 1;
    state.rescuedTotal = 1;
    state.score = 1450;
    const jonas = state.coast.climbers[1];
    jonas.state = 'carrying';
    state.coast.climbers[0].state = 'rescued';
    state.winch.carrying = jonas;
    h.s = 1490; h.lat = -2; h.alt = 58; h.vs = 6; h.fuel = 61;
    state.winch.len = 24;
    state.winch.angle = -0.12;
    state.events = ['Jonas aboard — ease her onto the H'];
  } else if (name === 'storm') {
    // Mission 3: high ledge, storm push, stretcher swinging to Tomas.
    state.mission = 2;
    state.rescuedTotal = 3;
    state.score = 3100;
    state.time = 4.5;
    for (let i = 0; i < 3; i += 1) state.coast.climbers[i].state = 'rescued';
    h.s = 2385; h.lat = 12; h.alt = 128; h.vs = 3; h.vlat = -4;
    h.fuel = 34; h.hull = 72;
    state.winch.len = 44;
    state.winch.angle = 0.42;
    state.events = ['STORM PUSH — stretcher swinging to Tomas'];
  } else {
    // Cover: stretcher swinging down to Mara on her ledge, gust starting.
    state.mission = 0;
    state.score = 0;
    state.time = 9;
    h.s = 545; h.lat = 10; h.alt = 100; h.vs = 2; h.vlat = -2;
    h.fuel = 82;
    state.winch.len = 42;
    state.winch.angle = 0.35;
    state.events = ['Lowering to Mara — hold her steady'];
  }
  return state;
}
