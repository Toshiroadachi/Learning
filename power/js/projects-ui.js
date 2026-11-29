// 実務プロジェクトの画面（一覧・プロジェクト・完成品）
import { getState, save, logActivity } from './store.js';
import { PROJECTS, findProject, finalFormulas } from './projects-core.js';
import { runQuery, gridHTML, pqSources } from './pqui.js';
import { PQ_SOURCES, PQ_FILES, helperQuery } from '../data/pq-sources.js';
import { matrix, displayVal, labelOf, DaxErr, format as daxFormat } from './dax.js';
import { engineFor } from './daxgrade.js';
import { matrixHTML } from './daxui.js';
import { studio } from './fxui.js';
import { App, FxErr } from './fx.js';
import { FX_TODAY } from './fxgrade.js';
import { APPS } from '../data/apps-screens.js';
import * as M from './mlang.js';
import { esc, md, toast } from './util.js';

const TRACK = { pq: ['🧹', 'パワークエリ'], bi: ['📊', 'Power BI'], apps: ['📱', 'Power Apps'] };
const passed = id => !!getState().ex[id]?.passed;
export function projectStatus(pj) {
  const st = getState();
  const done = pj.steps.filter(s => passed(s.id)).length;
  const pub = pj.publish.filter((_, i) => st.quiz[`${pj.id}-pub-${i}`]?.ok).length;
  return { done, total: pj.steps.length, built: done === pj.steps.length, pub, published: pub === pj.publish.length, complete: done === pj.steps.length && pub === pj.publish.length };
}

// ---------- 一覧 ----------
export function renderProjects(view) {
  const n = PROJECTS.filter(p => projectStatus(p).complete).length;
  view.innerHTML = `<h1>🏢 実務プロジェクト</h1>
    <p class="small muted" style="margin-top:0">上司や他部署からの「依頼メール」を受けて、データの準備 → 作成 → <b>完成品（レポート・ダッシュボード・アプリ）</b> → <b>公開・共有・運用</b> までを通して体験します。各ステップは前のステップの続きから始まり、自動採点されます。</p>
    <div class="card small">🏆 納品完了 <b>${n}</b> / ${PROJECTS.length}　｜　おすすめ：各コースの基本レッスンを終えてから。行き詰まったらヒント・模範解答・AI 先生を使って OK です。</div>
    ${['pq', 'bi', 'apps'].map(t => `<h3>${TRACK[t][0]} ${TRACK[t][1]}</h3>${PROJECTS.filter(p => p.track === t).map(p => { const s = projectStatus(p);
      return `<a class="card pj-row track-${t}" href="#/proj/${p.id}"><div class="row-between"><span class="tbadge">${esc(p.role)}</span><span class="small">${s.complete ? '🏆 納品完了' : s.built ? '🚀 公開の準備' : `${s.done}/${s.total} ステップ`}</span></div>
        <div style="margin-top:4px"><b>${esc(p.title)}</b></div><div class="tiny muted">依頼：${esc(p.client)}　⏱ ${esc(p.time)}</div>
        <div class="progress"><div style="width:${Math.round(100 * (s.done + s.pub) / (s.total + p.publish.length))}%;background:var(--tc)"></div></div></a>`; }).join('')}`).join('')}`;
}

