const fs = require('fs');
const path = require('path');

let html = fs.readFileSync('index.html', 'utf8');
const scene = fs.readFileSync('cafe_scene_v10.js', 'utf8');
const ai = fs.readFileSync('ai_agents.js', 'utf8');

if (scene.includes('</' + 'script>')) console.log('WARNING: scene has closing script tag');
if (ai.includes('</' + 'script>')) console.log('WARNING: ai has closing script tag');

html = html.replace(
  '<script src="cafe_scene_v10.js"></script>',
  '<' + 'script>\n' + scene + '\n</' + 'script>'
);
html = html.replace(
  '<script src="ai_agents.js"></script>',
  '<' + 'script>\n' + ai + '\n</' + 'script>'
);

const remaining = html.match(/<script src="[^"]+"/g);
if (remaining) console.log('WARNING: remaining external scripts:', remaining);
else console.log('OK: no external scripts remain');

const out = path.resolve('trendy-cafe-v12-standalone.html');
fs.writeFileSync(out, html, 'utf8');
const size = fs.statSync(out).size;
console.log('WROTE:', out, size, 'bytes');
console.log('KB:', (size / 1024).toFixed(1));
