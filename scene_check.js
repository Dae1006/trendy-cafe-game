// scene_check.js — Automated test for cafe_scene_v13 (T01/T02/T03 verification)
// Run: node scene_check.js
// Simulates browser DOM minimally, loads the scene, checks mount + venue switching + pause.
"use strict";
const fs = require("fs");
const path = require("path");

const DIR = __dirname;

// ── Minimal DOM/browser stubs ────────────────────────────────
const listeners = {};
global.window = global;
global.document = {
  readyState: "complete",
  getElementById(id) {
    if (id === "cafe-canvas") return canvasEl;
    return null;
  },
  createElement(tag) {
    if (tag === "canvas") return makeCanvas();
    return { style: {}, appendChild() {}, remove() {} };
  },
  addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
  removeEventListener() {},
  body: { appendChild() {} },
  querySelectorAll() { return []; }
};
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
global.cancelAnimationFrame = () => {};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.setTimeout = setTimeout;
global.setInterval = () => 0;
global.alert = () => {};
global.confirm = () => false;

const rafQueue = [];
function makeCanvas() {
  return {
    width: 0, height: 0, style: {},
    getContext() { return ctx2d; },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 480, height: 344 }; }
  };
}
const ctx2d = new Proxy({}, {
  get(t, prop) {
    if (prop === "createLinearGradient") return () => ({ addColorStop() {} });
    if (prop === "measureText") return () => ({ width: 10 });
    return () => {};
  },
  set() { return true; }
});
const canvasEl = makeCanvas();

// ── Load scripts in index.html order (kept files only) ───────
function loadScript(file) {
  const code = fs.readFileSync(path.join(DIR, file), "utf8");
  // eslint-disable-next-line no-new-func
  const fn = new Function(code);
  fn.call(global);
}

const errors = [];
const origError = console.error;
console.error = (...args) => { errors.push(args.join(" ")); origError(...args); };

try {
  loadScript("weather.js");
  loadScript("cafe_scene_v13.js");
  loadScript("audio.js");
} catch (e) {
  errors.push("LOAD ERROR: " + e.message);
}

// Run pending RAF frames a few times to exercise the loop
function pumpFrames(n) {
  for (let i = 0; i < n; i++) {
    const q = rafQueue.splice(0, rafQueue.length);
    q.forEach(fn => { try { fn(performance.now()); } catch (e) { errors.push("RAF ERROR: " + e.message); } });
  }
}

// ── Assertions ────────────────────────────────────────────────
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("  PASS: " + name); }
  else { fail++; console.log("  FAIL: " + name); }
}

console.log("=== scene_check.js (cafe_scene_v13) ===");

// 1. Scene mounted
check("window.cafeSceneV13 exists", typeof global.cafeSceneV13 === "object");
check("window.cafeSceneV11 compat exists", typeof global.cafeSceneV11 === "object");
check("canvas mounted", canvasEl.width === 480 && canvasEl.height === 344);

// 2. Pump frames without errors
pumpFrames(5);
check("frames run without errors", errors.length === 0);

// 3. Venue switching via G.venueLevel
global.G = { venueLevel: 0, coins: 2000, lv: 1, orders: [], staff: [], trendItems: [], equipment: {}, unlockedMenu: ["coffee"], xp: 0, rep: 50, repStars: 0 };
for (let lv = 0; lv <= 3; lv++) {
  G.venueLevel = lv;
  pumpFrames(2);
  check("venue " + lv + " renders without errors", errors.length === 0);
}

// 4. setVenue API — note: the loop syncs venue from G.venueLevel every frame,
// so setVenue alone is transient. Verify both paths:
try {
  cafeSceneV13.setVenue(2);
  pumpFrames(1); // loop syncs back to G.venueLevel (0) — expected
  check("setVenue() callable without errors", errors.length === 0);
  G.venueLevel = 2;
  pumpFrames(2);
  check("G.venueLevel=2 reflected in scene", errors.length === 0 && cafeSceneV13.getVenue() === 2);
} catch (e) {
  check("setVenue/G.venueLevel sync: " + e.message, false);
}

// 5. Pause: gamePaused freezes loop, no errors
global.gamePaused = true;
pumpFrames(5);
check("paused frames produce no errors", errors.length === 0);
global.gamePaused = false;
pumpFrames(3);
check("resume after pause works", errors.length === 0);

// 6. destroy() cleanup
try {
  cafeSceneV13.destroy();
  check("destroy() clean", true);
} catch (e) {
  check("destroy() clean", false);
}

// 7. weatherSystem still loadable (T03 keeps it)
check("window.weatherSystem exists", typeof global.weatherSystem === "object");
check("weatherSystem.forceWeather exists", typeof (global.weatherSystem || {}).forceWeather === "function");
check("window.audioSystem exists", typeof global.audioSystem === "object");

console.log("\n=== RESULT: " + pass + " passed, " + fail + " failed ===");
process.exit(fail > 0 ? 1 : 0);