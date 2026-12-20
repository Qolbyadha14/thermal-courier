// Paddy Duster — tuning constants. One place for every number the
// physics core, the renderer and the bot simulation all agree on.
// A powered crop-duster over terraced paddies in clear morning light:
// throttle and fuel are decisions, spray only counts low over a marked
// plot, crosswind gusts push you sideways, and the grass strip is how
// you refill, repair, and finally get home.
export const CONFIG = {
  startAltitude: 52,         // metres above the valley floor
  startSpeed: 126,           // km/h at launch, already flying
  startThrottle: 0.62,       // 0 idle .. 1 full power
  minSpeed: 42,
  maxSpeed: 196,
  stallSpeed: 74,            // below this the wing stops flying
  cruiseSpeed: 150,          // km/h the bot and the gauges call cruise
  fuelStart: 100,            // percent; burns faster at full throttle
  fuelIdleBurn: 0.30,        // percent per second at idle
  fuelFullBurn: 1.45,        // percent per second at full throttle
  tankStart: 100,            // spray tank, percent
  sprayDrain: 7.5,           // tank percent per second while spraying
  coverageRate: 46,          // plot coverage percent per second, low + on plot
  coverageDone: 75,          // coverage percent that counts a plot sprayed
  sprayMaxAgl: 30,           // spray only counts at or below this height
  sprayMinAgl: 3,            // ... and above the crop itself
  plotLength: 160,           // metres of marked paddy per plot
  plotHalfWidth: 27,         // metres either side of the plot centreline
  winPlots: 8,               // spray this many, then land to win
  totalPlots: 10,            // plots laid out (two spare for a missed pass)
  valleyHalfWidth: 80,       // metres of flyable valley either side
  hullStart: 100,
  scrapeDamage: 14,          // hull lost clipping a terrace bank
  plotScore: 220,
  landingScore: 150,
  villageFine: 150,          // score fine for spraying over the huts
  landingMaxSpeed: 134,      // km/h; faster than this you cannot touch down
  courseEnd: 5200,           // metres; fly past the valley and the day is lost
};

// Bot-simulated balance (60 seeded runs, test script beside the repo):
// median run 89.8 s, 8.0 plots, 2.0 landings (refill + home), wins
// 60/60 with no village fines. A human flies slower and sprays longer,
// so the tank forces the mission-3 refill landing for real.
