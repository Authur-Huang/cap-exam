/* 會考大集：共用工具、題目資料、作答紀錄、換頁 */
(function () {
  'use strict';
  const I = window.CAP_INDEX;
  const CAP = window.CAP = { I, views: {}, acts: {}, papers: {}, stop: null };

  /* 每年要更新的地方：下一次會考的年度與日期 */
  CAP.EXAM = { year: 116, first: '2027-05-15', text: '5 月 15 日（六）、16 日（日）' };

  const SUBJ = CAP.SUBJ = {
    chinese: { name: '國文', min: 70, day: 1, at: '13:50–15:00' },
    english: { name: '英語', full: '英語（閱讀）', min: 60, day: 2, at: '10:30–11:30' },
    math: { name: '數學', min: 80, day: 1, at: '10:30–11:50' },
    social: { name: '社會', min: 70, day: 1, at: '08:30–09:40' },
    science: { name: '自然', min: 70, day: 2, at: '08:30–09:40' },
  };
  const YEARS = CAP.YEARS = [...new Set(Object.keys(I.papers).map(p => p.slice(0, 3)))].sort().reverse();
  const LEVELS = CAP.LEVELS = ['C', 'B', 'B+', 'B++', 'A', 'A+', 'A++'];
  const GAP = CAP.GAP = [1, 3, 7, 14, 30];
  CAP.WHY = { careless: '看錯或算錯', concept: '觀念不會', read: '題目看不懂', time: '時間不夠', guess: '用猜的' };

  /* ---------- 小工具 ---------- */
  const $ = CAP.$ = (s, r = document) => r.querySelector(s);
  CAP.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = CAP.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = CAP.today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
  CAP.clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  CAP.span = s => { s = Math.round(s); return s < 60 ? `${s} 秒` : `${Math.floor(s / 60)} 分${s % 60 ? ` ${s % 60} 秒` : '鐘'}`; };
  CAP.date = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()}`; };
  CAP.pct = x => `${Math.round(x * 100)}%`;
  /* 計時的間隔。背景分頁最慢一分鐘跳一次；超過 90 秒是電腦睡眠，不算進考試時間 */
  CAP.lap = (from, to) => Math.min((to - from) / 1000, 90);
  CAP.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  CAP.daysLeft = () => Math.round((Date.parse(CAP.EXAM.first + 'T00:00:00Z') / 864e5) - today());

  const ICON = {
    home: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><rect x="7" y="8" width="10" height="3" rx="1.5"/><rect x="7" y="13.5" width="10" height="3" rx="1.5" fill="currentColor"/>',
    mock: '<circle cx="12" cy="13.2" r="7.3"/><path d="M12 9.2v4.2l2.8 1.7M9.6 2.8h4.8"/>',
    practice: '<path d="m4.8 19.2 1-4.2L16.3 4.5a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L9 18.2l-4.2 1Z"/><path d="m14.4 6.4 3.2 3.2"/>',
    book: '<path d="M5 4.5h12a1.5 1.5 0 0 1 1.5 1.5v14H7a2 2 0 0 1-2-2V4.5Z"/><path d="M5 18a2 2 0 0 1 2-2h11.5M9.7 7.8l4 4m0-4-4 4"/>',
    stats: '<path d="M4 20h16M7 16.5v-4M12 16.5v-10M17 16.5v-7"/>',
    gear: '<path d="M3.5 7.5h9M18.500 7.500h2M3.500 16.500h2M11.500 16.500h9"/><circle cx="15.500" cy="7.500" r="2.800"/><circle cx="8.500" cy="16.500" r="2.800"/>',
    flag: '<path d="M6 21V4.5h11.5l-2.4 4 2.4 4H6"/>',
    cut: '<path d="M4 12h16M8 7.5c.6-1.8 2-2.7 4-2.7 2.400 0 3.800 1 4.200 2.700M8 16.500c.6 1.800 2 2.700 4 2.700 2.600 0 4.200-1.200 4.200-3.200"/>',
    left: '<path d="m14.500 5-7 7 7 7"/>', right: '<path d="m9.500 5 7 7-7 7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    ok: '<path d="m5 12.500 4.500 4.500L19 7"/>', no: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>',
    fx: '<path d="M14.500 5c-2.500-.6-3.500.6-4 3L8.500 17c-.4 2-1.300 2.800-3 2.500M7 10.500h6M14 12l5 6.500M19 12l-5 6.500"/>',
    print: '<path d="M7 9V4.500h10V9M7 16.500H4.500V9h15v7.500H17M7 13.500h10v6H7z"/>',
  };
  CAP.icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  /* 答案卡上的橢圓格。on＝塗滿 */
  CAP.oval = (text, cls = '') => `<span class="ov ${cls}"><b>${text}</b></span>`;

  let toastTimer;
  CAP.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3600); };

  /* 對話框：手機從下方滑出 */
  CAP.sheet = (title, html, cls = '') => {
    CAP.shut();
    const d = document.createElement('dialog');
    d.className = `sheet ${cls}`;
    d.innerHTML = `<header><h2 tabindex="-1" autofocus>${title}</h2><button type="button" class="ib" data-act="shut" aria-label="關閉">${CAP.icon('close')}</button></header><div class="sheet-b">${html}</div>`;
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d) CAP.shut(); });
    document.body.append(d);
    d.showModal ? d.showModal() : d.setAttribute('open', '');
    return d;
  };
  CAP.shut = () => CAP.$$('dialog.sheet').forEach(d => { d.close ? d.close() : 0; d.remove(); });
  CAP.acts.shut = () => CAP.shut();
  CAP.acts.skip = () => $('#main').focus();

  /* ---------- 題目 ---------- */
  const memo = {};
  /* 題號寫法：115-math/05；非選題 115-math/c1 */
  const q = CAP.q = id => {
    if (memo[id]) return memo[id];
    const [pid, k] = id.split('/'), P = I.papers[pid], [y, s] = pid.split('-');
    if (k[0] === 'c') { const r = P.cr.find(x => x[0] === k); return memo[id] = { id, pid, y, s, k, cr: true, topic: r[1], point: r[2] }; }
    const r = P.q[+k - 1];
    return memo[id] = { id, pid, y, s, k, n: +k, ans: r[0], rate: r[1], topic: r[2], point: r[3], gid: r[4], free: !!(P.free && P.free.includes(+k)) };
  };
  const key = CAP.key = (pid, n) => `${pid}/${String(n).padStart(2, '0')}`;
  CAP.ids = pid => I.papers[pid].q.map((_, i) => key(pid, i + 1));
  /* 一份考卷的全部題目，數學含非選題 */
  CAP.full = pid => [...CAP.ids(pid), ...(I.papers[pid].cr || []).map(c => `${pid}/${c[0]}`)];
  CAP.ALL = Object.keys(I.papers).flatMap(CAP.ids);
  CAP.right = (id, a) => q(id).free || (!!a && a === q(id).ans);
  /* 真的寫過才算；沒作答、只是放進錯題本的不算 */
  CAP.did = id => !!CAP.db.log[id]?.a;
  CAP.paperName = pid => `${pid.slice(0, 3)} 年${SUBJ[pid.slice(4)].name}`;
  CAP.qName = id => { const x = q(id); return `${x.y} 年${SUBJ[x.s].name}${x.cr ? `非選第 ${x.k[1]} 題` : `第 ${x.n} 題`}`; };
  const topicOf = CAP.topicOf = (s, t) => { const r = I.topics[s].find(x => x[0] === t); return r ? r[1] : ''; };
  CAP.hard = r => r == null ? '' : r >= .7 ? '基礎' : r >= .5 ? '中等' : '挑戰';

  const waiting = {};
  CAP.paper = (pid, d) => { CAP.papers[pid] = d; };
  CAP.need = ids => Promise.all([...new Set(ids.map(i => i.split('/')[0]))].map(pid => CAP.papers[pid] || (waiting[pid] = waiting[pid] || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `data/p/${pid}.js`;
    s.onload = () => ok(CAP.papers[pid]);
    s.onerror = () => { delete waiting[pid]; s.remove(); no(new Error(`讀不到 ${pid}`)); };
    document.head.append(s);
  }))));

  /* ---------- 等級 ---------- */
  /* 各等級需要的答對題數 {等級:[最少,最多]}；數學要連同非選級分一起查表 */
  CAP.bands = (pid, cr = 0) => {
    const P = I.papers[pid];
    if (!P.grid) return P.lv;
    const o = {};
    P.grid.forEach((row, n) => { const l = row[cr]; o[l] = o[l] ? [o[l][0], n] : [n, n]; });
    return o;
  };
  CAP.level = (pid, right, cr = 0) => { const b = CAP.bands(pid, cr); return LEVELS.find(l => b[l] && right >= b[l][0] && right <= b[l][1]); };
  CAP.rank = l => LEVELS.indexOf(l);

  /* ---------- 紀錄（只存在這台裝置） ---------- */
  const KEY = 'cap.v1';
  const blank = () => ({ v: 1, set: { mode: 'auto', size: 1, theme: 'auto', clock: true }, live: {}, drill: null, tries: [], log: {}, write: {}, prac: {} });
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? Object.assign(blank(), d) : blank(); } catch { return blank(); } };
  CAP.db = read();
  let warned = false;
  CAP.save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(CAP.db)); return true; }
    catch { if (!warned) { warned = true; CAP.toast('這個瀏覽器沒辦法存紀錄，關掉網頁後作答會消失。'); } return false; }
  };
  /* 換成匯入的紀錄；存不進去就還原，保留原來的 */
  CAP.reset = d => { const old = CAP.db; CAP.db = Object.assign(blank(), d || {}); const ok = CAP.save(); if (d && !ok) CAP.db = old; CAP.look(); return ok; };
  window.addEventListener('storage', e => { if (e.key === KEY) { CAP.db = read(); CAP.hold?.(); } });

  /* 記下一題的作答。答錯進錯題本；到期的錯題答對，就往後排 */
  CAP.record = (id, a) => {
    const L = CAP.db.log, e = L[id] = L[id] || { r: 0, w: 0 }, ok = CAP.right(id, a), t = today();
    e.a = a; e.t = t;
    ok ? e.r++ : e.w++;
    if (!ok) { e.b = 0; e.d = t + GAP[0]; }
    else if (e.b != null && e.d <= t) {
      e.b++;
      if (e.b >= GAP.length) { delete e.b; delete e.d; } else e.d = t + GAP[e.b];
    }
    return ok;
  };
  CAP.book = () => Object.keys(CAP.db.log).filter(id => CAP.db.log[id].b != null);
  CAP.due = () => CAP.book().filter(id => CAP.db.log[id].d <= today());

  /* 一份考卷目前最好的等級 */
  CAP.best = pid => {
    const t = CAP.db.tries.filter(x => x.pid === pid);
    if (!t.length) return null;
    return t.reduce((m, x) => CAP.rank(x.lv) > CAP.rank(m) ? x.lv : m, null) || '自評';
  };

  /* 從題目清單抽一組：同一篇選文的題目放在一起 */
  CAP.draw = (ids, n) => {
    const u = {};
    ids.forEach(id => { const x = q(id), k = x.gid ? `${x.pid}/${x.gid}` : id; (u[k] = u[k] || []).push(id); });
    const out = [];
    for (const g of CAP.shuffle(Object.values(u))) { if (out.length >= n) break; out.push(...g); }
    return out;
  };
  /* 某科各主題的表現：只算自己寫過的題目，全國比例也只算同一批題目 */
  CAP.topics = s => I.topics[s].map(([t, name, area]) => {
    const all = CAP.ALL.filter(id => q(id).s === s && q(id).topic === t), done = all.filter(CAP.did);
    const right = done.filter(id => CAP.right(id, CAP.db.log[id].a)).length, rated = done.filter(id => q(id).rate != null);
    const nat = rated.length ? rated.reduce((a, id) => a + q(id).rate, 0) / rated.length : null;
    return { t, name, area, all, done, n: done.length, right, acc: done.length ? right / done.length : null, nat };
  }).filter(r => r.all.length);

  /* ---------- 外觀 ---------- */
  CAP.mode = () => CAP.db.set.mode !== 'auto' ? CAP.db.set.mode : matchMedia('(max-width:760px)').matches ? 'text' : 'image';
  CAP.look = () => {
    const s = CAP.db.set, r = document.documentElement;
    r.dataset.size = s.size;
    s.theme === 'auto' ? r.removeAttribute('data-theme') : r.dataset.theme = s.theme;
  };

  const NAV = [['', 'home', '首頁'], ['mock', 'mock', '模考'], ['practice', 'practice', '練習'], ['book', 'book', '錯題本'], ['stats', 'stats', '分析']];
  const chrome = name => {
    const at = { home: '', paper: 'mock', result: 'mock', print: 'book' }[name] ?? name, due = CAP.due().length;
    const link = ([p, i, t]) => `<a href="#/${p}" ${p === at ? 'aria-current="page"' : ''}>${CAP.icon(i)}<span>${t}</span>${p === 'book' && due ? `<i class="due" title="今天要複習 ${due} 題">${due}</i>` : ''}</a>`;
    $('#top').innerHTML = `<div class="wrap"><a class="brand" href="#/" aria-label="會考大集首頁"><svg viewBox="0 0 46 20" aria-hidden="true"><rect x="1" y="1" width="20" height="18" rx="9"/><rect class="f" x="25" y="1" width="20" height="18" rx="9"/></svg><b>會考大集</b></a><nav aria-label="主要功能">${NAV.map(link).join('')}</nav><div class="side"><a href="#/writing" ${at === 'writing' ? 'aria-current="page"' : ''}>寫作</a><a href="#/about" ${at === 'about' ? 'aria-current="page"' : ''}>說明</a><a href="#/settings" class="ib" aria-label="設定" ${at === 'settings' ? 'aria-current="page"' : ''}>${CAP.icon('gear')}</a></div></div>`;
    $('#tabs').innerHTML = NAV.map(link).join('');
  };

  /* ---------- 換頁 ---------- */
  let turn = 0, first = true;
  CAP.go = h => { const to = `#/${h}`; location.hash === to ? CAP.route() : location.hash = to; };
  CAP.route = async () => {
    const [path, qs = ''] = location.hash.replace(/^#\/?/, '').split('?'), [name, ...args] = path.split('/');
    const at = CAP.views[name] ? name : 'home', my = ++turn;
    if (CAP.stop) { CAP.stop(); CAP.stop = null; }
    CAP.shut();
    let v;
    try { v = await CAP.views[at](args, Object.fromEntries(new URLSearchParams(qs))); }
    catch (e) {
      console.error(e);
      v = { title: '載入失敗', html: `<div class="wrap narrow"><h1>題目沒有載入成功</h1><p>可能是網路中斷，或網站檔案不完整。</p><p><button class="btn fill" data-act="again">再試一次</button></p></div>` };
    }
    if (my !== turn || !v) return;
    document.body.dataset.view = at;
    chrome(at);
    $('#main').innerHTML = v.html;
    document.title = v.title ? `${v.title}｜會考大集` : '會考大集｜國中教育會考歷屆試題';
    window.scrollTo(0, 0);
    if (!first) $('#main').focus({ preventScroll: true });
    first = false;
    v.after?.();
  };
  CAP.acts.again = () => CAP.route();
  CAP.acts.go = b => CAP.go(b.dataset.to);
  CAP.badge = () => chrome(document.body.dataset.view);

  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) CAP.acts[b.dataset.act]?.(b, e); });
  document.addEventListener('change', e => { const b = e.target.closest('[data-chg]'); if (b) CAP.acts[b.dataset.chg]?.(b, e); });
  document.addEventListener('input', e => { const b = e.target.closest('[data-inp]'); if (b) CAP.acts[b.dataset.inp]?.(b, e); });

  CAP.start = () => {
    CAP.look();
    if (location.protocol.startsWith('http')) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
    window.addEventListener('hashchange', CAP.route);
    CAP.route();
  };
})();
