/* 作答畫面：模考、練習、看詳解共用 */
(function () {
  'use strict';
  const CAP = window.CAP, { $, $$, esc, q, icon, oval, I, SUBJ } = CAP;
  let S = null, tick = null, tab = 'ques', cutting = false, shownG = null, beat = 0;

  /* 官方「試題說明」只放連結，不轉載內容 */
  const DOC = CAP.DOC = { 115: '1uCImBYbMxkme8DxV2Wj5RdxBnNgTeD5n', 114: '11HW_piDqYm9Gq6qo-BSONsxZ-jgTri4h', 113: '1YzrMP9JN6st0fcL5Vg_D0J75wUSBHOpW', 112: '1ryCrnCTkwWib6PTbw-PPHCcV7K3Tc2p4', 111: '17TjMgVA4xXZYPlSPW9idgheMY9LR5agy' };
  CAP.docURL = y => `https://drive.google.com/file/d/${DOC[y]}/view`;

  /* ---------- 題目內容 ---------- */
  const fig = (pid, src, w, h, alt = '題目附圖') => `<button type="button" class="fig${h <= 48 ? ' line' : w > 520 ? ' big' : ''}" data-act="zoom" data-src="q/${pid}/${src}" data-w="${w}" aria-label="放大：${alt}"><img src="q/${pid}/${src}" width="${w}" height="${h}" style="--w:${w}" alt="${alt}"></button>`;
  /* 沒有文字版的題目：把原卷圖切成字塊，依螢幕寬度重新換行。每行 [基線, [x, 寬] 或 [x, 寬, 基線以上, 基線以下], …] */
  const cells = ls => ls.map(([y, ...ts]) => ts.map(([x, w, u, d]) => `<i style="--x:${x};--y:${y};--w:${w}${u == null ? '' : `;--u:${u};--d:${d}`}"></i>`).join('')).join('');
  const cutBg = (pid, k, b) => `style="background-image:url(q/${pid}/${k}.webp);--iw:${b.w}"`;
  const isCut = b => b.t.some(t => t.l);
  const txt = (pid, k, b, t) => `<div class="txt ${pid.slice(4)}${isCut(b) ? ' cuts' : ''}" ${isCut(b) ? cutBg(pid, k, b) : ''}>${flow(pid, t)}</div>`;
  /* b[1]：1 首行縮排、2 靠右、＋4 在原卷的方框裡 */
  const flow = (pid, t) => t.map((b, i) => {
    if (b.l) return `<p${b.i ? ' class="in"' : ''}>${cells(b.l)}</p>`;
    if (b.length === 3) return fig(pid, ...b);
    const c = b[1] & 3, boxed = j => t[j]?.length === 2 && t[j][1] >= 4;
    return `${boxed(i) && !boxed(i - 1) ? '<div class="box">' : ''}<p${c ? ` class="${c === 1 ? 'in' : 'rt'}"` : ''}>${b[0]}</p>${boxed(i) && !boxed(i + 1) ? '</div>' : ''}`;
  }).join('');
  CAP.cutText = txt;
  const isText = b => CAP.mode() === 'text' && b.t;

  CAP.passage = (pid, gid) => {
    const g = CAP.papers[pid].g[gid], name = `第 ${g.r[0]}–${g.r[1]} 題選文`;
    if (!isText(g)) return fig(pid, `${gid}.webp`, g.w, g.h, name);
    return txt(pid, gid, g, g.t.filter(b => !(b.length === 2 && /^\(\d+-\d+\)$/.test(b[0]))));
  };
  CAP.stem = id => {
    const x = q(id), b = CAP.papers[x.pid].q[x.k];
    if (!isText(b)) return fig(x.pid, `${x.k}.webp`, b.w, b.h, CAP.qName(id));
    const has = b.t.some(t => t.l || t.length === 3 || t[0].trim());
    return has ? txt(x.pid, x.k, b, b.t) : `<div class="txt ${x.s}"><p>選出最適合填入第 ${x.n} 格的答案。</p></div>`;
  };

  /* ---------- 選項與詳解 ---------- */
  /* 一個選項：文字、字塊或圖 */
  const optBody = (x, b, i) => {
    const o = b.o[i];
    if (typeof o === 'string') return `<span class="ot ${x.s}">${o}</span>`;
    if (typeof o[0] === 'string') return `<span class="ot pic"><img src="q/${x.pid}/${o[0]}" width="${o[1]}" height="${o[2]}" style="--w:${o[1]}" alt="選項 ${'ABCD'[i]} 的圖"></span>`;
    return `<span class="ot cuts" ${cutBg(x.pid, x.k, b)}>${cells(o)}</span>`;
  };
  const listed = b => isText(b) && !!b.o;
  const open = id => S.k === 'look' || (S.k === 'drill' && !!S.ans[id]);
  const opts = id => {
    const x = q(id), b = CAP.papers[x.pid].q[x.k], a = S.ans[id], see = open(id), text = listed(b), pics = text && typeof b.o[0][0] === 'string' && typeof b.o[0] !== 'string', cut = S.cut?.[id] || '';
    if (x.cr) return see ? '' : `<div class="crbox"><p>把解題過程寫在紙上。交卷後，會有參考解法讓你自己評分。</p><button type="button" class="btn ${a ? 'fill' : ''}" data-act="wrote" aria-pressed="${!!a}">${a ? '已寫好' : '我寫好了'}</button></div>`;
    return `<div class="opts ${text ? 'rows' : 'big'}${pics ? ' pics' : ''}${see ? ' see' : ''}"${pics ? ` style="--mw:${Math.max(...b.o.map(o => o[1]))}"` : ''} role="radiogroup" aria-label="選項">${[...'ABCD'].map((v, i) => {
      const good = see && v === x.ans, bad = see && a === v && !good && !x.free;
      const tag = good ? `<i class="tag">${icon('ok')}<span>${text ? '正確答案' : ''}</span></i>` : bad ? `<i class="tag">${icon('no')}<span>${text ? '你選的' : ''}</span></i>` : '';
      return `<button type="button" role="radio" aria-checked="${a === v}" aria-label="${v}${good ? '，正確答案' : bad ? '，你選的，答錯' : ''}" class="opt${a === v ? ' on' : ''}${cut.includes(v) && !see ? ' cut' : ''}${good ? ' ok' : ''}${bad ? ' no' : ''}" data-act="pick" data-v="${v}"${see ? ' disabled' : ''}>${oval(v)}${text ? optBody(x, b, i) : ''}${tag}</button>`;
    }).join('')}</div>`;
  };
  const para = t => t.split('¶').map(p => `<p>${p}</p>`).join('');
  const source = y => `<a href="${CAP.docURL(y)}" target="_blank" rel="noopener">${y} 年官方試題說明（PDF）</a>`;
  CAP.explain = id => {
    const x = q(id), b = CAP.papers[x.pid].q[x.k];
    return b.x ? `<div class="x">${para(b.x)}</div>` : `<div class="x"><p>這題的詳解還沒寫好，可以先看${source(x.y)}。</p></div>`;
  };
  const why = id => {
    const e = CAP.db.log[id];
    if (!e || CAP.right(id, e.a)) return '';
    return `<fieldset class="why"><legend>這題為什麼錯？</legend>${Object.entries(CAP.WHY).map(([k, t]) => `<button type="button" class="chip" data-act="why" data-id="${id}" data-v="${k}" aria-pressed="${e.y === k}">${t}</button>`).join('')}</fieldset>`;
  };
  const after = id => {
    if (!open(id)) return '';
    const x = q(id), a = S.ans[id], good = CAP.right(id, a);
    if (x.cr) return `<section class="fb"><h2>參考解法</h2><p class="meta"><span>${esc(CAP.topicOf(x.s, x.topic))}</span><span>${esc(x.point)}</span></p>${CAP.explain(id)}</section>`;
    const plain = S.k === 'look' && !S.tid;
    const head = plain ? `答案 ${x.ans}` : good ? '答對了' : a ? `答錯了，正確答案是 ${x.ans}` : `沒有作答，正確答案是 ${x.ans}`;
    const rate = x.rate == null ? '' : `<span title="當年全國考生的通過率">全國 ${CAP.pct(x.rate)} 答對</span>`;
    return `<section class="fb ${plain ? '' : good ? 'ok' : 'no'}"><h2>${plain ? '' : icon(good ? 'ok' : 'no')}${head}</h2>
      ${x.free ? '<p class="note">這題當年公布後，因為和參考題本的題目重複，官方改為一律給分。</p>' : ''}
      <p class="meta">${rate}${x.topic ? `<span>${esc(CAP.topicOf(x.s, x.topic))}</span><span>${esc(x.point)}</span>` : ''}</p>${CAP.explain(id)}${plain ? '' : why(id)}</section>`;
  };
  CAP.acts.why = b => {
    const e = CAP.db.log[b.dataset.id];
    e.y === b.dataset.v ? delete e.y : e.y = b.dataset.v;
    CAP.save();
    $$('.why .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === e.y));
  };

  /* ---------- 答案卡 ---------- */
  /* o.jump：點整列跳題（手機抽屜）；o.graded：顯示批改結果 */
  CAP.omr = (s, o = {}) => `<ol class="omr" style="--rows:${Math.ceil(s.qs.length / 2)};--r3:${Math.ceil(s.qs.length / 3)}">${s.qs.map((id, i) => {
    const x = q(id), a = s.ans[id], see = o.graded || (s.k === 'drill' && a), good = see && !x.cr && CAP.right(id, a);
    const no = x.cr ? `非${x.k[1]}` : s.k === 'drill' ? i + 1 : x.n;
    const cells = x.cr ? `<span class="ov long${a ? ' on' : ''}"><b>${a ? '寫好了' : '寫在紙上'}</b></span>`
      : [...'ABCD'].map(v => { const c = `${a === v ? 'on' : ''}${see && !good && v === x.ans ? ' key' : ''}`; return o.live ? `<button type="button" tabindex="-1" class="ov ${c}" data-act="fill" data-i="${i}" data-v="${v}"><b>${v}</b></button>` : oval(v, c); }).join('');
    const mark = see && !x.cr ? `<i class="mk">${icon(good ? 'ok' : 'no')}</i>` : '';
    return `<li class="${i === s.cur ? 'cur' : ''}${s.flag?.[id] ? ' flag' : ''}${a ? ' has' : ''}${see && !x.cr ? (good ? ' g' : ' g miss') : ''}"><button type="button" class="no" data-act="${o.act || 'jump'}" data-i="${i}" data-id="${id}" aria-label="${x.cr ? `非選第 ${x.k[1]} 題` : `第 ${no} 題`}${a ? `，已選 ${a}` : '，未作答'}${s.flag?.[id] ? '，有記號' : ''}">${no}</button>${cells}${mark}</li>`;
  }).join('')}</ol>`;

  /* ---------- 畫面 ---------- */
  const count = () => S.qs.filter(id => S.ans[id]).length;
  const screen = () => {
    const exam = S.k === 'exam', look = S.k === 'look';
    const side = exam ? `<button type="button" class="clock" data-act="clock"></button><button type="button" class="btn fill s" data-act="submit">交卷</button>` : look ? '' : '<button type="button" class="btn s" data-act="finish">結束</button>';
    return `<section class="run" data-k="${S.k}">
      <header class="runbar"><button type="button" class="ib txtb" data-act="leave">${icon('left')}<span>${look ? '返回' : '離開'}</span></button><p class="rt1"><b>${esc(S.title)}</b><span class="cnt"></span></p>${side}</header>
      <div class="stage"><article class="pass" aria-label="選文"></article><article class="ques" aria-label="題目"><div class="qh"></div><div class="qb"></div><div class="qo"></div><div class="qa" aria-live="polite"></div><div class="qn"></div></article>
      ${S.qs.length > 1 ? '<aside class="rail" aria-label="答案卡"><h2>答案卡</h2><div class="rail-b"></div></aside>' : ''}</div>
      <div class="seg" role="tablist"><button type="button" role="tab" data-act="tab" data-v="pass">選文</button><button type="button" role="tab" data-act="tab" data-v="ques">題目</button></div>
      <footer class="dock"><div class="dock-o"></div><div class="dock-n"></div></footer></section>`;
  };
  const nextText = () => S.cur < S.qs.length - 1 ? '下一題' : S.k === 'exam' ? '檢查並交卷' : S.k === 'drill' ? '看結果' : '回到第一題';

  const card = () => { const r = $('.rail-b'); if (r) r.innerHTML = CAP.omr(S, { live: S.k === 'exam', graded: S.k === 'look' && !!S.tid }); };
  /* 只更新作答狀態，不重畫題目，避免圖片閃動 */
  const sync = () => {
    const id = S.qs[S.cur], look = S.k === 'look';
    $('.qo').innerHTML = opts(id);
    $('.qa').innerHTML = after(id);
    const big = !q(id).cr && !listed(CAP.papers[q(id).pid].q[q(id).k]) && !open(id);
    $('.dock-o').innerHTML = big ? opts(id) : '';
    $('.cnt').textContent = look ? `第 ${S.cur + 1}／${S.qs.length} 題` : `已答 ${count()}／${S.qs.length}`;
    const nav = `<button type="button" class="btn s" data-act="prev" ${S.cur ? '' : 'disabled'}>${icon('left')}上一題</button>`, nx = `<button type="button" class="btn s ${open(id) || S.k === 'exam' ? 'fill' : ''}" data-act="next">${nextText()}${icon('right')}</button>`;
    $('.qn').innerHTML = nav + nx + (matchMedia('(hover:hover)').matches ? `<p class="keys">${look ? '鍵盤：← → 換題' : '鍵盤：A–D 作答，← → 換題' + (S.k === 'exam' ? '，F 做記號' : '')}</p>` : '');
    dock(); card();
  };
  /* 手機底部：讀選文時，主要按鈕是「看題目」，不會不小心跳過這一題 */
  const dock = () => {
    const id = S.qs[S.cur], n = S.qs.length, reading = $('.run').dataset.g === '1' && tab === 'pass';
    $('.dock-n').innerHTML = `<button type="button" class="ib" data-act="prev" aria-label="上一題" ${S.cur ? '' : 'disabled'}>${icon('left')}</button><button type="button" class="btn s" data-act="card">答案卡 ${S.k === 'look' ? S.cur + 1 : count()}／${n}</button>${reading ? `<button type="button" class="btn s fill" data-act="tab" data-v="ques">看第 ${$('.qh b').textContent} 題${icon('right')}</button>` : `<button type="button" class="btn s ${open(id) || S.k === 'exam' ? 'fill' : ''}" data-act="next">${nextText()}${icon('right')}</button>`}`;
  };
  const paint = (fresh = true) => {
    const id = S.qs[S.cur], x = q(id), P = CAP.papers[x.pid], g = x.gid ? P.g[x.gid] : null, gk = x.gid ? `${x.pid}/${x.gid}/${CAP.mode()}` : '';
    const st = $('.stage'), pass = $('.pass');
    if (gk !== shownG) {
      const same = shownG && gk && shownG.split('/').slice(0, 2).join() === gk.split('/').slice(0, 2).join();
      pass.innerHTML = g ? `<h2 class="cap">第 ${g.r[0]}–${g.r[1]} 題選文</h2>${CAP.passage(x.pid, x.gid)}` : '';
      pass.scrollTop = 0; shownG = gk;
      if (!same) tab = g && S.k !== 'look' ? 'pass' : 'ques';
    }
    st.dataset.g = g ? 1 : 0;
    /* 很短的選文直接放在題目上方，不用切換 */
    st.dataset.stack = g && isText(g) && g.c < 170 && !g.t.some(b => b.length === 3) ? 1 : 0;
    $('.run').dataset.g = st.dataset.g && st.dataset.stack === '0' ? st.dataset.g : 0;
    $$('em', pass).forEach(e => e.classList.toggle('now', e.textContent === String(x.n)));
    const b = P.q[x.k], both = b.t || (g && g.t), tool = (act, ic, t, on) => `<button type="button" class="tool" data-act="${act}" ${on == null ? '' : `aria-pressed="${on}"`}>${ic ? icon(ic) : ''}${t}</button>`;
    const no = S.k === 'drill' ? S.cur + 1 : x.cr ? `非選 ${x.k[1]}` : x.n;
    $('.qh').innerHTML = `<h1><b>${no}</b><span>${S.k === 'drill' ? CAP.qName(id) : x.cr ? '非選擇題' : ''}</span></h1><div class="tools">${S.k === 'exam' ? tool('flag', 'flag', '記號', !!S.flag[id]) : ''}${!open(id) && !x.cr ? tool('cutmode', 'cut', '刪去', cutting) : ''}${P.f ? tool('fx', 'fx', '公式') : ''}${both ? tool('mode', '', CAP.mode() === 'text' ? '看原卷' : '看文字版') : ''}</div>`;
    $('.qb').innerHTML = CAP.stem(id);
    sync(); showTab();
    if (fresh) { window.scrollTo(0, 0); preload(); }
    if (S.k === 'look') history.replaceState(null, '', `#/look/${S.tid || S.pid}/${x.cr ? x.k : x.n}${S.only ? '?only=1' : ''}`);
  };
  const showTab = () => { $('.run').dataset.tab = tab; $$('.seg [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === tab)); $('.seg [data-v=ques]').textContent = `第 ${$('.qh b').textContent} 題`; dock(); };
  const preload = () => {
    const id = S.qs[S.cur + 1]; if (!id) return;
    const x = q(id), P = CAP.papers[x.pid], b = P.q[x.k];
    const load = f => { new Image().src = `q/${x.pid}/${f}`; };
    if (!isText(b) || isCut(b)) load(`${x.k}.webp`);
    if (isText(b)) [...b.t, ...(b.o || [])].forEach(t => { if (Array.isArray(t) && t.length === 3 && typeof t[0] === 'string') load(t[0]); });
  };

  /* ---------- 計時 ---------- */
  const draw = () => {
    const c = $('.clock'); if (!c) return;
    const left = S.lim ? S.lim - S.used : S.used, on = CAP.db.set.clock;
    c.textContent = on ? CAP.clock(left) : '顯示時間';
    c.setAttribute('aria-label', on ? `${S.lim ? '剩餘' : '已用'}時間 ${CAP.clock(left)}，點一下隱藏` : '顯示時間');
    c.classList.toggle('late', !!S.lim && left <= 300);
  };
  const run = () => {
    let last = performance.now();
    tick = setInterval(() => {
      const now = performance.now(), dt = CAP.lap(last, now); last = now;
      const id = S.qs[S.cur], was = S.lim - S.used;
      S.used += dt; S.sec[id] = (S.sec[id] || 0) + dt;
      if (S.lim && S.used >= S.lim) return hand(true);
      if (S.lim && was > 300 && S.lim - S.used <= 300) CAP.toast('剩 5 分鐘。沒寫的題目先選一個答案。');
      draw();
      if (++beat % 10 === 0) CAP.save();
    }, 1000);
  };
  window.addEventListener('pagehide', () => { if (S && S.k !== 'look') CAP.save(); });
  /* 手機切到別的 App 時，瀏覽器可能直接關掉這一頁，所以先存檔 */
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && S.k !== 'look') CAP.save(); });
  /* 手機轉方向後換成適合的題目畫面 */
  matchMedia('(max-width:760px)').addEventListener('change', () => { if (S && $('.run')) paint(false); });
  /* 另一個分頁存了紀錄時，正在寫的這份以這一頁為準，答案才不會不見 */
  CAP.hold = () => { if (S?.k === 'exam') CAP.db.live[S.pid] = S; else if (S?.k === 'drill') CAP.db.drill = S; };

  const enter = async s => {
    await CAP.need(s.qs);
    /* 等這一頁真的要顯示才換成這一份；網路慢、連點兩份考卷時，答案才不會記錯份 */
    return {
      title: s.title, html: '', after: () => {
        S = s; CAP.hold(); tab = 'ques'; cutting = false; shownG = null;
        $('#main').innerHTML = screen(); paint(); if (S.k !== 'look') run(); draw();
        CAP.stop = () => { clearInterval(tick); if (S && S.k !== 'look') CAP.save(); S = null; };
      },
    };
  };

  /* ---------- 開始、繼續 ---------- */
  CAP.newExam = (pid, timed) => {
    const qs = CAP.full(pid);
    CAP.db.live[pid] = { k: 'exam', pid, title: `${pid.slice(0, 3)} ${SUBJ[pid.slice(4)].name}`, qs, cur: 0, ans: {}, flag: {}, cut: {}, sec: {}, used: 0, lim: timed ? SUBJ[pid.slice(4)].min * 60 : 0 };
    CAP.save(); CAP.go(`do/${pid}`);
  };
  CAP.newDrill = (title, qs, back) => {
    if (!qs.length) return CAP.toast('沒有符合條件的題目。');
    CAP.db.drill = { k: 'drill', title, qs, cur: 0, ans: {}, cut: {}, sec: {}, used: 0, lim: 0, back: back || 'practice' };
    CAP.save(); CAP.go('do/drill');
  };
  CAP.acts.exam = b => CAP.newExam(b.dataset.pid, b.dataset.timed === '1');

  CAP.views.do = ([k]) => {
    if (k === 'drill') {
      const d = CAP.db.drill;
      if (!d) { CAP.go('practice'); return null; }
      return d.done ? summary(d) : enter(d);
    }
    const s = CAP.db.live[k];
    if (!s) { CAP.go(I.papers[k] ? `paper/${k}` : ''); return null; }
    return enter(s);
  };
  /* 看詳解：#/look/<考卷或作答紀錄>/<題號> */
  CAP.views.look = ([k, n], o) => {
    const t = CAP.db.tries.find(x => x.id === k), pid = t ? t.pid : k;
    if (!I.papers[pid]) { CAP.go(''); return null; }
    const ids = CAP.full(pid), ans = {};
    if (t) CAP.ids(pid).forEach((id, i) => { if (t.ans[i] !== '-') ans[id] = t.ans[i]; });
    const qs = o.only && t ? ids.filter(id => !q(id).cr && !CAP.right(id, ans[id])) : ids;
    if (!qs.length) { CAP.go(`result/${k}`); return null; }
    return enter({ k: 'look', tid: t && t.id, pid, only: !!o.only, title: `${CAP.paperName(pid)}詳解`, qs, ans, cur: Math.max(0, qs.findIndex(id => q(id).cr ? q(id).k === n : q(id).n === +n)) });
  };

  /* ---------- 操作 ---------- */
  const pick = (i, v) => {
    const id = S.qs[i];
    if (open(id) || q(id).cr) return;
    if (cutting && i === S.cur) {
      const c = S.cut[id] || '';
      S.cut[id] = c.includes(v) ? c.replace(v, '') : c + v;
    } else {
      S.ans[id] === v && S.k === 'exam' ? delete S.ans[id] : S.ans[id] = v;
      if (S.k === 'drill') { CAP.record(id, v); cutting = false; }
    }
    CAP.save();
    if (S.k === 'drill') { $$('.tool[data-act=cutmode]').forEach(t => open(id) ? t.remove() : 0); }
    sync();
    if (S.k === 'drill' && open(id)) $('.fb')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  const move = d => { const n = S.cur + d; if (n < 0) return; if (n >= S.qs.length) return S.k === 'exam' ? CAP.acts.submit() : S.k === 'drill' ? CAP.acts.finish() : to(0); to(n); };
  const to = i => { S.cur = i; CAP.shut(); if (S.k !== 'look') CAP.save(); paint(); };
  Object.assign(CAP.acts, {
    pick: b => pick(S.cur, b.dataset.v),
    fill: b => { const i = +b.dataset.i; cutting = false; pick(i, b.dataset.v); if (i !== S.cur) to(i); else paint(false); },
    jump: b => to(+b.dataset.i),
    prev: () => move(-1), next: () => move(1),
    tab: b => { tab = b.dataset.v; showTab(); window.scrollTo(0, 0); },
    wrote: () => { const id = S.qs[S.cur]; S.ans[id] ? delete S.ans[id] : S.ans[id] = 'Y'; CAP.save(); sync(); },
    flag: b => { const id = S.qs[S.cur]; S.flag[id] ? delete S.flag[id] : S.flag[id] = 1; b.setAttribute('aria-pressed', !!S.flag[id]); CAP.save(); card(); },
    cutmode: b => { cutting = !cutting; b.setAttribute('aria-pressed', cutting); if (cutting) CAP.toast('點選項就會畫掉，再點一次還原。畫完再按一次「刪去」。'); },
    mode: () => { CAP.db.set.mode = CAP.mode() === 'text' ? 'image' : 'text'; CAP.save(); paint(false); },
    clock: () => { CAP.db.set.clock = !CAP.db.set.clock; CAP.save(); draw(); },
    card: () => CAP.sheet('答案卡', CAP.omr(S, { graded: S.k === 'look' && !!S.tid })),
    fx: () => { const pid = q(S.qs[S.cur]).pid, f = CAP.papers[pid].f; CAP.sheet('參考公式', CAP.mode() === 'text' ? txt(pid, 'formula', { w: f[0], t: f[2] }, f[2]) : `<img class="wide" src="q/${pid}/formula.webp" width="${f[0]}" height="${f[1]}" alt="數學科參考公式">`); },
    zoom: b => { const w = +b.dataset.w, small = innerWidth <= 760, box = Math.min(innerWidth - 24, 1100), d = CAP.sheet('放大', `<div class="zoom" tabindex="0"><img src="${b.dataset.src}" alt="" style="width:${Math.round(Math.min(w * 1.2, Math.max(box - 24, w * (small ? .62 : .85))))}px"></div>`, 'full'); $('.zoom', d).focus(); },
    leave: () => {
      if (S.k === 'exam') { const p = S.pid; CAP.toast('已存檔，下次從這一題繼續。'); CAP.go(`paper/${p}`); }
      else if (S.k === 'look') CAP.go(S.tid ? `result/${S.tid}` : `paper/${S.pid}`);
      else { if (count()) CAP.toast('已存檔，可以從首頁繼續。'); CAP.go(S.back); }
    },
    submit: () => {
      const no = id => { const x = q(id); return x.cr ? `非${x.k[1]}` : x.n; }, chips = a => `<p class="chips">${a.map(id => `<button type="button" class="chip" data-act="jump" data-i="${S.qs.indexOf(id)}">${no(id)}</button>`).join('')}</p>`;
      const miss = S.qs.filter(id => !S.ans[id] && !q(id).cr), fl = S.qs.filter(id => S.flag[id]);
      CAP.sheet('要交卷了嗎？', `${miss.length ? `<p>還有 ${miss.length} 題沒有作答。等級只看答對題數，沒把握也先選一個。</p>${chips(miss)}` : '<p>選擇題都作答了。</p>'}${fl.length ? `<p>做了記號的題目：</p>${chips(fl)}` : ''}<p class="row"><button type="button" class="btn" data-act="shut">繼續作答</button><button type="button" class="btn fill" data-act="hand">交卷</button></p>`);
    },
    hand: () => hand(false),
    finish: () => { if (!count()) return CAP.go(S.back); S.done = true; CAP.save(); CAP.route(); },
  });

  const hand = auto => {
    clearInterval(tick);
    const { pid } = S, P = I.papers[pid], ids = CAP.ids(pid);
    const t = { id: `t${Date.now().toString(36)}`, pid, at: Date.now(), used: Math.round(S.lim ? Math.min(S.used, S.lim) : S.used), timed: S.lim > 0, ans: ids.map(id => S.ans[id] || '-').join(''), sec: ids.map(id => Math.round(S.sec[id] || 0)) };
    ids.forEach(id => { if (S.ans[id]) CAP.record(id, S.ans[id]); });
    t.right = ids.filter(id => CAP.right(id, S.ans[id])).length;
    if (P.cr) t.cr = P.cr.map(() => null); else t.lv = CAP.level(pid, t.right);
    CAP.db.tries.unshift(t);
    delete CAP.db.live[pid];
    CAP.save(); S = null; CAP.stop = null;
    if (auto) CAP.toast('時間到，已自動交卷。');
    CAP.go(`result/${t.id}`);
  };

  document.addEventListener('keydown', e => {
    if (!S || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toUpperCase(), v = 'ABCD'.includes(k) && k.length === 1 ? k : '1234'.includes(k) && k.length === 1 ? 'ABCD'[k - 1] : null;
    /* 按住不放會一直重複觸發，只算第一下，答案才不會被取消 */
    if (v && S.k !== 'look') { e.preventDefault(); if (!e.repeat) pick(S.cur, v); }
    else if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'ArrowLeft') move(-1);
    else if (k === 'F' && S.k === 'exam' && !e.repeat) $('.tool[data-act=flag]')?.click();
  });

  /* ---------- 一組練習的結果 ---------- */
  const summary = d => {
    const done = d.qs.filter(id => d.ans[id]), right = done.filter(id => CAP.right(id, d.ans[id])), wrong = done.filter(id => !CAP.right(id, d.ans[id]));
    const nat = done.filter(id => q(id).rate != null), avg = nat.length ? nat.reduce((a, id) => a + q(id).rate, 0) / nat.length : null;
    return {
      title: '練習結果', html: `<div class="wrap narrow"><p class="eyebrow">${esc(d.title)}</p><h1>${done.length} 題答對 ${right.length} 題</h1>
        <p>${avg == null ? '' : `這幾題的全國平均答對率是 ${CAP.pct(avg)}，你是 ${CAP.pct(right.length / done.length)}。`}${wrong.length ? `答錯的 ${wrong.length} 題已放進錯題本，明天會提醒你複習。` : ''}</p>
        <div class="omrbox">${CAP.omr(d, { graded: true, act: 'back' })}</div>
        <p class="row"><a class="btn fill" href="#/${d.back}">${d.back === 'book' ? '回錯題本' : '再練一組'}</a><a class="btn" href="#/">回首頁</a></p></div>`,
    };
  };
  /* 從結果點回單題 */
  CAP.acts.back = b => { const d = CAP.db.drill; d.done = false; d.cur = +b.dataset.i; CAP.save(); CAP.route(); };
})();
