const fs = require('fs');
const path = require('path');

// Graphics Upgrade Phase 1 (T01-T03): standalone bundle
// Inlines only the files still used by index.html after T03 cleanup.
let html = fs.readFileSync('index.html', 'utf8');

const scene = fs.readFileSync('cafe_scene_v14.js', 'utf8');
const ai = fs.readFileSync('ai_agents.js', 'utf8');
const audio = fs.readFileSync('audio.js', 'utf8');
const weather = fs.readFileSync('weather.js', 'utf8');

// Safety check: none of the inlined files may contain a closing script tag
// that would break the bundle.
[['scene', scene], ['ai', ai], ['audio', audio], ['weather', weather]].forEach(([name, code]) => {
  if (code.includes('</' + 'script>')) {
    console.log('WARNING: ' + name + ' has closing script tag');
  }
});

// Replace cafe_scene_v14.js
html = html.replace(
  /<script src="cafe_scene_v14\.js"><\/script>/,
  () => '<' + 'script>\n' + scene + '\n</' + 'script>'
);

// Replace ai_agents.js
html = html.replace(
  /<script src="ai_agents\.js"><\/script>/,
  () => '<' + 'script>\n' + ai + '\n</' + 'script>'
);

// Replace audio.js
html = html.replace(
  /<script src="audio\.js"><\/script>/,
  () => '<' + 'script>\n' + audio + '\n</' + 'script>'
);

// Replace weather.js
html = html.replace(
  /<script src="weather\.js"><\/script>/,
  () => '<' + 'script>\n' + weather + '\n</' + 'script>'
);

// Theme and layout (V14)
html = html.replace('<link rel="stylesheet" href="theme_v14.css">', () => '<style>\n' + fs.readFileSync('theme_v14.css', 'utf8') + '\n</style>');
html = html.replace('<script src="ui_v14.js"></' + 'script>', () => '<' + 'script>\n' + fs.readFileSync('ui_v14.js', 'utf8') + '\n</' + 'script>');

const remaining = html.match(/<script src="[^"]+"/g);
if (remaining) {
  const uniqueScripts = [...new Set(remaining)];
  console.log('WARNING: remaining external scripts:', uniqueScripts);
} else {
  console.log('OK: no external scripts remain');
}

const out = path.resolve('trendy-cafe-v14-standalone.html');
fs.writeFileSync(out, html, 'utf8');
const size = fs.statSync(out).size;
console.log('WROTE:', out, size, 'bytes');
console.log('KB:', (size / 1024).toFixed(1));