/* 지침 챗봇 — 무료 AI 답변(Cloudflare Workers AI, Gemma 4). 질문과 함께 찾아 둔 원문만 보내고, 답은 이 기기에만 남는다.
   시험 중. ON을 false로 바꾸면 원문 찾기만 되고, 그때는 주소 끝에 ?ai=1을 붙여야 AI 답변이 나온다. */
(() => {
  const ON = true, RELAY = 'https://jichim-ai.ghuinno26.workers.dev/';
  const on = window.AION = !!RELAY && (ON || /[?&]ai=1\b/.test(location.search)); if (!on) return;
  const $ = i => document.getElementById(i), T = (q, t) => { document.querySelector(q).textContent = t; };
  T('.top p', 'AI 답변 시험 중 · 재단 가이드라인과 우리 대학 지침에서 찾아 답합니다'); T('#hello h2', '사업비를 무엇에 쓰려는지 물어보세요'); T('#hello>p', '되는지, 얼마까지인지, 어떤 서류가 필요한지 원문 쪽수와 함께 답합니다.');
  T('#go', '묻기'); $('find').hidden = false; T('.tiny', '시험 중인 무료 AI(Gemma)의 초안이라 틀릴 수 있습니다. 결재·집행 전에 쪽수를 눌러 원문을 확인하고, 이름·계좌번호 같은 개인정보는 적지 마세요.');
  const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const bad = (code, text) => Object.assign(new Error(code), { code, text });
  // 앱이 만든 묶음을 규칙(system)과 번갈아 오가는 대화로 바꾼다
  function chat(input) { const out = []; input.forEach((m, i) => { const role = i ? m.role : 'system', l = out[out.length - 1]; if (l && l.role === role) l.content += '\n\n' + m.content; else out.push({ role, content: m.content }); }); return out; }
  // 금액의 쉼표가 잘못 찍히면 다시 찍는다. 근거 번호의 묶음 모양을 바로잡고, 건넨 원문에 없는 번호는 끝부분이 같은 것이 하나뿐이면 고치고 아니면 뺀다
  function tidy(s, ids) { return s.replace(/\d[\d,]*,[\d,]*\d(?=\s*원)/g, n => /^\d{1,3}(,\d{3})+$/.test(n) ? n : Number(n.replace(/,/g, '')).toLocaleString('ko-KR')).replace(/\]\s*,\s*\[(?=[GJ]-)/g, ', ').replace(/\]\]\s*,\s*\[\[/g, ']] [[').replace(/\[\[([^\[\]]+)\]\]/g, (m, x) => {
    const o = []; x.split(/\s*[,;·]\s*/).forEach(i => { let k = ids.includes(i) ? i : ''; if (!k) { const c = ids.filter(d => d[0] === i[0] && d.endsWith(i.slice(2))); if (i.length > 3 && c.length === 1) k = c[0]; } if (k && !o.includes(k)) o.push(k); }); return o.length ? '[[' + o.join(', ') + ']]' : ''; }); }
  async function sample(input, { signal, onText } = {}) {
    let text = '', stop = '', r; window.__ai = { use: null }; const ids = [...input[input.length - 1].content.matchAll(/<<([GJ]-[\w-]+) \|/g)].map(m => m[1]);
    const key = await hex('jichim-ai|' + localStorage.getItem('jichim-key'));
    try { r = await fetch(RELAY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': key }, body: JSON.stringify({ messages: chat(input), think: /[?&]think=1\b/.test(location.search), model: (location.search.match(/[?&]model=(\w+)/) || [])[1] }), signal }); } catch (e) { throw bad(signal && signal.aborted ? 'cancelled' : 'net'); }
    if (!r.ok) { const j = await r.json().catch(() => ({})); console.warn('[지침 챗봇] AI 답변 실패', r.status, j.error); throw bad(r.status === 429 ? 'daily' : r.status === 503 ? 'busy' : 'fail'); }
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    try { for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const ls = buf.split('\n'); buf = ls.pop();
      for (const l of ls) { if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (!d || d === '[DONE]') continue; let j; try { j = JSON.parse(d); } catch (e) { continue; }
        const c = (j.choices || [])[0] || {}, t = (c.delta && c.delta.content) || (typeof j.response === 'string' ? j.response : ''); if (c.finish_reason) stop = c.finish_reason; if (j.usage) window.__ai.use = j.usage; if (t) { text += t; onText && onText({ text: tidy(text, ids) }); } } }
    } catch (e) { throw bad(signal && signal.aborted ? 'cancelled' : 'net', tidy(text, ids)); }
    if (!text.trim()) throw bad('fail');
    return { text: tidy(text, ids), truncated: stop === 'length' };
  }
  sample.limits = async () => null;
  window.claude = { use: async n => n === 'sample' ? sample : null };
})();
