// Phase 2 verification script
"use strict";
const fs = require('fs');
const path = require('path');

console.log('=== Phase 2 Graphics Upgrade Verification ===\n');

// 1. Check file existence
const files = [
  'cafe_scene_v13.js',
  'trendy-cafe-v13-standalone.html',
  'index.html'
];

console.log('1. File Check:');
files.forEach(f => {
  const exists = fs.existsSync(f);
  console.log(`   ${exists ? '✅' : '❌'} ${f}`);
});

// 2. Check cafe_scene_v13.js has required functions
const sceneCode = fs.readFileSync('cafe_scene_v13.js', 'utf8');
const requiredFunctions = [
  'drawEquipment',
  'drawTrendItems',
  'TREND_ART',
  'ART'
];

console.log('\n2. Required Functions/Objects:');
requiredFunctions.forEach(fn => {
  const found = sceneCode.includes(fn);
  console.log(`   ${found ? '✅' : '❌'} ${fn}`);
});

// 3. Check equipment items
const equipmentItems = [
  'wifi', 'bar_counter', 'auto_espresso', 'cooling_sys',
  'premium_store', 'outdoor_tent', 'chandelier', 'smart_pos'
];

console.log('\n3. Equipment Items (T04):');
equipmentItems.forEach(item => {
  const found = sceneCode.includes(`eq.${item}`);
  console.log(`   ${found ? '✅' : '❌'} ${item}`);
});

// 4. Check trend items (first 20 epic)
const trendItems = [
  't_piano', 't_sky', 't_rooftop', 't_artwall', 't_privroom',
  't_petzone', 't_gaming', 't_japanese', 't_industrial', 't_karaoke',
  't_boardgame', 't_cowork', 't_date', 't_yoga', 't_anime',
  't_lofig', 't_genshin', 't_mlbb', 't_instawall', 't_tiktok'
];

console.log('\n4. Trend Items (T05) - First 20 Epic:');
trendItems.forEach(item => {
  const found = sceneCode.includes(`'${item}'`) || sceneCode.includes(`t_`) && sceneCode.includes(item);
  console.log(`   ${found ? '✅' : '❌'} ${item}`);
});

// 5. Check T06 features
const t06Features = [
  'maxOrders',
  'seatedCount',
  'standingCount',
  '+\'' + ' + standingCount'
];

console.log('\n5. Customer Scaling (T06):');
console.log(`   ${sceneCode.includes('maxOrders') ? '✅' : '❌'} maxOrders variable`);
console.log(`   ${sceneCode.includes('seatedCount') ? '✅' : '❌'} seatedCount calculation`);
console.log(`   ${sceneCode.includes('standingCount') ? '✅' : '❌'} standingCount calculation`);
console.log(`   ${sceneCode.includes('+\' + standingCount') ? '✅' : '❌'} +N door indicator`);

// 6. Check standalone build
const standalone = fs.readFileSync('trendy-cafe-v13-standalone.html', 'utf8');
console.log('\n6. Standalone Build:');
console.log(`   ${standalone.includes('drawEquipment') ? '✅' : '❌'} Contains drawEquipment`);
console.log(`   ${standalone.includes('TREND_ART') ? '✅' : '❌'} Contains TREND_ART`);
console.log(`   ${standalone.includes('standingCount') ? '✅' : '❌'} Contains standingCount`);
console.log(`   Size: ${(standalone.length / 1024).toFixed(1)} KB`);

// 7. Run scene_check.js
console.log('\n7. Running scene_check.js...');
const { execSync } = require('child_process');
try {
  const result = execSync('node scene_check.js', { encoding: 'utf8', cwd: __dirname });
  const passMatch = result.match(/RESULT: (\d+) passed, (\d+) failed/);
  if (passMatch) {
    const passed = parseInt(passMatch[1]);
    const failed = parseInt(passMatch[2]);
    console.log(`   ${failed === 0 ? '✅' : '❌'} Tests: ${passed} passed, ${failed} failed`);
  }
} catch (e) {
  console.log(`   ❌ scene_check.js failed: ${e.message}`);
}

console.log('\n=== Verification Complete ===');
