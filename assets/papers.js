/* 首頁成績卡、模考時程、考卷頁、成績頁 */
(function () {
  'use strict';
  const CAP = window.CAP, { $, $$, esc, q, icon, oval, I, SUBJ, YEARS, LEVELS } = CAP;
  const SUBS = Object.keys(SUBJ);
  const exam = pid => I.papers[pid];
  const size = pid => exam(pid).cr ? `${exam(pid).q.length} 題選擇、${exam(pid).cr.length} 題非選` : `${exam(pid).q.length} 題`;

  /* ---------- 首頁 ---------- */
  const cell = pid => {
    const best = CAP.best(pid), live = CAP.db.live[pid], n = live ? Object.keys(live.ans).length : 0;
    const label = `${CAP.paperName(pid)}，${best ? (best === '自評' ? '等你自評非選題' : `最好等級 ${best}`) : live ? `寫到一半，已答 ${n} 題` : '還沒寫'}`;
    return `<td><a href="#/paper/${pid}" aria-label="${label}">${oval(best || (live ? '續寫' : ''), best ? 'on' : live ? 'half' : '')}</a></td>`;
  };
  const task = (t, sub, action) => `<li><div><b>${t}</b><p>${sub}</p></div>${action}</li>`;
  CAP.views.home = () => {
    const db = CAP.db, left = CAP.daysLeft(), done = Object.keys(I.papers).filter(p => db.tries.some(t => t.pid === p)).length;
    const list = [], due = CAP.due().length, fresh = !db.tries.length && !Object.keys(db.log).length && !Object.keys(db.live).length;
    for (const [pid, s] of Object.entries(db.live)) list.push(task(`${CAP.paperName(pid)}寫到一半`, `已答 ${Object.keys(s.ans).length}／${s.qs.length} 題${s.lim ? `，剩 ${CAP.span(Math.max(0, s.lim - s.used))}` : ''}`, `<a class="btn fill s" href="#/do/${pid}">繼續</a>`));
    if (db.drill && !db.drill.done) list.push(task(esc(db.drill.title), `練到第 ${Math.min(Object.keys(db.drill.ans).length + 1, db.drill.qs.length)} 題，共 ${db.drill.qs.length} 題`, '<a class="btn fill s" href="#/do/drill">繼續</a>'));
    for (const t of db.tries.filter(t => t.cr && t.lv == null)) list.push(task(`${CAP.paperName(t.pid)}還沒算出等級`, '非選題對照參考解法，自己評分', `<a class="btn fill s" href="#/result/${t.id}">去評分</a>`));
    if (due) list.push(task(`錯題複習 ${due} 題`, '隔幾天再寫一次，才會真的記住', '<button type="button" class="btn fill s" data-act="review">開始</button>'));
    /* 某一年寫了一部分：照考程順序，提醒下一科 */
    const half = YEARS.map(y => ({ y, todo: ['social', 'math', 'chinese', 'science', 'english'].filter(s => !db.tries.some(t => t.pid === `${y}-${s}`) && !db.live[`${y}-${s}`]) })).find(x => x.todo.length && x.todo.length < 5);
    if (half) list.push(task(`${half.y} 年還有 ${half.todo.length} 科沒寫`, `剩下${half.todo.map(s => SUBJ[s].name).join('、')}`, `<a class="btn s" href="#/paper/${half.y}-${half.todo[0]}">寫${SUBJ[half.todo[0]].name}</a>`));
    if (fresh) list.push(task('第一次來，先寫一份考卷', '寫完會看到等級，也會知道該從哪裡開始複習', '<a class="btn fill s" href="#/paper/115-chinese">從國文開始</a>'));
    list.push(`<li class="quick"><div><b>隨手練 10 題</b><p>從還沒寫過的題目裡抽</p></div><div class="five">${SUBS.map(s => `<button type="button" class="ovb" data-act="quick" data-s="${s}">${oval(SUBJ[s].name)}</button>`).join('')}</div></li>`);
    const wr = y => { const w = db.write[y]; return `<td><a href="#/writing/${y}" aria-label="${y} 年寫作，${w?.lv ? `自評 ${w.lv} 級分` : w?.text || w?.used ? '寫到一半' : '還沒寫'}">${oval(w?.lv ? `${w.lv} 級` : w?.text || w?.used ? '續寫' : '', w?.lv ? 'on' : w?.text || w?.used ? 'half' : '')}</a></td>`; };
    return {
      html: `<div class="wrap home"><section class="ans" aria-labelledby="ct">
        <div class="ans-h"><h1 id="ct">歷屆成績卡</h1><p>點一格開始寫。寫完就塗滿，格子裡是你最好的等級。</p></div>
        <dl class="fields">${left >= 0 ? `<div><dt>${CAP.EXAM.year} 年會考</dt><dd>${CAP.EXAM.text}</dd></div><div><dt>倒數</dt><dd><b>${left}</b> 天</dd></div>` : ''}<div><dt>已完成</dt><dd><b>${done}</b>／${Object.keys(I.papers).length} 份</dd></div></dl>
        <table class="grid"><thead><tr><td></td>${YEARS.map(y => `<th scope="col">${y}</th>`).join('')}</tr></thead><tbody>
        ${SUBS.map(s => `<tr><th scope="row">${SUBJ[s].name}</th>${YEARS.map(y => cell(`${y}-${s}`)).join('')}</tr>`).join('')}
        <tr><th scope="row">寫作</th>${YEARS.map(wr).join('')}</tr></tbody></table><p class="note">這不是官方網站。詳解由 AI 撰寫，可能有錯，請以官方資料和老師的說明為準。<a href="#/about">關於這個網站</a></p></section>
        <section class="today" aria-labelledby="td"><h2 id="td">今天做什麼</h2><ul>${list.join('')}</ul></section></div>`,
    };
  };
  CAP.acts.quick = b => {
    const s = b.dataset.s, all = CAP.ALL.filter(id => q(id).s === s), fresh = all.filter(id => !CAP.did(id));
    CAP.newDrill(`${SUBJ[s].name}隨手練`, CAP.draw(fresh.length >= 10 ? fresh : all, 10), '');
  };

  /* ---------- 模考時程 ---------- */
  CAP.views.mock = (a, o) => {
    const y = YEARS.includes(o.y) ? o.y : YEARS[0];
    const row = s => {
      const pid = `${y}-${s}`, best = CAP.best(pid), live = CAP.db.live[pid];
      return `<li><time>${SUBJ[s].at}</time><div><b>${SUBJ[s].full || SUBJ[s].name}</b><p>${size(pid)}，${SUBJ[s].min} 分鐘</p></div>${best ? oval(best, 'on') : ''}<a class="btn s${best ? '' : ' fill'}" href="#/${live ? 'do' : 'paper'}/${pid}">${live ? '繼續' : best ? '再寫一次' : '去考試'}</a></li>`;
    };
    const w = CAP.db.write[y];
    return {
      title: '模考', html: `<div class="wrap narrow"><h1>模考</h1><p>照官方兩天的順序和時間寫，最接近真正上場的感覺。</p>
        <div class="pick" role="group" aria-label="年度">${YEARS.map(v => `<a class="ovb" href="#/mock?y=${v}" ${v === y ? 'aria-current="true"' : ''}>${oval(v, v === y ? 'on' : '')}</a>`).join('')}</div>
        <h2>第一天</h2><ol class="plan">${['social', 'math', 'chinese'].map(row).join('')}<li><time>15:50–16:40</time><div><b>寫作測驗</b><p>一篇作文，50 分鐘</p></div>${w?.lv ? oval(`${w.lv} 級`, 'on') : ''}<a class="btn s${w?.lv ? '' : ' fill'}" href="#/writing/${y}">${w?.lv ? '再看一次' : '去寫作'}</a></li></ol>
        <h2>第二天</h2><ol class="plan">${['science', 'english'].map(row).join('')}<li class="off"><time>12:05–12:30</time><div><b>英語（聽力）</b><p>這個網站不含聽力</p></div></li></ol></div>`,
    };
  };

  /* ---------- 等級對照 ---------- */
  const range = b => !b ? '–' : b[0] === b[1] ? b[0] : `${b[0]}–${b[1]}`;
  const ladder = (pid, cr, on) => {
    const b = CAP.bands(pid, cr), sh = exam(pid).share;
    return `<ol class="ladder">${LEVELS.map(l => `<li${b[l] ? '' : ' class="off"'}>${oval(l, l === on ? 'on' : '')}<b>${range(b[l])}</b><span>${sh[l].toFixed(1)}%</span></li>`).join('')}</ol>`;
  };
  const ladderNote = pid => `上排是需要答對的題數，下排是 ${pid.slice(0, 3)} 年全國考生拿到這個等級的比例。${pid.endsWith('english') ? '英語題數採官方「免考聽力」的對照表，只看閱讀；正式成績會加計聽力，全國比例也是含聽力的結果。' : ''}`;

  /* ---------- 考卷頁 ---------- */
  CAP.views.paper = ([pid]) => {
    if (!exam(pid)) { CAP.go(''); return null; }
    const s = SUBJ[pid.slice(4)], live = CAP.db.live[pid], tries = CAP.db.tries.filter(t => t.pid === pid), math = !!exam(pid).grid;
    return {
      title: CAP.paperName(pid), html: `<div class="wrap narrow"><p class="eyebrow"><a href="#/mock?y=${pid.slice(0, 3)}">${pid.slice(0, 3)} 年模考</a></p><h1>${pid.slice(0, 3)} 年${s.full || s.name}</h1>
        <p>${size(pid)}，官方考試時間 ${s.min} 分鐘。等級只看答對題數，沒把握也選一個答案。</p>
        ${live ? `<div class="live"><p>上次寫到一半：已答 ${Object.keys(live.ans).length}／${live.qs.length} 題${live.lim ? `，剩 ${CAP.span(Math.max(0, live.lim - live.used))}` : ''}</p><p class="row"><a class="btn fill" href="#/do/${pid}">繼續作答</a><button type="button" class="btn" data-act="restart" data-pid="${pid}">重新開始</button></p></div>`
          : `<p class="row"><button type="button" class="btn fill" data-act="exam" data-pid="${pid}" data-timed="1">開始模考（倒數 ${s.min} 分鐘）</button><button type="button" class="btn" data-act="exam" data-pid="${pid}" data-timed="0">不限時間</button><a class="btn" href="#/look/${pid}/1">直接看題目和詳解</a></p>`}
        ${tries.length ? `<h2>我的紀錄</h2><ul class="tries">${tries.map(t => `<li><a href="#/result/${t.id}">${oval(t.lv || '自評', 'on')}<span><b>答對 ${t.right} 題</b>${CAP.date(t.at)}，${t.timed ? '' : '不限時間，'}用了 ${CAP.span(t.used)}</span></a></li>`).join('')}</ul>` : ''}
        <h2>等級對照</h2>${math ? `<div class="crp" role="radiogroup" aria-label="非選題得分"><span>如果非選題拿到</span><div>${[0, 1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="ovb" role="radio" aria-checked="${n === 3}" data-act="crp" data-pid="${pid}" data-n="${n}">${oval(n, n === 3 ? 'on' : '')}</button>`).join('')}</div><span>分</span></div>` : ''}
        <div id="lad">${ladder(pid, 3)}</div><p class="note">${ladderNote(pid)}</p></div>`,
    };
  };
  CAP.acts.crp = b => { $$('.crp .ovb').forEach(x => { x.setAttribute('aria-checked', x === b); $('.ov', x).classList.toggle('on', x === b); }); $('#lad').innerHTML = ladder(b.dataset.pid, +b.dataset.n); };
  CAP.acts.restart = b => {
    const pid = b.dataset.pid, s = SUBJ[pid.slice(4)];
    CAP.sheet('重新開始？', `<p>目前寫到一半的答案會清掉。</p><p class="row"><button type="button" class="btn" data-act="exam" data-pid="${pid}" data-timed="1">重新倒數 ${s.min} 分鐘</button><button type="button" class="btn" data-act="exam" data-pid="${pid}" data-timed="0">不限時間</button><button type="button" class="btn fill" data-act="shut">先不要</button></p>`);
  };

  /* ---------- 各主題表現（長條＝自己，直線＝全國） ---------- */
  CAP.meters = (rows, s) => `<p class="legend"><span><i class="k1"></i>你的答對率</span><span><i class="k2"></i>同一批題目的全國平均</span></p><ul class="meters">${rows.map(r => {
    const d = r.nat == null || r.acc == null ? null : Math.round((r.acc - r.nat) * 100), tip = r.acc == null ? '還沒寫過' : `你 ${CAP.pct(r.acc)}${r.nat == null ? '' : `，全國 ${CAP.pct(r.nat)}`}`;
    return `<li><a href="#/practice?s=${s}&t=${r.t}" title="${esc(r.name)}：${tip}"><span class="m-n">${esc(r.name)}</span><span class="m-b" aria-hidden="true">${r.acc == null ? '' : `<i style="width:${r.acc * 100}%"></i>`}${r.nat == null ? '' : `<u style="left:${r.nat * 100}%"></u>`}</span><span class="m-v">${r.n ? `${r.right}／${r.n}` : '–'}</span><span class="m-d">${d == null ? '' : d === 0 ? '和全國相同' : `比全國${d > 0 ? '高' : '低'} ${Math.abs(d)} 個百分點`}</span></a></li>`;
  }).join('')}</ul>`;

  /* ---------- 成績頁 ---------- */
  const RUB = ['沒有寫，或想法和題目無關', '有一部分想法對，但走不到答案', '方法對，計算或說明有小缺漏', '方法、計算、說明都完整'];
  CAP.views.result = async ([tid]) => {
    const t = CAP.db.tries.find(x => x.id === tid);
    if (!t) { CAP.go(''); return null; }
    const { pid } = t, P = exam(pid), s = pid.slice(4), ids = CAP.ids(pid), ans = {};
    ids.forEach((id, i) => { if (t.ans[i] !== '-') ans[id] = t.ans[i]; });
    if (t.cr) await CAP.need([pid]);
    const cr = t.cr ? t.cr.reduce((a, b) => a + (b || 0), 0) : 0, wait = t.cr && t.lv == null, bands = CAP.bands(pid, cr);
    const wrong = ids.filter(id => !CAP.right(id, ans[id])), blank = ids.filter(id => !ans[id] && !q(id).free);
    const up = LEVELS.slice(CAP.rank(t.lv) + 1).find(l => bands[l]), above = LEVELS.slice(CAP.rank(t.lv)).reduce((a, l) => a + P.share[l], 0);
    const easy = wrong.filter(id => q(id).rate >= .6).sort((a, b) => q(b).rate - q(a).rate).slice(0, 6);
    const lo = CAP.level(pid, t.right, 0), hi = CAP.level(pid, t.right, 6);
    const line = wait ? `選擇題的部分，等級會落在 ${lo === hi ? lo : `${lo} 到 ${hi} 之間`}。先在下面幫非選題評分，就會算出來。`
      : t.lv === 'A++' ? '這已經是最高的等級。' : up ? `再多對 ${bands[up][0] - t.right} 題就是 ${up}。` : `${t.right === ids.length ? '選擇題全對了，' : ''}非選題再多拿幾分，等級才會往上。`;
    const topics = {}; ids.forEach(id => { const x = q(id); if (x.topic) (topics[x.topic] = topics[x.topic] || []).push(id); });
    const rows = I.topics[s].filter(r => topics[r[0]]).map(([k, name]) => { const a = topics[k], r = a.filter(id => CAP.right(id, ans[id])).length, rt = a.filter(id => q(id).rate != null); return { t: k, name, n: a.length, right: r, acc: r / a.length, nat: rt.length ? rt.reduce((x, id) => x + q(id).rate, 0) / rt.length : null }; });
    const slow = ids.map((id, i) => [id, t.sec[i]]).filter(x => x[1] >= 60).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return {
      title: `${CAP.paperName(pid)}成績`, html: `<div class="wrap res"><header class="res-h">${oval(wait ? '自評' : t.lv, `huge${wait ? '' : ' on'}`)}<div><p class="eyebrow">${CAP.paperName(pid)}，${CAP.date(t.at)} 交卷，用了 ${CAP.span(t.used)}</p><h1>答對 ${t.right} 題，共 ${ids.length} 題</h1><p>${line}${wait ? '' : `這一年全國有 ${above.toFixed(1)}% 的考生拿到 ${t.lv}${t.lv === 'A++' ? '' : ' 以上'}。`}</p>
        <p class="row">${wrong.length ? `<a class="btn fill" href="#/look/${tid}/${q(wrong[0]).n}?only=1">看錯題詳解（${wrong.length} 題）</a>` : ''}<a class="btn" href="#/look/${tid}/1">看全部詳解</a></p></div></header>
        ${t.cr ? `<section id="cr"><h2>非選擇題自己評分</h2><p>把你紙上寫的和參考解法比一比，每題選一個分數。重點是想法和過程有沒有寫清楚，不是只看答案。</p>${P.cr.map((c, i) => `<details class="crq" ${t.cr[i] == null ? 'open' : ''}><summary>非選第 ${i + 1} 題${t.cr[i] == null ? '' : `：${t.cr[i]} 分`}</summary><div class="crq-b">${CAP.stem(`${pid}/${c[0]}`)}<details><summary>看參考解法</summary>${CAP.explain(`${pid}/${c[0]}`)}</details><div class="rub" role="radiogroup" aria-label="非選第 ${i + 1} 題得分">${[3, 2, 1, 0].map(n => `<button type="button" role="radio" aria-checked="${t.cr[i] === n}" data-act="rate" data-t="${tid}" data-i="${i}" data-n="${n}">${oval(n, t.cr[i] === n ? 'on' : '')}<span>${RUB[n]}</span></button>`).join('')}</div></div></details>`).join('')}</section>` : ''}
        <section><h2>等級對照${t.cr && !wait ? `（非選 ${cr} 分）` : ''}</h2>${ladder(pid, cr, wait ? '' : t.lv)}<p class="note">${ladderNote(pid)}</p></section>
        ${easy.length ? `<section><h2>這幾題最該拿到</h2><p>全國超過六成的考生答對，先把這幾題弄懂，分數最容易往上。</p><ul class="picks">${easy.map(id => `<li><a href="#/look/${tid}/${q(id).n}?only=1"><b>第 ${q(id).n} 題</b><span>${esc(q(id).point || CAP.topicOf(s, q(id).topic) || '')}</span><i>全國 ${CAP.pct(q(id).rate)}</i></a></li>`).join('')}</ul></section>` : ''}
        ${rows.length ? `<section><h2>各主題表現</h2>${CAP.meters(rows, s)}</section>` : ''}
        <section><h2>批改後的答案卡</h2><p>紅圈是正確答案。點題號看詳解。</p><div class="omrbox">${CAP.omr({ k: 'exam', qs: ids, ans, cur: -1 }, { graded: true, act: 'see' })}</div>
        ${blank.length ? `<p>沒有作答的有 ${blank.length} 題，沒有自動放進錯題本。<button type="button" class="btn s" data-act="addblank" data-t="${tid}">也放進錯題本</button></p>` : ''}
        ${slow.length ? `<p>平均每題花 ${CAP.span(t.sec.reduce((a, b) => a + b, 0) / ids.length)}。花最久的是${slow.map(([id, x]) => `第 ${q(id).n} 題（${CAP.span(x)}）`).join('、')}。</p>` : ''}</section>
        <p class="row"><a class="btn" href="#/paper/${pid}">回這份考卷</a><button type="button" class="btn" data-act="droptry" data-t="${tid}">刪除這筆紀錄</button></p></div>`,
      after: () => { $$('.omr [data-act=see]').forEach(b => { b.dataset.t = tid; }); },
    };
  };
  Object.assign(CAP.acts, {
    see: b => CAP.go(`look/${b.dataset.t}/${q(b.dataset.id).n}`),
    rate: b => {
      const t = CAP.db.tries.find(x => x.id === b.dataset.t); t.cr[+b.dataset.i] = +b.dataset.n;
      if (t.cr.every(x => x != null)) t.lv = CAP.level(t.pid, t.right, t.cr.reduce((a, c) => a + c, 0));
      CAP.save();
      const y = scrollY, whole = t.lv != null; CAP.route().then(() => whole ? 0 : window.scrollTo(0, y));
    },
    addblank: b => {
      const t = CAP.db.tries.find(x => x.id === b.dataset.t); let n = 0;
      CAP.ids(t.pid).forEach((id, i) => { if (t.ans[i] !== '-' || q(id).free) return; const e = CAP.db.log[id] = CAP.db.log[id] || { r: 0, w: 0, a: '', t: CAP.today() }; if (e.b == null) { e.b = 0; e.d = CAP.today() + 1; n++; } });
      CAP.save(); CAP.toast(`已放進錯題本 ${n} 題。`); b.disabled = true; CAP.badge();
    },
    droptry: b => CAP.sheet('刪除這筆紀錄？', `<p>這次模考的成績會消失，錯題本不受影響。</p><p class="row"><button type="button" class="btn" data-act="shut">先不要</button><button type="button" class="btn fill" data-act="droptry2" data-t="${b.dataset.t}">刪除</button></p>`),
    droptry2: b => { const i = CAP.db.tries.findIndex(x => x.id === b.dataset.t), p = CAP.db.tries[i].pid; CAP.db.tries.splice(i, 1); CAP.save(); CAP.toast('已刪除。'); CAP.go(`paper/${p}`); },
  });
})();
