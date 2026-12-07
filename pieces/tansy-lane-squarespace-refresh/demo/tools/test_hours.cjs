// Runs the hours script against fixed times. node tools/test_hours.cjs
const { message } = require("../kit/hours.js");
const cases = [
  // [UTC time, expected]  New York is UTC-5 in winter, UTC-4 in summer
  ["2026-12-08T13:30:00Z", "Opens today at 9 AM."],                                        // Tue 8:30
  ["2026-12-08T15:00:00Z", "Open now until 6 PM. Order by 2 PM for same-day pickup."],     // Tue 10:00
  ["2026-12-08T19:30:00Z", "Open now until 6 PM. Orders placed now are ready tomorrow."],  // Tue 14:30
  ["2026-12-08T23:30:00Z", "Closed now. Opens tomorrow at 9 AM."],                         // Tue 18:30
  ["2026-12-12T18:00:00Z", "Open now until 4 PM. Orders placed now are ready tomorrow."],  // Sat 13:00
  ["2026-12-13T20:00:00Z", "Closed now. Opens Tuesday at 9 AM."],                          // Sun 15:00, Mon closed
  ["2026-12-14T15:00:00Z", "Closed now. Opens tomorrow at 9 AM."],                         // Mon
  ["2026-12-24T15:00:00Z", "Open now until 1 PM. Order by 11 AM for same-day pickup."],    // Christmas Eve
  ["2026-12-24T19:00:00Z", "Closed now. Opens Sunday at 10 AM."],                          // Thu 14:00, 25 and 26 closed
  ["2027-02-14T13:30:00Z", "Open now until 5 PM. Order by 3 PM for same-day pickup."],     // Valentine's Sun 8:30
  ["2027-06-08T13:30:00Z", "Open now until 6 PM. Order by 2 PM for same-day pickup."],     // Tue 9:30 EDT
  ["2026-12-31T23:30:00Z", "Closed now. Opens Saturday at 9 AM."],                         // Thu 18:30, Jan 1 closed
];
let fail = 0;
for (const [t, want] of cases) {
  const got = message(new Date(t));
  const ok = got === want;
  if (!ok) fail++;
  console.log((ok ? "pass" : "FAIL") + "  " + t + "  " + got + (ok ? "" : "   (wanted: " + want + ")"));
}
console.log(`${cases.length - fail}/${cases.length} hours cases pass`);
process.exit(fail ? 1 : 0);
