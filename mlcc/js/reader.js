// 読み物：資料を本のように読み、章ごとに理解サポート（AI 先生・関連リンク）と理解度確認（クイズ・理解チェック・説明チェック）を行う
import { getState, save, logActivity } from './store.js';
import { BOOK_DIELECTRIC, FIGURES } from '../data/book-dielectric.js';
import * as AI from './ai.js';
import { esc, md, toast } from './util.js';

const $ = (s, el = document) => el.querySelector(s);
export const BUILTIN_BOOKS = [BOOK_DIELECTRIC];
export const allBooks = () => [...BUILTIN_BOOKS, ...(getState().books || [])];
export const findBook = id => allBooks().find(b => b.id === id);
const isBuiltin = b => BUILTIN_BOOKS.includes(b);
const qKey = (b, c, i) => `bk-${b.id}-${c.id}-${i}`;
const ck = (b, c) => `${b.id}:${c.id}`;

// ---------- 理解度 ----------
export function chapterStatus(b, c) {
  const st = getState();
  const read = !!st.bookRead[ck(b, c)];
  const checks = st.bookCheck[ck(b, c)] || [];
  const nCheck = (c.check || []).length;
  const checkOk = (c.check || []).filter((_, i) => checks[i]).length;
  let quiz = (c.quiz || []).map((_, i) => qKey(b, c, i));
  if (!quiz.length) quiz = st.aiQuiz.filter(q => q.book === b.id && q.chapter === c.id).map(q => q.id);
  const quizOk = quiz.filter(k => st.quiz[k]?.ok).length;
  const feyn = st.bookFeyn[ck(b, c)] || 0;
  // 読了 20%・理解チェック 30%・クイズ 50%（チェックやクイズがなければ、ある項目で按分）
  const parts = [[read ? 1 : 0, 0.2]];
  if (nCheck) parts.push([checkOk / nCheck, 0.3]);
  if (quiz.length) parts.push([quizOk / quiz.length, 0.5]);
  else if (feyn) parts.push([feyn / 100, 0.5]);
  const wsum = parts.reduce((a, p) => a + p[1], 0);
  const pct = Math.round(100 * parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum);
  return { read, checkOk, nCheck, quizOk, nQuiz: quiz.length, feyn, pct };
}
export function bookStatus(b) {
  const s = b.chapters.map(c => chapterStatus(b, c));
  return { read: s.filter(x => x.read).length, total: b.chapters.length, pct: Math.round(s.reduce((a, x) => a + x.pct, 0) / s.length), quizOk: s.reduce((a, x) => a + x.quizOk, 0), nQuiz: s.reduce((a, x) => a + x.nQuiz, 0) };
}
export function bookWrongQuizzes() {
  const st = getState(); const out = [];
  for (const b of allBooks()) for (const c of b.chapters) (c.quiz || []).forEach((q, i) => { const k = qKey(b, c, i); if (st.quiz[k]?.wrongLast) out.push({ ...q, key: k }); });
  return out;
}

