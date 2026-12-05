import { getState, save, logActivity, exportData, importData, resetAll, streak, todayAnswered, recordAnswer, dueReviews, wrongKeys, rateCard } from './store.js';
import { LAW_LESSONS } from '../data/lessons-law.js';
import { SCI_LESSONS } from '../data/lessons-sci.js';
import { PROP_LESSONS } from '../data/lessons-prop.js';
import { Q_LAW } from '../data/q-law.js';
import { Q_SCI } from '../data/q-sci.js';
import { Q_PROP } from '../data/q-prop.js';
import { OX } from '../data/ox.js';
import { SUBS, HINMEI, hinmei, shitei, CLASSES } from '../data/substances.js';
import { GENERATORS, generate, generateMix } from './gen.js';
import * as AI from './ai.js';
import { esc, md, toast } from './util.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $('#view');

// ---------- 科目・レッスン・問題 ----------
export const SUBJECTS = {
  law: { name: '法令', full: '危険物に関する法令', icon: '⚖️', lessons: LAW_LESSONS, bank: Q_LAW, exam: 15, desc: '指定数量・施設・手続き・取扱者・保安・運搬' },
  sci: { name: '物理・化学', full: '基礎的な物理学及び基礎的な化学', icon: '⚗️', lessons: SCI_LESSONS, bank: Q_SCI, exam: 10, desc: '状態変化・熱・静電気・化学・燃焼・消火' },
  prop: { name: '性質・消火', full: '危険物の性質並びにその火災予防及び消火の方法', icon: '🔥', lessons: PROP_LESSONS, bank: Q_PROP, exam: 10, desc: '第1〜6類・第4類の共通性質・各物品・事故事例' },
};
const SUB_IDS = Object.keys(SUBJECTS);
const subOf = t => t?.[0] === 'L' ? 'law' : t?.[0] === 'S' ? 'sci' : 'prop';
const allLessons = () => SUB_IDS.flatMap(s => SUBJECTS[s].lessons.map(l => ({ ...l, sub: s })));
const findLesson = id => allLessons().find(l => l.id === id);

function hash(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); }
const BANK = SUB_IDS.flatMap(s => SUBJECTS[s].bank.map(q => ({ ...q, key: `B:${q.t}:${hash(q.q + q.c.join('|'))}` })));
const OXQ = OX.map(([t, s, ok, e], i) => ({ t, q: s, c: ['○（正しい）', '×（誤り）'], a: ok ? 0 : 1, e: (ok ? '○ 正しい。' : '× 誤り。') + (e ? ' ' + e : ''), ox: true, k: 1, key: `X:${t}:${hash(s)}` }));
function aiQs() { return (getState().aiQ || []).map(q => ({ ...q, key: 'A:' + q.id, ai: true })); }
function findQ(key) {
  return BANK.find(q => q.key === key) || OXQ.find(q => q.key === key) || aiQs().find(q => q.key === key)
    || (getState().genQ?.[key] ? { ...getState().genQ[key], key } : null);
}
const lessonQs = id => BANK.filter(q => q.t === id);
const lessonOX = id => OXQ.filter(q => q.t === id);

// ---------- 集計 ----------
function subjectAcc(sub, last = 100) {
  const h = getState().hist.filter(x => subOf(x.t) === sub && !x.key.startsWith('X:')).slice(-last);
  return { n: h.length, ok: h.filter(x => x.ok).length, pct: h.length ? Math.round(100 * h.filter(x => x.ok).length / h.length) : null };
}
function lessonAcc(id) {
  const h = getState().hist.filter(x => x.t === id).slice(-30);
  return { n: h.length, pct: h.length ? Math.round(100 * h.filter(x => x.ok).length / h.length) : null };
}
function lessonDone(l) { return !!getState().lessons[l.id]?.done; }
function subjectProgress(s) {
  const ls = SUBJECTS[s].lessons;
  const done = ls.filter(lessonDone).length;
  const next = ls.find(l => !lessonDone(l)) || ls[ls.length - 1];
  return { done, total: ls.length, next, pct: Math.round(100 * done / ls.length) };
}
function daysToExam() {
  const d = getState().settings.examDate;
  if (!d) return null;
  const t = new Date(d + 'T00:00:00'); const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((t - now) / 86400000);
}

// ---------- ルーター ----------
let cleanup = null;
function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const hash = location.hash || '#/home';
  const [, name, arg] = hash.match(/^#\/(\w+)\/?(.*)$/) || [, 'home', ''];
  const tabOf = { home: 'home', learn: 'learn', subject: 'learn', lesson: 'learn', cards: 'learn', table: 'learn', drill: 'drill', quiz: 'drill', ox: 'drill', gen: 'drill', review: 'drill', exam: 'exam', ai: 'ai', stats: 'stats', settings: 'stats' };
  $$('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.route === tabOf[name]));
  window.scrollTo(0, 0);
  const views = { home, learn, subject, lesson, cards, table, drill, quiz: quizRoute, ox, gen, review, exam, ai, stats, settings };
  (views[name] || home)(decodeURIComponent(arg || ''));
}
window.addEventListener('hashchange', route);

// ---------- ホーム ----------
function home() {
  const st = getState();
  const days = [];
  const counts = {};
  for (const l of st.log) { const d = new Date(l.ts).toDateString(); counts[d] = (counts[d] || 0) + 1; }
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const c = counts[d.toDateString()] || 0; days.push(c >= 30 ? 3 : c >= 10 ? 2 : c ? 1 : 0); }
  const dte = daysToExam();
  const due = dueReviews().length;
  const goal = +st.settings.dailyGoal || 20; const today = todayAnswered();
  const lastExam = st.exams[st.exams.length - 1];
  const firstTime = !st.hist.length && !Object.keys(st.lessons).length;
  view.innerHTML = `
    <div class="card hero">
      <div class="row-between"><h1>乙4 合格ナビ</h1><span class="pill">🔥 連続 ${streak()} 日</span></div>
      <p class="small muted" style="margin:0 0 6px">危険物取扱者 乙種第4類を、ゼロから合格まで。やさしい解説 → 本試験形式の問題 → 模擬試験。分からないことは AI せんせいに何でも聞けます。</p>
      <div class="row-between small"><span>${dte == null ? '<a href="#/settings">📅 受験日を設定する</a>' : dte >= 0 ? `📅 試験まで <b style="font-size:1.2rem">${dte}</b> 日` : '📅 受験日を過ぎています（設定で変更）'}</span><span>今日の問題 <b>${today}</b> / ${goal}</span></div>
      <div class="progress"><div style="width:${Math.min(100, Math.round(100 * today / goal))}%"></div></div>
      <div class="cal14">${days.map(l => `<div class="l${l}"></div>`).join('')}</div>
      <div class="tiny muted" style="text-align:right">直近14日</div>
    </div>
    ${firstTime ? `<div class="card" style="border-left:4px solid var(--primary)"><b>👋 はじめての方へ</b>
      <ol class="small" style="padding-left:1.2em;margin:6px 0">
        <li><b>学ぶ</b> タブで、まず「法令」「物理・化学」「性質・消火」のレッスンを順に読む（1回5〜10分）</li>
        <li>各レッスンの最後の <b>確認問題</b> を解く。間違えた問題は自動で復習に回ります</li>
        <li><b>問題</b> タブで、科目別の演習・一問一答・計算ドリル（無限に出題）</li>
        <li>仕上げに <b>模試</b>（本番と同じ35問・2時間）。3科目すべて60%以上で合格！</li>
      </ol>
      <p class="small muted" style="margin:0">設定で AI（Claude または OpenAI）の API キーを入れると、AI せんせいが何でも教えてくれます。</p></div>` : ''}
    <div class="card"><div class="row-between"><h2 style="margin:0">合格予想</h2><a class="small" href="#/stats">くわしく →</a></div>
      ${passMeter()}
      ${lastExam ? `<p class="small muted" style="margin:6px 0 0">前回の模試：法令 ${lastExam.law[0]}/${lastExam.law[1]}・物化 ${lastExam.sci[0]}/${lastExam.sci[1]}・性質 ${lastExam.prop[0]}/${lastExam.prop[1]} → <b class="${examPass(lastExam) ? 'okc' : 'ngc'}">${examPass(lastExam) ? '合格' : '不合格'}</b></p>` : ''}
    </div>
    ${due ? `<a class="card" href="#/review" style="border-left:4px solid var(--ng)"><b>🔁 今日の復習</b>：${due} 問（間違えた問題を間隔をあけて再出題）</a>` : ''}
    ${SUB_IDS.map(s => { const p = subjectProgress(s); const S = SUBJECTS[s]; return `
      <a class="card sub-${s}" href="#/lesson/${p.next.id}" style="border-left:5px solid var(--tc)">
        <div class="row" style="flex-wrap:nowrap"><div class="ring" style="--p:${p.pct}"><span>${p.done}/${p.total}</span></div>
          <div class="grow"><div><span class="tbadge">${S.icon} ${S.name}</span> <span class="small muted">本試験 ${S.exam}問</span></div>
          <div style="margin-top:2px"><b>次：</b>${esc(p.next.title)}</div><div class="small muted">${esc(p.next.goal)}</div></div></div>
      </a>`; }).join('')}
    <div class="grid2">
      <a class="tile" href="#/exam"><div class="t">📝 模擬試験</div><div class="small muted">本番と同じ35問・2時間・科目別判定</div></a>
      <a class="tile" href="#/drill"><div class="t">✍️ 科目別の演習</div><div class="small muted">本試験形式の5択 ${BANK.length}問＋AI作成</div></a>
      <a class="tile" href="#/gen"><div class="t">♾️ 計算・暗記ドリル</div><div class="small muted">倍数計算・物品・熱量など毎回違う問題が無限に</div></a>
      <a class="tile" href="#/ox"><div class="t">⭕ 一問一答</div><div class="small muted">○×でスキマ時間に ${OXQ.length}問</div></a>
      <a class="tile" href="#/cards"><div class="t">📇 物品カード</div><div class="small muted">ガソリン・灯油など${SUBS.length}物品の数値を暗記</div></a>
      <a class="tile" href="#/ai/chat"><div class="t">🤖 AIせんせい</div><div class="small muted">質問・📷問題集の写真で質問・覚え方の相談</div></a>
    </div>
    ${aiUsageCard()}`;
}

