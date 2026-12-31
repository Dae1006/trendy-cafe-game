const fs = require('fs');
const html = fs.readFileSync('trendy-cafe-v13-standalone.html', 'utf8');
const ext = html.match(/<script src="[^"]+"/g);
console.log('External scripts in standalone:', ext ? ext.length : 0);
console.log('Has cafe-canvas:', html.includes('id="cafe-canvas"'));
console.log('Has cafeSceneV13 API:', html.includes('cafeSceneV13'));
console.log('Has weatherSystem:', html.includes('weatherSystem'));
console.log('Has audioSystem:', html.includes('audioSystem'));
console.log('Size KB:', (fs.statSync('trendy-cafe-v13-standalone.html').size / 1024).toFixed(1));