// ---------- 書架（読み物の一覧） ----------
export function renderShelf(view) {
  const books = allBooks();
  view.innerHTML = `<a href="#/courses" class="small">← コース</a><h1>📘 読み物</h1>
    <p class="small muted">資料を本のように章ごとに読み、各章で AI 先生への質問・関連リンク・理解チェック・クイズ・説明チェックができます。章ごとの「理解度」が 100% になれば、その章を説明できる状態です。</p>
    ${books.map(b => { const s = bookStatus(b); const pos = getState().bookPos[b.id]; return `<a class="card book-card" href="#/book/${b.id}">
      <div class="row" style="flex-wrap:nowrap"><div class="ring" style="--p:${s.pct};--tc:var(--primary)"><span>${s.pct}%</span></div>
      <div class="grow"><b>${esc(b.title)}</b>${b.subtitle ? `<div class="small">${esc(b.subtitle)}</div>` : ''}<div class="tiny muted">${s.read}/${s.total} 章読了・クイズ ${s.quizOk}/${s.nQuiz}${isBuiltin(b) ? '' : '・取り込んだ資料'}${pos != null ? `・続き：${esc(b.chapters[pos]?.title || '')}` : ''}</div></div></div></a>`; }).join('')}
    <div class="card"><h2>📥 資料を取り込む</h2>
      <p class="small muted">Markdown（.md）やテキストを貼り付けると、「## 見出し」ごとに章に分けて読み物にします。クイズは各章で AI が本文から作ります。<b>社外秘の資料は取り込まないでください</b>（AI 機能を使うと本文が AI 会社に送られます）。</p>
      <div class="form"><label>タイトル（空なら本文の最初の「# 見出し」）<input id="bt" placeholder="例：MLCC の DC バイアス特性まとめ"></label>
      <label class="btn sm" style="justify-self:start">ファイルを選ぶ（.md / .txt）<input type="file" id="bf" accept=".md,.txt,text/markdown,text/plain" hidden></label>
      <textarea id="bx" rows="8" placeholder="ここに本文を貼り付け"></textarea></div>
      <div class="btn-row"><button class="btn primary" id="bimp">取り込む</button></div></div>`;
  $('#bf').onchange = async e => { const f = e.target.files[0]; if (f) $('#bx').value = await f.text(); };
  $('#bimp').onclick = () => {
    const text = $('#bx').value.trim();
    if (text.length < 50) { toast('本文を貼り付けてください'); return; }
    const b = importMarkdown(text, $('#bt').value.trim());
    const st = getState(); st.books.push(b); save(); logActivity('book', 'import');
    toast(`${b.chapters.length} 章で取り込みました`); location.hash = '#/book/' + b.id;
  };
}

