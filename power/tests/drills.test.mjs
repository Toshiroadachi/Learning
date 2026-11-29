// 設計ドリルのデータ：ID の重複なし、選択問題は4択、並べ替えは3項目以上
import { DRILLS } from '../data/drills.js';
let fail = 0;
const ids = new Set();
for (const d of DRILLS) {
  if (ids.has(d.id)) { fail++; console.log('✗ duplicate id', d.id); } ids.add(d.id);
  if (!['pq', 'bi', 'apps'].includes(d.t) || !d.req || !d.exp) { fail++; console.log('✗ fields', d.id); }
  if (d.type === 'order' ? !(d.items?.length >= 3) : d.choices?.length !== 4 || new Set(d.choices).size !== 4) { fail++; console.log('✗ shape', d.id); }
}
console.log(`${DRILLS.length} drills, ${fail} failures`);
process.exit(fail ? 1 : 0);
