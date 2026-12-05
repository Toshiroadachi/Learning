// 教材・問題データと自動生成ドリルの検証: node otsu4/tests/content.test.mjs
import assert from 'node:assert/strict';
import { LAW_LESSONS } from '../data/lessons-law.js';
import { SCI_LESSONS } from '../data/lessons-sci.js';
import { PROP_LESSONS } from '../data/lessons-prop.js';
import { Q_LAW } from '../data/q-law.js';
import { Q_SCI } from '../data/q-sci.js';
import { Q_PROP } from '../data/q-prop.js';
import { OX } from '../data/ox.js';
import { SUBS, HINMEI, hinmei, shitei, canMix } from '../data/substances.js';
import { GENERATORS, generate } from '../js/gen.js';

const lessons = [...LAW_LESSONS, ...SCI_LESSONS, ...PROP_LESSONS];
const ids = new Set();
for (const l of lessons) {
  assert.ok(!ids.has(l.id), 'id 重複 ' + l.id); ids.add(l.id);
  for (const k of ['title', 'goal', 'body']) assert.ok(l[k] && l[k].length > (k === 'body' ? 200 : 2), `${l.id}.${k}`);
  assert.equal((l.body.match(/\$\$/g) || []).length % 2, 0, l.id + ' 数式ブロックが閉じていない');
}
const qs = [...Q_LAW, ...Q_SCI, ...Q_PROP];
const texts = new Set();
for (const q of qs) {
  assert.ok(ids.has(q.t), 'レッスンID不明 ' + q.t + ' ' + q.q);
  assert.equal(q.c.length, 5, '選択肢は5つ: ' + q.q);
  assert.equal(new Set(q.c).size, 5, '選択肢の重複: ' + q.q);
  assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 5, '正解番号: ' + q.q);
  assert.ok(q.e && q.e.length > 5, '解説: ' + q.q);
  assert.ok(!q.bad, '要修正の問題: ' + q.q);
  const key = q.q + q.c.join();
  assert.ok(!texts.has(key), '問題の重複: ' + q.q); texts.add(key);
}
// 各レッスンに確認問題が2問以上
for (const l of lessons) assert.ok(qs.filter(q => q.t === l.id).length >= 2, l.id + ' の問題が少ない');
// 正解位置の偏りチェック（シャッフルしない問題を除き、どの位置も 40% を超えない）
const pos = [0, 0, 0, 0, 0]; qs.filter(q => !q.k).forEach(q => pos[q.a]++);
for (const p of pos) assert.ok(p / qs.filter(q => !q.k).length < 0.4, '正解位置の偏り ' + pos);
for (const [t, s, ok, e] of OX) { assert.ok(ids.has(t), 'OX id ' + t); assert.equal(typeof ok, 'boolean', s); assert.ok(s.length > 5); }

// 物品データ
assert.equal(shitei(SUBS.find(s => s.n === 'ガソリン')), 200);
assert.equal(shitei(SUBS.find(s => s.n === 'アセトン')), 400);
assert.equal(shitei(SUBS.find(s => s.n === '酢酸')), 2000);
assert.equal(shitei(SUBS.find(s => s.n === 'グリセリン')), 4000);
assert.equal(shitei(SUBS.find(s => s.n === 'ジエチルエーテル')), 50);
for (const s of SUBS) {
  const h = hinmei(s.h); assert.ok(h, s.n);
  // 引火点が品名の定義に合っているか（ガソリン・灯油・軽油・重油などの名指し物品と代表値の幅を考慮）
  if (s.fp != null && !s.fpTxt) {
    if (s.h === 'p1') assert.ok(s.fp < 21, s.n);
    if (s.h === 'p2') assert.ok(s.fp >= 21 && s.fp < 70, s.n);
    if (s.h === 'p3') assert.ok(s.fp >= 70 && s.fp < 200, s.n);
    if (s.h === 'toku') assert.ok(s.ip <= 100 || (s.fp <= -20 && s.bp <= 40), s.n);
  }
  if (s.lo) assert.ok(s.lo < s.hi, s.n);
}
assert.ok(canMix(4, 2) && canMix(4, 3) && canMix(4, 5) && !canMix(4, 1) && !canMix(4, 6) && canMix(1, 6));

// 自動生成ドリル：どれも有効な5択（○×以外）を作れる
let ng = 0;
for (const [k, g] of Object.entries(GENERATORS)) {
  const list = generate(k, 30);
  assert.ok(list.length >= 10, k + ' が問題を作れない');
  for (const q of list) {
    assert.equal(q.c.length, 5, k + ': ' + q.q);
    assert.equal(new Set(q.c).size, 5, k + ' 選択肢重複: ' + q.q + ' ' + q.c);
    assert.ok(q.a >= 0 && q.a < 5, k);
    assert.ok(ids.has(q.t), k + ' t');
  }
}
// 倍数計算の検算
for (const q of generate('multiple', 50)) {
  const lines = q.q.split('\n').slice(1).map(l => l.replace('・', '').split(' '));
  const total = lines.reduce((a, [n, v]) => a + Number(v.replace(/[,L]/g, '')) / shitei(SUBS.find(s => s.n === n)), 0);
  assert.equal(Number(q.c[q.a].replace(/[倍,]/g, '')), Math.round(total * 100) / 100, q.q);
}
console.log(`OK: レッスン ${lessons.length}、5択 ${qs.length}問（法令${Q_LAW.length}・物化${Q_SCI.length}・性質${Q_PROP.length}）、○× ${OX.length}問、物品 ${SUBS.length}、生成ドリル ${Object.keys(GENERATORS).length}種`);