// Markdown を章に分割（## 見出しごと）。書き出し時のエスケープや LaTeX ブロックを読みやすく整える
export function importMarkdown(text, title = '') {
  let src = text.replace(/\r\n?/g, '\n')
    .replace(/&#91;/g, '[').replace(/&#93;/g, ']')
    .replace(/\\([*_\[\]#|>`-])/g, '$1')
    .replace(/```(latex|math|tex)\n([\s\S]*?)```/g, (_, __, body) => `$$\n${body.trim()}\n$$`);
  const lines = src.split('\n');
  let bookTitle = title, meta = '';
  const h1 = lines.findIndex(l => /^# /.test(l));
  if (h1 >= 0) { if (!bookTitle) bookTitle = lines[h1].slice(2).trim(); lines.splice(h1, 1); }
  const chapters = []; let cur = { title: 'はじめに', buf: [] };
  for (const l of lines) {
    if (/^## /.test(l)) { chapters.push(cur); cur = { title: l.slice(3).trim(), buf: [] }; }
    else cur.buf.push(l);
  }
  chapters.push(cur);
  const first = chapters[0];
  const metaLine = first.buf.find(l => l.trim());
  if (metaLine && metaLine.length < 80 && !/^[#>|*-]/.test(metaLine.trim())) { meta = metaLine.trim(); first.buf.splice(first.buf.indexOf(metaLine), 1); }
  const out = chapters.filter(c => c.buf.join('').trim()).map((c, i) => ({ id: 'c' + i, title: c.title, md: c.buf.join('\n').trim() }));
  return { id: 'u' + Date.now().toString(36), title: bookTitle || '取り込んだ資料', subtitle: '', meta, chapters: out.length ? out : [{ id: 'c0', title: '本文', md: src }], ts: Date.now() };
}

// ---------- 目次 ----------
export function renderToc(view, id) {
  const b = findBook(id); if (!b) { location.hash = '#/book'; return; }
  const st = getState(); const s = bookStatus(b);
  const pos = st.bookPos[b.id];
  const wrong = b.chapters.flatMap(c => (c.quiz || []).map((_, i) => qKey(b, c, i))).filter(k => st.quiz[k]?.wrongLast).length;
  view.innerHTML = `<a href="#/book" class="small">← 読み物</a>
    <div class="card book-cover"><div class="tiny muted">${esc(b.meta || '')}</div><h1 style="margin:4px 0">${esc(b.title)}</h1>${b.subtitle ? `<div>${esc(b.subtitle)}</div>` : ''}
      <div class="progress"><div style="width:${s.pct}%"></div></div><div class="small">理解度 <b>${s.pct}%</b>・${s.read}/${s.total} 章読了・クイズ正解 ${s.quizOk}/${s.nQuiz}</div>
      <div class="btn-row"><a class="btn primary" href="#/read/${b.id}/${pos ?? 0}">${pos != null ? '📖 続きから読む' : '📖 最初から読む'}</a><a class="btn" href="#/btest/${b.id}">📝 総合テスト</a>${wrong ? `<a class="btn" href="#/btest/${b.id}/wrong">🔁 間違えた ${wrong} 問</a>` : ''}</div></div>
    <h2>目次</h2>
    ${b.chapters.map((c, i) => { const x = chapterStatus(b, c); return `<a class="lesson-row ${x.pct >= 100 ? 'done' : ''}" href="#/read/${b.id}/${i}"><span class="num" style="--tbg:var(--bg);--tc:var(--primary)">${x.pct >= 100 ? '✓' : i}</span><span class="grow"><b>${esc(c.title)}</b><div class="meta">${x.read ? '読了' : '未読'}${x.nCheck ? `・チェック ${x.checkOk}/${x.nCheck}` : ''}${x.nQuiz ? `・クイズ ${x.quizOk}/${x.nQuiz}` : ''}${x.feyn ? `・説明 ${x.feyn}点` : ''}</div><div class="mini-bar"><div style="width:${x.pct}%"></div></div></span><span class="small muted">${x.pct}%</span></a>`; }).join('')}
    ${b.sources?.length ? `<details class="card guide"><summary><b>🔗 主要出典（${b.sources.length}）</b></summary>${linkList(b.sources)}</details>` : ''}
    ${isBuiltin(b) ? '' : `<div class="btn-row"><button class="btn sm" id="del" style="color:var(--ng)">この資料を削除</button></div>`}`;
  const del = $('#del'); if (del) del.onclick = () => { if (!confirm('この資料と、その AI 問題を削除しますか？')) return; st.books = st.books.filter(x => x.id !== b.id); st.aiQuiz = st.aiQuiz.filter(q => q.book !== b.id); save(); location.hash = '#/book'; };
}
const linkList = links => `<ul class="links">${links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>`;
const mdLinks = text => [...String(text).matchAll(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g)].map(m => ({ label: m[1], url: m[2] }));
const SEARCH = [
  ['Google Scholar', q => `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}`],
  ['J-STAGE', q => `https://www.jstage.jst.go.jp/result/global/-char/ja?globalSearchKey=${encodeURIComponent(q)}`],
  ['Google', q => `https://www.google.com/search?q=${encodeURIComponent(q)}`],
  ['Wikipedia', q => `https://ja.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`],
];

// ---------- 章を読む ----------
let selBtn = null;
export function renderChapter(view, id, idxStr, renderQuiz) {
  const b = findBook(id); if (!b) { location.hash = '#/book'; return; }
  const idx = Math.max(0, Math.min(b.chapters.length - 1, +idxStr || 0));
  const c = b.chapters[idx]; const st = getState();
  st.bookPos[b.id] = idx; save(); logActivity('read', ck(b, c));
  const x = chapterStatus(b, c);
  const prev = b.chapters[idx - 1], next = b.chapters[idx + 1];
  const links = [...(c.links || []), ...mdLinks(c.md)].filter((l, i, a) => a.findIndex(y => y.url === l.url) === i);
  const keywords = c.search?.length ? c.search : [c.title.replace(/^\d+\.\s*/, '').split(/[：:]/)[0]];
  const aiQs = st.aiQuiz.filter(q => q.book === b.id && q.chapter === c.id);
  const parts = String(c.md).split(/@@figure:(\w+)@@/);
  const body = parts.map((p, i) => i % 2 ? `<figure class="figwrap">${FIGURES[p] || ''}</figure>` : md(p)).join('');
  view.innerHTML = `<div class="reader">
    <div class="row-between reader-head"><a href="#/book/${b.id}" class="small">← 目次</a><span class="tiny muted">${idx + 1} / ${b.chapters.length}</span>
      <span class="row" style="gap:4px"><button class="btn sm" data-fs="-1" aria-label="文字を小さく">A−</button><button class="btn sm" data-fs="1" aria-label="文字を大きく">A＋</button></span></div>
    <div class="progress"><div style="width:${(idx + 1) / b.chapters.length * 100}%"></div></div>
    <article class="card lesson reader-body" style="font-size:${st.readerFont || 1}rem"><h1>${esc(c.title)}</h1>${body}</article>
    <div class="btn-row reader-nav">${prev ? `<a class="btn" href="#/read/${b.id}/${idx - 1}">← 前の章</a>` : ''}
      <button class="btn ${x.read ? '' : 'primary'}" id="readDone">${x.read ? '✓ 読了' : '読み終わった'}</button>
      ${next ? `<a class="btn ${x.read ? 'primary' : ''}" href="#/read/${b.id}/${idx + 1}">次の章 →</a>` : `<a class="btn" href="#/btest/${b.id}">📝 総合テスト</a>`}</div>

    <h2 style="margin-top:18px">この章の理解サポート <span class="pill">理解度 ${x.pct}%</span></h2>
    <p class="tiny muted">本文の分からない部分を指でなぞって選択すると、「選んだ部分を質問」ボタンが出ます。</p>

    <details class="card guide sec" id="secAi" open><summary><b>🤖 AI 先生に聞く</b><div class="small muted">この章の本文に基づいて答えます</div></summary>
      ${AI.hasKey() ? '' : '<p class="small">使うには <a href="#/settings">設定</a> で API キーを登録してください。</p>'}
      <div class="chips">${[['summary', '📌 要点を整理'], ['analogy', '🧸 たとえ話で'], ['formula', '🧮 式・表を読み解く'], ['why', '❓ なぜ？を深掘り'], ['terms', '📖 用語の一覧'], ['work', '💼 業務での使い方']].map(([k, l]) => `<button class="chip" data-k="${k}">${l}</button>`).join('')}</div>
      <div class="chat bchat"></div>
      <div class="form"><textarea rows="2" id="bq" placeholder="この章について質問（例：Mg の酸素空孔はなぜ再酸化で減らないの？）"></textarea></div>
      <div class="btn-row"><button class="btn primary" id="bask">質問する</button></div>
    </details>

    <details class="card guide sec"><summary><b>🔗 関連リンク</b><div class="small muted">出典と、キーワードで論文・解説を検索</div></summary>
      ${links.length ? linkList(links) : '<p class="small muted">この章に直接の出典はありません。</p>'}
      <h3>キーワードで検索</h3>${keywords.map(k => `<div class="srch"><span class="small">${esc(k)}</span><span class="chips">${SEARCH.map(([n, f]) => `<a class="chip" href="${f(k)}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</span></div>`).join('')}
      <div class="cmdinput" style="margin-top:8px"><input id="kw" placeholder="自分で検索語を入力"><a class="btn sm" id="kwgo" target="_blank" rel="noopener">Scholar ↗</a></div>
    </details>

    ${c.check?.length ? `<details class="card guide sec" ${x.read ? 'open' : ''}><summary><b>✅ 理解チェック（${x.checkOk}/${x.nCheck}）</b><div class="small muted">自信をもって「できる」ものに印を付ける</div></summary>
      <div class="checks">${c.check.map((t, i) => `<label class="chk"><input type="checkbox" data-ci="${i}" ${(st.bookCheck[ck(b, c)] || [])[i] ? 'checked' : ''}> <span>${esc(t)}</span></label>`).join('')}</div>
      <p class="tiny muted">自信がない項目は、AI 先生に「〇〇を説明して」と聞くか、下の「説明してみる」で確かめましょう。</p></details>` : ''}

    <details class="card guide sec" open><summary><b>📝 確認クイズ</b><div class="small muted">${c.quiz?.length ? `本文から ${c.quiz.length} 問` : 'AI が本文から作ります'}${aiQs.length ? `・AI の問題 ${aiQs.length}` : ''}</div></summary>
      <div class="qz-main"></div>
      <div class="btn-row"><button class="btn sm" id="bgen">✨ AI で本文から追加問題を5問</button>${aiQs.length ? `<button class="btn sm" id="bshow">AI の問題を解く（${aiQs.length}）</button>` : ''}</div>
      <div class="qz-ai"></div></details>

    <details class="card guide sec"><summary><b>🗣️ 説明してみる</b><div class="small muted">この章の内容を自分の言葉で → AI が本文を基準に採点${x.feyn ? `（最高 ${x.feyn} 点）` : ''}</div></summary>
      <div class="form"><textarea rows="6" id="fy" placeholder="新人や顧客に説明するつもりで、この章の要点を書いてみましょう"></textarea></div>
      <div class="btn-row"><button class="btn primary" id="fygo">採点してもらう</button></div><div class="fyout"></div></details>
  </div>`;

  // 文字サイズ
  view.querySelectorAll('[data-fs]').forEach(btn => btn.onclick = () => {
    st.readerFont = Math.max(0.85, Math.min(1.4, +((st.readerFont || 1) + 0.1 * +btn.dataset.fs).toFixed(2))); save();
    $('.reader-body').style.fontSize = st.readerFont + 'rem';
  });
  $('#readDone').onclick = () => { st.bookRead[ck(b, c)] = { ts: Date.now() }; save(); toast('読了にしました'); renderChapter(view, id, idx, renderQuiz); };
  view.querySelectorAll('[data-ci]').forEach(cb => cb.onchange = () => { const arr = st.bookCheck[ck(b, c)] ||= []; arr[+cb.dataset.ci] = cb.checked; save(); });
  $('#kwgo').onclick = e => { const v = $('#kw').value.trim(); if (!v) { e.preventDefault(); return; } e.currentTarget.href = SEARCH[0][1](v); };

  // クイズ
  if (c.quiz?.length) renderQuiz($('.qz-main'), c.quiz.map((q, i) => ({ ...q, key: qKey(b, c, i) })));
  else $('.qz-main').innerHTML = '<p class="small muted">この章には組み込みの問題がありません。「AI で本文から追加問題」を押すと作れます。</p>';
  const showAi = list => { $('.qz-ai').innerHTML = '<h3>✨ AI の問題</h3><div class="qq"></div>'; renderQuiz($('.qz-ai .qq'), list.map(q => ({ ...q, key: q.id }))); };
  const bs = $('#bshow'); if (bs) bs.onclick = () => showAi(st.aiQuiz.filter(q => q.book === b.id && q.chapter === c.id).slice(-10));
  $('#bgen').onclick = async e => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    e.target.disabled = true; $('.qz-ai').innerHTML = '<div class="spinner"></div><p class="small muted center">本文から問題を作っています…</p>';
    try {
      const qs = await AI.bookQuiz({ book: b, chapter: c, n: 5, level: 'ふつう〜難しい（因果・表・式の理解）', avoid: [...(c.quiz || []), ...st.aiQuiz.filter(q => q.book === b.id && q.chapter === c.id)].map(q => q.q) });
      if (!qs.length) throw new Error('問題を作れませんでした。もう一度お試しください。');
      const items = qs.map(q => ({ ...q, id: 'aq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), book: b.id, chapter: c.id, topic: `${b.title}／${c.title}`, ts: Date.now() }));
      st.aiQuiz.push(...items); if (st.aiQuiz.length > 800) st.aiQuiz.splice(0, st.aiQuiz.length - 800); save(); logActivity('ai', 'bookquiz');
      showAi(items);
    } catch (err) { $('.qz-ai').innerHTML = `<div class="result ng">${esc(err.message)}</div>`; }
    e.target.disabled = false;
  };

  // AI 先生
  const chat = $('.bchat'); let history = [];
  const LABEL = { summary: '📌 要点を整理', analogy: '🧸 たとえ話で', formula: '🧮 式・表を読み解く', why: '❓ なぜ？を深掘り', terms: '📖 用語の一覧', work: '💼 業務での使い方' };
  const ask = async (kind, question, selection) => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    $('#secAi').open = true;
    chat.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(selection ? `「${selection.slice(0, 120)}${selection.length > 120 ? '…' : ''}」が分からない${question ? '：' + question : ''}` : question || LABEL[kind])}</div><div class="msg ai pending"><div class="spinner"></div></div>`);
    chat.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
      const r = await AI.bookTutor(kind, { book: b, chapter: c, question, selection, history: history.slice(-6) });
      history = r.messages;
      const box = chat.querySelector('.pending'); box.classList.remove('pending');
      box.innerHTML = md(r.text) + '<div class="btn-row" style="margin-top:4px"><button class="btn sm" data-save>📒 ノートに保存</button></div>';
      box.querySelector('[data-save]').onclick = ev => {
        (st.aiNotes['bk:' + ck(b, c)] ||= []).push({ ts: Date.now(), label: selection ? '選択: ' + selection.slice(0, 30) : question ? 'Q: ' + question.slice(0, 40) : LABEL[kind], text: r.text });
        save(); ev.target.disabled = true; ev.target.textContent = '保存しました';
      };
      logActivity('ai', 'booktutor');
    } catch (err) { chat.querySelector('.pending')?.remove(); toast(err.message, 4000); }
  };
  view.querySelectorAll('#secAi [data-k]').forEach(btn => btn.onclick = () => ask(btn.dataset.k));
  $('#bask').onclick = () => { const q = $('#bq').value.trim(); if (!q) return; $('#bq').value = ''; ask('ask', q); };
  const notes = st.aiNotes['bk:' + ck(b, c)] || [];
  if (notes.length) $('#secAi').insertAdjacentHTML('beforeend', `<details class="guide" style="margin-top:10px"><summary><b>📒 保存したノート（${notes.length}）</b></summary>${notes.slice().reverse().map(n => `<div class="ai-box"><div class="tiny muted">${new Date(n.ts).toLocaleDateString()} ${esc(n.label)}</div>${md(n.text)}</div>`).join('')}</details>`);

  // 本文の選択 → 質問
  if (!selBtn) {
    selBtn = document.createElement('button');
    selBtn.className = 'btn primary sel-ask hide'; selBtn.textContent = '🤖 選んだ部分を AI 先生に質問';
    document.body.appendChild(selBtn);
    document.addEventListener('selectionchange', () => {
      const body = document.querySelector('.reader-body');
      const s = document.getSelection(); const t = s ? String(s).trim() : '';
      const inside = body && s && s.rangeCount && body.contains(s.getRangeAt(0).commonAncestorContainer);
      selBtn.classList.toggle('hide', !(inside && t.length >= 4));
      if (inside) selBtn.dataset.text = t;
    });
    window.addEventListener('hashchange', () => selBtn.classList.add('hide'));
  }
  selBtn.onmousedown = e => e.preventDefault();
  selBtn.onclick = () => { const t = selBtn.dataset.text; selBtn.classList.add('hide'); document.getSelection()?.removeAllRanges(); if (t) ask('selection', '', t); };

  // 説明してみる
  $('#fygo').onclick = async e => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    const ans = $('#fy').value.trim(); if (ans.length < 20) { toast('20文字以上で説明を書いてください'); return; }
    e.target.disabled = true; $('.fyout').innerHTML = '<div class="spinner"></div>';
    try {
      const r = await AI.checkExplanation(`${b.title}／${c.title}`, ans, c.md);
      st.bookFeyn[ck(b, c)] = Math.max(st.bookFeyn[ck(b, c)] || 0, r.score); st.feyn.push({ ts: Date.now(), topic: c.title, score: r.score }); save(); logActivity('ai', 'bookfeyn');
      const li = a => a?.length ? `<ul>${a.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : '<p class="small muted">なし</p>';
      $('.fyout').innerHTML = `<div class="row-between"><b>採点結果</b><div class="score ${r.score >= 80 ? 'okc' : r.score >= 60 ? 'warn' : 'ngc'}">${r.score}<small>/100</small></div></div>
        <h3>👍 よく書けている点</h3>${li(r.good)}<h3>🧩 抜けているポイント</h3>${li(r.missing)}<h3>⚠️ 誤り・不正確な点</h3>${li(r.wrong)}<h3>📘 模範的な説明</h3><div class="lesson">${md(r.model)}</div><div class="tip small">➡️ ${esc(r.next)}</div>`;
    } catch (err) { $('.fyout').innerHTML = `<div class="result ng">${esc(err.message)}</div>`; }
    e.target.disabled = false;
  };
}

// ---------- 総合テスト ----------
export function renderBookTest(view, arg, renderQuiz) {
  const [id, mode] = String(arg).split('/');
  const b = findBook(id); if (!b) { location.hash = '#/book'; return; }
  const st = getState();
  const pool = [
    ...b.chapters.flatMap(c => (c.quiz || []).map((q, i) => ({ ...q, key: qKey(b, c, i), ch: c.title }))),
    ...st.aiQuiz.filter(q => q.book === b.id).map(q => ({ ...q, key: q.id, ch: b.chapters.find(c => c.id === q.chapter)?.title || '' })),
  ];
  const wrong = pool.filter(q => st.quiz[q.key]?.wrongLast);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const unanswered = shuffle(pool.filter(q => !st.quiz[q.key]));
  const sel = mode === 'wrong' ? wrong : [...shuffle([...wrong]).slice(0, 5), ...unanswered, ...shuffle([...pool])].filter((q, i, a) => a.findIndex(y => y.key === q.key) === i).slice(0, 15);
  const answered = pool.filter(q => st.quiz[q.key]).length, ok = pool.filter(q => st.quiz[q.key]?.ok).length;
  view.innerHTML = `<a href="#/book/${b.id}" class="small">← 目次</a><h1>📝 ${mode === 'wrong' ? '間違えた問題' : '総合テスト'}</h1>
    <p class="small muted">${esc(b.title)}：全 ${pool.length} 問中、解答済み ${answered}・正解 ${ok}。${mode === 'wrong' ? '最後に間違えた問題です。' : '間違えた問題・未解答を優先して15問出題します。'}</p>
    ${sel.length ? '<div class="quizbox"></div>' : `<div class="card">${mode === 'wrong' ? '間違えた問題はありません 🎉' : '問題がありません。各章で AI の問題を作ってください。'}</div>`}
    <div class="btn-row"><a class="btn" href="#/btest/${b.id}" id="again">次の問題</a><a class="btn" href="#/book/${b.id}">目次へ</a></div>`;
  if (sel.length) {
    renderQuiz($('.quizbox'), sel);
    view.querySelectorAll('.quizbox .panel').forEach((p, i) => p.insertAdjacentHTML('afterbegin', `<div class="tiny muted">${esc(sel[i].ch)}</div>`));
  }
  $('#again').onclick = e => { e.preventDefault(); renderBookTest(view, arg, renderQuiz); window.scrollTo(0, 0); };
}
