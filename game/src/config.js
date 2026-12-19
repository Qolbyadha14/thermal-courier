// Thermal Courier — tuning constants. One place for every number the
// physics core, the renderer and the bot simulation all agree on.
export const CONFIG = {
  startAltitude: 118,        // metres above the valley floor
  startSpeed: 104,           // km/h, a comfortable glider trim
  minSpeed: 46,
  maxSpeed: 178,
  stallSpeed: 62,            // below this the nose drops and lift fades
  trimSpeed: 102,            // speed the glider settles toward hands-off
  sinkRate: 1.1,            // m/s lost in still air at trim
  thermalLift: 9.2,          // m/s of rising air inside a thermal column
  thermalHalfWidth: 20,      // metres either side of a column centre
  thermalSpacing: 380,       // metres between thermal columns
  gateSpacing: 238,          // metres between parcel rings
  gateRadius: 19,            // metres; thread the ring to deliver
  fragileRadius: 12,         // the ring shrinks for a fragile parcel
  valleyHalfWidth: 72,       // metres of flyable valley either side
  daylightStart: 42,         // seconds of dusk left at launch
  daylightPerParcel: 5,      // seconds a delivery buys back
  hullStart: 100,
  scrapeDamage: 16,          // hull lost clipping a terrace bank
  parcelScore: 120,
  fragileScore: 320,
  winParcels: 10,            // deliver this many and the route is flown
};

// Bot-simulated balance (60 seeded runs, test script beside the repo):
// median run ~72 s, average ~5 parcels, a clean route wins before dark.
