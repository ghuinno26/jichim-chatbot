/* 사업비 지침 챗봇 — 예산표. 비목과 인원을 고르면 한도에 맞춰 계산하고, 추진계획서(서식 01호)의 '5. 예산 산출내역'과 같은 표를 만든다.
   한도 금액은 안내장 자료(f/guide.enc)에서 가져온다. 적은 내용은 이 기기에만 남는다. */
window.makeBudget = ({ $, el, btn, won, store, GD, META, tag, S, src1, get, form, merged, stages, copy, nav }) => {
  const KEY = 'jichim-budget-v1', guide = id => GD.find(x => x.id === id), calc = id => guide(id).calc, G = k => ITEMS[k].g ?? (guide(k) || { g: 3 }).g;
  // 고르는 금액은 안내장의 계산기 자료에서 만든다
  const opts = id => { const c = calc(id); return c.sets ? c.sets.flatMap((s, a) => s.opts.flatMap(([n, , first, more, max]) => [1, 2, 3, 4].map(h => ({ t: n + (a ? '' : '등급') + ' ' + h + '시간', u: Math.min(first + more * (h - 1), max), g: s.t + ' ' + n + (a ? '' : '등급'), src: s.src })))) : c.opts.map(o => ({ t: o[0].replace(/ \d만원$/, ' 강사'), u: o[2], src: c.src })); };
  const ITEMS = META.budget.items; Object.values(ITEMS).forEach(it => [...it.p, ...(it.p2 || [])].forEach(d => { if (typeof d.o === 'string') d.o = opts(d.o); }));
  const ORDER = Object.keys(ITEMS), BLANK = () => ({ c: { s: 20, t: 2, r: 1 }, have: 0, rows: [], chk: {} });
  let B = { ...BLANK(), ...store.get(KEY, {}) }; B.rows = (B.rows || []).filter(r => ITEMS[r.k]);
  const defs = r => (r.alt && ITEMS[r.k].p2) || ITEMS[r.k].p, link = k => k === 'a' ? B.c.s + B.c.t : B.c[k];
  const part = (r, i) => { const d = defs(r)[i], v = (r.p || [])[i] || {}, o = d.o && d.o[v.o ?? d.i], u = v.u ?? (o ? o.u : d.u), f = d.f.map(([w, q], j) => { const x = (v.f || [])[j]; return { w, n: x ?? (typeof q === 'string' ? link(q) : q) }; }), max = o ? o.u : d.cap ? d.u : d.max || 0; return { d, o, u, f, max, src: o ? o.src : d.s, name: v.d ?? (o ? o.t : d.d || ''), sum: f.reduce((a, x) => a * x.n, u) }; };
  const parts = r => defs(r).map((_, i) => part(r, i)), sum = r => parts(r).reduce((a, p) => a + p.sum, 0), total = () => B.rows.reduce((a, r) => a + sum(r), 0), name = r => r.n ?? ITEMS[r.k].n;
  const line = p => (p.name ? p.name + ' ' : '') + won(p.u) + '원' + p.f.filter(x => !(x.w === '회' && x.n === 1)).map(x => ' × ' + won(x.n) + x.w).join('');
  const lines = r => parts(r).filter(p => p.sum).map(line);
  const badge = () => { const n = B.rows.length, b = $('budN'); b.hidden = !n; b.textContent = n; }, save = () => { store.set(KEY, B); badge(); };
  const add = (k, set) => { const r = { k, id: Date.now().toString(36) + B.rows.length, ...set }; B.rows.push(r); save(); return r; };
  const names = [...new Set((S.byId.get('J-72').x.match(/^\| \d+ \| [^␤|]+/gm) || []).map(x => x.replace(/^\| \d+ \| /, '').replace(/ \(※.*$/, '').trim()))];
  // ---------- 화면 ----------
  const digits = (i, max) => { const n = Math.min(+i.value.replace(/\D/g, ''), max); i.value = i.value.replace(/\D/g, '') ? won(n) : ''; return n; };
  const box = (v, unit, label, w, max, fn) => { const s = el('label', 'bi'), i = el('input'); i.inputMode = 'numeric'; i.autocomplete = 'off'; i.value = v || v === 0 ? won(v) : ''; i.style.width = w; i.setAttribute('aria-label', label); i.onfocus = () => i.select(); i.oninput = () => fn(digits(i, max)); s.append(i, el('span', '', unit)); return s; };
  let refresh = () => {}, open = false;
  function rowCard(r, again) {
    const it = ITEMS[r.k], c = el('article', 'br g' + G(r.k)), h = el('div', 'bh'), nm = el('input', 'bn'), amt = el('strong'), x = btn('clr', null, () => { B.rows.splice(B.rows.indexOf(r), 1); save(); again(); }); x.setAttribute('aria-label', (name(r) || '항목') + ' 빼기'); x.append($('askX').firstElementChild.cloneNode(true));
    nm.value = name(r); nm.setAttribute('aria-label', '지출항목 이름'); nm.placeholder = '지출항목'; nm.setAttribute('list', 'budNames'); nm.oninput = () => { r.n = nm.value; save(); refresh(); }; h.append(nm, amt, x); c.append(h);
    if (it.alt) { const s = el('div', 'seg plain'); it.alt.forEach((t, i) => { const b = btn('', t, () => { r.alt = i; r.p = []; save(); again(); }); b.setAttribute('aria-pressed', (r.alt || 0) === i); s.append(b); }); c.append(s); }
    const ups = defs(r).map((d, i) => {
      const w = el('div', 'bp'), say = el('p', 'bw'), set = fn => { r.p = r.p || []; r.p[i] = r.p[i] || {}; fn(r.p[i]); save(); refresh(); }, p0 = part(r, i), many = defs(r).length > 1; let ui;
      if (d.o) { const s = el('select'); s.setAttribute('aria-label', it.c || it.n + ' 등급'); let g, grp; d.o.forEach((o, k) => { const op = el('option', '', o.t + ' · ' + won(o.u) + '원'); op.value = k; if (o.g) { if (o.g !== g) { g = o.g; grp = el('optgroup'); grp.label = g; s.append(grp); } grp.append(op); } else s.append(op); }); s.value = p0.d.o.indexOf(p0.o); s.onchange = () => { set(v => { v.o = +s.value; delete v.u; }); ui.firstChild.value = won(part(r, i).u); }; s.className = 'bs1'; w.append(s); }
      else if (d.cap || many) { if (d.d) w.append(el('span', 'bd', d.d)); }
      else { const s = el('input', 'bt'); s.value = p0.name; s.placeholder = '내용'; s.setAttribute('aria-label', '내용'); s.oninput = () => set(v => { v.d = s.value; }); w.append(s); }
      ui = box(p0.u, '원', (d.d || it.c || it.n) + ' 단가', '5em', 9999999999, n => set(v => { v.u = n; })); if (!p0.u) ui.firstChild.placeholder = '금액'; if (!p0.u) ui.firstChild.value = ''; w.append(ui);
      const fs = p0.f.map((f, j) => { const b = box(f.n, f.w, (d.d || it.c || it.n) + ' ' + f.w + ' 수', '2em', 9999, n => set(v => { v.f = v.f || []; v.f[j] = n; })); w.append(el('i', '', '×'), b); return b.firstChild; });
      c.append(w, say);
      return () => { const p = part(r, i); fs.forEach((f, j) => { if (document.activeElement !== f) f.value = won(p.f[j].n); }); const over = p.max && p.u > p.max; w.classList.toggle('over', !!over); say.hidden = !over; if (over) say.replaceChildren('한도 ' + won(p.max) + '원을 넘습니다 ', cite(p.src, won(p.max) + '원')); };
    });
    c.up = () => { ups.forEach(f => f()); amt.textContent = won(sum(r)) + '원'; }; return c;
  }
  const cite = (id, hl) => { const d = S.byId.get(id), b = btn('cite', '지침 ' + d.p + '쪽', () => src1(id, hl)); b.dataset.k = d.d; return b; };
  function checks() { // 여러 비목을 함께 놓고 볼 때 놓치기 쉬운 것
    const o = [], has = k => B.rows.some(r => r.k === k), sums = k => B.rows.filter(r => r.k === k).reduce((a, r) => a + sum(r), 0);
    for (const k of ['jaeryo', 'gijajae']) { const v = sums(k), c = calc(k), t = c.tiers.filter(x => v >= x[0]).pop(); if (v && t[0]) o.push([ITEMS[k].c + ' ' + won(v) + '원이면 ' + t[1] + '가 필요합니다.', c.src]); if (c.alert && v >= c.alert[0]) o.push([c.alert[1], c.alert[2]]); }
    META.budget.checks.forEach(c => { const l = c.a.filter(has); if (!l.length || (c.b && !c.b.some(has)) || (c.over && sums(l[0]) <= c.over) || (c.alt && !B.rows.some(r => r.k === l[0] && r.alt))) return; o.push([c.t, c.s]); });
    new Set(B.rows.map(name).filter(n => n && !names.includes(n))).forEach(n => o.push([META.budget.name.replace('%', n), 'J-72'])); return o;
  }
  const cells = () => [...B.rows.map((r, i) => [i + 1, name(r) || '-', won(sum(r)), lines(r)])];
  function sheet() { const t = el('table', 'bs'), h = el('tr'); ['연번', '지출항목', '예산(원)', '산출내역'].forEach(x => h.append(el('th', '', x))); t.append(h); cells().forEach(([a, b, c, d]) => { const r = el('tr'), l = el('td'); d.forEach((x, i) => { if (i) l.append(el('br')); l.append(x); }); r.append(el('td', '', a), el('td', '', b), el('td', '', c), l); t.append(r); }); const f = el('tr', 'sum'), k = el('td', '', '총계'); k.colSpan = 2; f.append(k, el('td', '', won(total())), el('td', '', '-')); t.append(f); return t; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function html() { const td = 'border:1px solid #000;padding:4px 6px;font-size:10pt;', th = td + 'background:#4a4a4a;color:#fff;font-weight:bold;text-align:center;', c = td + 'text-align:center;', r = td + 'text-align:right;'; return '<table style="border-collapse:collapse;width:100%"><tr>' + ['연번', '지출항목', '예산(원)', '산출내역'].map(x => `<th style="${th}">${x}</th>`).join('') + '</tr>' + cells().map(([a, b, m, d]) => `<tr><td style="${c}">${a}</td><td style="${c}">${esc(b)}</td><td style="${r}">${m}</td><td style="${td}">${d.map(esc).join('<br>')}</td></tr>`).join('') + `<tr><td colspan="2" style="${c}font-weight:bold">총계</td><td style="${r}font-weight:bold">${won(total())}</td><td style="${c}">-</td></tr></table>`; }
  const plain = () => [['연번', '지출항목', '예산(원)', '산출내역'], ...cells().map(x => [...x.slice(0, 3), x[3].join(', ')]), ['', '총계', won(total()), '-']].map(x => x.join('\t')).join('\n');
  async function copyTable(b, t) { // 표 모양 그대로 복사하고, 막히면 화면의 표를 골라 복사하고, 그것도 안 되면 글로 복사한다
    const label = '표 복사', done = ok => { b.textContent = ok ? '복사했습니다' : '복사하지 못했습니다'; setTimeout(() => { b.textContent = label; }, 2200); };
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html()], { type: 'text/html' }), 'text/plain': new Blob([plain()], { type: 'text/plain' }) })]); return done(true); } catch (e) {}
    try { const s = getSelection(), r = document.createRange(); r.selectNode(t()); s.removeAllRanges(); s.addRange(r); const ok = document.execCommand('copy'); s.removeAllRanges(); if (ok) return done(true); } catch (e) {}
    try { await navigator.clipboard.writeText(plain()); done(true); } catch (e) { done(false); }
  }
  function draw(keep) {
    if (!keep) open = false; const L = el('section', 'gl'), R = el('section', 'gr'), list = el('div', 'bl'), chips = el('div', 'bc'), com = el('div', 'nums bcom'), again = () => draw(1);
    [['s', '학생', '명'], ['t', '교직원, 외부인사', '명'], ['r', '횟수', '회']].forEach(([k, t, u]) => { const d = el('div', 'num'); d.append(el('span', 'nl', t), box(B.c[k], u, t, '2.6em', 9999, n => { B.c[k] = n; save(); refresh(); })); com.append(d); });
    ORDER.forEach(k => { const it = ITEMS[k]; chips.append(btn('wb g' + G(k), it.c || it.n, () => { add(k); open = true; draw(1); const c = $('budIn').querySelector('.br:last-child'); c.scrollIntoView({ block: 'nearest' }); if (k === 'etc') c.querySelector('.bn').focus(); })); });
    const cards = B.rows.map(r => rowCard(r, again)); list.append(...cards);
    L.append(el('h1', '', '예산표 만들기'), el('p', 'lead', '비목을 누르면 한도에 맞춰 계산합니다. 인원을 바꾸면 모두 다시 계산합니다.'), com, el('p', 'lb', '들어가는 비목'), chips); if (cards.length) L.append(list, btn('bcopen', '+ 비목 더하기', () => { open = true; L.classList.add('open'); chips.scrollIntoView({ block: 'nearest' }); })); L.classList.toggle('has', !!cards.length); L.classList.toggle('open', open);
    const tot = el('div', 'res btot'), tn = el('div', 'rn'), th = el('div', 'rh'), hv = box(B.have, '원', '배정받은 예산', '8em', 9999999999, n => { B.have = n; save(); refresh(); }), hw = el('div', 'bhave'), sh = el('div', 'scroll'), ck = el('div', 'notes'), docs = el('div'), act = el('div', 'acts'); if (!B.have) hv.firstChild.value = ''; hv.firstChild.placeholder = '금액'; hw.append(el('span', '', '배정받은 예산'), hv); tot.append(el('div', 'rt', '총계'), tn, hw, th); tot.setAttribute('aria-live', 'polite');
    let sure = 0; act.append(btn('btn', '표 복사', b => copyTable(b, () => sh.firstChild)), btn('ghost', '모두 비우기', b => { if (!sure) { sure = 1; b.textContent = '한 번 더 누르면 비웁니다'; setTimeout(() => { sure = 0; if (b.isConnected) b.textContent = '모두 비우기'; }, 4000); return; } B = { ...BLANK(), c: B.c }; save(); draw(); }));
    if (B.rows.length) { const f = get('01'), how = el('p', 'lead bhow', '추진계획서의 ‘5. 예산 산출내역’에 붙여 넣으세요. '); if (f) { f.textContent = '추진계획서 서식 받기'; how.append(f); } R.append(tot, act, how, sh, ck); }
    else { const e = el('div', 'bempty'); e.append(el('strong', '', '아직 담은 비목이 없습니다'), el('span', '', '비목을 하나씩 누르세요. 안내장에서 계산한 금액도 ‘예산표에 담기’로 가져올 수 있습니다.')); R.append(e); }
    refresh = () => { cards.forEach(c => c.up()); if (!B.rows.length) return; const n = total(), d = B.have - n; tn.textContent = won(n) + '원'; tn.classList.toggle('long', n > 1e8); th.textContent = B.have ? d < 0 ? won(-d) + '원 넘습니다' : d ? won(d) + '원 남습니다' : '딱 맞습니다' : ''; tot.classList.toggle('over', !!B.have && d < 0); sh.replaceChildren(sheet()); const c = checks(); ck.replaceChildren(...c.map(([t, id]) => { const b = btn('', null, () => src1(id, t)); b.append(el('span', '', t), tag(S.byId.get(id))); return b; })); ck.hidden = !c.length; };
    refresh();
    const ids = [...new Set(B.rows.map(r => r.k === 'yong' ? 'gyeyak' : r.k))].filter(guide).sort((a, b) => (guide(b).docs[0].s.length === 3) - (guide(a).docs[0].s.length === 3)); // 계획·실행·완료 세 단계인 비목을 바탕으로 합친다
    if (ids.length) { const st = merged(guide(ids[0]), ids[0] === 'gyeyak' ? 1 : 0, ids.slice(1).map(i => [i, i === 'gyeyak' ? 1 : 0])), all = st.flatMap(s => s.l), hd = el('div', 'rhead'), a = el('div'), cn = el('p', 'lead'), hold = el('div'), key = x => 'b-' + x.n.replace(/\s/g, ''), cnt = () => { const n = all.filter(x => B.chk[key(x)]).length; cn.textContent = all.length + '가지' + (n ? ' 가운데 ' + n + '가지를 챙겼습니다' : '입니다. 챙긴 것을 눌러 표시하세요'); };
      a.append(el('h2', '', '필요한 서류'), cn); const ac = el('div', 'acts'); ac.append(btn('ghost', '목록 복사', b => copy('필요한 서류 (' + ids.map(i => guide(i).name).join(', ') + ')\n' + st.map(({ t, d, l }) => '\n[' + t + '] ' + d + '\n' + l.map(x => '- ' + x.n + (x.no ? ' (서식 ' + x.no + '호)' : '')).join('\n')).join('\n'), b, '목록 복사'))); hd.append(a, ac); docs.append(hd, hold); stages(hold, st, x => !!B.chk[key(x)], (x, on) => { if (on) B.chk[key(x)] = 1; else delete B.chk[key(x)]; save(); cnt(); }); cnt(); }
    docs.className = 'bdocs'; const bar = el('div', 'bbar'), bn = el('strong'); bar.append(el('span', '', '총계'), bn, btn('btn', '표 보기', () => tot.scrollIntoView({ block: 'start' }))); bar.hidden = !B.rows.length; const old = refresh; refresh = () => { old(); bn.textContent = won(total()) + '원'; }; refresh(); $('budIn').replaceChildren(L, R, docs); const f = $('budget'); f.querySelector('.bbar')?.remove(); f.append(bar); if (B.rows.length && window.IntersectionObserver) new IntersectionObserver(([e]) => { bar.style.display = e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.bottom : innerHeight) ? 'none' : ''; }, { root: f }).observe(tot); // 아래 총계가 보이면 감춘다
  }
  const dlst = el('datalist'); dlst.id = 'budNames'; dlst.append(...names.map(n => { const o = el('option'); o.value = n; return o; })); document.body.append(dlst); badge();
  return { draw: () => draw(), add, has: () => B.rows.length, total };
};
