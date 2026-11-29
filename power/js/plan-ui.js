// 🏗 作りたいもの → 手順：自分の業務で作りたいものを、AI が要件・データ・手順・PC の操作・式に分解する
import { getState, save, logActivity } from './store.js';
import { PQ_LESSONS } from '../data/pq-lessons.js';
import { BI_LESSONS } from '../data/bi-lessons.js';
import { APPS_LESSONS } from '../data/apps-lessons.js';
import { PROJECTS } from '../data/projects.js';
import * as AI from './ai.js';
import { esc, md, toast } from './util.js';

const TOOL = { pq: ['🧹', 'パワークエリ'], bi: ['📊', 'Power BI'], apps: ['📱', 'Power Apps'], automate: ['⚡', 'Power Automate'], excel: ['📗', 'Excel'], sharepoint: ['🗂', 'SharePoint'] };
const LESSONS = [...PQ_LESSONS, ...BI_LESSONS, ...APPS_LESSONS];
const catalog = () => [...PROJECTS.map(p => `${p.id}: 実務プロジェクト「${p.title}」`), ...LESSONS.map(l => `${l.id}: ${l.title}`)].join('\n');
const linkOf = id => { const p = PROJECTS.find(x => x.id === id); if (p) return { href: `#/proj/${p.id}`, label: `🏢 ${p.title}` }; const l = LESSONS.find(x => x.id === id); if (l) return { href: `#/lesson/${l.id}`, label: `📖 ${l.title}` }; return null; };
const EXAMPLES = [
  '毎月、各営業所から Excel の売上報告が届く。まとめて、営業所別・商品別の前年比を Power BI で見たい',
  '紙の設備点検表をやめて、スマホで点検結果を入力し、異常があれば上司に知らせたい',
  '勤怠システムの CSV から、部署ごとの残業時間の月次推移と、45時間を超えた人の一覧を出したい',
  '問い合わせをメールで受けていて対応漏れがある。受付・担当割り当て・対応状況を管理したい',
];

export function renderPlan(w, id) {
  const st = getState(); const plans = (st.plans ||= []);
  if (id) { const p = plans.find(x => x.id === id); if (p) return planView(w, p); }
  w.innerHTML = `<p class="small muted" style="margin-top:0">業務で作りたいものを書くと、AI が <b>要件・必要なデータ・作業手順（PC の操作と式）・確かめ方・公開と運用</b> に分解します。実務で手が止まる「何から、どの順で作るか」を一緒に決めて、そのまま会社の PC で進められる形にします。<b>社外秘・個人情報は書かないでください。</b></p>
    ${AI.hasKey() ? '' : '<div class="card small">この機能には AI の API キーが必要です（<a href="#/settings">設定</a>）。</div>'}
    <div class="form"><textarea rows="4" data-want placeholder="例：毎月、各営業所から届く Excel の売上報告をまとめて、営業所別・商品別の前年比をグラフで見たい"></textarea></div>
    <div class="chips" style="margin-top:6px">${EXAMPLES.map((x, i) => `<button class="chip" data-ex="${i}">${esc(x.slice(0, 18))}…</button>`).join('')}</div>
    <div class="btn-row"><button class="btn primary" data-go ${AI.hasKey() ? '' : 'disabled'}>手順に分解する</button></div><div class="pout"></div>
    ${plans.length ? `<h3>作ったプラン</h3>${plans.slice().reverse().map(p => { const d = Object.values(p.done || {}).filter(Boolean).length; return `<a class="ex-row" href="#/ai/plan/${p.id}"><span><b>${esc(p.plan.title)}</b><div class="tiny muted">${esc(p.want.slice(0, 50))}…</div></span><span class="small">${d}/${p.plan.steps.length}</span></a>`; }).join('')}` : ''}`;
  w.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { w.querySelector('[data-want]').value = EXAMPLES[+b.dataset.ex]; });
  w.querySelector('[data-go]').onclick = async e => {
    const want = w.querySelector('[data-want]').value.trim(); if (!want) { toast('作りたいものを書いてください'); return; }
    e.target.disabled = true; const out = w.querySelector('.pout');
    out.innerHTML = '<div class="spinner"></div><p class="small muted center">要件と手順を考えています…（30秒〜1分）</p>';
    try {
      const plan = await AI.planProject(want, catalog());
      const p = { id: 'pl' + Date.now().toString(36), want, plan, done: {}, ts: Date.now() };
      plans.push(p); if (plans.length > 30) plans.shift(); save(); logActivity('ai', 'plan');
      location.hash = `#/ai/plan/${p.id}`;
    } catch (er) { e.target.disabled = false; out.innerHTML = `<div class="result ng">${esc(er.message)}</div>`; }
  };
}

