// tools/lib.mjs: phần dùng chung của các công cụ cập nhật
export const vnToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ENT = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', '#39': "'" };
export const plain = s => String(s).replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&(amp|quot|apos|lt|gt|nbsp|#39);/g, (m, k) => ENT[k]).replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(amp|quot|nbsp);/g, (m, k) => ENT[k]).replace(/\s+/g, ' ').trim().normalize('NFC');
export async function fetchText(u) { const r = await fetch(u, { headers: { 'user-agent': 'trendy-cafe-news/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }
/** Tự tìm mô hình đang chạy trong máy: LLM_URL, rồi Ollama, LM Studio, llama.cpp/vLLM. */
export async function findLLM() {
  const key = process.env.LLM_KEY || '', urls = process.env.LLM_URL ? [process.env.LLM_URL] : ['http://127.0.0.1:11434/v1', 'http://127.0.0.1:1234/v1', 'http://127.0.0.1:8080/v1', 'http://127.0.0.1:8000/v1'];
  for (const u of urls) { const url = u.replace(/\/$/, ''); try {
    const r = await fetch(url + '/models', { headers: key ? { authorization: 'Bearer ' + key } : {}, signal: AbortSignal.timeout(4000) }); if (!r.ok) continue;
    const ids = ((await r.json()).data || []).map(m => m.id).filter(id => !/embed|rerank|whisper|tts/i.test(id)), model = process.env.LLM_MODEL || ids[0]; if (model) return { url, model, key, ids };
  } catch { /* thử địa chỉ kế tiếp */ } }
  throw new Error(`Không thấy mô hình nào ở ${urls.join(', ')}. Mở Ollama hoặc LM Studio, hoặc đặt LLM_URL.`);
}
export async function ask(llm, messages) {
  const body = { model: llm.model, messages, temperature: 0.5, stream: false, response_format: { type: 'json_object' } };
  const send = b => fetch(llm.url + '/chat/completions', { method: 'POST', signal: AbortSignal.timeout(600000), headers: { 'content-type': 'application/json', ...(llm.key ? { authorization: 'Bearer ' + llm.key } : {}) }, body: JSON.stringify(b) });
  let r = await send(body); if (r.status === 400) { delete body.response_format; r = await send(body); }      // vài máy chủ không hỗ trợ json_object
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 160)}`); return (await r.json()).choices[0].message.content || '';
}
export function parseJSON(t) { t = t.replace(/<think>[\s\S]*?<\/think>/g, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('không thấy JSON'); return JSON.parse(t.slice(a, b + 1)); }
