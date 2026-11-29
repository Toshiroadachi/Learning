// 実務プロジェクト：各ステップの模範解答が合格し、書き始めの状態（前のステップの完成形）は不合格になること
import { PROJECTS, stepEx, challengeItems } from '../js/projects-core.js';
import { gradePQ, runQuery } from '../js/pqui.js';
import { grade as gradeDax } from '../js/daxgrade.js';
import { grade as gradeFx } from '../js/fxgrade.js';
import * as M from '../js/mlang.js';
let fail = 0, n = 0;
for (const pj of PROJECTS) {
  pj.steps.forEach((_, i) => {
    n++;
    const ex = stepEx(pj, i);
    const g = pj.track === 'pq' ? gradePQ(ex, ex.solution) : pj.track === 'bi' ? gradeDax(ex, ex.solution) : gradeFx(ex, ex.solution);
    if (!g.ok) { fail++; console.log('✗', ex.id, 'solution fails:', g.msg); return; }
    const start = pj.track === 'pq' ? ex.startCode : pj.track === 'bi' ? '0' : ex.starter;
    if (start != null) {
      const s = pj.track === 'pq' ? gradePQ(ex, start) : pj.track === 'bi' ? gradeDax(ex, start) : gradeFx(ex, start);
      if (s.ok) { fail++; console.log('✗', ex.id, 'starting point already passes'); }
    }
    let info = '';
    if (pj.track === 'pq') { const t = runQuery(ex.solution, ex); info = `${t.rows.length} 行 [${t.cols.join(',')}]`; if (i === pj.steps.length - 1) console.log('   ', JSON.stringify(t.rows.map(r => r.map(v => v && v.ms ? 'D' : v)))); }
    console.log('✓', ex.id, ex.title, info);
  });
}
// ヒントなしモード：模範解答で合格し、書き始めでは不合格
for (const pj of PROJECTS) for (const ex of challengeItems(pj)) {
  n++;
  const gr = (src) => pj.track === 'pq' ? gradePQ(ex, src) : pj.track === 'bi' ? gradeDax(ex, src) : gradeFx(ex, src);
  const g = gr(ex.solution);
  if (!g.ok) { fail++; console.log('✗', ex.id, 'challenge solution fails:', g.msg); continue; }
  const start = pj.track === 'pq' ? `let\n    ソース = Excel.CurrentWorkbook(){[Name="${pj.query}"]}[Content]\nin\n    ソース` : pj.track === 'bi' ? '0' : ex.starter;
  if (gr(start).ok) { fail++; console.log('✗', ex.id, 'challenge start passes'); continue; }
  console.log('✓', ex.id, ex.title, ex.tests ? ex.tests.length + ' tests' : '');
}
console.log(`${n} steps, ${fail} failures`);
process.exit(fail ? 1 : 0);