function planView(w, p) {
  const P = p.plan;
  const lang = t => t === 'pq' ? 'powerquery' : t === 'bi' ? 'dax' : t === 'apps' ? 'powerfx' : '';
  const related = (P.related || []).map(linkOf).filter(Boolean);
  const draw = () => {
    const d = P.steps.filter((_, i) => p.done?.[i]).length;
    w.innerHTML = `<div class="row-between"><a class="small" href="#/ai/plan">← プラン一覧</a><span class="small muted">${d}/${P.steps.length} 完了</span></div>
      <h2 style="margin:6px 0">🏗 ${esc(P.title)}</h2>
      <div class="card"><div class="small muted">作りたいもの</div><div class="small">${esc(p.want)}</div><div class="lesson" style="margin-top:6px">${md(P.summary)}</div><div class="small"><b>使うツール：</b>${esc(P.tools)}</div></div>
      <div class="card"><h2>📋 要件（完成の条件）</h2><ul class="small" style="margin:0;padding-left:1.2em">${P.requirements.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="card"><h2>🗃 必要なデータ</h2>${P.data.map(x => `<div class="ref-item"><div class="k">${esc(x.name)}</div><div class="d">列：${esc(x.columns)}</div><div class="tiny muted">${esc(x.where)}</div></div>`).join('')}</div>
      <div class="card"><h2>🛠 作業手順 <span class="small muted">PC で進めたらチェック</span></h2>
        ${P.steps.map((x, i) => `<div class="plan-step ${p.done?.[i] ? 'done' : ''}"><label class="row" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" data-st="${i}" ${p.done?.[i] ? 'checked' : ''} style="margin-top:5px"><span class="grow"><b>${i + 1}. ${esc(x.title)}</b> <span class="pill">${TOOL[x.tool]?.[0] || ''} ${TOOL[x.tool]?.[1] || esc(x.tool)}</span></span></label>
          <div class="small" style="margin:4px 0 0 24px">${esc(x.what)}</div>
          <div class="small" style="margin:4px 0 0 24px">🖱 ${esc(x.pc)}</div>
          ${x.formula ? `<pre class="code" style="margin:6px 0 0 24px"><code>${esc(x.formula)}</code></pre>` : ''}
          <div class="tiny muted" style="margin:4px 0 0 24px">✔ 確かめ方：${esc(x.check)}</div></div>`).join('')}</div>
      <div class="card lesson pit-card"><h2 class="sec">⚠ つまずきやすい点</h2><ul>${P.pitfalls.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="card"><h2>🚀 公開・運用で決めること</h2><ul class="small" style="margin:0;padding-left:1.2em">${P.publish.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      ${related.length ? `<div class="card"><h2>📚 先に練習しておくと良いもの</h2>${related.map(r => `<a class="ex-row" href="${r.href}"><span>${esc(r.label)}</span><span class="small">▶</span></a>`).join('')}</div>` : ''}
      <div class="card" style="border-left:4px solid var(--primary)"><b>👉 今日まずやること</b><div class="small" style="margin-top:4px">${esc(P.first_action)}</div></div>
      <div class="card"><h2>🤖 このプランについて質問</h2><div class="chat"></div><div class="cmdinput" style="margin-top:8px"><input data-q placeholder="例：手順3の式で、列名が違うときは？"><button class="btn" data-ask>送信</button></div></div>
      <div class="btn-row"><button class="btn sm" data-del style="color:var(--ng)">このプランを削除</button></div>`;
    w.querySelectorAll('[data-st]').forEach(c => c.onchange = () => { (p.done ||= {})[c.dataset.st] = c.checked; save(); draw(); });
    w.querySelector('[data-del]').onclick = () => { if (!confirm('このプランを削除しますか？')) return; const st = getState(); st.plans = st.plans.filter(x => x.id !== p.id); save(); location.hash = '#/ai/plan'; };
    const chat = w.querySelector('.chat');
    chat.innerHTML = (p.chat || []).map(h => `<div class="msg ${h.role === 'user' ? 'user' : 'ai'}">${h.role === 'user' ? esc(h.content) : md(h.content)}</div>`).join('');
    w.querySelector('[data-ask]').onclick = async () => {
      const inp = w.querySelector('[data-q]'); const q = inp.value.trim(); if (!q) return; inp.value = '';
      chat.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(q)}</div><div class="msg ai"><div class="spinner"></div></div>`);
      const slot = chat.lastElementChild;
      try { const r = await AI.askPlan(P, q, (p.chat || []).slice(-8)); p.chat = r.messages.slice(-20); save(); slot.innerHTML = md(r.text); }
      catch (e) { slot.innerHTML = `<span class="ngc">${esc(e.message)}</span>`; }
    };
  };
  draw();
}
