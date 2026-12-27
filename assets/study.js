/* 主題練習、錯題本、分析、列印 */
(function () {
  'use strict';
  const CAP = window.CAP, { $, $$, esc, q, icon, oval, I, SUBJ, YEARS, GAP } = CAP;
  const SUBS = Object.keys(SUBJ);
  const tabs = (at, to) => `<div class="pick" role="group" aria-label="科目">${SUBS.map(s => `<a class="ovb" href="#/${to(s)}" ${s === at ? 'aria-current="true"' : ''}>${oval(SUBJ[s].name, s === at ? 'on' : '')}</a>`).join('')}</div>`;

  /* ---------- 主題練習：條件都寫在網址裡，可以直接分享 ---------- */
  const DIFF = { base: ['基礎', '全國七成以上答對'], mid: ['中等', '五到七成答對'], top: ['挑戰', '不到一半答對'] };
  const STATE = { new: '沒寫過', wrong: '寫錯的' };
  const level = r => r == null ? '' : r >= .7 ? 'base' : r >= .5 ? 'mid' : 'top';
  const parse = o => ({ s: SUBJ[o.s] ? o.s : 'chinese', t: (o.t || '').split(',').filter(Boolean), d: DIFF[o.d] ? o.d : '', y: YEARS.includes(o.y) ? o.y : '', st: STATE[o.st] ? o.st : '', n: ['10', '20', 'all'].includes(o.n) ? o.n : '10' });
  const query = F => new URLSearchParams(Object.entries({ ...F, t: F.t.join(',') }).filter(([, v]) => v)).toString().replace(/%2C/g, ',');
  const pool = (F, topic) => CAP.ALL.filter(id => {
    const x = q(id), e = CAP.did(id) && CAP.db.log[id];
    return x.s === F.s && (topic ? x.topic === topic : !F.t.length || F.t.includes(x.topic)) && (!F.d || level(x.rate) === F.d) && (!F.y || x.y === F.y) && (F.st === 'new' ? !e : F.st === 'wrong' ? e && !CAP.right(id, e.a) : true);
  });
  let F;
  const body = () => {
    const stat = Object.fromEntries(CAP.topics(F.s).map(r => [r.t, r])), areas = {};
    I.topics[F.s].forEach(([t, name, area]) => { if (stat[t]) (areas[area] = areas[area] || []).push([t, name]); });
    const opt = (k, v, label, tip) => `<button type="button" class="ovb" data-act="filter" data-k="${k}" data-v="${v}" aria-pressed="${F[k] === v}" ${tip ? `title="${tip}"` : ''}>${oval(label, F[k] === v ? 'on' : '')}</button>`;
    const n = pool(F).length;
    return `<h2>主題<small>${F.t.length ? `選了 ${F.t.length} 個 <button type="button" class="lk" data-act="filter" data-k="t0">全部取消</button>` : '不選就是全部'}</small></h2>
      ${Object.entries(areas).map(([a, list]) => `<h3>${a}</h3><ul class="tps">${list.map(([t, name]) => { const r = stat[t], c = pool(F, t).length, on = F.t.includes(t); return `<li><button type="button" class="tp" data-act="filter" data-k="t" data-v="${t}" aria-pressed="${on}" ${c ? '' : 'data-none'}>${oval('', on ? 'on' : '')}<span class="tp-n">${esc(name)}</span><span class="tp-c">${c} 題</span><span class="tp-r">${r.n ? `答對 ${r.right}／${r.n}` : '還沒寫過'}</span></button></li>`; }).join('')}</ul>`).join('')}
      <h2>條件</h2><dl class="cond"><div><dt>難度</dt><dd>${opt('d', '', '全部')}${Object.entries(DIFF).map(([k, v]) => opt('d', k, v[0], v[1])).join('')}</dd></div><div><dt>年度</dt><dd>${opt('y', '', '全部')}${YEARS.map(y => opt('y', y, y)).join('')}</dd></div><div><dt>範圍</dt><dd>${opt('st', '', '全部')}${Object.entries(STATE).map(([k, v]) => opt('st', k, v)).join('')}</dd></div></dl>
      <div class="gobar"><p>符合 <b>${n}</b> 題</p><div>${opt('n', '10', '10<i> 題</i>')}${opt('n', '20', '20<i> 題</i>')}${opt('n', 'all', '全部')}</div><button type="button" class="btn fill" data-act="drill" ${n ? '' : 'disabled'}>開始<i>練習</i></button></div>`;
  };
  CAP.views.practice = (a, o) => {
    if (!Object.keys(o).length && CAP.db.prac.q) o = Object.fromEntries(new URLSearchParams(CAP.db.prac.q));
    F = parse(o); CAP.db.prac = { q: query(F) }; CAP.save();
    history.replaceState(null, '', `#/practice?${query(F)}`);
    return { title: '主題練習', html: `<div class="wrap narrow"><h1>主題練習</h1><p>寫完一題就看詳解。難度依當年全國通過率分。</p>${tabs(F.s, s => `practice?s=${s}&n=${F.n}`)}<div id="pb">${body()}</div></div>` };
  };
  CAP.acts.filter = b => {
    const { k, v } = b.dataset;
    if (k === 't0') F.t = []; else if (k === 't') F.t = F.t.includes(v) ? F.t.filter(x => x !== v) : [...F.t, v]; else F[k] = v;
    CAP.db.prac = { q: query(F) }; CAP.save();
    history.replaceState(null, '', `#/practice?${query(F)}`);
    $('#pb').innerHTML = body();
    $(`#pb [data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  };
  CAP.acts.drill = () => {
    const ids = pool(F), n = F.n === 'all' ? ids.length : +F.n;
    CAP.newDrill(`${SUBJ[F.s].name}${F.t.length === 1 ? `・${CAP.topicOf(F.s, F.t[0])}` : '練習'}`, CAP.draw(ids, n), 'practice');
  };

  /* ---------- 錯題本 ---------- */
  CAP.acts.review = b => {
    const s = b.dataset.s, ids = CAP.due().filter(id => !s || q(id).s === s);
    CAP.newDrill(`${s ? SUBJ[s].name : ''}錯題複習`, CAP.draw(ids, 30), 'book');
  };
  const when = d => { const n = d - CAP.today(); return n <= 0 ? '今天複習' : n === 1 ? '明天複習' : `${n} 天後複習`; };
  CAP.views.book = (a, o) => {
    const log = CAP.db.log, all = CAP.book(), s = SUBJ[o.s] ? o.s : '', due = CAP.due(), t0 = CAP.today();
    if (!all.length) return { title: '錯題本', html: `<div class="wrap narrow"><h1>錯題本</h1><p>目前沒有錯題。模考或練習答錯的題目會自動放進來，隔天提醒你再寫一次。複習時每答對一次，就隔更久再考你，連對 ${GAP.length} 次就畢業。</p><p class="row"><a class="btn fill" href="#/practice">去練習</a><a class="btn" href="#/mock">去模考</a></p></div>` };
    const list = all.filter(id => !s || q(id).s === s).sort((x, y) => log[x].d - log[y].d || (x < y ? -1 : 1)), dueS = due.filter(id => !s || q(id).s === s);
    const week = ['日', '一', '二', '三', '四', '五', '六'], soon = [...Array(7)].map((_, i) => all.filter(id => i ? log[id].d === t0 + i : log[id].d <= t0).length);
    return {
      title: '錯題本', html: `<div class="wrap narrow"><h1>錯題本</h1><p>答錯的題目隔 ${GAP[0]} 天再寫一次。到了複習日答對，間隔就拉長為 ${GAP.slice(1).join('、')} 天，連對 ${GAP.length} 次就畢業；中間又錯，就從頭開始。提早寫對不算次數。</p>
        <ol class="days">${soon.map((n, i) => `<li class="${i ? '' : 'now'}${n ? '' : ' zero'}"><span>${i ? `週${week[(new Date().getDay() + i) % 7]}` : '今天'}</span><b>${n}</b></li>`).join('')}</ol>
        <div class="pick" role="group" aria-label="科目"><a class="ovb" href="#/book" ${s ? '' : 'aria-current="true"'}>${oval('全部', s ? '' : 'on')}</a>${SUBS.filter(k => all.some(id => q(id).s === k)).map(k => `<a class="ovb" href="#/book?s=${k}" ${s === k ? 'aria-current="true"' : ''}>${oval(SUBJ[k].name, s === k ? 'on' : '')}</a>`).join('')}</div>
        <p class="row">${dueS.length ? `<button type="button" class="btn fill" data-act="review" data-s="${s}">開始今天的複習（${Math.min(dueS.length, 30)} 題）</button>` : '<span class="done">今天該複習的都寫完了。</span>'}<a class="btn" href="#/print?s=${s}">${icon('print')}列印成考卷</a></p>
        <ul class="wrongs">${list.map(id => { const x = q(id), e = log[id]; return `<li><a href="#/look/${x.pid}/${x.n}"><b>${CAP.qName(id)}</b><span>${esc([CAP.topicOf(x.s, x.topic), x.point].filter(Boolean).join('：'))}${e.y ? `　${CAP.WHY[e.y]}` : ''}</span></a><span class="steps" role="img" aria-label="已連續答對 ${e.b} 次，共需 ${GAP.length} 次">${GAP.map((_, i) => `<i class="${i < e.b ? 'on' : ''}"></i>`).join('')}</span><span class="next">${when(e.d)}</span><button type="button" class="ib" data-act="unbook" data-id="${id}" aria-label="把${CAP.qName(id)}移出錯題本">${icon('close')}</button></li>`; }).join('')}</ul></div>`,
    };
  };
  CAP.acts.unbook = b => { const e = CAP.db.log[b.dataset.id]; delete e.b; delete e.d; CAP.save(); b.closest('li').remove(); CAP.badge(); CAP.toast('已移出錯題本。'); };

  /* ---------- 列印錯題：題目在前，答案與詳解在最後 ---------- */
  CAP.views.print = async (a, o) => {
    const s = SUBJ[o.s] ? o.s : '', ids = CAP.book().filter(id => !s || q(id).s === s).sort((x, y) => { const m = q(x), n = q(y); return SUBS.indexOf(m.s) - SUBS.indexOf(n.s) || n.y - m.y || m.n - n.n; });
    if (!ids.length) { CAP.go('book'); return null; }
    await CAP.need(ids);
    let last = '';
    const img = (pid, k, b, name) => `<img src="q/${pid}/${k}.webp" width="${b.w}" height="${b.h}" style="--w:${b.w}" alt="${name}">`;
    const sheet = ids.map((id, i) => {
      const x = q(id), P = CAP.papers[x.pid], g = x.gid && `${x.pid}/${x.gid}`, pre = g && g !== last ? `<div class="pp">${img(x.pid, x.gid, P.g[x.gid], '選文')}</div>` : ''; last = g || '';
      return `${pre}<div class="pq"><p>${i + 1}. <span>${CAP.qName(id)}</span></p>${img(x.pid, x.k, P.q[x.k], CAP.qName(id))}</div>`;
    }).join('');
    return {
      title: '列印錯題', html: `<div class="wrap narrow print"><div class="noprint"><h1>列印錯題</h1><p>共 ${ids.length} 題。題目在前面，答案和詳解在最後，方便寫完再對。</p><p class="row"><button type="button" class="btn fill" data-act="doprint">${icon('print')}列印</button><a class="btn" href="#/book?s=${s}">回錯題本</a></p></div>
        <h2 class="ph">${s ? SUBJ[s].name : ''}錯題卷<span>班級座號　　　　　　　日期　　　　　　</span></h2>${sheet}
        <section class="pa"><h2>答案與詳解</h2>${ids.map((id, i) => `<div><b>${i + 1}. ${q(id).ans}</b> <span>${CAP.qName(id)}</span>${CAP.explain(id)}</div>`).join('')}</section></div>`,
    };
  };
  CAP.acts.doprint = async () => { await Promise.all($$('.print img').map(i => i.decode?.().catch(() => 0))); window.print(); };

  /* ---------- 分析 ---------- */
  CAP.views.stats = (a, o) => {
    const log = CAP.db.log, s = SUBJ[o.s] ? o.s : SUBS.find(k => CAP.ALL.some(id => q(id).s === k && log[id])) || 'chinese';
    if (!Object.keys(log).length) return { title: '分析', html: '<div class="wrap narrow"><h1>分析</h1><p>寫過題目之後，這裡會拿你的答對率和同一批題目的全國平均相比，找出最該補的主題。</p><p class="row"><a class="btn fill" href="#/mock">先寫一份模考</a><a class="btn" href="#/practice">從主題練習開始</a></p></div>' };
    const line = k => {
      const all = CAP.ALL.filter(id => q(id).s === k), d = all.filter(CAP.did), r = d.filter(id => CAP.right(id, log[id].a)).length, rt = d.filter(id => q(id).rate != null);
      const best = CAP.db.tries.filter(t => t.pid.endsWith(k) && t.lv).reduce((m, t) => CAP.rank(t.lv) > CAP.rank(m) ? t.lv : m, '');
      return `<tr><th scope="row">${SUBJ[k].name}</th><td>${d.length}<small>／${all.length}</small></td><td>${d.length ? CAP.pct(r / d.length) : '–'}</td><td>${rt.length ? CAP.pct(rt.reduce((x, id) => x + q(id).rate, 0) / rt.length) : '–'}</td><td>${best ? oval(best, 'on') : '–'}</td></tr>`;
    };
    const rows = CAP.topics(s), did = rows.filter(r => r.n).sort((x, y) => (x.acc - x.nat) - (y.acc - y.nat)), none = rows.filter(r => !r.n);
    const weak = did.filter(r => r.n >= 3 && r.acc < r.nat).slice(0, 3);
    const hist = CAP.db.tries.filter(t => t.pid.endsWith(s) && t.lv).slice(0, 10).reverse();
    const ys = {}; Object.keys(log).forEach(id => { if (q(id).s === s && log[id].y && !CAP.right(id, log[id].a)) ys[log[id].y] = (ys[log[id].y] || 0) + 1; });
    const max = Math.max(1, ...Object.values(ys));
    return {
      title: '分析', html: `<div class="wrap narrow"><h1>分析</h1><p>每一題以最近一次作答計算。</p>
        <table class="sum"><thead><tr><td></td><th scope="col">寫過</th><th scope="col">答對率</th><th scope="col">全國平均</th><th scope="col">最好等級</th></tr></thead><tbody>${SUBS.map(line).join('')}</tbody></table>
        ${tabs(s, k => `stats?s=${k}`)}
        ${weak.length ? `<h2>${SUBJ[s].name}先補這裡</h2><ul class="picks">${weak.map(r => `<li><a href="#/practice?s=${s}&t=${r.t}"><b>${esc(r.name)}</b><span>答對 ${r.right}／${r.n}，比全國低 ${Math.round((r.nat - r.acc) * 100)} 個百分點</span><i>去練習</i></a></li>`).join('')}</ul>` : did.length ? `<p>${SUBJ[s].name}目前沒有明顯落後全國的主題（每個主題要寫過 3 題以上才會列入）。</p>` : ''}
        ${hist.length ? `<h2>模考等級變化</h2><ol class="hist">${hist.map(t => `<li><a href="#/result/${t.id}">${oval(t.lv, 'on')}<span>${t.pid.slice(0, 3)} 年</span><span>${CAP.date(t.at)}</span></a></li>`).join('')}</ol>` : ''}
        ${did.length ? `<h2>各主題表現</h2><p class="note">落後最多的排在最上面。題數少的時候，結果參考就好。</p>${CAP.meters(did, s)}` : `<p>還沒寫過${SUBJ[s].name}的題目。</p>`}
        ${none.length ? `<h2>還沒寫過的主題</h2><p class="chips">${none.map(r => `<a class="chip" href="#/practice?s=${s}&t=${r.t}">${esc(r.name)}</a>`).join('')}</p>` : ''}
        ${Object.keys(ys).length ? `<h2>錯的原因</h2><ul class="meters plain">${Object.entries(ys).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<li><span class="m-n">${CAP.WHY[k]}</span><span class="m-b" aria-hidden="true"><i style="width:${n / max * 100}%"></i></span><span class="m-v">${n} 題</span></li>`).join('')}</ul>` : ''}</div>`,
    };
  };
})();
