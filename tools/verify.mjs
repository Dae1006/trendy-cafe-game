#!/usr/bin/env node
/* tools/verify.mjs: file game có còn nguyên bản không?
 *   node tools/verify.mjs          so file trong máy với tools/manifest.json
 *   node tools/verify.mjs --live   so trang đang chạy trên mạng
 *   node tools/verify.mjs --accept ghi nhận bản hiện tại là bản chuẩn (chỉ dùng khi CỐ Ý sửa game)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), MAN = path.join(ROOT, 'tools', 'manifest.json'), has = f => process.argv.includes(f);
const hash = b => createHash('sha256').update(Buffer.from(b).toString('utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 20), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), require = createRequire(import.meta.url);
if (has('--accept')) { for (const f in man.files) man.files[f] = hash(fs.readFileSync(path.join(ROOT, f))); fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + '\n'); console.log('✓ Đã ghi nhận bản hiện tại là bản chuẩn'); process.exit(0); }
const live = has('--live'), bad = [], get = async f => { if (!live) { try { return fs.readFileSync(path.join(ROOT, f)); } catch { return null; } } const r = await fetch(man.site + f + '?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(30000) }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; };
for (const f in man.files) { if (live && f.startsWith('tools/')) continue; const b = await get(f); if (!b) bad.push(`THIẾU  ${f}`); else if (hash(b) !== man.files[f]) bad.push(`BỊ SỬA ${f} (${b.length} byte)`); }
// hai file nội dung thay đổi mỗi ngày: không so mã, chỉ kiểm tra luật
const json = async f => { const b = await get(f); if (!b) return null; try { return JSON.parse(b.toString('utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
try { const N = require('../events/news_rules.js'), E = require('../events/rules.js'), n = N.check(await json('events/news.json')), e = E.check(await json('events/today.json')); if (!n.ok || n.errors.length) bad.push('SAI LUẬT events/news.json: ' + n.errors.slice(0, 2).join('; ')); if (!e.ok) bad.push('SAI LUẬT events/today.json: ' + e.errors.slice(0, 2).join('; ')); if (!bad.length) console.log(`✓ ${live ? 'Trang đang chạy' : 'File trong máy'} nguyên bản: ${Object.keys(man.files).filter(f => !live || !f.startsWith('tools/')).length} file, ${n.data.stories.length} chuyện ngày ${n.data.date}`); } catch (e) { bad.push('Không kiểm tra được luật: ' + e.message.split('\n')[0]); }
if (bad.length) { console.log('✗ ' + bad.length + ' chỗ sai:\n  ' + bad.slice(0, 10).join('\n  ') + '\nKhông tự viết lại các file này. Chạy lại: node trendy_fix.mjs "<thư mục repo>" --push'); process.exitCode = 1; }