// ---------- プロジェクト ----------
export function renderProject(view, id, { renderQuiz }) {
  const pj = findProject(id); if (!pj) { renderProjects(view); return; }
  const st = getState(); const s = projectStatus(pj);
  const next = pj.steps.find(x => !passed(x.id));
  logActivity('project', id);
  view.innerHTML = `<div class="track-${pj.track}">
    <div class="row-between" style="margin-bottom:6px"><a href="#/proj" class="small">← 実務プロジェクト</a><span class="tbadge">${TRACK[pj.track][0]} ${TRACK[pj.track][1]}</span></div>
    <h1>${esc(pj.title)}</h1>
    <div class="chips">${pj.skills.map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>
    <div class="card mail"><div class="mail-head"><span>📧 依頼メール</span><span class="tiny muted">From: ${esc(pj.client)}</span></div><div class="lesson">${md(pj.mail)}</div></div>
    <div class="card"><h2>📋 要件（完成の条件）</h2><ul class="small" style="margin:0;padding-left:1.2em">${pj.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
    <div class="card"><h2>🛠 作業ステップ <span class="small muted">${s.done}/${s.total}</span></h2>
      <p class="tiny muted" style="margin-top:0">各ステップは前のステップの完成形から始まります。順番に進めましょう。</p>
      ${pj.steps.map((x, i) => `<a class="ex-row ${passed(x.id) ? 'passed' : ''}" href="#/ex/${x.id}"><span><b>STEP ${i + 1}　${esc(x.title)}</b><div class="tiny muted">${esc(x.prompt.split('\n')[0].slice(0, 70))}…</div></span><span class="small">${passed(x.id) ? '✓' : x === next ? '▶ 次' : '▶'}</span></a>`).join('')}
      ${next ? `<div class="btn-row"><a class="btn primary" href="#/ex/${next.id}">STEP ${pj.steps.indexOf(next) + 1} から始める →</a></div>` : ''}</div>
    <div class="card fin"><h2>🏁 完成品</h2><div class="finbox"></div></div>
    <div class="card"><h2>🚀 公開・共有・運用 <span class="small muted">${s.pub}/${pj.publish.length}</span></h2>
      <p class="small muted" style="margin-top:0">作って終わりではなく、<b>みんなに使ってもらい、毎月回る仕組み</b>にするまでが実務です。状況に合った判断を選んでください（全問正解で納品完了）。</p><div class="pubbox"></div><div class="pubdone"></div></div>
    <details class="card guide"><summary><b>💻 会社の PC で再現する手順</b><div class="small muted">同じものを本物の ${TRACK[pj.track][1]} で作る</div></summary><ol class="small lesson" style="margin-top:8px">${pj.pc.map(x => `<li>${md(x).replace(/^<p>|<\/p>$/g, '')}</li>`).join('')}</ol>
      ${pj.track !== 'apps' ? '<p class="tiny muted">サンプルデータは「PC で実践」のページから CSV でダウンロードできます。</p>' : ''}</details>
  </div>`;
  const fin = view.querySelector('.finbox');
  if (s.built) renderFinale(fin, pj);
  else fin.innerHTML = `<p class="small muted">すべてのステップに合格すると、あなたが作った${pj.track === 'pq' ? 'レポート' : pj.track === 'bi' ? 'ダッシュボード' : 'アプリ'}がここで動きます。</p><button class="btn sm" data-preview>完成イメージを見る（模範解答で表示）</button><div class="pv"></div>`;
  const pvb = fin.querySelector('[data-preview]');
  if (pvb) pvb.onclick = () => { pvb.remove(); renderFinale(fin.querySelector('.pv'), pj, { preview: true }); };
  const drawPubDone = () => { const p = projectStatus(pj); view.querySelector('.pubdone').innerHTML = p.complete ? `<div class="result ok"><b>🏆 納品完了！</b> 依頼された仕組みを作り、公開・運用まで判断できました。次は会社の PC で再現してみましょう。</div>` : p.published && !p.built ? '<div class="small muted">公開の判断はすべて正解です。あとはステップを完成させましょう。</div>' : ''; };
  renderQuiz(view.querySelector('.pubbox'), pj.publish.map((q, i) => ({ ...q, key: `${pj.id}-pub-${i}` })), { onDone: () => { drawPubDone(); if (projectStatus(pj).complete && !st.projects?.[pj.id]) { (st.projects ||= {})[pj.id] = Date.now(); save(); toast('🏆 納品完了！'); } } });
  drawPubDone();
}

