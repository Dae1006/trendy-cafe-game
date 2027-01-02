#!/usr/bin/env node
/* tools/setup_openclaw.mjs: cài một lần để OpenClaw tự cập nhật game mỗi ngày.
 *
 *   node tools/setup_openclaw.mjs                                      kiểm tra, cài skill, đặt lịch
 *   node tools/setup_openclaw.mjs --channel telegram --to 123456789    thêm: nhắn kết quả vào kênh chat
 *   node tools/setup_openclaw.mjs --print                              chỉ in lệnh, không cài gì
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findLLM } from './lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), has = f => args.includes(f), val = f => has(f) ? args[args.indexOf(f) + 1] : '';
const win = process.platform === 'win32', JOB = 'Trendy Cafe moi ngay', WHEN = '10 6,9,12,18 * * *', q = s => /^[\w./:\\@=-]+$/.test(s) ? s : `"${s.replace(/"/g, '\\"')}"`;
const sh = (cmd, a, opt = {}) => spawnSync(win ? [cmd, ...a].map(q).join(' ') : cmd, win ? [] : a, { cwd: ROOT, encoding: 'utf8', shell: win, ...opt });      // openclaw trên Windows là file .cmd nên cần shell
const say = (ok, m) => { console.log((ok ? '✓ ' : '✗ ') + m); return ok; }, stop = m => { say(false, m); process.exit(1); };
if (/["%]/.test(ROOT)) stop('Đường dẫn repo có ký tự " hoặc %. Hãy chuyển repo sang thư mục khác.');
for (const f of ['--channel', '--to']) if (has(f) && !/^[\w:+@-]+$/.test(val(f))) stop(`${f} không hợp lệ`);

// 1. Kiểm tra máy
if (+process.versions.node.split('.')[0] < 18) stop('Cần Node 18 trở lên'); say(true, 'Node ' + process.versions.node);
const br = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']), b = (br.stdout || '').trim(); if (br.status || b !== 'gh-pages') stop(`Repo phải ở nhánh gh-pages (đang là "${b || 'không phải git repo'}")`); say(true, 'Git, nhánh gh-pages');
if (!has('--print')) { const p = sh('git', ['push', '--dry-run'], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); if (p.status) stop('Git chưa đẩy lên GitHub được nếu không hỏi mật khẩu. Hãy chạy "git push" một lần bằng tay để lưu đăng nhập.\n' + (p.stderr || '').trim().slice(0, 300)); say(true, 'Git đẩy lên GitHub được'); }
let llm; try { llm = await findLLM(); } catch (e) { stop(e.message); } say(true, `Mô hình ${llm.model} tại ${llm.url}${llm.ids.length > 1 && !process.env.LLM_MODEL ? `\n  Máy có ${llm.ids.length} mô hình: ${llm.ids.join(', ')}. Muốn dùng mô hình khác, đặt biến môi trường LLM_MODEL.` : ''}`);
const help = sh('openclaw', ['cron', 'add', '--help']); if (help.error || help.status) stop('Không gọi được lệnh openclaw. Mở Terminal mà bạn vẫn dùng để chạy OpenClaw rồi thử lại.');
const H = help.stdout + help.stderr, argv = /--command-argv\b/.test(H), direct = argv || /--command\b/.test(H); say(true, direct ? 'OpenClaw chạy lệnh theo lịch được, không cần mô hình tự bấm' : 'OpenClaw bản cũ, sẽ nhờ agent chạy lệnh (nên cập nhật OpenClaw để chắc hơn)');

// 2. Lệnh đặt lịch
const talk = val('--channel') && val('--to') ? ['--announce', '--channel', val('--channel'), '--to', val('--to')] : ['--no-deliver'];
const job = ['cron', 'add', '--name', JOB, '--cron', WHEN, '--tz', 'Asia/Ho_Chi_Minh', ...(direct ? [...(argv ? ['--command-argv', JSON.stringify([process.execPath, 'tools/daily.mjs', '--push'])] : ['--command', 'node tools/daily.mjs --push']),      // argv: tránh lỗi "spawn sh ENOENT" trên Windows
   '--command-cwd', ROOT, '--timeout-seconds', '3600'] : ['--session', 'isolated', '--message', `Dùng exec trong thư mục ${ROOT}, chạy đúng một lệnh: node tools/daily.mjs --push. Rồi gửi lại nguyên văn kết quả.`]), ...talk];
console.log('\nLệnh đặt lịch:\nopenclaw ' + job.map(s => /^[\w.-]+$/.test(s) ? s : /"/.test(s) ? `'${s}'` : `"${s}"`).join(' ') + '\n'); if (has('--print')) process.exit(0);

// 3. Skill để bạn nhắn cho bot, ví dụ "bỏ chuyện số 2"
const ws = process.env.OPENCLAW_WORKSPACE || path.join(os.homedir(), '.openclaw', 'workspace'), dir = path.join(ws, 'skills', 'trendy-cafe-news');
if (fs.existsSync(ws)) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'SKILL.md'), fs.readFileSync(path.join(ROOT, 'tools', 'openclaw', 'trendy-cafe-news', 'SKILL.md'), 'utf8').replace('__REPO__', () => ROOT)); say(true, 'Đã cài skill vào ' + dir); }
else say(false, `Không thấy ${ws}. Đặt OPENCLAW_WORKSPACE rồi chạy lại nếu muốn nhắn lệnh cho bot. Lịch vẫn được cài.`);

// 4. Đặt lịch. Lịch cũ cùng tên thì thay bằng bản mới
const jobs = () => { const r = sh('openclaw', ['cron', 'list', '--all', '--json']); try { const t = r.stdout, j = JSON.parse(t.slice(t.search(/[[{]/))); return (Array.isArray(j) ? j : j.jobs || j.items || []).filter(x => x.name === JOB).map(x => x.id || x.jobId); } catch { return null; } };
const old = jobs(); for (const id of old || []) { if (sh('openclaw', ['cron', 'remove', id]).status) stop(`Không gỡ được lịch cũ ${id}`); say(true, 'Đã gỡ lịch cũ ' + id); }
if (old === null && (sh('openclaw', ['cron', 'list']).stdout || '').includes(JOB)) { say(true, `Lịch "${JOB}" đã có, giữ nguyên.`); process.exit(0); }
const add = sh('openclaw', job); if (add.status) stop('Đặt lịch lỗi (Gateway của OpenClaw đã chạy chưa?):\n' + ((add.stderr || '') + (add.stdout || '')).trim().slice(0, 600));
const id = (jobs() || [])[0] || '<mã lịch>';
say(true, `Đã đặt lịch 6:10, 9:10, 12:10, 18:10 mỗi ngày. Lần đầu chạy được sẽ viết chuyện, các lần sau im lặng.

Chạy thử qua OpenClaw:  openclaw cron run ${id}
Xem kết quả các lần chạy: openclaw cron runs --id ${id}`);
