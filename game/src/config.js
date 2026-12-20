// Winch Over Blackcliff — tuning for the helicopter cliff rescue.
export const CONFIG = {
  coastLength: 3400,        // metres of cliff coast, south to north
  cliffLat: 46,             // lateral metres where the rock face starts
  cliffTop: 118,            // altitude of the clifftop grass, metres
  seaLevel: 0,
  maxSpeed: 38,             // m/s forward along the coast
  maxClimb: 11,             // m/s collective climb
  maxLateral: 14,           // m/s sideways toward sea or cliff
  winchMax: 62,             // metres of cable
  winchRate: 9,             // m/s cable in or out
  attachRadius: 15,         // stretcher must get this close to a climber
  attachSpeed: 7,           // and the helicopter this slow, to hook on
  padRadius: 20,            // helipad delivery / landing radius
  fuelBurnHover: 0.2,       // %/s holding a hover
  fuelBurnFast: 0.5,        // extra %/s at full forward speed
  gustMission: [1.5, 6.5, 10.5], // peak crosswind per mission, m/s
  hullCliffHit: 34,         // hull lost brushing the rock face
  scoreRescue: 400,
  scoreGentle: 150,         // bonus for a soft pad delivery
};
