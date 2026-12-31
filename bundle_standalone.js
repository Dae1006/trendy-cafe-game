const fs = require('fs');
const path = require('path');

let html = fs.readFileSync('index.html', 'utf8');
const palette = fs.readFileSync('palette.js', 'utf8');
const lighting = fs.readFileSync('lighting.js', 'utf8');
const scene = fs.readFileSync('cafe_scene_v11.js', 'utf8');
const ai = fs.readFileSync('ai_agents.js', 'utf8');
const pixiRenderer = fs.readFileSync('pixi_renderer.js', 'utf8');
const sprites = fs.readFileSync('sprites.js', 'utf8');
const effects = fs.readFileSync('effects.js', 'utf8');
const particles = fs.readFileSync('particles.js', 'utf8');
const audio = fs.readFileSync('audio.js', 'utf8');  // Phase 4: Audio system
const tileset = fs.readFileSync('tileset.js', 'utf8');
const objects = fs.readFileSync('objects.js', 'utf8');
const environment = fs.readFileSync('environment.js', 'utf8');  // Week 4: Environmental storytelling
const shadows = fs.readFileSync('shadows.js', 'utf8');  // Phase 2: Shadow casting system
const weather = fs.readFileSync('weather.js', 'utf8');  // Phase 3: Weather system

if (scene.includes('</' + 'script>')) console.log('WARNING: scene has closing script tag');
if (ai.includes('</' + 'script>')) console.log('WARNING: ai has closing script tag');
if (tileset.includes('</' + 'script>')) console.log('WARNING: tileset has closing script tag');
if (objects.includes('</' + 'script>')) console.log('WARNING: objects has closing script tag');

// Replace cafe_scene_v10.js with cafe_scene_v11.js
html = html.replace(
  /<script src="cafe_scene_v10\.js"><\/script>/,
  '<' + 'script>\n' + scene + '\n</' + 'script>'
);

// Replace cafe_scene_v11.js reference (if it exists from a previous run)
html = html.replace(
  /<script src="cafe_scene_v11\.js"><\/script>/,
  ''
);

// Replace palette.js
html = html.replace(
  /<script src="palette\.js"><\/script>/,
  '<' + 'script>\n' + palette + '\n</' + 'script>'
);

// Replace tileset.js (new in Week 2)
html = html.replace(
  /<script src="tileset\.js"><\/script>/,
  '<' + 'script>\n' + tileset + '\n</' + 'script>'
);

// Replace objects.js (new in Week 2)
html = html.replace(
  /<script src="objects\.js"><\/script>/,
  '<' + 'script>\n' + objects + '\n</' + 'script>'
);

// Replace environment.js (new in Week 4)
html = html.replace(
  /<script src="environment\.js"><\/script>/,
  '<' + 'script>\n' + environment + '\n</' + 'script>'
);

// Replace shadows.js (new in Phase 2)
html = html.replace(
  /<script src="shadows\.js"><\/script>/,
  '<' + 'script>\n' + shadows + '\n</' + 'script>'
);

// Replace weather.js (new in Phase 3)
html = html.replace(
  /<script src="weather\.js"><\/script>/,
  '<' + 'script>\n' + weather + '\n</' + 'script>'
);

// Replace lighting.js
html = html.replace(
  /<script src="lighting\.js"><\/script>/,
  '<' + 'script>\n' + lighting + '\n</' + 'script>'
);

// Replace ai_agents.js
html = html.replace(
  /<script src="ai_agents\.js"><\/script>/,
  '<' + 'script>\n' + ai + '\n</' + 'script>'
);

// Replace effects.js
html = html.replace(
  /<script src="effects\.js"><\/script>/,
  '<' + 'script>\n' + effects + '\n</' + 'script>'
);

// Replace particles.js
html = html.replace(
  /<script src="particles\.js"><\/script>/,
  '<' + 'script>\n' + particles + '\n</' + 'script>'
);

// Replace audio.js (Phase 4)
html = html.replace(
  /<script src="audio\.js"><\/script>/,
  '<' + 'script>\n' + audio + '\n</' + 'script>'
);

// Replace PixiJS CDN and renderer scripts
html = html.replace(
  /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/pixi\.js@[0-9x]+\/dist\/pixi\.min\.js"><\/script>/,
  '<script src="https://cdn.jsdelivr.net/npm/pixi.js@8.2.4/dist/pixi.min.js"></script>'
);

html = html.replace(
  /<script src="pixi_renderer\.js"><\/script>/,
  '<' + 'script>\n' + pixiRenderer + '\n</' + 'script>'
);

html = html.replace(
  /<script src="sprites\.js"><\/script>/,
  '<' + 'script>\n' + sprites + '\n</' + 'script>'
);

const remaining = html.match(/<script src="[^"]+"/g);
if (remaining) {
  const uniqueScripts = [...new Set(remaining)];
  console.log('WARNING: remaining external scripts:', uniqueScripts);
} else {
  console.log('OK: no external scripts remain');
}

const out = path.resolve('trendy-cafe-v12-standalone.html');
fs.writeFileSync(out, html, 'utf8');
const size = fs.statSync(out).size;
console.log('WROTE:', out, size, 'bytes');
console.log('KB:', (size / 1024).toFixed(1));