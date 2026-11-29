// 設計ドリル：10問ずつ、まだ正解していない問題を優先して出題。時間も計る（スラスラ判断できるか）
import { getState, save, logActivity } from './store.js';
import { DRILLS } from '../data/drills.js';
import { esc, toast } from './util.js';

const NAME = { all: 'すべて', pq: '🧹 パワークエリ', bi: '📊 Power BI', apps: '📱 Power Apps' };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const drillStats = () => { const st = getState(); const ok = DRILLS.filter(d => st.quiz[`dr-${d.id}`]?.ok).length; return { ok, total: DRILLS.length }; };

export function renderDrill(view, arg) {
  const t = NAME[arg] ? arg : null;
  const st = getState();
  if (!t) {
    const best = st.drill?.best || {};
    view.innerHTML = `<h1>🧠 設計ドリル</h1>
      <p class="small muted" style="margin-top:0">短い依頼を読んで「どの機能を使うか」「どの順番で作るか」を判断する練習です。実務で手が止まるのは、式の書き方よりも <b>最初の判断</b> のことが多いので、ここを素早くできるようにします。1回10問、時間も計ります。</p>
      <div class="card small">正解した問題：<b>${drillStats().ok}</b> / ${DRILLS.length}</div>
      ${Object.keys(NAME).map(k => { const n = k === 'all' ? DRILLS.length : DRILLS.filter(d => d.t === k).length; return `<a class="card row-between" href="#/drill/${k}" style="color:var(--text)"><span><b>${NAME[k]}</b> <span class="small muted">${n} 問</span></span><span class="small">${best[k] ? `ベスト ${best[k].score}/10・平均 ${best[k].sec} 秒` : '▶ 挑戦'}</span></a>`; }).join('')}`;
    return;
  }
  const pool = DRILLS.filter(d => t === 'all' || d.t === t);
  const notYet = shuffle(pool.filter(d => !st.quiz[`dr-${d.id}`]?.ok)), done = shuffle(pool.filter(d => st.quiz[`dr-${d.id}`]?.ok));
  const qs = [...notYet, ...done].slice(0, 10);
  let i = 0, score = 0, t0 = Date.now(), qStart = Date.now();
  const times = [];
  const show = () => {
    if (i >= qs.length) return finish();
    const d = qs[i]; qStart = Date.now(); window.scrollTo(0, 0);
    const head = `<div class="row-between"><a class="small" href="#/drill">← ドリル</a><span class="small">${i + 1} / ${qs.length}　⭕ ${score}</span></div>
      <div class="progress"><div style="width:${100 * i / qs.length}%;background:var(--primary)"></div></div>
      <div class="card" style="margin-top:8px"><div class="tiny muted">${NAME[d.t]}　${d.type === 'order' ? '順番に並べる' : 'どれを使う？'}</div><div style="margin-top:4px"><b>${esc(d.req)}</b></div></div>`;
    if (d.type === 'order') {
      const items = shuffle(d.items.map((x, k) => ({ x, k })));
      const picked = [];
      view.innerHTML = `${head}<p class="small muted">作業する順に、上からタップしてください（もう一度タップで取り消し）。</p><div class="opts order-opts">${items.map(o => `<button class="opt" data-k="${o.k}">${esc(o.x)}</button>`).join('')}</div>
        <div class="btn-row"><button class="btn primary" data-check disabled>判定</button></div><div class="fbx"></div>`;
      const upd = () => { view.querySelectorAll('[data-k]').forEach(b => { const n = picked.indexOf(+b.dataset.k); b.dataset.n = n >= 0 ? n + 1 : ''; b.classList.toggle('picked', n >= 0); }); view.querySelector('[data-check]').disabled = picked.length !== d.items.length; };
      view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (b.disabled) return; const k = +b.dataset.k; const n = picked.indexOf(k); if (n >= 0) picked.splice(n, 1); else picked.push(k); upd(); });
      view.querySelector('[data-check]').onclick = e => {
        const ok = picked.every((k, n) => k === n);
        view.querySelectorAll('[data-k]').forEach(b => { b.disabled = true; b.classList.add(+b.dataset.k === picked.indexOf(+b.dataset.k) ? 'correct' : 'wrong'); });
        e.target.remove();
        answer(d, ok, `<ol class="small" style="margin:6px 0 0;padding-left:1.3em">${d.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`);
      };
      return;
    }
    const order = shuffle(d.choices.map((c, k) => ({ c, k })));
    view.innerHTML = `${head}<div class="opts">${order.map(o => `<button class="opt" data-c="${o.k}">${esc(o.c)}</button>`).join('')}</div><div class="fbx"></div>`;
    view.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const ok = b.dataset.c === '0';
      view.querySelectorAll('[data-c]').forEach(x => { x.disabled = true; if (x.dataset.c === '0') x.classList.add('correct'); });
      if (!ok) b.classList.add('wrong');
      answer(d, ok, '');
    });
  };
  const answer = (d, ok, extra) => {
    times.push((Date.now() - qStart) / 1000);
    if (ok) score++;
    const prev = st.quiz[`dr-${d.id}`] || {};
    st.quiz[`dr-${d.id}`] = { ok: ok || !!prev.ok, wrongLast: !ok, ts: Date.now(), wrong: (prev.wrong || 0) + (ok ? 0 : 1) };
    save(); logActivity('drill', d.id);
    view.querySelector('.fbx').innerHTML = `<div class="fb ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解！' : '❌ 不正解'}　${esc(d.exp)}${ok ? '' : extra}</div><div class="btn-row"><button class="btn primary" data-next>${i + 1 < qs.length ? '次へ →' : '結果を見る'}</button></div>`;
    view.querySelector('[data-next]').onclick = () => { i++; show(); };
    view.querySelector('[data-next]').scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const finish = () => {
    const sec = Math.round(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length));
    const d = (st.drill ||= { best: {} }); const b = d.best[t];
    const isBest = !b || score > b.score || (score === b.score && sec < b.sec);
    if (isBest) d.best[t] = { score, sec, ts: Date.now() };
    save();
    view.innerHTML = `<div class="card center"><h1>${score >= 9 ? '🎉' : score >= 7 ? '👍' : '💪'} ${score} / ${qs.length}</h1><p>1問あたり平均 <b>${sec} 秒</b>${isBest ? '　🏅 ベスト更新！' : ''}</p>
      <p class="small muted">${score >= 9 && sec <= 15 ? '判断はスラスラできています。次は「ヒントなしモード」で、実際に作るところまで挑戦しましょう。' : '間違えた問題は次の回で優先して出題されます。全問正解・1問15秒以内が目標です。'}</p>
      <div class="btn-row" style="justify-content:center"><a class="btn primary" href="#/drill/${t}" data-again>もう一度</a><a class="btn" href="#/proj">実務プロジェクトへ</a></div></div>`;
    view.querySelector('[data-again]').onclick = e => { e.preventDefault(); renderDrill(view, t); };
    toast(`${score}/${qs.length} 正解`);
  };
  show();
}
