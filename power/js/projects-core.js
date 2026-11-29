// 実務プロジェクトのステップを、通常の演習と同じ形に組み立てる（前のステップの成果を引き継ぐ）
import { PROJECTS } from '../data/projects.js';

export const findProject = id => PROJECTS.find(p => p.id === id);
export const projectOfStep = id => PROJECTS.find(p => p.steps.some(s => s.id === id));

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
