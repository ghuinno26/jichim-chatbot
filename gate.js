/* 지침 챗봇 — 웹에서만 쓰는 부분: 팀 암호 확인과 잠긴 원문 풀기.
   원문(docs.enc)은 잠근 채로 올려 두고, 여는 열쇠는 팀 암호로 여는 저장 공간에만 둔다.
   업무 노트나 집행 현황판의 팀 암호로 들어가며, 그 기기에서 이미 들어가 있으면 다시 묻지 않는다. */
(() => {
  // 업무 노트·집행 현황판과 같은 저장 공간. 접근 제한은 저장 공간의 보안 규칙이 맡는다. 암호를 확인할 때만 불러온다.
  const LIB = 'https://www.gstatic.com/firebasejs/10.12.2/', CFG = { apiKey: 'AIzaSyBT-sJQI5HzPQUTqQe2E04A3dup10B3CMI', projectId: 'review-note-ce4bc', appId: '1:1044717602590:web:454950ca6b471f77252b0f' };
  let store; const fire = () => store = store || Promise.all([import(LIB + 'firebase-app.js'), import(LIB + 'firebase-firestore.js')]).then(([a, f]) => ({ f, db: f.getFirestore(a.initializeApp(CFG)) })).catch(e => { store = null; throw e; });
  const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
  const SPACES = [['업무 노트', 'review-note|', 'reviewnote-team'], ['집행 현황판', 'jiphaeng-board|', 'jiphaeng-board-team']], MINE = 'jichim-key';
  const $ = i => document.getElementById(i), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const okKey = k => /^[\w-]{43}$/.test(k || ''), okCode = c => /^[0-9a-f]{64}$/.test(c || '');
  async function codeOf(salt, pass) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pass.normalize('NFKC'))); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function read(code, name) { const { f, db } = await soon(fire(), 12000), r = await soon(f.getDocFromServer(f.doc(db, 'rooms', code, 'meta', name)), 12000); return r.exists() ? r.data() : null; }
  async function keep(code, key) { const { f, db } = await fire(); try { await soon(f.setDoc(f.doc(db, 'rooms', code, 'meta', 'jichim'), { key, at: new Date().toISOString() }), 12000); } catch (e) { throw Object.assign(new Error('write'), { status: e.code || e.message }); } }
  let file;
  async function open(key) { // 열쇠가 맞지 않으면 null
    file = file || fetch('docs.enc?v=4').then(r => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); }); let b; try { b = new Uint8Array(await file); } catch (e) { file = null; throw e; }
    try { const k = await crypto.subtle.importKey('raw', bytes(key), 'AES-GCM', false, ['decrypt']); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)))); } catch (e) { return null; }
  }
  window.unlock = async path => { const r = await fetch(path + (path === 'f/guide.enc' ? '?v=9' : '?v=1')); if (!r.ok) throw new Error('file'); const b = new Uint8Array(await r.arrayBuffer()), k = await crypto.subtle.importKey('raw', bytes(get(MINE)), 'AES-GCM', false, ['decrypt']); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))); };
  // 처음 한 번, 주소 끝에 열쇠가 붙은 링크로 열면 팀 암호 확인 뒤 저장 공간에 열쇠를 넣는다
  const m = location.hash.match(/^#k=([\w-]{43})$/), first = m && m[1]; if (first) history.replaceState(null, '', location.pathname + location.search);
  async function enter(codes) { // 아는 저장 공간에서 열쇠를 찾는다
    const live = []; let key = null;
    for (const c of codes) { const info = await read(c, 'info'); if (!info) continue; live.push(c); const f = await read(c, 'jichim'); if (f && okKey(f.key)) key = key || f.key; }
    if (!live.length) return { why: 'pass' };
    if (first) { const d = await open(first); if (!d) return { why: 'link' }; for (const c of live) await keep(c, first); set(MINE, first); return { docs: d, room: live[0] }; }
    if (!key) return { why: 'none' };
    const d = await open(key); if (!d) return { why: 'old' }; set(MINE, key); return { docs: d, room: live[0] };
  }
  const ROOM = 'jichim-room', known = () => [...SPACES.map(s => get(s[2])), get(ROOM)].filter((c, i, a) => okCode(c) && a.indexOf(c) === i);
  // 답변 신고: 팀 저장 공간(rooms/<암호>/jichimrep)에 모은다. 아는 공간이 둘이면 둘 다에 넣고, 볼 때 합친다
  const col = 'jichimrep', every = async fn => { const l = known(), { f, db } = await soon(fire(), 12000), r = await Promise.allSettled(l.map(c => soon(fn(f, db, c), 12000))), ok = r.filter(x => x.status === 'fulfilled'); if (!ok.length) throw (r[0] || {}).reason || new Error('room'); return ok.map(x => x.value); };
  window.Reports = {
    ready: () => known().length > 0,
    join: async pass => { if (!pass || pass.length < 4) return false; for (const s of SPACES) { const c = await codeOf(s[1], pass); if (await read(c, 'info')) { set(ROOM, c); return true; } } return false; },
    add: o => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7), d = { ...o, id, ts: Date.now() }; return every((f, db, c) => f.setDoc(f.doc(db, 'rooms', c, col, id), d)); },
    put: d => every((f, db, c) => f.setDoc(f.doc(db, 'rooms', c, col, d.id), d)),
    list: async () => { const m = new Map(); (await every((f, db, c) => f.getDocsFromServer(f.collection(db, 'rooms', c, col)))).forEach(s => s.forEach(d => m.set(d.id, { ...d.data(), id: d.id }))); return [...m.values()].sort((a, b) => b.ts - a.ts); },
    del: id => every((f, db, c) => f.deleteDoc(f.doc(db, 'rooms', c, col, id)))
  };
  const WHY = {
    pass: '암호가 맞지 않습니다. 업무 노트나 집행 현황판에서 쓰는 팀 암호를 넣어 주세요.', none: '암호는 맞지만 지침 챗봇이 아직 이 암호에 연결되지 않았습니다. 업무 노트와 집행 현황판 가운데 다른 쪽 암호를 넣어 보세요.',
    link: '이 링크의 열쇠로는 원문이 열리지 않습니다. 받은 링크를 다시 확인해 주세요.', old: '원문이 새로 바뀌어 다시 연결해야 합니다. 혁신사업단 사업관리팀에 알려 주세요.', net: '연결하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', quota: '지금 저장 공간의 사용량이 차서 암호를 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', write: '암호는 맞지만 저장 공간에 연결 정보를 넣지 못했습니다. 이 화면을 Claude에게 보여 주세요.'
  };
  const show = b => { $('gate').hidden = !b; document.querySelector('.app').hidden = b; };
  window.loadDocs = async () => {
    const saved = get(MINE);
    try { if (!first && okKey(saved)) { const d = await open(saved); if (d) { show(false); return d; } } } catch (e) {}
    try { if (known().length) { const r = await enter(known()); if (r.docs) { show(false); return r.docs; } } } catch (e) {}
    show(true); $('pass').focus();
    return new Promise(done => {
      $('gateF').onsubmit = async e => {
        e.preventDefault(); const p = $('pass').value, err = t => { $('gateE').textContent = t; $('gateE').hidden = !t; };
        if (p.length < 4) { err('팀 암호는 4자 이상입니다.'); return; }
        err(''); $('gateB').disabled = true; $('gateB').textContent = '확인 중';
        try { const codes = await Promise.all(SPACES.map(s => codeOf(s[1], p))), r = await enter([...new Set([...codes, ...(first ? known() : [])])]); if (r.docs) { if (r.room) set(ROOM, r.room); $('pass').value = ''; show(false); done(r.docs); return; } err(WHY[r.why]); }
        catch (x) { err(x.message === 'write' ? WHY.write + ' (' + x.status + ')' : x.code === 'resource-exhausted' ? WHY.quota : WHY.net); }
        finally { $('gateB').disabled = false; $('gateB').textContent = '들어가기'; }
      };
      $('passS').onchange = () => { $('pass').type = $('passS').checked ? 'text' : 'password'; };
    });
  };
})();
