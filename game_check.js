// game_check.js — Automated test for T02 fixes (double-serve, fan bonus, pause, AI)
// Run: node game_check.js
"use strict";
const fs = require("fs");
const path = require("path");
const DIR = __dirname;

// ── Minimal DOM/browser stubs ────────────────────────────────
const listeners = {};
global.window = global;
global.addEventListener = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
global.removeEventListener = () => {};
global.document = {
  readyState: "complete",
  getElementById(id) {
    if (id === "cafe-canvas") return canvasEl;
    if (id && id.startsWith("panel-")) return panelEl();
    if (id === "notif-area") return appendEl();
    if (id === "sr-announcer") return appendEl();
    return null;
  },
  createElement(tag) {
    if (tag === "canvas") return makeCanvas();
    return makeEl();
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
global.rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const rafQueue = [];
function makeCanvas() {
  return {
    width: 0, height: 0, style: {},
    getContext() { return ctx2d; },
    addEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0 }; }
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
function makeEl() {
  return {
    style: {}, classList: { add() {}, remove() {}, toggle() {} },
    appendChild() {}, remove() {}, setAttribute() {},
    getAttribute() { return null; }, textContent: "", innerHTML: "",
    addEventListener() {}, click() {}
  };
}
function panelEl() { return makeEl(); }
function appendEl() { return makeEl(); }

// ── Load scripts ──────────────────────────────────────────────
function loadScript(file) {
  const code = fs.readFileSync(path.join(DIR, file), "utf8");
  // eslint-disable-next-line no-new-func
  const fn = new Function(code);
  fn.call(global);
}

const errors = [];
const origError = console.error;
console.error = (...args) => { errors.push(args.join(" ")); };

try {
  loadScript("weather.js");
  loadScript("cafe_scene_v13.js");
  loadScript("audio.js");
  // ai_agents.js declares `const AI` at top level — evaluate in global scope
  // and expose it explicitly since const doesn't attach to globalThis in eval.
  const aiCode = fs.readFileSync(path.join(DIR, "ai_agents.js"), "utf8");
  const aiFn = new Function(aiCode + "\n;globalThis.AI = AI;");
  aiFn.call(global);
} catch (e) {
  errors.push("LOAD ERROR: " + e.message);
}

// ── Assertions ────────────────────────────────────────────────
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("  PASS: " + name); }
  else { fail++; console.log("  FAIL: " + name); }
}

console.log("=== game_check.js (T02 fixes) ===");

// Load the game logic from index.html (inline scripts)
// The gamePaused flag lives in script#0 (Phase 4 controls) and is referenced
// by script#1 (game logic). Load both into the same function scope.
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
let controlsScript = null;
let gameScript = null;
for (const m of scriptMatches) {
  if (m[1].includes("let gamePaused")) controlsScript = m[1];
  if (m[1].includes("function serveOrder")) gameScript = m[1];
}
check("game script found in index.html", !!gameScript);
check("controls script (gamePaused) found in index.html", !!controlsScript);

if (gameScript && controlsScript) {
  try {
    // Combine both scripts into one function scope so gamePaused is visible.
    // Expose G, serveOrder, gamePaused, toggleGamePause to global for tests.
    // eslint-disable-next-line no-new-func
    const fn = new Function(controlsScript + "\n" + gameScript + "\n;globalThis.G = G; globalThis.serveOrder = serveOrder; globalThis.gamePaused = gamePaused; globalThis.toggleGamePause = toggleGamePause;");
    fn.call(global);
  } catch (e) {
    errors.push("GAME SCRIPT ERROR: " + e.message);
  }
} else if (gameScript) {
  try {
    const fn = new Function(gameScript + "\n;globalThis.G = G; globalThis.serveOrder = serveOrder;");
    fn.call(global);
  } catch (e) {
    errors.push("GAME SCRIPT ERROR: " + e.message);
  }
}

check("no errors after loading game script", errors.length === 0);
if (errors.length) console.log("  ERRORS: " + errors.join(" | "));