function examPass(e) { return SUB_IDS.every(s => e[s][1] && e[s][0] / e[s][1] >= 0.6); }
function passMeter() {
  const rows = SUB_IDS.map(s => { const a = subjectAcc(s); return { s, ...a }; });
  const enough = rows.every(r => r.n >= 10);
  const pass = enough && rows.every(r => r.pct >= 60);
  return `<div class="bar3" style="margin-top:8px">${rows.map(r => `<div class="b sub-${r.s}"><span>${SUBJECTS[r.s].icon} ${SUBJECTS[r.s].name}</span><div class="track"><div style="width:${r.pct ?? 0}%"></div></div><span class="${r.pct == null ? 'muted' : r.pct >= 60 ? 'okc' : 'ngc'}"><b>${r.pct == null ? '—' : r.pct + '%'}</b></span></div>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${!enough ? '各科目10問以上解くと予想が出ます（直近100問の正答率。線は合格ライン60%）。' : pass ? '<b class="okc">このままなら合格圏内！</b> 模試で実力を確かめましょう。' : `<b class="ngc">あと少し。</b> ${rows.filter(r => r.pct < 60).map(r => SUBJECTS[r.s].name).join('・')} を重点的に。`}</p>`;
}

// ---------- AI 利用状況 ----------
function aiUsageCard() {
  const st = getState();
  const usage = st.aiUsage || [];
  if (!AI.hasKey() && !usage.length) return '';
  const ym = d => `${d.getFullYear()}-${d.getMonth() + 1}`;
  const month = ym(new Date());
  const all = AI.usageSummary(usage);
  const mon = AI.usageSummary(usage.filter(u => ym(new Date(u.ts)) === month));
  const yen = +st.settings.yen || 150;
  const k = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(v);
  const money = v => `$${v.toFixed(v < 1 ? 3 : 2)}（約${Math.round(v * yen).toLocaleString()}円）`;
  const costTxt = x => x.n === 0 ? '—' : x.unknown && x.usd === 0 ? '単価未設定' : money(x.usd) + (x.unknown ? '＋単価不明分' : '');
  const prov = AI.provider();
  const isOA = prov === 'openai' || (!prov && usage[usage.length - 1]?.provider !== 'anthropic');
  return `<div class="card">
    <div class="row-between"><h2 style="margin:0">AIの利用状況</h2><span class="pill">${prov ? AI.providerName() + '：' + esc(AI.currentModel()) : 'AI未設定'}</span></div>
    <table class="cmp" style="margin-top:6px">
      <tr><th></th><th>回数</th><th>トークン<br><small>入力/出力</small></th><th>推定金額</th></tr>
      <tr><td>今月</td><td>${mon.n}</td><td>${k(mon.in)} / ${k(mon.out)}</td><td>${costTxt(mon)}</td></tr>
      <tr><td>累計</td><td>${all.n}</td><td>${k(all.in)} / ${k(all.out)}</td><td>${costTxt(all)}</td></tr>
    </table>
    <p class="small muted" style="margin-bottom:0">このアプリで使った分の記録です（1ドル=${yen}円で概算）。${isOA && (st.settings.openaiPriceIn === '' || st.settings.openaiPriceIn == null) ? 'OpenAI の金額を出すには「設定」でモデルの単価を入力してください。' : ''}
    正確な請求額は <a href="${isOA ? 'https://platform.openai.com/usage' : 'https://console.anthropic.com/usage'}" target="_blank" rel="noopener">${isOA ? 'OpenAI' : 'Anthropic'} の利用状況ページ ↗</a> で確認できます。</p>
  </div>`;
}

// ---------- 学ぶ ----------
function learn() {
  view.innerHTML = `
    <div class="card"><h1>📚 学ぶ</h1>
      <p class="small muted" style="margin:0">乙4の試験は3科目。<b>法令</b>（15問）→ <b>物理・化学</b>（10問）→ <b>性質・消火</b>（10問）の順に学ぶのがおすすめ。知識ゼロでも分かるよう、たとえ話・表・ゴロ合わせ・ひっかけ注意つきで解説しています。</p></div>
    ${SUB_IDS.map(s => { const S = SUBJECTS[s]; const p = subjectProgress(s); return `
      <a class="card sub-${s}" href="#/subject/${s}" style="border-left:5px solid var(--tc)">
        <div class="row" style="flex-wrap:nowrap"><div class="ring" style="--p:${p.pct}"><span>${p.pct}%</span></div>
        <div class="grow"><span class="tbadge">${S.icon} ${S.full}</span><div class="small" style="margin-top:4px">${esc(S.desc)}</div>
        <div class="tiny muted">レッスン ${p.done}/${p.total} 読了・問題 ${S.bank.length}問</div></div></div></a>`; }).join('')}
    <div class="grid2">
      <a class="tile" href="#/cards"><div class="t">📇 物品カード</div><div class="small muted">物品の品名・指定数量・引火点などをカードで暗記</div></a>
      <a class="tile" href="#/table"><div class="t">📋 物品データ表・まとめ表</div><div class="small muted">指定数量・物品の数値・第1〜6類を一覧で</div></a>
    </div>`;
}
function subject(s) {
  const S = SUBJECTS[s]; if (!S) return learn();
  view.innerHTML = `<div class="card sub-${s}"><a class="small" href="#/learn">← 学ぶ</a><h1 style="margin-top:6px">${S.icon} ${esc(S.full)}</h1>
    <p class="small muted" style="margin:0">本試験 ${S.exam}問（${Math.ceil(S.exam * 0.6)}問以上正解で合格）</p>
    <div class="btn-row"><a class="btn primary" href="#/quiz/sub:${s}">この科目の問題を解く</a></div></div>
    <div class="sub-${s}">${S.lessons.map((l, i) => { const a = lessonAcc(l.id); const n = lessonQs(l.id).length; return `
      <a class="lesson-row ${lessonDone(l) ? 'done' : ''}" href="#/lesson/${l.id}"><div class="num">${lessonDone(l) ? '✓' : i + 1}</div>
      <div class="grow"><div>${esc(l.title)}</div><div class="meta">${esc(l.goal)}</div>
      <div class="meta">確認問題 ${n}問${a.pct != null ? `・正答率 <b class="${a.pct >= 60 ? 'okc' : 'ngc'}">${a.pct}%</b>` : ''}</div></div></a>`; }).join('')}</div>`;
}

function lesson(id) {
  const l = findLesson(id); if (!l) return learn();
  const st = getState();
  const ls = SUBJECTS[l.sub].lessons; const idx = ls.findIndex(x => x.id === id);
  const prev = ls[idx - 1], next = ls[idx + 1];
  const notes = st.aiNotes[id] || [];
  const qn = lessonQs(id).length, oxn = lessonOX(id).length;
  view.innerHTML = `<div class="sub-${l.sub}">
    <div class="card lesson">
      <div class="row-between"><a class="small" href="#/subject/${l.sub}">← ${SUBJECTS[l.sub].name}</a><span class="tbadge">${SUBJECTS[l.sub].icon} ${l.id}</span></div>
      <h1 style="margin-top:8px">${esc(l.title)}</h1>
      <div class="tip">🎯 ${esc(l.goal)}</div>
      ${md(l.body)}
      <div class="btn-row">${lessonDone(l) ? '<span class="pill done">✓ 読了</span>' : '<button class="btn" id="markDone">読み終わった ✓</button>'}</div>
    </div>
    <div class="card"><h2>✍️ 確認問題</h2>
      <p class="small muted" style="margin-top:0">本試験形式の5択 ${qn}問${oxn ? `・○× ${oxn}問` : ''}。間違えた問題は「復習」に自動で回ります。</p>
      <div class="btn-row" style="margin-top:4px">${qn ? `<a class="btn primary" href="#/quiz/lesson:${id}">5択を解く（${qn}問）</a>` : ''}${oxn ? `<a class="btn" href="#/quiz/lox:${id}">○×で確認（${oxn}問）</a>` : ''}
      ${AI.hasKey() ? `<button class="btn" id="aiMore">✨ AIで追加問題</button>` : ''}</div>
    </div>
    <div class="card tutor"><h2>🤖 AIせんせいに聞く</h2>
      <p class="small muted" style="margin-top:0">このレッスンについて、分からないことを何でも質問できます。</p>
      <div class="chips">${[['easy', '🧒 もっとやさしく'], ['example', '🏭 現場ではどう関係する？'], ['goro', '🎵 覚え方・ゴロ合わせ'], ['trap', '⚠️ ひっかけパターン'], ['quiz', '⭕ ○×で確認']].map(([k, t]) => `<button class="chip" data-k="${k}">${t}</button>`).join('')}</div>
      <div class="tutor-chat chat"></div>
      <div class="cmdinput" style="margin-top:8px"><input id="tq" placeholder="例：指定数量の倍数ってなぜ足し算するの？"><button class="btn primary" id="tsend">質問</button></div>
      ${notes.length ? `<h3>📝 保存したメモ</h3>${notes.map((n, i) => `<div class="ai-box"><div class="row-between tiny muted"><span>${new Date(n.ts).toLocaleDateString()}</span><button class="btn sm" data-del="${i}">削除</button></div>${md(n.text)}</div>`).join('')}` : ''}
    </div>
    <div class="btn-row">${prev ? `<a class="btn" href="#/lesson/${prev.id}">← 前へ</a>` : ''}${next ? `<a class="btn primary" href="#/lesson/${next.id}">次のレッスン →</a>` : `<a class="btn primary" href="#/subject/${l.sub}">科目の一覧へ</a>`}</div>
  </div>`;
  const md0 = $('#markDone'); if (md0) md0.onclick = () => { st.lessons[id] = { done: true, ts: Date.now() }; save(); logActivity('lesson', id); toast('読了にしました'); lesson(id); };
  $$('[data-del]').forEach(b => b.onclick = () => { notes.splice(+b.dataset.del, 1); st.aiNotes[id] = notes; save(); lesson(id); });
  const aiMore = $('#aiMore'); if (aiMore) aiMore.onclick = () => { location.hash = `#/ai/quiz?sub=${l.sub}&topic=${encodeURIComponent(l.title)}`; };
  // AI せんせい
  const chat = $('.tutor-chat'); let history = [];
  const LABEL = { easy: '🧒 もっとやさしく', example: '🏭 現場ではどう関係する？', goro: '🎵 覚え方・ゴロ合わせ', trap: '⚠️ ひっかけパターン', quiz: '⭕ ○×で確認' };
  const ask = async (kind, question) => {
    if (!AI.hasKey()) { toast('設定で AI の API キーを登録してください'); return; }
    chat.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(question || LABEL[kind])}</div><div class="spinner"></div>`);
    try {
      const r = await AI.tutor(kind, { lesson: l, subject: l.sub, question, history });
      history = r.messages.slice(-8);
      chat.querySelector('.spinner')?.remove();
      chat.insertAdjacentHTML('beforeend', `<div class="msg ai">${md(r.text)}<div class="btn-row" style="margin-top:4px"><button class="btn sm save-note">📝 メモに保存</button></div></div>`);
      const btn = [...chat.querySelectorAll('.save-note')].pop();
      btn.onclick = () => { (st.aiNotes[id] ||= []).push({ kind, text: r.text, ts: Date.now() }); save(); btn.textContent = '✓ 保存しました'; btn.disabled = true; };
      logActivity('ai', id);
    } catch (e) { chat.querySelector('.spinner')?.remove(); chat.insertAdjacentHTML('beforeend', `<div class="msg ai ngc">${esc(e.message)}</div>`); }
  };
  $$('.tutor .chip').forEach(b => b.onclick = () => ask(b.dataset.k));
  const send = () => { const v = $('#tq').value.trim(); if (!v) return; $('#tq').value = ''; ask('ask', v); };
  $('#tsend').onclick = send; $('#tq').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) send(); };
}

// ---------- 問題を選ぶ ----------
function pickQuestions(pool, n, order) {
  const st = getState();
  const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (order === 'new') { const un = sh(pool.filter(q => !st.ans[q.key])), seen = sh(pool.filter(q => st.ans[q.key])); return [...un, ...seen].slice(0, n); }
  if (order === 'weak') {
    const score = q => { const r = st.ans[q.key]; if (!r) return 0.5; return r.ok / r.n - (r.last === false ? 0.5 : 0); };
    return sh(pool).sort((a, b) => score(a) - score(b)).slice(0, n);
  }
  return sh(pool).slice(0, n);
}
function drill() {
  const st = getState();
  const wrong = wrongKeys().length, due = dueReviews().length, bm = Object.keys(st.bookmarks).filter(k => st.bookmarks[k]).length;
  const saved = JSON.parse(sessionStorage.getItem('otsu4:drill') || '{}');
  view.innerHTML = `
    <div class="card"><h1>✍️ 問題演習</h1>
      <div class="form">
        <label>科目<select id="dsub"><option value="all">3科目まとめて</option>${SUB_IDS.map(s => `<option value="${s}" ${saved.sub === s ? 'selected' : ''}>${SUBJECTS[s].icon} ${SUBJECTS[s].full}</option>`).join('')}</select></label>
        <label>テーマ<select id="dtopic"></select></label>
        <div class="two">
          <label>問題数<select id="dn">${[5, 10, 15, 20, 35].map(n => `<option ${(saved.n || 10) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>出題順<select id="dord"><option value="new">まだ解いていない問題から</option><option value="weak" ${saved.ord === 'weak' ? 'selected' : ''}>苦手な問題から</option><option value="rnd" ${saved.ord === 'rnd' ? 'selected' : ''}>ランダム</option></select></label>
        </div>
        <label class="row" style="flex-direction:row;gap:6px"><input type="checkbox" id="dgen" ${saved.gen !== false ? 'checked' : ''}> 計算・暗記の自動生成問題も混ぜる</label>
        <label class="row" style="flex-direction:row;gap:6px"><input type="checkbox" id="dai" ${saved.ai !== false ? 'checked' : ''}> AIで作った問題（${aiQs().length}問）も混ぜる</label>
      </div>
      <div class="btn-row"><button class="btn primary" id="dstart">スタート</button></div>
    </div>
    <div class="grid2">
      <a class="tile" href="#/review"><div class="t">🔁 復習</div><div class="small muted">今日の復習 ${due}問・間違えた問題 ${wrong}問</div></a>
      <a class="tile" href="#/quiz/bm"><div class="t">🔖 ブックマーク</div><div class="small muted">あとで見直す問題 ${bm}問</div></a>
      <a class="tile" href="#/gen"><div class="t">♾️ 計算・暗記ドリル</div><div class="small muted">${Object.keys(GENERATORS).length}種類・毎回違う問題</div></a>
      <a class="tile" href="#/ox"><div class="t">⭕ 一問一答（○×）</div><div class="small muted">${OXQ.length}問</div></a>
      <a class="tile" href="#/ai/quiz"><div class="t">✨ AIで問題を作る</div><div class="small muted">テーマ・難易度を指定して無制限に</div></a>
      <a class="tile" href="#/exam"><div class="t">📝 模擬試験</div><div class="small muted">本番形式35問・2時間</div></a>
    </div>`;
  const fillTopics = () => {
    const s = $('#dsub').value;
    const ls = s === 'all' ? allLessons() : SUBJECTS[s].lessons.map(l => ({ ...l, sub: s }));
    $('#dtopic').innerHTML = '<option value="">すべてのテーマ</option>' + ls.map(l => `<option value="${l.id}" ${saved.topic === l.id ? 'selected' : ''}>${l.id} ${esc(l.title)}</option>`).join('');
  };
  $('#dsub').onchange = fillTopics; fillTopics();
  $('#dstart').onclick = () => {
    const sub = $('#dsub').value, topic = $('#dtopic').value, n = +$('#dn').value, ord = $('#dord').value, gen = $('#dgen').checked, ai = $('#dai').checked;
    sessionStorage.setItem('otsu4:drill', JSON.stringify({ sub, topic, n, ord, gen, ai }));
    let pool = BANK.concat(ai ? aiQs() : []).filter(q => (sub === 'all' || subOf(q.t) === sub) && (!topic || q.t === topic));
    let qs = pickQuestions(pool, n, ord);
    if (gen) {
      const keys = Object.keys(GENERATORS).filter(k => (sub === 'all' || subOf(GENERATORS[k].t) === sub) && (!topic || GENERATORS[k].t === topic));
      if (keys.length) {
        const g = generateMix(Math.max(1, Math.round(n * (topic ? 0.5 : 0.2))), keys);
        qs = qs.slice(0, Math.max(0, n - g.length)).concat(g).sort(() => Math.random() - 0.5);
      }
    }
    if (!qs.length) { toast('該当する問題がありません'); return; }
    runQuiz(qs, { title: '問題演習', back: '#/drill' });
  };
}
function quizRoute(arg) {
  const st = getState();
  let qs = [], title = '', back = '#/drill';
  if (arg.startsWith('lesson:')) { const id = arg.slice(7); qs = pickQuestions(lessonQs(id), 99, 'rnd'); title = findLesson(id)?.title; back = '#/lesson/' + id; }
  else if (arg.startsWith('lox:')) { const id = arg.slice(4); qs = pickQuestions(lessonOX(id), 99, 'rnd'); title = '○× ' + findLesson(id)?.title; back = '#/lesson/' + id; }
  else if (arg.startsWith('sub:')) { const s = arg.slice(4); qs = pickQuestions(BANK.filter(q => subOf(q.t) === s), 10, 'new'); title = SUBJECTS[s]?.full; back = '#/subject/' + s; }
  else if (arg === 'bm') { qs = Object.keys(st.bookmarks).filter(k => st.bookmarks[k]).map(findQ).filter(Boolean); title = 'ブックマーク'; }
  else if (arg === 'wrong') { qs = wrongKeys().map(findQ).filter(Boolean); title = '間違えた問題'; back = '#/review'; }
  else if (arg === 'ai') { qs = aiQs().slice(-20); title = 'AIで作った問題'; }
  if (!qs.length) { view.innerHTML = `<div class="card"><p>問題がありません。</p><a class="btn" href="${back}">戻る</a></div>`; return; }
  runQuiz(qs, { title, back });
}

// ---------- 復習 ----------
function review() {
  const due = dueReviews().map(findQ).filter(Boolean);
  const wrong = wrongKeys().map(findQ).filter(Boolean);
  const bySub = s => wrong.filter(q => subOf(q.t) === s).length;
  view.innerHTML = `<div class="card"><h1>🔁 復習</h1>
    <p class="small muted">間違えた問題は、1日後 → 3日後 → 7日後 → 16日後 → 35日後に再出題されます。連続で正解すると「卒業」します。</p>
    <div class="stat"><div><b>${due.length}</b><span class="small muted">今日の復習</span></div><div><b>${wrong.length}</b><span class="small muted">復習中の問題</span></div></div>
    <div class="btn-row">${due.length ? `<button class="btn primary" id="rdue">今日の復習を始める</button>` : '<span class="pill done">✓ 今日の復習は完了</span>'}${wrong.length ? `<a class="btn" href="#/quiz/wrong">間違えた問題をすべて解く</a>` : ''}</div>
    ${wrong.length ? `<p class="small">科目別：${SUB_IDS.map(s => `${SUBJECTS[s].name} ${bySub(s)}問`).join('・')}</p>` : ''}
  </div>`;
  const b = $('#rdue'); if (b) b.onclick = () => runQuiz(due.slice(0, 30), { title: '今日の復習', back: '#/review' });
}

// ---------- 一問一答 ----------
function ox() {
  view.innerHTML = `<div class="card"><h1>⭕ 一問一答（○×）</h1>
    <p class="small muted">文を読んで、正しければ○、誤りなら×。スキマ時間の確認に。本試験の「正しいもの／誤っているものはどれか」に強くなります。</p>
    <div class="form"><label>科目<select id="oxs"><option value="all">3科目まとめて</option>${SUB_IDS.map(s => `<option value="${s}">${SUBJECTS[s].full}</option>`).join('')}</select></label>
    <label>問題数<select id="oxn"><option>10</option><option selected>20</option><option>50</option></select></label></div>
    <div class="btn-row"><button class="btn primary" id="oxgo">スタート</button></div></div>`;
  $('#oxgo').onclick = () => {
    const s = $('#oxs').value;
    runQuiz(pickQuestions(OXQ.filter(q => s === 'all' || subOf(q.t) === s), +$('#oxn').value, 'new'), { title: '一問一答', back: '#/ox' });
  };
}

// ---------- 自動生成ドリル ----------
function gen() {
  view.innerHTML = `<div class="card"><h1>♾️ 計算・暗記ドリル</h1>
    <p class="small muted" style="margin:0">数値や物品の組合せを毎回ランダムに作るので、何度でも新しい問題が解けます。苦手な計算や物品の数値を「体で覚える」まで繰り返しましょう。</p></div>
    <div class="grid2">${Object.entries(GENERATORS).map(([k, g]) => `<button class="tile sub-${subOf(g.t)} trk" data-g="${k}" style="text-align:left;font:inherit;cursor:pointer"><div class="t">${g.icon} ${esc(g.name)}</div><div class="small muted">${esc(g.desc)}</div><div class="tiny"><span class="tbadge">${SUBJECTS[subOf(g.t)].name}</span></div></button>`).join('')}
    <button class="tile" data-g="__mix" style="text-align:left;font:inherit;cursor:pointer"><div class="t">🎲 ぜんぶミックス</div><div class="small muted">全種類からランダムに10問</div></button></div>`;
  $$('[data-g]').forEach(b => b.onclick = () => {
    const k = b.dataset.g;
    const qs = k === '__mix' ? generateMix(10) : generate(k, 10);
    runQuiz(qs, { title: k === '__mix' ? 'ミックスドリル' : GENERATORS[k].name, back: '#/gen', again: () => (k === '__mix' ? generateMix(10) : generate(k, 10)) });
  });
}

// ---------- クイズ実行（演習モード：1問ずつ答え合わせ） ----------
function shuffled(q) {
  if (q.k) return { ...q, order: q.c.map((_, i) => i) };
  const order = q.c.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { ...q, order };
}
function qText(s) { return esc(s).replace(/\n/g, '<br>'); }
function rememberGen(q) {
  if (!q.gen) return;
  const st = getState(); st.genQ ||= {};
  st.genQ[q.key] = { t: q.t, q: q.q, c: q.c, a: q.a, e: q.e, gen: true, k: 1 };
  const ks = Object.keys(st.genQ); if (ks.length > 300) delete st.genQ[ks[0]];
}
function runQuiz(list, { title = '', back = '#/drill', again = null } = {}) {
  const qs = list.map(q => shuffled({ ...q, key: q.key || q.id }));
  let i = 0; const results = [];
  const st = getState();
  const render = () => {
    if (i >= qs.length) return finish();
    const q = qs[i]; const sub = subOf(q.t);
    view.innerHTML = `<div class="sub-${sub}">
      <div class="row-between small"><a href="${back}">✕ やめる</a><span class="muted">${esc(title || '')}</span><span>${i + 1} / ${qs.length}</span></div>
      <div class="progress"><div style="width:${Math.round(100 * i / qs.length)}%"></div></div>
      <div class="panel">
        <div class="row-between"><span class="tbadge">${SUBJECTS[sub].icon} ${SUBJECTS[sub].name}${q.gen ? '・自動生成' : q.ai ? '・AI作成' : q.ox ? '・○×' : ''}</span>
          <button class="btn sm" id="bm">${st.bookmarks[q.key] ? '🔖 解除' : '🔖 あとで見直す'}</button></div>
        <div class="q" style="margin-top:8px">${qText(q.q)}</div>
        <div class="${q.ox ? 'ox' : 'opts'}">${q.order.map((oi, n) => `<button class="opt" data-i="${oi}">${q.ox ? (oi === 0 ? '○' : '×') : `<span class="no">${n + 1}</span>${qText(q.c[oi])}`}</button>`).join('')}</div>
        <div id="fb"></div>
      </div></div>`;
    $('#bm').onclick = () => { st.bookmarks[q.key] = !st.bookmarks[q.key]; if (q.gen) rememberGen(q); save(); $('#bm').textContent = st.bookmarks[q.key] ? '🔖 解除' : '🔖 あとで見直す'; };
    $$('.opt').forEach(b => b.onclick = () => {
      const chosen = +b.dataset.i; const ok = chosen === q.a;
      $$('.opt').forEach(x => { x.disabled = true; const xi = +x.dataset.i; if (xi === q.a) x.classList.add('correct'); else if (xi === chosen) x.classList.add('wrong'); });
      if (q.gen && !ok) rememberGen(q);
      recordAnswer(q.key, q.t, ok);
      results.push({ q, chosen, ok });
      const l = findLesson(q.t);
      $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'ng'}"><b>${ok ? '⭕ 正解！' : `❌ 不正解（正解は ${q.ox ? (q.a === 0 ? '○' : '×') : (q.order.indexOf(q.a) + 1) + '番'}）`}</b>${q.ox ? '' : `<div class="small" style="margin-top:4px">${md(q.e || '')}</div>`}${q.ox ? `<div class="small">${esc(q.e)}</div>` : ''}
        ${l ? `<div class="tiny" style="margin-top:4px">📖 <a href="#/lesson/${l.id}">${l.id} ${esc(l.title)}</a></div>` : ''}</div>
        <div class="btn-row"><button class="btn primary" id="next">${i + 1 < qs.length ? '次の問題 →' : '結果を見る'}</button><button class="btn" id="askai">🤖 AIせんせいに解説してもらう</button></div>
        <div class="qa-chat chat"></div>`;
      $('#next').onclick = () => { i++; render(); };
      $('#askai').onclick = () => questionTutor($('.qa-chat'), q, chosen);
      $('#next').focus();
    });
  };
  const finish = () => {
    const ok = results.filter(r => r.ok).length;
    const pct = Math.round(100 * ok / results.length);
    view.innerHTML = `<div class="card center"><h1>結果</h1><div class="score">${ok}<small> / ${results.length}問</small></div>
      <div class="big-verdict ${pct >= 60 ? 'ok' : 'ng'}">${pct}%</div><p class="small muted">${pct >= 80 ? 'すばらしい！この調子です。' : pct >= 60 ? '合格ライン（60%）クリア！間違えた所を復習しよう。' : '間違えた問題は復習に回りました。レッスンを読み直してから再挑戦しよう。'}</p>
      <div class="btn-row" style="justify-content:center">${again ? '<button class="btn primary" id="again">もう10問</button>' : ''}<a class="btn ${again ? '' : 'primary'}" href="${back}">戻る</a></div></div>
      ${results.some(r => !r.ok) ? `<div class="card"><h2>間違えた問題</h2>${results.filter(r => !r.ok).map(r => `<div class="ref-item"><div class="small">${qText(r.q.q)}</div><div class="small okc">正解：${qText(r.q.c[r.q.a])}</div>${r.q.ox ? '' : `<div class="small ngc">あなたの答え：${qText(r.q.c[r.chosen])}</div>`}<div class="tiny muted">${md(r.q.e || '')}</div></div>`).join('')}</div>` : ''}`;
    const a = $('#again'); if (a) a.onclick = () => runQuiz(again(), { title, back, again });
  };
  render();
}

// 問題ごとの AI せんせい
function questionTutor(box, q, chosen) {
  if (!AI.hasKey()) { box.innerHTML = '<div class="msg ai small">AIせんせいを使うには、<a href="#/settings">設定</a>で Claude または OpenAI の API キーを登録してください。</div>'; return; }
  if (box.dataset.on) return; box.dataset.on = '1';
  let history = [];
  box.insertAdjacentHTML('afterend', `<div class="chips qa-chips"><button class="chip" data-p="この問題の覚え方・ゴロ合わせを教えて">🎵 覚え方</button><button class="chip" data-p="この問題と似た、本試験によく出る問題を1問出して（答えは最後に）">🔁 似た問題</button><button class="chip" data-p="この問題に関係する知識を、表でまとめて">📋 まとめ表</button></div>
    <div class="cmdinput"><input class="qa-in" placeholder="この問題について質問する"><button class="btn primary qa-send">送信</button></div>`);
  const ask = async question => {
    box.insertAdjacentHTML('beforeend', `${question ? `<div class="msg user">${esc(question)}</div>` : ''}<div class="spinner"></div>`);
    try {
      const r = await AI.explainQuestion({ q: q.q, choices: q.c, a: q.a, chosen: q.ox ? null : chosen, e: q.e, question, history });
      history = r.messages.slice(-8);
      box.querySelector('.spinner')?.remove();
      box.insertAdjacentHTML('beforeend', `<div class="msg ai">${md(r.text)}</div>`);
      logActivity('ai', q.t);
    } catch (e) { box.querySelector('.spinner')?.remove(); box.insertAdjacentHTML('beforeend', `<div class="msg ai ngc">${esc(e.message)}</div>`); }
  };
  const wrap = box.parentElement;
  $$('.qa-chips .chip', wrap).forEach(b => b.onclick = () => ask(b.dataset.p));
  const send = () => { const inp = $('.qa-in', wrap); const v = inp.value.trim(); if (!v) return; inp.value = ''; ask(v); };
  $('.qa-send', wrap).onclick = send; $('.qa-in', wrap).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) send(); };
  ask('');
}

// ---------- 模擬試験 ----------
function buildExam() {
  const sh = a => [...a].sort(() => Math.random() - 0.5);
  const qs = [];
  for (const s of SUB_IDS) {
    const S = SUBJECTS[s];
    // レッスンごとに1問ずつ順番に取り、出題範囲を偏らせない
    const byL = S.lessons.map(l => sh(BANK.filter(q => q.t === l.id)));
    const order = sh(S.lessons.map((_, i) => i));
    const out = [];
    for (let round = 0; out.length < S.exam && round < 10; round++)
      for (const li of order) { if (out.length >= S.exam) break; const q = byL[li][round]; if (q) out.push(q); }
    // 計算問題（倍数・熱量・燃焼範囲）は自動生成で1問入れ替える
    const g = { law: 'multiple', sci: pick2(['heat', 'range', 'expand']), prop: 'lowest' }[s];
    const gq = generate(g, 1)[0];
    if (gq) out[out.length - 1] = gq;
    qs.push(...out.map(q => ({ ...shuffled({ ...q, key: q.key || q.id }), sub: s })));
  }
  return qs;
}
const pick2 = a => a[Math.floor(Math.random() * a.length)];
function exam() {
  const st = getState();
  if (st.examNow) return examRun();
  view.innerHTML = `<div class="card"><h1>📝 模擬試験</h1>
    <p class="small">本番と同じ形式で実力をチェックします。</p>
    <table class="cmp"><tr><th>科目</th><th>問題数</th><th>合格に必要</th></tr>
    ${SUB_IDS.map(s => `<tr><td>${SUBJECTS[s].icon} ${SUBJECTS[s].full}</td><td>${SUBJECTS[s].exam}問</td><td>${Math.ceil(SUBJECTS[s].exam * 0.6)}問以上</td></tr>`).join('')}
    <tr><td><b>合計</b></td><td><b>35問</b></td><td>各科目60%以上</td></tr></table>
    <ul class="small"><li>試験時間 <b>2時間</b>（タイマーつき。時間が来たら自動で採点）</li><li>5択のマークシート方式。途中で答えを変えられます</li><li>解答中は正誤を表示しません。最後に採点して、解説と AI せんせいで復習</li><li>途中でアプリを閉じても続きから再開できます</li></ul>
    <div class="btn-row"><button class="btn primary" id="estart">試験を開始する</button></div></div>
    ${st.exams.length ? `<div class="card"><h2>これまでの模試</h2><table class="cmp"><tr><th>日付</th><th>法令</th><th>物化</th><th>性質</th><th>判定</th></tr>
      ${st.exams.slice().reverse().slice(0, 15).map(e => `<tr><td>${new Date(e.ts).toLocaleDateString()}</td>${SUB_IDS.map(s => `<td class="${e[s][0] / e[s][1] >= 0.6 ? 'okc' : 'ngc'}">${e[s][0]}/${e[s][1]}</td>`).join('')}<td><b class="${examPass(e) ? 'okc' : 'ngc'}">${examPass(e) ? '合格' : '不合格'}</b></td></tr>`).join('')}</table></div>` : ''}`;
  $('#estart').onclick = () => {
    st.examNow = { qs: buildExam(), ans: {}, start: Date.now(), cur: 0 };
    save(); examRun();
  };
}
function examRun() {
  const st = getState(); const E = st.examNow;
  const LIMIT = 2 * 3600 * 1000;
  let timer = setInterval(tick, 1000);
  cleanup = () => clearInterval(timer);
  function tick() {
    const left = LIMIT - (Date.now() - E.start);
    const el = $('#etime'); if (el) el.textContent = left > 0 ? `${Math.floor(left / 3600000)}:${String(Math.floor(left / 60000) % 60).padStart(2, '0')}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '0:00:00';
    if (left <= 0) { clearInterval(timer); toast('時間になりました。採点します'); grade(); }
  }
  const render = () => {
    const q = E.qs[E.cur]; const answered = Object.keys(E.ans).length;
    view.innerHTML = `<div class="sub-${q.sub}">
      <div class="row-between small"><span>⏱ <span id="etime" class="timer"></span></span><span>解答済み ${answered}/35</span><button class="btn sm" id="esubmit">採点する</button></div>
      <div class="panel" style="margin-top:8px">
        <div class="row-between"><span class="tbadge">${SUBJECTS[q.sub].icon} ${SUBJECTS[q.sub].name}</span><span class="qnum">問${E.cur + 1}</span></div>
        <div class="q" style="margin-top:8px">${qText(q.q)}</div>
        <div class="opts">${q.order.map((oi, n) => `<button class="opt ${E.ans[E.cur] === oi ? 'correct' : ''}" data-i="${oi}"><span class="no">${n + 1}</span>${qText(q.c[oi])}</button>`).join('')}</div>
      </div>
      <div class="btn-row" style="justify-content:space-between"><button class="btn" id="eprev" ${E.cur ? '' : 'disabled'}>← 前</button><button class="btn primary" id="enext">${E.cur < 34 ? '次 →' : '最後の問題です'}</button></div>
      <div class="card" style="margin-top:12px"><div class="small muted" style="margin-bottom:6px">問題一覧（タップで移動・色つき＝解答済み）</div>
        <div class="chips">${E.qs.map((x, n) => `<button class="chip ${E.ans[n] != null ? 'on' : ''}" data-j="${n}" style="${n === E.cur ? 'outline:2px solid var(--text)' : ''}">${n + 1}</button>`).join('')}</div></div>
      <div class="btn-row"><button class="btn" id="equit" style="color:var(--ng)">試験を中止（記録しない）</button></div>
    </div>`;
    tick();
    $$('.opt').forEach(b => b.onclick = () => { E.ans[E.cur] = +b.dataset.i; save(); if (E.cur < 34) { E.cur++; } render(); });
    $('#eprev').onclick = () => { E.cur--; save(); render(); };
    $('#enext').onclick = () => { if (E.cur < 34) { E.cur++; save(); render(); } };
    $$('[data-j]').forEach(b => b.onclick = () => { E.cur = +b.dataset.j; save(); render(); });
    $('#esubmit').onclick = () => { const left = 35 - Object.keys(E.ans).length; if (confirm(left ? `未解答が${left}問あります。採点しますか？` : '採点しますか？')) { clearInterval(timer); grade(); } };
    $('#equit').onclick = () => { if (confirm('模擬試験を中止しますか？（記録されません）')) { clearInterval(timer); delete st.examNow; save(); exam(); } };
  };
  const grade = () => {
    const res = { ts: Date.now(), sec: Math.round((Date.now() - E.start) / 1000) };
    for (const s of SUB_IDS) res[s] = [0, 0];
    E.qs.forEach((q, n) => { const ok = E.ans[n] === q.a; res[q.sub][1]++; if (ok) res[q.sub][0]++; if (q.gen && !ok) rememberGen(q); recordAnswer(q.key, q.t, ok); });
    st.exams.push(res);
    const done = { qs: E.qs, ans: E.ans, res };
    delete st.examNow; save();
    examResult(done);
  };
  render();
}
function examResult({ qs, ans, res }) {
  const pass = examPass(res);
  view.innerHTML = `<div class="card center"><h1>模擬試験の結果</h1>
    <div class="big-verdict ${pass ? 'ok' : 'ng'}">${pass ? '🎉 合格！' : '不合格'}</div>
    <div class="bar3" style="text-align:left">${SUB_IDS.map(s => { const p = Math.round(100 * res[s][0] / res[s][1]); return `<div class="b sub-${s}"><span>${SUBJECTS[s].name}</span><div class="track"><div style="width:${p}%"></div></div><span class="${p >= 60 ? 'okc' : 'ngc'}"><b>${res[s][0]}/${res[s][1]}</b></span></div>`; }).join('')}</div>
    <p class="small muted">所要時間 ${Math.floor(res.sec / 60)}分。${pass ? '本番もこの調子で！' : '60%に届かなかった科目のレッスンと復習を中心に。'}各科目で1つでも60%未満があると不合格です。</p>
    <div class="btn-row" style="justify-content:center"><a class="btn primary" href="#/review">間違えた問題を復習</a><a class="btn" href="#/exam">模試トップへ</a></div></div>
    <div class="card"><h2>解答と解説</h2>${qs.map((q, n) => { const ok = ans[n] === q.a; return `<details class="guide ref-item"><summary><b class="${ok ? 'okc' : 'ngc'}">${ok ? '⭕' : '❌'} 問${n + 1}</b> <span class="small">${esc(q.q.split('\n')[0].slice(0, 46))}…</span></summary>
      <div class="small" style="margin-top:6px">${qText(q.q)}</div>
      <ol class="small">${q.order.map(oi => `<li class="${oi === q.a ? 'okc' : oi === ans[n] ? 'ngc' : ''}">${qText(q.c[oi])}${oi === q.a ? ' ✓' : ''}${oi === ans[n] && oi !== q.a ? '（あなたの答え）' : ''}</li>`).join('')}</ol>
      <div class="fb">${md(q.e || '')}</div><div class="btn-row"><button class="btn sm" data-ai="${n}">🤖 AIせんせいに解説してもらう</button></div><div class="chat" id="ec${n}"></div></details>`; }).join('')}</div>`;
  $$('[data-ai]').forEach(b => b.onclick = () => { const n = +b.dataset.ai; b.remove(); questionTutor($('#ec' + n), qs[n], ans[n]); });
}

// ---------- 物品カード ----------
function subCard(s) {
  const h = hinmei(s.h);
  const v = (x, t, u = '℃') => x == null ? '—' : (t || x + u);
  return `<table class="data"><tr><th>品名</th><td>${h.name}（${s.sol ? '水溶性' : '非水溶性'}）</td></tr>
    <tr><th>指定数量</th><td><b>${shitei(s).toLocaleString()}L</b></td></tr>
    <tr><th>引火点</th><td><b>${v(s.fp, s.fpTxt)}</b></td></tr><tr><th>発火点</th><td>${v(s.ip, s.ipTxt)}</td></tr>
    <tr><th>液比重</th><td>${v(s.sg, s.sgTxt, '')}${s.sg > 1 ? '（水より重い）' : ''}</td></tr>
    <tr><th>燃焼範囲</th><td>${s.lo ? `${s.lo}〜${s.hi} vol%` : '—'}</td></tr>${s.iodine ? `<tr><th>ヨウ素価</th><td>${s.iodine}</td></tr>` : ''}</table>
    <ul class="small" style="text-align:left;padding-left:1.2em">${s.f.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}
function cards() {
  const st = getState(); const now = Date.now();
  const id = s => 'C:' + s.n;
  const due = SUBS.filter(s => st.cards[id(s)] && st.cards[id(s)].due <= now);
  const fresh = SUBS.filter(s => !st.cards[id(s)]);
  const queue = [...due, ...fresh.slice(0, 8)];
  const learned = SUBS.filter(s => (st.cards[id(s)]?.box || 0) >= 3).length;
  if (!queue.length) {
    view.innerHTML = `<div class="card center"><h1>📇 物品カード</h1><p>今日のカードは完了！ 覚えた物品 ${learned}/${SUBS.length}</p><div class="btn-row" style="justify-content:center"><a class="btn" href="#/table">データ表を見る</a><button class="btn" id="cAll">全部もう一度</button></div></div>`;
    $('#cAll').onclick = () => { SUBS.forEach(s => { if (st.cards[id(s)]) st.cards[id(s)].due = 0; }); save(); cards(); };
    return;
  }
  let i = 0;
  const show = () => {
    if (i >= queue.length) return cards();
    const s = queue[i];
    view.innerHTML = `<div class="card"><div class="row-between"><h1 style="margin:0">📇 物品カード</h1><span class="small muted">${i + 1}/${queue.length}・覚えた ${learned}/${SUBS.length}</span></div>
      <div class="flash sub-${s.h === 'toku' || s.h === 'p1' || s.h === 'alc' ? 'prop' : 'sci'}" id="fl"><div class="term">${esc(s.n)}</div><div class="small muted">タップして答えを見る（品名・指定数量・引火点…）</div></div>
      <div class="btn-row hide" id="rate" style="justify-content:center"><button class="btn" id="ng">😵 まだ</button><button class="btn primary" id="ok">😊 覚えた</button></div>
      <div class="btn-row"><a class="small" href="#/table">データ表を見る →</a></div></div>`;
    $('#fl').onclick = () => { $('#fl').innerHTML = `<div class="term">${esc(s.n)}</div><div class="back">${subCard(s)}</div>`; $('#rate').classList.remove('hide'); };
    $('#ok').onclick = () => { rateCard(id(s), true); i++; show(); };
    $('#ng').onclick = () => { rateCard(id(s), false); i++; show(); };
  };
  show();
}
function table() {
  view.innerHTML = `<div class="card"><a class="small" href="#/learn">← 学ぶ</a><h1 style="margin-top:6px">📋 まとめ表</h1>
    <h2>第4類の品名と指定数量</h2><div class="scrollx"><table class="data"><tr><th>品名</th><th>定義（1気圧）</th><th>非水溶性</th><th>水溶性</th><th>危険等級</th></tr>
    ${HINMEI.map(h => `<tr><td><b>${h.name}</b></td><td>${esc(h.def)}</td><td>${h.ins.toLocaleString()}L</td><td>${h.sol.toLocaleString()}L</td><td>${h.rank}</td></tr>`).join('')}</table></div>
    <h2 style="margin-top:14px">物品データ（代表値）</h2><div class="scrollx"><table class="data"><tr><th>物品</th><th>品名</th><th>水溶</th><th>引火点</th><th>発火点</th><th>比重</th><th>燃焼範囲</th></tr>
    ${SUBS.map(s => `<tr><td><a href="#" data-s="${esc(s.n)}">${esc(s.n)}</a></td><td>${hinmei(s.h).name}</td><td>${s.sol ? '○' : '×'}</td><td>${s.fpTxt || (s.fp ?? '—') + '℃'}</td><td>${s.ipTxt || (s.ip == null ? '—' : s.ip + '℃')}</td><td>${s.sgTxt || s.sg || '—'}</td><td>${s.lo ? s.lo + '〜' + s.hi : '—'}</td></tr>`).join('')}</table></div>
    <p class="tiny muted">数値は試験対策で一般的な代表値です。文献により多少異なります。物品名をタップすると詳細。</p>
    <h2 style="margin-top:14px">第1類〜第6類</h2><div class="scrollx"><table class="data"><tr><th>類</th><th>性質</th><th>状態</th><th>燃焼性</th><th>代表例</th></tr>
    ${CLASSES.map(c => `<tr><td>第${c.c}類</td><td><b>${c.name}</b></td><td>${c.st}</td><td>${c.burn}</td><td>${esc(c.ex)}</td></tr>`).join('')}</table></div></div>
    <div class="card hide" id="sdet"></div>`;
  $$('[data-s]').forEach(a => a.onclick = e => { e.preventDefault(); const s = SUBS.find(x => x.n === a.dataset.s); const d = $('#sdet'); d.classList.remove('hide'); d.innerHTML = `<h2>${esc(s.n)}</h2>${subCard(s)}${AI.hasKey() ? `<div class="btn-row"><button class="btn sm" id="sai">🤖 AIせんせいに詳しく聞く</button></div><div id="sair"></div>` : ''}`; d.scrollIntoView({ behavior: 'smooth' });
    const b = $('#sai'); if (b) b.onclick = async () => { b.disabled = true; $('#sair').innerHTML = '<div class="spinner"></div>'; try { $('#sair').innerHTML = `<div class="ai-box">${md(await AI.explainTerm(s.n))}</div>`; } catch (er) { $('#sair').innerHTML = `<p class="ngc small">${esc(er.message)}</p>`; } }; });
}

// ---------- AI せんせい ----------
function ai(arg) {
  const [mode, qs] = (arg || 'chat').split('?');
  const tabs = [['chat', '💬 相談・写真で質問'], ['quiz', '✨ 問題を作る'], ['plan', '🧭 合格作戦'], ['term', '📖 用語を調べる']];
  view.innerHTML = `<div class="card"><h1>🤖 AIせんせい</h1>
    <div class="chips">${tabs.map(([k, t]) => `<a class="chip ${mode === k ? 'on' : ''}" href="#/ai/${k}">${t}</a>`).join('')}</div>
    ${AI.hasKey() ? `<p class="tiny muted" style="margin:4px 0 0">使用中：${AI.providerName()}（${esc(AI.currentModel())}）</p>` : `<div class="tip small">AIせんせいを使うには、<a href="#/settings">設定</a>で Claude（Anthropic）または OpenAI の API キーを登録してください。</div>`}</div>
    <div id="aibody"></div>`;
  const body = $('#aibody');
  const params = new URLSearchParams(qs || '');
  ({ chat: aiChat, quiz: aiQuiz, plan: aiPlan, term: aiTerm }[mode] || aiChat)(body, params);
}
function aiChat(body) {
  const st = getState();
  const hist = (st.chats.main ||= []);
  let img = null;
  body.innerHTML = `<div class="card"><div class="chat" id="cmsgs">${hist.length ? hist.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'ai'}">${m.role === 'user' ? esc(m.content) + (m.hadImage ? '<div class="tiny muted">📷 写真つき</div>' : '') : md(m.content)}</div>`).join('') : `<div class="msg ai">${md('こんにちは、AIせんせいです！乙4の勉強で分からないこと、何でも聞いてください。\n- 「引火点と発火点の違いが分からない」\n- 「指定数量の覚え方を教えて」\n- 「あと2週間で合格するには？」\n- 📷 問題集の写真を送って「この問題を解説して」')}</div>`}</div>
    <div class="chips"><button class="chip" data-p="引火点・発火点・燃焼範囲の違いを、たとえ話で教えて">引火点と発火点の違い</button><button class="chip" data-p="第4類の指定数量を確実に覚える方法を教えて">指定数量の覚え方</button><button class="chip" data-p="法令で特によく出るテーマ・ひっかけを優先順に教えて">法令の頻出テーマ</button><button class="chip" data-p="消火剤と適応する火災を表でまとめて">消火剤のまとめ</button></div>
    <div id="imgprev" class="small"></div>
    <div class="form"><textarea id="cin" rows="3" placeholder="質問を入力（写真だけでもOK）"></textarea></div>
    <div class="btn-row"><button class="btn primary" id="csend">送信</button><label class="btn">📷 写真<input type="file" id="cimg" accept="image/*" capture="environment" hidden></label><button class="btn sm" id="cclear">会話をリセット</button></div>
    <p class="tiny muted">写真は問題集・テキストのページなど。個人情報が写らないようにしてください。</p></div>`;
  const box = $('#cmsgs');
  $('#cimg').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    img = await resizeImage(f, 1600);
    $('#imgprev').innerHTML = `<img src="${img}" style="max-width:40%;border-radius:8px"> <button class="btn sm" id="imgx">✕</button>`;
    $('#imgx').onclick = () => { img = null; $('#imgprev').innerHTML = ''; };
  };
  const send = async text => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    if (!text && !img) return;
    const content = text || 'この問題を解説してください。';
    const userMsg = { role: 'user', content, image: img };
    box.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(content)}${img ? `<img src="${img}">` : ''}</div><div class="spinner"></div>`);
    box.lastElementChild.scrollIntoView({ behavior: 'smooth' });
    const msgs = [...hist.slice(-10).map(m => ({ role: m.role, content: m.content })), userMsg];
    img = null; $('#imgprev').innerHTML = '';
    try {
      const r = await AI.consult(msgs);
      hist.push({ role: 'user', content, hadImage: !!userMsg.image }, { role: 'assistant', content: r });
      if (hist.length > 60) hist.splice(0, hist.length - 60);
      save(); logActivity('ai', 'chat');
      box.querySelector('.spinner')?.remove();
      box.insertAdjacentHTML('beforeend', `<div class="msg ai">${md(r)}</div>`);
    } catch (e) { box.querySelector('.spinner')?.remove(); box.insertAdjacentHTML('beforeend', `<div class="msg ai ngc">${esc(e.message)}</div>`); }
  };
  $('#csend').onclick = () => { const v = $('#cin').value.trim(); $('#cin').value = ''; send(v); };
  $$('[data-p]').forEach(b => b.onclick = () => send(b.dataset.p));
  $('#cclear').onclick = () => { if (confirm('会話をリセットしますか？')) { st.chats.main = []; save(); aiChat(body); } };
}
function resizeImage(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85));
    }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function aiQuiz(body, params) {
  const st = getState();
  const sub0 = params.get('sub') || 'law';
  body.innerHTML = `<div class="card"><h2>✨ AIで本試験形式の問題を作る</h2>
    <div class="form">
      <label>科目<select id="qs">${SUB_IDS.map(s => `<option value="${s}" ${s === sub0 ? 'selected' : ''}>${SUBJECTS[s].full}</option>`).join('')}</select></label>
      <label>テーマ（空欄なら科目全体）<input id="qt" value="${esc(params.get('topic') || '')}" placeholder="例：保安距離、静電気、ガソリンの性質、苦手なところ"></label>
      <div class="two"><label>難易度<select id="ql"><option>やさしい</option><option selected>本試験レベル</option><option>難しめ</option></select></label>
      <label>問題数<select id="qn"><option>3</option><option selected>5</option><option>10</option></select></label></div>
      <label>形式の希望（任意）<input id="qy" placeholder="例：計算問題多め、「誤っているもの」を選ぶ問題"></label>
    </div>
    <div class="btn-row"><button class="btn primary" id="qgo">作成して解く</button>${st.aiQ.length ? `<a class="btn" href="#/quiz/ai">作った問題を解き直す（${st.aiQ.length}問）</a>` : ''}</div><div id="qr"></div></div>`;
  $('#qgo').onclick = async () => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    const sub = $('#qs').value; const t = SUBJECTS[sub].lessons[0].id;
    $('#qgo').disabled = true; $('#qr').innerHTML = '<div class="spinner"></div><p class="small muted center">問題を作成中…（20〜60秒）</p>';
    try {
      const topic = $('#qt').value.trim();
      const lessonHit = SUBJECTS[sub].lessons.find(l => topic && (l.title.includes(topic) || topic.includes(l.title)));
      const list = await AI.generateQuiz({ subject: sub, topic, level: $('#ql').value, n: +$('#qn').value, style: $('#qy').value.trim(), avoid: st.aiQ.filter(q => subOf(q.t) === sub).map(q => q.q) });
      if (!list.length) throw new Error('問題を作成できませんでした。もう一度お試しください。');
      const made = list.map((q, i) => ({ id: Date.now().toString(36) + i, t: lessonHit?.id || t, q: q.q, c: q.choices, a: q.a, e: q.exp, ts: Date.now() }));
      st.aiQ.push(...made); if (st.aiQ.length > 500) st.aiQ = st.aiQ.slice(-500); save();
      runQuiz(made.map(q => ({ ...q, key: 'A:' + q.id, ai: true })), { title: 'AIで作った問題', back: '#/ai/quiz' });
    } catch (e) { $('#qr').innerHTML = `<p class="ngc small">${esc(e.message)}</p>`; $('#qgo').disabled = false; }
  };
}
function studySummary() {
  const st = getState();
  const dte = daysToExam();
  const weak = allLessons().map(l => ({ l, a: lessonAcc(l.id) })).filter(x => x.a.n >= 3).sort((a, b) => a.a.pct - b.a.pct).slice(0, 6);
  return `受験日まで: ${dte == null ? '未設定' : dte + '日'}
科目別の正答率（直近100問）: ${SUB_IDS.map(s => { const a = subjectAcc(s); return `${SUBJECTS[s].name} ${a.pct == null ? '未着手' : a.pct + '%（' + a.n + '問）'}`; }).join('、')}
レッスン読了: ${SUB_IDS.map(s => { const p = subjectProgress(s); return `${SUBJECTS[s].name} ${p.done}/${p.total}`; }).join('、')}
苦手なテーマ: ${weak.map(x => `${x.l.title}（${x.a.pct}%）`).join('、') || 'データ不足'}
未着手のレッスン: ${allLessons().filter(l => !lessonDone(l) && !lessonAcc(l.id).n).map(l => l.title).slice(0, 10).join('、') || 'なし'}
模擬試験: ${st.exams.slice(-3).map(e => `${new Date(e.ts).toLocaleDateString()} 法令${e.law[0]}/${e.law[1]} 物化${e.sci[0]}/${e.sci[1]} 性質${e.prop[0]}/${e.prop[1]}`).join(' / ') || 'まだ受けていない'}
連続学習日数: ${streak()}日、1日の目標: ${st.settings.dailyGoal}問`;
}
function aiPlan(body) {
  body.innerHTML = `<div class="card"><h2>🧭 合格作戦（学習アドバイス）</h2>
    <p class="small muted">学習記録（正答率・苦手テーマ・模試・受験日）をもとに、AIせんせいが合格までの作戦を立てます。</p>
    <details class="small"><summary>送る内容を見る</summary><pre class="code">${esc(studySummary())}</pre></details>
    <div class="btn-row"><button class="btn primary" id="pgo">作戦を立ててもらう</button></div><div id="pr"></div></div>`;
  $('#pgo').onclick = async () => {
    if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    $('#pgo').disabled = true; $('#pr').innerHTML = '<div class="spinner"></div>';
    try { $('#pr').innerHTML = `<div class="ai-box">${md(await AI.advise(studySummary()))}</div>`; logActivity('ai', 'plan'); }
    catch (e) { $('#pr').innerHTML = `<p class="ngc small">${esc(e.message)}</p>`; }
    $('#pgo').disabled = false;
  };
}
function aiTerm(body) {
  body.innerHTML = `<div class="card"><h2>📖 用語・物品を調べる</h2>
    <div class="cmdinput"><input id="tin" placeholder="例：ヨウ素価、保有空地、強化液、二硫化炭素"><button class="btn primary" id="tgo">調べる</button></div>
    <div class="chips" style="margin-top:8px">${['引火点', '指定数量', '所要単位', '危険等級', '燃焼範囲', '静電気', '予防規程', '仮使用'].map(t => `<button class="chip" data-t="${t}">${t}</button>`).join('')}</div><div id="tr"></div></div>`;
  const go = async t => {
    if (!t) return; if (!AI.hasKey()) { toast('設定で API キーを登録してください'); return; }
    $('#tr').innerHTML = '<div class="spinner"></div>';
    try { $('#tr').innerHTML = `<div class="ai-box"><h3>${esc(t)}</h3>${md(await AI.explainTerm(t))}</div>`; logActivity('ai', 'term'); }
    catch (e) { $('#tr').innerHTML = `<p class="ngc small">${esc(e.message)}</p>`; }
  };
  $('#tgo').onclick = () => go($('#tin').value.trim());
  $('#tin').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go($('#tin').value.trim()); };
  $$('[data-t]').forEach(b => b.onclick = () => go(b.dataset.t));
}

