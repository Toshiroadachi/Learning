// 実務プロジェクトのステップを、通常の演習と同じ形に組み立てる（前のステップの成果を引き継ぐ）
import { PROJECTS, CHALLENGE, PC_APPS_CHECK } from '../data/projects.js';

export const findProject = id => PROJECTS.find(p => p.id === id);
export const projectOfStep = id => PROJECTS.find(p => p.steps.some(s => s.id === id) || id.startsWith(p.id + '-ch') || (id.endsWith('-ch') && id.startsWith(p.id + '-')));
const tkey = x => `${x.target.control}.${x.target.prop}`;

// ヒントなしモードの課題（依頼の言葉だけ・結果だけで採点）
export function challengeItems(pj) {
  const C = CHALLENGE[pj.id];
  const base = { track: pj.track, project: pj.id, challenge: true, hint: '' };
  if (pj.track === 'pq') {
    const last = pj.steps[pj.steps.length - 1];
    return [{ ...base, id: `${pj.id}-ch`, title: '最初から完成まで（ヒントなし）', prompt: C, query: pj.query, helpers: pj.helpers, solution: last.solution, step: 0, loose: true }];
  }
  if (pj.track === 'bi') return pj.steps.map((s, i) => ({ ...stepEx(pj, i), ...base, id: `${s.id}-ch`, title: `メジャー「${s.name}」`, prompt: `メジャー「${s.name}」：${C[i]}`, step: i }));
  const keys = [...new Set(pj.steps.map(tkey))];
  return keys.map((k, n) => {
    const idxs = pj.steps.map((s, i) => tkey(s) === k ? i : -1).filter(i => i >= 0);
    const last = idxs[idxs.length - 1], first = pj.steps[idxs[0]];
    const ex = stepEx(pj, last);
    const set = { ...ex.set }; delete set[k];
    const tests = idxs.flatMap(i => pj.steps[i].tests || []);
    return { ...ex, ...base, id: `${pj.id}-ch-${n + 1}`, title: k, prompt: `${k}：${C[k]}`, set, starter: first.starter ?? '', tests: tests.length ? tests : undefined, step: n };
  });
}
export function findChallenge(id) {
  const pj = projectOfStep(id); if (!pj) return null;
  return challengeItems(pj).find(x => x.id === id) || null;
}
export const pcAppsCheck = pj => PC_APPS_CHECK[pj.id] || [];

// i 番目のステップの演習。前のステップまでは模範解答の状態を前提にする（採点がぶれないように）
export function stepEx(pj, i) {
  const s = pj.steps[i];
  const ex = { ...s, track: pj.track, project: pj.id, step: i };
  if (pj.track === 'pq') {
    Object.assign(ex, { query: pj.query, helpers: pj.helpers, startCode: i ? pj.steps[i - 1].solution : null });
  } else if (pj.track === 'bi') {
    ex.given = Object.fromEntries(pj.steps.slice(0, i).map(x => [x.name, x.solution]));
  } else {
    const key = x => `${x.target.control}.${x.target.prop}`;
    const before = pj.steps.slice(0, i);
    ex.app = pj.app;
    ex.set = Object.fromEntries(before.map(x => [key(x), x.solution]));
    const same = [...before].reverse().find(x => key(x) === key(s));
    ex.starter = s.starter ?? same?.solution ?? '';
  }
  return ex;
}
// 完成品：すべてのステップの式（Power Apps）／メジャー（Power BI）
export function finalFormulas(pj, codeOf = () => null) {
  if (pj.track === 'bi') return Object.fromEntries(pj.steps.map(x => [x.name, codeOf(x.id) ?? x.solution]));
  if (pj.track === 'apps') return { ...Object.fromEntries(pj.steps.map(x => [`${x.target.control}.${x.target.prop}`, codeOf(x.id) ?? x.solution])), ...(pj.finale.extra || {}) };
  return codeOf(pj.steps[pj.steps.length - 1].id) ?? pj.steps[pj.steps.length - 1].solution;
}
export { PROJECTS };
