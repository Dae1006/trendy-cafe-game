#!/usr/bin/env node
/* tools/daily.mjs: một lệnh cho cả ngày. OpenClaw gọi file này theo lịch.
 *
 *   node tools/daily.mjs            viết chuyện và sự kiện hôm nay, chưa đẩy lên
 *   node tools/daily.mjs --push     như trên rồi đẩy lên GitHub (chỉ đẩy thư mục events/)
 *   node tools/daily.mjs --remove 2 --push    bỏ chuyện số 2 rồi đẩy
 *   node tools/daily.mjs --force --push       viết lại bộ chuyện hôm nay
 *
 * Chạy nhiều lần trong ngày cũng không sao: hôm nay đã xong thì nó im lặng (in NO_REPLY).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findLLM, vnToday } from './lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), has = f => args.includes(f), DATE = vnToday();
const LOCK = path.join(ROOT, 'tools', '.daily.lock'), BRANCH = process.env.TRENDY_BRANCH || 'gh-pages', FILES = ['events/news.json', 'events/today.json', 'events/archive'];
const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const fail = m => { console.error('✗ ' + m); fs.rmSync(LOCK, { force: true }); process.exit(1); };
const dateOf = f => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, '')).date; } catch { return ''; } };
if (fs.existsSync(LOCK) && Date.now() - fs.statSync(LOCK).mtimeMs < 90 * 60e3) { console.log('NO_REPLY'); process.exit(0); }       // lần chạy trước chưa xong
fs.writeFileSync(LOCK, String(process.pid)); process.on('exit', () => fs.rmSync(LOCK, { force: true }));

if (has('--push')) {
  let b = ''; try { b = git('rev-parse', '--abbrev-ref', 'HEAD'); } catch { fail('Thư mục này chưa phải git repo'); }
  if (b !== BRANCH) fail(`Đang ở nhánh "${b}", cần ở "${BRANCH}". Chạy: git checkout ${BRANCH}`);
  try { git('pull', '--rebase', '--autostash'); } catch (e) { fail('git pull lỗi: ' + String(e.stderr || e.message).slice(0, 300)); }
}
const run = (file, more, env) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', file), ...more], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env } }); return { ok: r.status === 0, out: ((r.stdout || '') + (r.stderr || '')).trim() }; };
const report = []; let bad = false;
const whole = run('verify.mjs', [], {});      // ai đó lỡ viết lại file game thì báo ngay trong tin nhắn hằng ngày
if (has('--remove')) { const r = run('update_news.mjs', ['--remove', args[args.indexOf('--remove') + 1]], {}); if (!r.ok) fail(r.out); report.push(r.out); }
else {
  const needNews = has('--force') || dateOf('events/news.json') !== DATE, needEvents = dateOf('events/today.json') !== DATE;
  if (needNews || needEvents) {
    let env = {}; try { const m = await findLLM(); env = { LLM_URL: m.url, LLM_MODEL: m.model }; } catch (e) { fail(e.message); }
    if (needNews) { const r = run('update_news.mjs', has('--force') ? ['--force'] : [], env); bad = bad || !r.ok; report.push(r.ok ? r.out.slice(r.out.lastIndexOf('✓ Đã viết')) : 'Chuyện bàn bên chưa xong:\n' + r.out.slice(-900)); }
    if (needEvents) { const r = run('update_events.mjs', [], env); bad = bad || !r.ok; report.push(r.ok ? r.out.slice(r.out.lastIndexOf('✓ Đã viết')) : 'Sự kiện trong ngày chưa xong:\n' + r.out.slice(-600)); }
  }
}
if (has('--push')) {
  const files = FILES.filter(f => fs.existsSync(path.join(ROOT, f))); git('add', '--', ...files);
  if (git('diff', '--cached', '--name-only', '--', ...files)) git('commit', '-m', `Chuyện và sự kiện ngày ${DATE}`, '--', ...files);
  if (+git('rev-list', '--count', '@{u}..HEAD')) { try { git('push'); } catch (e) { fail('git push lỗi: ' + String(e.stderr || e.message).slice(0, 300)); } report.push(`Đã đẩy lên GitHub. Game đổi chuyện mới sau vài phút.\nBỏ một chuyện: node tools/daily.mjs --remove <số> --push`); }
}
if (report.length && /BỊ SỬA|THIẾU/.test(whole.out)) report.push('⚠ File game không còn nguyên bản:\n' + whole.out);
console.log(report.length ? report.join('\n\n') : 'NO_REPLY'); process.exitCode = bad ? 1 : 0;