// ---------- 記録 ----------
function stats() {
  const st = getState();
  const total = st.hist.length, ok = st.hist.filter(h => h.ok).length;
  view.innerHTML = `<div class="card"><div class="row-between"><h1 style="margin:0">📈 記録</h1><a class="btn sm" href="#/settings">⚙️ 設定</a></div>
    <div class="stat" style="margin-top:8px"><div><b>${total}</b><span class="small muted">解いた問題</span></div><div><b>${total ? Math.round(100 * ok / total) : 0}%</b><span class="small muted">全体の正答率</span></div><div><b>${streak()}</b><span class="small muted">連続日数</span></div></div></div>
    <div class="card"><h2>合格予想（科目別）</h2>${passMeter()}</div>
    <div class="card"><h2>テーマ別の正答率</h2><p class="small muted" style="margin-top:0">低い順。タップでレッスンへ。</p>
      ${allLessons().map(l => ({ l, a: lessonAcc(l.id) })).sort((x, y) => (x.a.pct ?? 101) - (y.a.pct ?? 101)).map(({ l, a }) => `<a class="lesson-row sub-${l.sub}" href="#/lesson/${l.id}"><div class="num">${l.id.slice(1)}</div><div class="grow small">${esc(l.title)}<div class="mini-bar" style="height:5px;background:var(--line);border-radius:3px;overflow:hidden;margin-top:3px"><div style="height:100%;width:${a.pct ?? 0}%;background:${a.pct == null ? 'var(--line)' : a.pct >= 60 ? 'var(--ok)' : 'var(--ng)'}"></div></div></div><span class="small ${a.pct == null ? 'muted' : a.pct >= 60 ? 'okc' : 'ngc'}">${a.pct == null ? '未' : a.pct + '%'}</span></a>`).join('')}</div>
    ${st.exams.length ? `<div class="card"><h2>模擬試験の推移</h2><table class="cmp"><tr><th>日付</th><th>法令</th><th>物化</th><th>性質</th><th>判定</th></tr>${st.exams.slice().reverse().map(e => `<tr><td>${new Date(e.ts).toLocaleDateString()}</td>${SUB_IDS.map(s => `<td>${e[s][0]}/${e[s][1]}</td>`).join('')}<td class="${examPass(e) ? 'okc' : 'ngc'}">${examPass(e) ? '合格' : '不合格'}</td></tr>`).join('')}</table></div>` : ''}`;
}