// ---------- 完成品 ----------
function renderFinale(box, pj, { preview = false } = {}) {
  const st = getState();
  const codeOf = id => (preview ? null : st.ex[id]?.code ?? null);
  try {
    if (pj.track === 'pq') pqFinale(box, pj, finalFormulas(pj, codeOf), preview);
    else if (pj.track === 'bi') biFinale(box, pj, finalFormulas(pj, codeOf), preview);
    else appsFinale(box, pj, finalFormulas(pj, codeOf), preview);
  } catch (e) { box.innerHTML = `<div class="result ng">表示できませんでした：${esc(e.message)}</div>`; }
}
function barsHTML(items, fmt) {
  const max = Math.max(1, ...items.map(x => Math.abs(+x.v || 0)));
  return `<div class="bars">${items.map(x => `<div class="bar-row"><span class="bl">${esc(x.label)}</span><span class="bt"><i style="width:${Math.max(1, 100 * Math.abs(+x.v || 0) / max)}%"></i></span><span class="bv">${esc(fmt(x.v))}</span></div>`).join('')}</div>`;
}
function colsHTML(items, fmt) {
  const max = Math.max(1, ...items.map(x => +x.v || 0));
  return `<div class="cols">${items.map(x => `<div class="col" title="${esc(x.label)}: ${esc(fmt(x.v))}"><i style="height:${Math.max(1, 100 * (+x.v || 0) / max)}%"></i><span>${esc(x.short || x.label)}</span></div>`).join('')}</div>`;
}

// パワークエリ：結果の表＋グラフ＋翌月データで更新
function pqFinale(box, pj, code, preview) {
  const runWith = override => {
    if (!override) return runQuery(code, { helpers: pj.helpers });
    const srcs = { ...pqSources() };
    for (const [k, rows] of Object.entries(override)) srcs[k] = M.toTable({ cols: PQ_SOURCES[k].cols, rows });
    const helpers = {};
    for (const h of pj.helpers) helpers[h] = M.run(helperQuery(h), srcs, PQ_FILES);
    return M.run(code, srcs, PQ_FILES, helpers);
  };
  const chartOf = t => {
    const rows = t.rows.map(r => Object.fromEntries(t.cols.map((c, i) => [c, r[i]])));
    return barsHTML(rows.map(r => ({ label: pj.finale.chart.label(r), v: r[pj.finale.chart.value] })), v => (+v || 0).toLocaleString());
  };
  const t = runWith(null);
  box.innerHTML = `${preview ? '<p class="tiny muted">※ 模範解答で表示しています</p>' : '<p class="small">あなたのクエリの結果です。Excel に「閉じて読み込む」と、この表がシートに出力されます。</p>'}
    <div class="vis-title">📄 ${esc(pj.title)}（${esc(pj.query)}）</div>${gridHTML(t, { clickable: false, maxRows: 30 })}
    <div class="vis-title" style="margin-top:10px">📊 ピボットグラフ</div>${chartOf(t)}
    <div class="refresh"><b>🔄 ${esc(pj.finale.refresh.title)}</b><p class="small muted" style="margin:4px 0">ソースのファイルを新しいデータに差し替えて「更新」を押すと、同じ手順が自動でやり直されます。</p><button class="btn primary sm" data-refresh>すべて更新</button><div class="rf"></div></div>`;
  box.querySelector('[data-refresh]').onclick = e => {
    const out = box.querySelector('.rf');
    try {
      const t2 = runWith(pj.finale.refresh.sources);
      out.innerHTML = `<div class="result ok">✅ 更新しました（${t2.rows.length} 行）</div>${gridHTML(t2, { clickable: false, maxRows: 30 })}${chartOf(t2)}<div class="ai-box lesson">${md(pj.finale.refresh.note)}</div>`;
      e.target.textContent = 'もう一度更新'; logActivity('refresh', pj.id);
    } catch (er) { out.innerHTML = `<div class="result ng">⚠ 更新でエラーになりました：${esc(er.message)}<div class="small">元データの形が変わっても動くか、は自動化の大事なポイントです。どのステップでエラーになったか確認しましょう。</div></div>`; }
  };
}

