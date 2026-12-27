/* 寫作、設定、說明 */
(function () {
  'use strict';
  const CAP = window.CAP, { $, $$, esc, q, icon, oval, I, SUBJ, YEARS } = CAP, W = window.CAP_WRITING;
  const LIMIT = 50 * 60;
  const mine = y => CAP.db.write[y] = CAP.db.write[y] || { used: 0, text: '', plan: ['', '', ''], check: {} };

  /* ---------- 寫作 ---------- */
  const CHECK = [
    ['立意取材', ['題目的每個要求都回答到了', '例子是具體的人和事，不是空泛的道理', '從例子寫出了自己的想法']],
    ['結構組織', ['每一段都有一個重點', '段落之間接得起來', '結尾有回到主題']],
    ['遣詞造句', ['每一句念起來都通順', '沒有一直重複同一個詞', '有用準確的詞，取代「很好」「很棒」']],
    ['錯別字、格式與標點', ['檢查過錯別字', '逗號和句號有分清楚', '每段開頭空兩格']],
  ];
  const LV = { 6: '想法深刻，材料貼切，結構完整，文句精練', 5: '想法完整，材料適當，結構清楚，文句流暢', 4: '大致切題，結構大致完整，文句大致通順', 3: '有切題但寫得簡單，段落鬆散，文句不太通順', 2: '材料很少，段落不清楚，文句常常不通', 1: '只約略碰到題目，看不出文章的組織' };
  const PLAN = ['我要寫的主題或立場', '我要用的例子（人、事、畫面）', '我想說的感受或想法'];
  let tick = null;
  CAP.views.writing = ([y]) => {
    if (!W[y]) return {
      title: '寫作測驗', html: `<div class="wrap narrow"><h1>寫作測驗</h1><p>每年一篇，50 分鐘。電腦沒辦法幫你評分，這裡幫你計時、想題目，寫完自己檢查。</p>
        <ul class="plan">${YEARS.map(v => { const w = CAP.db.write[v]; return `<li><time>${v} 年</time><div><b>${W[v].name}</b></div>${w?.lv ? oval(`${w.lv} 級`, 'on') : ''}<a class="btn s${w?.lv ? '' : ' fill'}" href="#/writing/${v}">${w?.lv ? '再看一次' : w?.text || w?.used ? '繼續' : '去寫作'}</a></li>`; }).join('')}</ul></div>`,
    };
    const d = W[y], w = mine(y);
    return {
      title: `${y} 年寫作`, html: `<div class="wrap narrow wr"><p class="eyebrow"><a href="#/writing">寫作測驗</a></p><h1>${y} 年：${d.name}</h1>
        <div class="gobar top"><p class="clock" id="wc"></p><button type="button" class="btn fill s" data-act="wrun" data-y="${y}">開始計時</button><button type="button" class="btn s" data-act="wzero" data-y="${y}">歸零</button></div>
        ${CAP.mode() === 'text' ? CAP.cutText(`${y}-writing`, 'prompt', { w: d.img[0], t: I.wcuts[y] }, I.wcuts[y]) : `<button type="button" class="fig" data-act="zoom" data-src="q/${y}-writing/prompt.webp" data-w="${d.img[0]}" aria-label="放大題目"><img src="q/${y}-writing/prompt.webp" width="${d.img[0]}" height="${d.img[1]}" style="--w:${d.img[0]}" alt="${y} 年寫作測驗題目：${d.name}"></button>`}
        <h2>題目要你寫什麼</h2><ol class="ls">${d.want.map(t => `<li>${t}</li>`).join('')}</ol>
        <details class="hint"><summary>想不到寫什麼？先問自己這幾題</summary><ul class="ls">${d.ask.map(t => `<li>${t}</li>`).join('')}</ul><p><b>容易失分的寫法</b></p><ul class="ls">${d.trap.map(t => `<li>${t}</li>`).join('')}</ul></details>
        <h2>先用五分鐘想清楚</h2>${PLAN.map((t, i) => `<label class="fld"><span>${t}</span><textarea rows="2" data-inp="wplan" data-y="${y}" data-i="${i}">${esc(w.plan[i])}</textarea></label>`).join('')}
        <h2>寫文章</h2><p>正式考試是用筆寫在答案卷上，建議拿紙寫。要用打字練習也可以，內容只存在這台裝置。</p>
        <label class="fld"><span>我的文章 <i id="wn">${w.text.replace(/\s/g, '').length} 字</i></span><textarea rows="14" data-inp="wtext" data-y="${y}">${esc(w.text)}</textarea></label>
        <h2>寫完檢查</h2><div class="checks">${CHECK.map(([t, a], i) => `<fieldset><legend>${t}</legend>${a.map((x, j) => `<label><input type="checkbox" data-chg="wcheck" data-y="${y}" data-k="${i}${j}" ${w.check[`${i}${j}`] ? 'checked' : ''}><span>${x}</span></label>`).join('')}</fieldset>`).join('')}</div>
        <h2>自己評級分</h2><p>先看官方公布的<a href="https://cap.rcpet.edu.tw/exam3-1.html" target="_blank" rel="noopener">各級分示例文章</a>，再判斷自己比較接近哪一篇，也可以請老師看。</p>
        <div class="rub" role="radiogroup" aria-label="自評級分">${[6, 5, 4, 3, 2, 1].map(n => `<button type="button" role="radio" aria-checked="${w.lv === n}" data-act="wlv" data-y="${y}" data-n="${n}">${oval(`${n} 級`, w.lv === n ? 'on' : '')}<span>${LV[n]}</span></button>`).join('')}</div></div>`,
      after: () => { wdraw(y); CAP.stop = () => { clearInterval(tick); tick = null; CAP.save(); }; },
    };
  };
  const wdraw = y => { const c = $('#wc'); if (!c) return; const left = LIMIT - mine(y).used; c.textContent = left > 0 ? CAP.clock(left) : '時間到'; c.classList.toggle('late', left <= 300); };
  Object.assign(CAP.acts, {
    wrun: b => {
      const { y } = b.dataset;
      if (tick) { clearInterval(tick); tick = null; b.textContent = '繼續計時'; CAP.save(); return; }
      let last = performance.now(); b.textContent = '暫停';
      tick = setInterval(() => { const n = performance.now(), w = mine(y); w.used += CAP.lap(last, n); last = n; wdraw(y); if (Math.floor(w.used) % 10 === 0) CAP.save(); if (w.used >= LIMIT) { clearInterval(tick); tick = null; b.textContent = '時間到'; b.disabled = true; CAP.save(); CAP.toast('50 分鐘到了，停筆檢查。'); } }, 1000);
    },
    wzero: b => { mine(b.dataset.y).used = 0; CAP.save(); CAP.route(); },
    wplan: b => { mine(b.dataset.y).plan[+b.dataset.i] = b.value; CAP.save(); },
    wtext: b => { mine(b.dataset.y).text = b.value; $('#wn').textContent = `${b.value.replace(/\s/g, '').length} 字`; CAP.save(); },
    wcheck: b => { mine(b.dataset.y).check[b.dataset.k] = b.checked; CAP.save(); },
    wlv: b => { const w = mine(b.dataset.y), n = +b.dataset.n; w.lv === n ? delete w.lv : w.lv = n; CAP.save(); $$('.wr .rub button').forEach(x => { const on = +x.dataset.n === w.lv; x.setAttribute('aria-checked', on); $('.ov', x).classList.toggle('on', on); }); },
  });

  /* ---------- 設定 ---------- */
  const SET = [
    ['mode', '題目怎麼顯示', { auto: '自動', text: '文字版', image: '原卷圖' }, '自動：手機用文字版，電腦用原卷圖。含複雜算式或圖片選項的題目，文字版是把原卷的字依螢幕寬度重新換行。'],
    ['size', '字的大小', { 0: '小', 1: '中', 2: '大', 3: '特大' }, ''],
    ['theme', '畫面顏色', { auto: '跟著裝置', light: '淺色', dark: '深色' }, ''],
  ];
  CAP.views.settings = () => ({
    title: '設定', html: `<div class="wrap narrow"><h1>設定</h1>${SET.map(([k, t, o, tip]) => `<h2>${t}</h2><div class="pick" role="radiogroup" aria-label="${t}">${Object.entries(o).map(([v, l]) => { const on = String(CAP.db.set[k]) === v; return `<button type="button" class="ovb" role="radio" aria-checked="${on}" data-act="set" data-k="${k}" data-v="${v}">${oval(l, on ? 'on' : '')}</button>`; }).join('')}</div>${tip ? `<p class="note">${tip}</p>` : ''}`).join('')}
      <h2>備份作答紀錄</h2><p>紀錄只存在這台裝置的瀏覽器，不會上傳。換手機、換電腦前先匯出，再到新裝置匯入。</p><p class="note">用 iPhone 或 iPad 的 Safari，太久沒開這個網站，系統可能會自動清掉紀錄。請把網站加到主畫面，或定期匯出。</p>
      <p class="row"><button type="button" class="btn" data-act="export">匯出備份檔</button><label class="btn">匯入備份檔<input type="file" accept="application/json,.json" data-chg="import" hidden></label></p>
      <h2>清除紀錄</h2><p class="row"><button type="button" class="btn" data-act="wipe">清除所有紀錄</button></p></div>`,
  });
  Object.assign(CAP.acts, {
    set: b => { const { k, v } = b.dataset; CAP.db.set[k] = k === 'size' ? +v : v; CAP.save(); CAP.look(); $$(`[data-act=set][data-k=${k}]`).forEach(x => { x.setAttribute('aria-checked', x === b); $('.ov', x).classList.toggle('on', x === b); }); },
    export: () => {
      const a = document.createElement('a'), d = new Date();
      a.href = URL.createObjectURL(new Blob([JSON.stringify(CAP.db)], { type: 'application/json' }));
      a.download = `會考大集備份-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); CAP.toast('已匯出。把檔案存到雲端或傳給自己。');
    },
    import: async b => {
      let raw, d;
      try { raw = JSON.parse(await b.files[0].text()); d = clean(raw); } catch { d = null; }
      b.value = '';
      if (!d) return CAP.toast('這不是會考大集的備份檔，沒有匯入。');
      const size = x => x.tries.length + ['log', 'live', 'write'].reduce((n, k) => n + Object.keys(x[k] || {}).length, x.drill ? 1 : 0), lost = size(raw) - size(d);
      const box = CAP.sheet('匯入這份備份？', `<p>備份裡有 ${d.tries.length} 次模考、${Object.keys(d.log).length} 題作答紀錄。匯入後會取代這台裝置上的紀錄。</p>${lost ? `<p><b>另外有 ${lost} 筆內容壞掉了，不會匯入。</b></p>` : ''}<p class="row"><button type="button" class="btn" data-act="shut">先不要</button><button type="button" class="btn fill" id="imp">匯入</button></p>`);
      $('#imp', box).onclick = () => { const ok = CAP.reset(d); CAP.shut(); CAP.toast(ok ? '匯入完成。' : '這台裝置存不下這份備份，沒有匯入，原來的紀錄還在。'); if (ok) CAP.go(''); };
    },
    wipe: () => CAP.sheet('清除所有紀錄？', '<p>成績、錯題本和寫作內容都會刪除，無法復原。需要的話先匯出備份。</p><p class="row"><button type="button" class="btn" data-act="shut">先不要</button><button type="button" class="btn fill" data-act="wipe2">全部清除</button></p>'),
    wipe2: () => { CAP.reset(); CAP.shut(); CAP.toast('已清除。'); CAP.go(''); },
  });
  /* 匯入的檔案不一定是自己匯出的，只留下看得懂的內容 */
  const clean = d => {
    if (!d || d.v !== 1 || !Array.isArray(d.tries) || !d.log || typeof d.log !== 'object') return null;
    const has = id => { try { return !!q(id); } catch { return false; } }, num = x => Number.isFinite(x) ? x : 0;
    const map = (o, f) => Object.fromEntries(Object.entries(o || {}).map(f).filter(Boolean));
    const run = s => !s || !Array.isArray(s.qs) || !s.qs.length || !s.qs.every(has) ? null : { k: s.k === 'exam' ? 'exam' : 'drill', ...(I.papers[s.pid] ? { pid: s.pid } : {}), title: String(s.title || '練習').slice(0, 40), qs: s.qs, cur: Math.min(Math.max(0, num(s.cur) | 0), s.qs.length - 1), ans: map(s.ans, ([k, v]) => s.qs.includes(k) && (q(k).cr ? /^Y$/ : /^[A-D]$/).test(v) && [k, String(v)]), flag: map(s.flag, ([k]) => has(k) && [k, 1]), cut: map(s.cut, ([k, v]) => has(k) && /^[A-D]{0,4}$/.test(v) && [k, v]), sec: map(s.sec, ([k, v]) => has(k) && [k, num(v)]), used: num(s.used), lim: num(s.lim), done: !!s.done, back: ['practice', 'book', ''].includes(s.back) ? s.back : 'practice' };
    const set = d.set || {};
    return {
      set: { mode: ['auto', 'text', 'image'].includes(set.mode) ? set.mode : 'auto', size: [0, 1, 2, 3].includes(set.size) ? set.size : 1, theme: ['auto', 'light', 'dark'].includes(set.theme) ? set.theme : 'auto', clock: set.clock !== false },
      prac: typeof d.prac?.q === 'string' ? { q: d.prac.q.slice(0, 200) } : {},
      live: map(d.live, ([k, s]) => { const r = I.papers[k] && run(s); return r && r.k === 'exam' && r.qs.join() === CAP.full(k).join() && [k, { ...r, pid: k }]; }), drill: run(d.drill),
      tries: d.tries.filter(t => t && /^t[a-z0-9]+$/.test(t.id) && I.papers[t.pid] && /^[A-D-]+$/.test(t.ans) && t.ans.length === I.papers[t.pid].q.length).map(t => {
        const r = { id: t.id, pid: t.pid, at: num(t.at), used: num(t.used), timed: !!t.timed, ans: t.ans, sec: CAP.ids(t.pid).map((_, i) => num(t.sec?.[i])) };
        r.right = CAP.ids(t.pid).filter((id, i) => CAP.right(id, t.ans[i] === '-' ? '' : t.ans[i])).length;
        if (I.papers[t.pid].cr) { r.cr = [0, 1].map(i => [0, 1, 2, 3].includes(t.cr?.[i]) ? t.cr[i] : null); if (r.cr.every(x => x != null)) r.lv = CAP.level(t.pid, r.right, r.cr[0] + r.cr[1]); } else r.lv = CAP.level(t.pid, r.right);
        return r;
      }),
      log: map(d.log, ([k, e]) => has(k) && e && [k, { r: num(e.r), w: num(e.w), a: /^[A-D]$/.test(e.a) ? e.a : '', t: num(e.t), ...(e.b >= 0 && e.b < 5 && Number.isFinite(e.d) ? { b: e.b | 0, d: e.d | 0 } : {}), ...(CAP.WHY[e.y] ? { y: e.y } : {}) }]),
      write: map(d.write, ([k, w]) => W[k] && w && [k, { used: num(w.used), text: String(w.text || ''), plan: [0, 1, 2].map(i => String(w.plan?.[i] || '')), check: map(w.check, ([c, v]) => /^\d\d$/.test(c) && [c, !!v]), ...(w.lv >= 1 && w.lv <= 6 ? { lv: w.lv | 0 } : {}) }]),
    };
  };
  CAP.clean = clean;

  /* ---------- 說明 ---------- */
  const ext = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  CAP.views.about = () => ({
    title: '說明', html: `<div class="wrap narrow prose"><h1>關於這個網站</h1>
      <p>會考大集收錄 111 到 115 年國中教育會考的國文、英語（閱讀）、數學、社會、自然和寫作測驗，共 ${CAP.ALL.length.toLocaleString()} 題選擇題、10 題數學非選題和 5 篇作文題目。不含英語聽力。這不是官方網站。</p>
      <h2>題目和答案從哪裡來</h2><p>題目、參考答案、每題全國通過率、等級對照表，都取自臺師大心理與教育測驗研究發展中心公布的檔案，題目保留原卷內容。文字版是為了手機閱讀重新排版，如果和原卷圖不同，以原卷圖為準。</p>
      <ul class="ls">${YEARS.map(y => `<li>${y} 年：${ext(`https://cap.rcpet.edu.tw/exam/${y}/${y}exam.html`, '官方試題頁')}、${ext(CAP.docURL(y), '官方試題說明')}</li>`).join('')}</ul>
      <p>112 年英語閱讀第 1 題，官方因為和參考題本的題目重複，改為一律給分，這裡也照樣計分。</p>
      <h2>詳解是誰寫的</h2><p>詳解、主題分類和寫作引導由 AI（Claude）撰寫，不是官方說法。每一題的答案都和官方答案核對過，但解說仍可能有疏漏，有疑問時以官方試題說明為準，或請教老師。</p>
      <h2>等級怎麼算</h2><p>國文、社會、自然依當年公布的答對題數對照表。英語用官方「免考聽力」考生的閱讀對照表，正式考試會把聽力一起算進去。數學依選擇題答對數和非選題得分一起查表，非選題由你對照參考解法自己評分，所以等級僅供參考。</p>
      <h2>作答紀錄放在哪裡</h2><p>只存在你這台裝置的瀏覽器，不用登入，也不會傳給任何人。清除瀏覽器資料時會一起消失，請到${`<a href="#/settings">設定</a>`}匯出備份。</p>
      <h2>著作權</h2><p>依著作權法第 9 條，依法令舉行的各類考試試題不受著作權保護。題目中引用的文章、圖片，著作權仍屬於原作者，請不要單獨取用。</p></div>`,
  });
})();