// ---------- 設定 ----------
function settings() {
  const st = getState(); const s = st.settings;
  const cur = AI.provider() || s.aiProvider || 'anthropic';
  view.innerHTML = `
    <div class="card"><h2>📅 学習の設定</h2><div class="form">
      <label>受験日<input type="date" id="exd" value="${esc(s.examDate)}"></label>
      <label>1日の目標問題数<input type="number" id="goal" min="5" max="200" value="${esc(s.dailyGoal || 20)}"></label>
      <label>テーマ<select id="theme"><option value="">端末に合わせる</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>ライト</option><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>ダーク</option></select></label></div>
      <div class="btn-row"><button class="btn primary" id="saveS">保存</button></div></div>
    <div class="card"><h2>🤖 AIせんせい（任意）</h2>
      <p class="small">API キーを登録すると、レッスンごとの質問、問題の詳しい解説と追加質問、📷問題集の写真の解説、本試験形式の問題の無制限作成、合格作戦の提案、用語解説が使えます。</p>
      <div class="form">
        <label>使用するAI
          <select id="prov">
            <option value="anthropic" ${cur === 'anthropic' ? 'selected' : ''}>Claude（Anthropic）</option>
            <option value="openai" ${cur === 'openai' ? 'selected' : ''}>OpenAI（ChatGPT の API）</option>
            <option value="none" ${cur === 'none' ? 'selected' : ''}>使わない</option>
          </select></label>
        <div id="provAnthropic" class="form">
          <label>Anthropic API キー<input type="password" id="ckey" value="${esc(s.apiKey)}" placeholder="sk-ant-..." autocomplete="off"></label>
          <label>モデル<select id="claudeModel">${AI.CLAUDE_MODELS.map(m => `<option value="${m.id}" ${(s.claudeModel || 'claude-opus-5-5') === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select></label>
          <p class="small muted">API キーは <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">Anthropic Console ↗</a> で作成します（Claude の月額プランとは別の従量課金）。</p>
        </div>
        <div id="provOpenAI" class="form">
          <label>OpenAI API キー<input type="password" id="key" value="${esc(s.openaiKey)}" placeholder="sk-..." autocomplete="off"></label>
          <label>モデル<select id="model"></select></label>
          <label id="modelCustomWrap" class="hide">モデル名を直接入力<input id="modelCustom" value="${esc(s.openaiModel)}" placeholder="${AI.OPENAI_DEFAULT}" autocomplete="off" autocapitalize="off"></label>
          <div class="btn-row" style="margin-top:0"><button class="btn sm" id="listm">このキーで使えるモデル一覧を取得</button><span id="modelsStatus" class="small muted"></span></div>
          <div class="two">
            <label>単価：入力（$/100万トークン）<input type="number" id="pin" min="0" step="0.01" value="${esc(s.openaiPriceIn)}" placeholder="例 2"></label>
            <label>単価：出力（$/100万トークン）<input type="number" id="pout" min="0" step="0.01" value="${esc(s.openaiPriceOut)}" placeholder="例 10"></label>
          </div>
          <p class="small muted">API キーは <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">OpenAI の API キーのページ ↗</a> で作成します（ChatGPT の月額プランとは別の従量課金）。単価は任意で、入れるとホームに推定金額が出ます。</p>
        </div>
        <label>円換算（1ドル = 何円で表示するか）<input type="number" id="yen" min="50" max="400" value="${esc(s.yen || 150)}"></label>
      </div>
      <p class="small muted">キーはこの端末のブラウザ内にのみ保存され、選んだ会社の API への直接リクエストにだけ使われます。共有端末では入力しないでください。他の学習アプリとは別に保存されるので、こちらでも登録が必要です。</p>
      <div class="btn-row"><button class="btn primary" id="saveAI">保存</button></div>
    </div>
    <div class="card"><h2>データ</h2>
      <p class="small muted">学習記録はこの端末のブラウザに保存されています。機種変更の前に書き出しておきましょう。</p>
      <div class="btn-row"><button class="btn" id="exp">書き出し</button><label class="btn">読み込み<input type="file" id="imp" accept="application/json" hidden></label><button class="btn" id="reset" style="color:var(--ng)">すべてリセット</button></div>
    </div>
    <div class="card small muted">ホーム画面に追加するとアプリのように使えます（iPhone: 共有 → ホーム画面に追加 / Android: メニュー → アプリをインストール）。<br>
    教材・問題はすべてオリジナルです（過去問の複製ではなく、出題傾向に合わせて作成）。物品の数値は試験対策で一般的な代表値で、文献により多少異なります。法令は改正されることがあるので、最新の情報は消防試験研究センターの試験案内・法令で確認してください。</div>`;
  $('#saveS').onclick = () => { Object.assign(s, { examDate: $('#exd').value, dailyGoal: +$('#goal').value || 20, theme: $('#theme').value }); save(); applyTheme(); toast('保存しました'); };
  const drawModels = (list, selected) => {
    const ids = list.map(m => m.id);
    const sel = selected || ids[0] || AI.OPENAI_DEFAULT;
    const known = ids.includes(sel);
    $('#model').innerHTML = list.map((m, i) => `<option value="${esc(m.id)}" ${m.id === sel ? 'selected' : ''}>${esc(m.id)}${m.date ? `（${esc(m.date)}）` : ''}${i === 0 && m.date ? ' ★最新' : ''}</option>`).join('')
      + `<option value="__custom" ${known ? '' : 'selected'}>その他（直接入力）</option>`;
    if (!known) $('#modelCustom').value = sel;
    $('#modelCustomWrap').classList.toggle('hide', known);
  };
  const savedModels = (s.openaiModels || []).map(m => typeof m === 'string' ? { id: m, date: '' } : m);
  drawModels(savedModels.length ? savedModels : AI.OPENAI_SUGGESTED.map(id => ({ id, date: '' })), s.openaiModel || AI.OPENAI_DEFAULT);
  $('#model').onchange = () => $('#modelCustomWrap').classList.toggle('hide', $('#model').value !== '__custom');
  $('#listm').onclick = async () => {
    const key = $('#key').value.trim();
    if (!key) { $('#modelsStatus').textContent = '先にキーを入力してください'; return; }
    const status = $('#modelsStatus'); const setS = t => { if (status.isConnected) status.textContent = t; };
    setS('取得中…');
    try {
      const list = await AI.listModels(key);
      if (!list.length) throw new Error('使えるモデルが見つかりませんでした');
      st.settings.openaiModels = list; save();
      if (!status.isConnected) return;
      const c = $('#model').value === '__custom' ? $('#modelCustom').value.trim() : $('#model').value;
      drawModels(list, list.some(m => m.id === c) ? c : list[0].id);
      setS(`${list.length}件取得しました（新しい順）。選んで「保存」を押してください。`);
    } catch (e) { setS(e.message); }
  };
  $('#key').onchange = () => { if ($('#key').value.trim()) $('#listm').click(); };
  const showProv = () => { $('#provAnthropic').classList.toggle('hide', $('#prov').value !== 'anthropic'); $('#provOpenAI').classList.toggle('hide', $('#prov').value !== 'openai'); };
  $('#prov').onchange = showProv; showProv();
  $('#saveAI').onclick = () => {
    const m = $('#model').value === '__custom' ? $('#modelCustom').value.trim() : $('#model').value;
    Object.assign(st.settings, {
      aiProvider: $('#prov').value, apiKey: $('#ckey').value.trim(), claudeModel: $('#claudeModel').value,
      openaiKey: $('#key').value.trim(), openaiModel: m || AI.OPENAI_DEFAULT, openaiPriceIn: $('#pin').value, openaiPriceOut: $('#pout').value,
      yen: +$('#yen').value || 150,
    });
    save(); toast('保存しました');
  };
  $('#exp').onclick = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `otsu4-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { importData(await f.text()); toast('読み込みました'); settings(); } catch { toast('読み込めませんでした'); } };
  $('#reset').onclick = () => { if (confirm('学習記録と設定をすべて消去します。よろしいですか？')) { resetAll(); toast('リセットしました'); home(); location.hash = '#/home'; } };
}

function applyTheme() {
  const t = getState().settings.theme;
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
}
applyTheme();
route();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