// Power BI：ダッシュボード（スライサーで絞り込み）
function biFinale(box, pj, measures, preview) {
  const F = pj.finale;
  const sel = { ...(F.defaults || {}) };
  const eng = engineFor({});
  for (const [k, v] of Object.entries(measures)) eng.setMeasure(k, v);
  const optsOf = col => { const [t, c] = col.split('|'); return [...new Set(eng.m.tables[t].rows.map(r => r[c]))].sort(); };
  const fmtOf = m => (pj.steps.find(s => s.name === m)?.fmt) || '#,##0';
  const vf = (v, f) => v == null ? '（空白）' : v.error ? '⚠' : typeof v === 'number' ? daxFormat(v, f) : displayVal(v);
  const draw = () => {
    const slicers = Object.entries(sel).filter(([, v]) => v !== '' && v != null).map(([col, v]) => ({ col, values: [v] }));
    const mx = spec => matrix(eng, { ...spec, slicers });
    const tot = m => mx({ rows: undefined, measures: [m] }).total[0][0];
    const series = (rows, m) => mx({ rows, measures: [m] }).rows.map(r => ({ label: labelOf(r.label), short: String(labelOf(r.label)).replace(/^20(\d\d)-/, '$1/'), v: r.cells[0][0] }));
    const body = box.querySelector('.dash-body');
    try {
      body.innerHTML = `<div class="kpis">${F.cards.map(([m, f]) => `<div class="kpi"><div class="kv">${esc(vf(tot(m), f))}</div><div class="kl">${esc(m)}</div></div>`).join('')}</div>
        <div class="dgrid"><div class="dcard"><div class="vis-title">${esc(F.bar.title)}</div>${barsHTML(series(F.bar.rows, F.bar.m), v => vf(v, F.bar.fmt || fmtOf(F.bar.m)))}</div>
        <div class="dcard"><div class="vis-title">${esc(F.col.title)}</div>${colsHTML(series(F.col.rows, F.col.m), v => vf(v, fmtOf(F.col.m)))}</div>
        <div class="dcard"><div class="vis-title">${esc(F.table.title)}</div>${matrixHTML(mx({ rows: F.table.rows, measures: F.table.ms }), { fmt: Object.fromEntries(F.table.ms.map(m => [m, fmtOf(m)])) })}</div></div>`;
    } catch (e) { if (!(e instanceof DaxErr)) throw e; body.innerHTML = `<div class="result ng">⚠ ${esc(e.message)}</div>`; }
  };
  box.innerHTML = `${preview ? '<p class="tiny muted">※ 模範解答のメジャーで表示しています</p>' : '<p class="small">あなたが作ったメジャーでできたダッシュボードです。スライサーで絞り込むと、すべてのビジュアルが連動します。</p>'}
    <div class="dash"><div class="dash-head"><b>${esc(pj.title)}</b><span class="tiny">Power BI</span></div>
    <div class="slicers">${F.slicers.map(col => `<select data-s="${esc(col)}"><option value="">${esc(col.split('|')[1])}: すべて</option>${optsOf(col).map(v => `<option value="${esc(v)}" ${sel[col] === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`).join('')}</div>
    <div class="dash-body"></div></div>`;
  box.querySelectorAll('[data-s]').forEach(s => s.onchange = () => { const col = s.dataset.s; const v = s.value; sel[col] = v === '' ? '' : (optsOf(col).find(x => String(x) === v)); draw(); });
  draw();
}

// Power Apps：完成したアプリを動かす
function appsFinale(box, pj, formulas, preview) {
  const app = new App(APPS[pj.app], FX_TODAY);
  for (const [k, v] of Object.entries(formulas)) { const i = k.indexOf('.'); app.setFormula(k.slice(0, i), k.slice(i + 1), v); }
  box.innerHTML = `${preview ? '<p class="tiny muted">※ 模範解答の式で動かしています</p>' : '<p class="small">あなたが書いた式で動くアプリです。実際に操作して、要件どおりに動くかテストしましょう（データはこの画面の中だけで変わります）。</p>'}
    <div class="card" style="background:var(--bg)"><b>🧪 テストしてみよう</b><ol class="small" style="margin:4px 0 0;padding-left:1.3em">${pj.finale.tryList.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div><div class="appfin"></div>`;
  studio(box.querySelector('.appfin'), { app, editable: () => true, title: APPS[pj.app].title });
}
export const PROJECT_COUNT = PROJECTS.length;