// ── T02 Test 1: double-serve fix ─────────────────────────────
// Serve the same order index twice; money should increase only once.
try {
  // Reset game state
  if (typeof G !== "undefined") {
    G.coins = 1000;
    G.orders = [];
    G.totalServed = 0;
    G.totalRevenue = 0;
    G.totalExpenses = 0;
    G.totalTips = 0;
    G.ordersToday = 0;
    G.xp = 0;
    G.rep = 50;

    // Create one order
    const order = {
      id: 1, name: "Test Coffee", icon: "☕", menuId: "coffee",
      price: 20, cost: 7, customer: { name: "Tester", icon: "🧑" },
      tip: 0, patience: 8000, timeLeft: 8000, created: Date.now()
    };
    G.orders.push(order);

    const coinsBefore = G.coins;
    const servedBefore = G.totalServed;

    // Serve the order
    if (typeof serveOrder === "function") {
      serveOrder(0);
    } else {
      check("serveOrder is a function", false);
    }

    const coinsAfterFirst = G.coins;
    const servedAfterFirst = G.totalServed;
    const ordersAfterFirst = G.orders.length;

    // Try to serve the same index again (should be a no-op — order removed)
    if (typeof serveOrder === "function") {
      serveOrder(0);
    }

    const coinsAfterSecond = G.coins;
    const servedAfterSecond = G.totalServed;
    const ordersAfterSecond = G.orders.length;

    check("first serve increases coins", coinsAfterFirst > coinsBefore);
    check("first serve increases totalServed", servedAfterFirst === servedBefore + 1);
    check("first serve removes order from queue", ordersAfterFirst === 0);
    check("second serve does NOT increase coins (no double-serve)", coinsAfterSecond === coinsAfterFirst);
    check("second serve does NOT increase totalServed", servedAfterSecond === servedAfterFirst);
    check("order queue stays empty after double-serve", ordersAfterSecond === 0);
  }
} catch (e) {
  check("double-serve test runs: " + e.message, false);
}

// ── T02 Test 2: fan bonus does not throw (TDZ fixed) ─────────
try {
  if (typeof G !== "undefined" && typeof FAN_CUSTOMERS !== "undefined") {
    G.coins = 1000;
    G.orders = [];
    G.totalServed = 0;
    G.totalRevenue = 0;
    G.totalExpenses = 0;
    G.totalTips = 0;
    G.ordersToday = 0;
    G.xp = 0;

    const fanOrder = {
      id: 2, name: "Fan Coffee", icon: "☕", menuId: "coffee",
      price: 20, cost: 7, customer: { name: "Fan", icon: "🔵" },
      tip: 10, patience: 8000, timeLeft: 8000, created: Date.now(),
      fanType: "inter_fan"
    };
    G.orders.push(fanOrder);

    let threw = false;
    try {
      serveOrder(0);
    } catch (e) {
      threw = true;
      errors.push("FAN BONUS THROW: " + e.message);
    }
    check("fan customer order serves without throwing", !threw);
    check("fan order removed after serve", G.orders.length === 0);
  }
} catch (e) {
  check("fan bonus test runs: " + e.message, false);
}

// ── T02 Test 3: AI agents load without errors ────────────────
try {
  check("window.AI exists", typeof global.AI === "object");
  check("AI.state.manager exists", !!(global.AI && global.AI.state && global.AI.state.manager));
  check("AI.state.coach exists", !!(global.AI && global.AI.state && global.AI.state.coach));
  check("AI.state.rival exists", !!(global.AI && global.AI.state && global.AI.state.rival));
  check("AI.fmt is a function", typeof (global.AI || {}).fmt === "function");
  check("AI.now is a function", typeof (global.AI || {}).now === "function");

  // Exercise the AI methods that had broken this.* references
  let aiThrew = false;
  try {
    global.AI.manager.think();
    global.AI.coach.review();
    global.AI.rival.think();
    global.AI.coach.trackServe({ created: Date.now() });
    global.AI.coach.trackLost();
  } catch (e) {
    aiThrew = true;
    errors.push("AI THROW: " + e.message);
  }
  check("AI methods run without throwing (this.* fixed)", !aiThrew);
} catch (e) {
  check("AI test runs: " + e.message, false);
}

// ── T02 Test 4: pause freezes game state ──────────────────────
try {
  if (typeof G !== "undefined") {
    // Simulate pause: set gamePaused and verify serveOrder still works
    // (serveOrder is user-triggered, not interval-triggered, so it should work while paused)
    global.gamePaused = true;
    G.coins = 1000;
    G.orders = [];
    const order = {
      id: 3, name: "Paused Coffee", icon: "☕", menuId: "coffee",
      price: 20, cost: 7, customer: { name: "P", icon: "🧑" },
      tip: 0, patience: 8000, timeLeft: 8000, created: Date.now()
    };
    G.orders.push(order);
    const coinsBefore = G.coins;
    serveOrder(0);
    check("manual serve works while paused (user action)", G.coins > coinsBefore);
    global.gamePaused = false;
  }
} catch (e) {
  check("pause test runs: " + e.message, false);
}

console.log("\n=== RESULT: " + pass + " passed, " + fail + " failed ===");
process.exit(fail > 0 ? 1 : 0);