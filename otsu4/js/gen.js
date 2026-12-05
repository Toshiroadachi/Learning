// 自動生成ドリル：計算問題・物品の暗記問題を無限に作る（毎回違う数値・組合せ）
import { HINMEI, SUBS, hinmei, shitei, canMix, CLASSES } from '../data/substances.js';

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = n => Number(n).toLocaleString('ja-JP', { maximumFractionDigits: 2 });
const uniq = a => [...new Set(a)];

// 正解と誤答候補から5択を作る
function make5(t, q, correct, wrongs, e) {
  const ws = uniq(wrongs.map(String)).filter(w => w !== String(correct));
  const c = shuffle([String(correct), ...shuffle(ws).slice(0, 4)]);
  if (c.length < 5) return null;
  return { t, q, c, a: c.indexOf(String(correct)), e, gen: true, k: 1 };
}
// 数値の5択（昇順に並べる）
function makeNum(t, q, correct, unit, wrongs, e) {
  const set = uniq([correct, ...wrongs].filter(v => v > 0 && isFinite(v)).map(v => Math.round(v * 100) / 100));
  const ws = shuffle(set.filter(v => v !== correct)).slice(0, 4);
  if (ws.length < 4) return null;
  const vals = [correct, ...ws].sort((a, b) => a - b);
  const c = vals.map(v => fmt(v) + unit);
  return { t, q, c, a: vals.indexOf(correct), e, gen: true, k: 1 };
}

const liquids = SUBS.filter(s => hinmei(s.h));
const amountFor = s => { const sd = shitei(s); const m = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]); return Math.round(sd * m); };

export const GENERATORS = {
  multiple: {
    name: '指定数量の倍数の計算', icon: '🧮', t: 'L03', desc: '2〜4種類の危険物の倍数の合計',
    make() {
      const n = 2 + rnd(3);
      const items = shuffle(liquids.filter(s => ['ガソリン', '灯油', '軽油', '重油', 'エタノール', 'メタノール', 'アセトン', 'ギヤー油', 'アマニ油', 'ベンゼン', 'トルエン', '酢酸', 'グリセリン', 'ジエチルエーテル', 'クレオソート油', 'シリンダー油', '二硫化炭素', 'キシレン', 'ピリジン'].includes(s.n))).slice(0, n);
      const rows = items.map(s => { const v = amountFor(s); const sd = shitei(s); return { s, v, sd, m: v / sd }; });
      const total = Math.round(rows.reduce((a, r) => a + r.m, 0) * 100) / 100;
      const q = `同一の場所で、次の危険物を貯蔵している。指定数量の倍数の合計はいくつか。\n${rows.map(r => `・${r.s.n} ${fmt(r.v)}L`).join('\n')}`;
      const e = rows.map(r => `${r.s.n}（${hinmei(r.s.h).name}・${r.s.sol ? '水溶性' : '非水溶性'}：指定数量${fmt(r.sd)}L）${fmt(r.v)}÷${fmt(r.sd)}＝${fmt(r.m)}`).join('\n') + `\n合計 ${fmt(total)}倍`;
      // ありがちな間違い：水溶性を非水溶性で計算、1つ足し忘れ など
      const wr = [];
      for (const r of rows) {
        const h = hinmei(r.s.h);
        if (h.sol !== h.ins) wr.push(total - r.m + r.v / (r.s.sol ? h.ins : h.sol));
        wr.push(total - r.m);
      }
      wr.push(total + 0.5, total - 0.5, total + 1, total - 1, total * 2, total + 1.5);
      return makeNum('L03', q, total, '倍', wr, e);
    },
  },
  hinmei: {
    name: '物品 → 品名', icon: '🏷️', t: 'L02', desc: '物品がどの品名に当たるか',
    make() {
      const s = pick(liquids);
      const h = hinmei(s.h);
      return make5(s.h === 'toku' ? 'P04' : 'L02', `「${s.n}」は第4類のどの品名に該当するか。`, h.name, HINMEI.map(x => x.name), `${s.n}は${h.name}（${s.sol ? '水溶性' : '非水溶性'}）。\n${h.name}：${h.def}`);
    },
  },
  shitei: {
    name: '物品 → 指定数量', icon: '📦', t: 'L02', desc: '物品の指定数量を答える',
    make() {
      const s = pick(liquids);
      const h = hinmei(s.h); const sd = shitei(s);
      const vals = [50, 200, 400, 1000, 2000, 4000, 6000, 10000];
      return makeNum('L02', `「${s.n}」の指定数量はどれか。`, sd, 'L', vals, `${s.n}は${h.name}・${s.sol ? '水溶性' : '非水溶性'}なので${fmt(sd)}L。`);
    },
  },
  flash: {
    name: '引火点 → 品名・指定数量', icon: '🔥', t: 'L02', desc: '引火点と水溶性から指定数量を判断',
    make() {
      const opts = [
        ['p1', -30, 15], ['p2', 21, 69], ['p3', 70, 199], ['p4', 200, 249],
      ];
      const [id, lo, hi] = pick(opts);
      const fp = lo + rnd(hi - lo + 1);
      const sol = id === 'p4' ? false : Math.random() < 0.4;
      const h = hinmei(id); const sd = sol ? h.sol : h.ins;
      return makeNum('L02', `1気圧で引火点が${fp}℃の${sol ? '水溶性' : '非水溶性'}液体（第4類、特殊引火物・アルコール類・動植物油類以外）の指定数量はどれか。`, sd, 'L', [200, 400, 1000, 2000, 4000, 6000, 10000, 50],
        `引火点${fp}℃は${h.name}（${h.def}）。${sol ? '水溶性' : '非水溶性'}なので${fmt(sd)}L。`);
    },
  },
  lowest: {
    name: '引火点・発火点の比較', icon: '🌡️', t: 'P02', desc: '最も低い／高いものを選ぶ',
    make() {
      const key = pick(['fp', 'fp', 'ip']);
      const hiLo = pick(['低い', '高い']);
      const pool = liquids.filter(s => s[key] != null);
      for (let tries = 0; tries < 30; tries++) {
        const five = shuffle(pool).slice(0, 5);
        const vals = five.map(s => s[key]);
        const target = hiLo === '低い' ? Math.min(...vals) : Math.max(...vals);
        const sorted = [...vals].sort((a, b) => a - b);
        // 最小（最大）が他と10℃以上離れていて一意なときだけ出題
        const gap = hiLo === '低い' ? sorted[1] - sorted[0] : sorted[4] - sorted[3];
        if (gap < 10) continue;
        const ans = five.find(s => s[key] === target);
        const label = key === 'fp' ? '引火点' : '発火点';
        const txt = s => key === 'fp' ? (s.fpTxt || s.fp + '℃') : (s.ipTxt || s.ip + '℃');
        const c = five.map(s => s.n);
        return { t: 'P02', q: `次のうち、${label}が最も${hiLo}ものはどれか。`, c, a: c.indexOf(ans.n), gen: true, k: 1,
          e: five.map(s => `${s.n}：${txt(s)}`).join('\n') };
      }
      return null;
    },
  },
  water: {
    name: '水溶性・比重', icon: '💧', t: 'P02', desc: '水に溶けるもの・水より重いもの',
    make() {
      const mode = pick(['sol', 'heavy', 'insol']);
      const pool = liquids.filter(s => s.sg != null);
      const isT = s => mode === 'sol' ? s.sol : mode === 'heavy' ? s.sg > 1 : !s.sol;
      const yes = pool.filter(isT), no = pool.filter(s => !isT(s));
      const ans = pick(yes);
      const c = shuffle([ans, ...shuffle(no).slice(0, 4)]);
      const q = mode === 'sol' ? '次のうち、水によく溶ける（水溶性の）物品はどれか。' : mode === 'heavy' ? '次のうち、液比重が1より大きい（水より重い）物品はどれか。' : '次のうち、水に溶けない（非水溶性の）物品はどれか。';
      return { t: 'P02', q, c: c.map(s => s.n), a: c.indexOf(ans), gen: true, k: 1,
        e: c.map(s => `${s.n}：${s.sol ? '水溶性' : '非水溶性'}、比重${s.sgTxt || s.sg}`).join('\n') };
    },
  },
  heat: {
    name: '熱量の計算', icon: '♨️', t: 'S02', desc: 'Q＝質量×比熱×温度差',
    make() {
      const mode = rnd(2);
      const m = pick([50, 100, 200, 250, 400, 500, 1000]);
      const c = pick([0.5, 1.0, 1.5, 2.0, 2.5, 4.0]);
      const t1 = pick([0, 10, 15, 20, 25]); const dt = pick([10, 20, 30, 40, 50]);
      const Q = m * c * dt;
      if (mode === 0) {
        return makeNum('S02', `比熱が${c} J/(g·K)の液体${m}gを、${t1}℃から${t1 + dt}℃まで温めるのに必要な熱量はどれか。`, Q / 1000, 'kJ',
          [Q / 1000 * 2, Q / 1000 / 2, m * c * (t1 + dt) / 1000, m * dt / 1000, Q / 100, Q / 1000 + 1, c * dt / 1000 * 10],
          `Q＝質量×比熱×温度差＝${m}×${c}×(${t1 + dt}−${t1})＝${fmt(Q)}J＝${fmt(Q / 1000)}kJ`);
      }
      return makeNum('S02', `比熱が${c} J/(g·K)の物質${m}gに${fmt(Q / 1000)}kJの熱量を加えると、温度は何℃上昇するか。`, dt, '℃',
        [dt * 2, dt / 2, dt + 10, dt - 5, dt * 4, dt + 5, dt * 1.5],
        `温度差＝熱量÷(質量×比熱)＝${fmt(Q)}÷(${m}×${c})＝${dt}℃`);
    },
  },
  expand: {
    name: '体膨張の計算', icon: '📈', t: 'S03', desc: '増える体積＝元の体積×体膨張率×温度差',
    make() {
      const V = pick([500, 1000, 2000, 4000, 10000]);
      const b = pick([1.35, 1.0, 0.9, 1.2]);
      const dt = pick([10, 15, 20, 25, 30]);
      const dV = Math.round(V * b * 1e-3 * dt * 100) / 100;
      return makeNum('S03', `体膨張率が${b}×10⁻³ K⁻¹の液体${fmt(V)}Lを、${dt}℃温度上昇させた。体積の増加量はどれか。`, dV, 'L',
        [dV * 10, dV / 10, dV * 2, dV / 2, V * b * 1e-2 * dt, dV + V * b * 1e-3],
        `増加量＝${fmt(V)}×${b}×10⁻³×${dt}＝${fmt(dV)}L（合計${fmt(V + dV)}L）`);
    },
  },
  range: {
    name: '燃焼範囲の濃度計算', icon: '💥', t: 'S11', desc: '蒸気と空気の混合気体が燃えるか',
    make() {
      const s = pick(liquids.filter(x => x.lo));
      const vapor = pick([1, 2, 3, 4, 5, 6, 8, 10, 15, 20]);
      const total = pick([100, 100, 200, 50]);
      const air = total - vapor;
      if (air <= 0) return null;
      const conc = Math.round(vapor / total * 1000) / 10;
      const burns = conc >= s.lo && conc <= s.hi;
      const ok = `濃度${fmt(conc)}vol%で、燃焼範囲（${s.lo}〜${s.hi}vol%）の${burns ? '範囲内なので燃焼する' : conc < s.lo ? '下限値より薄いので燃焼しない' : '上限値より濃いので燃焼しない'}`;
      const wrongs = [
        `濃度${fmt(conc)}vol%で、燃焼範囲の${burns ? (conc < s.hi ? '下限値より薄いので燃焼しない' : '上限値より濃いので燃焼しない') : '範囲内なので燃焼する'}`,
        `濃度${fmt(Math.round(vapor / air * 1000) / 10)}vol%で、燃焼範囲の${burns ? '範囲内なので燃焼する' : '範囲外なので燃焼しない'}`,
        `濃度${fmt(vapor)}vol%で、燃焼範囲に関係なく燃焼しない`,
        `濃度${fmt(conc * 2)}vol%で、上限値に近いほど激しく燃焼する`,
        `濃度${fmt(conc / 2)}vol%で、燃焼範囲の${burns ? '範囲外なので燃焼しない' : '範囲内なので燃焼する'}`,
      ];
      return make5('S11', `${s.n}（燃焼範囲${s.lo}〜${s.hi}vol%）の蒸気${vapor}Lと空気${air}Lを混合した。正しいものはどれか。`, ok, wrongs,
        `濃度＝蒸気÷(蒸気＋空気)×100＝${vapor}÷(${vapor}＋${air})×100＝${fmt(conc)}vol%\n${ok}`);
    },
  },
  mix: {
    name: '運搬の混載', icon: '🚚', t: 'L15', desc: '一緒に積める類の組合せ',
    make() {
      const a = pick([1, 2, 3, 4, 5, 6]);
      const ok = Math.random() < 0.5;
      const pool = [1, 2, 3, 4, 5, 6].filter(b => b !== a && canMix(a, b) === ok);
      if (pool.length === 0) return null;
      const others = [1, 2, 3, 4, 5, 6].filter(b => b !== a && canMix(a, b) !== ok);
      if (others.length < 1) return null;
      // 「混載できるもの／できないもの」を1つ選ぶ。選択肢は類の組合せ
      const ansB = pick(pool);
      const label = (x, y) => `第${x}類 と 第${y}類`;
      const all = [];
      for (let x = 1; x <= 6; x++) for (let y = x + 1; y <= 6; y++) all.push([x, y]);
      const wrongPairs = shuffle(all.filter(([x, y]) => canMix(x, y) !== ok)).slice(0, 4);
      const correct = label(Math.min(a, ansB), Math.max(a, ansB));
      const c = shuffle([correct, ...wrongPairs.map(([x, y]) => label(x, y))]);
      return { t: 'L15', q: `指定数量の1/10を超える危険物を運搬する場合、${ok ? '混載できる' : '混載できない'}組合せはどれか。`, c, a: c.indexOf(correct), gen: true, k: 1,
        e: '混載できる組合せ：1類と6類、2類と4類・5類、3類と4類、4類と2類・3類・5類、5類と2類・4類。\n?? イチロク・ニーゴーヨン・サンヨン' };
    },
  },
  classes: {
    name: '第1〜6類の性質', icon: '🧪', t: 'P01', desc: '類と性質・状態の組合せ',
    make() {
      const mode = rnd(3);
      if (mode === 0) {
        const k = pick(CLASSES);
        return make5('P01', `第${k.c}類の危険物の性質はどれか。`, k.name, CLASSES.map(x => x.name), `第${k.c}類＝${k.name}（${k.st}・${k.burn}）。${k.key}。`);
      }
      if (mode === 1) {
        const k = pick(CLASSES);
        return make5('P01', `「${k.ex.split('、')[0]}」は第何類の危険物か。`, `第${k.c}類`, CLASSES.map(x => `第${x.c}類`), `${k.ex.split('、')[0]}は第${k.c}類（${k.name}）。`);
      }
      const k = pick(CLASSES);
      const stmt = `第${k.c}類 ― ${k.name} ― ${k.st} ― ${k.burn}`;
      const wrongs = CLASSES.filter(x => x.c !== k.c).map(x => `第${x.c}類 ― ${k.name} ― ${x.st} ― ${x.burn}`);
      return make5('P01', '類・性質・状態・燃焼性の組合せとして、正しいものはどれか。', stmt, wrongs, CLASSES.map(x => `第${x.c}類：${x.name}（${x.st}・${x.burn}）`).join('\n'));
    },
  },
};

export function generate(key, n = 10) {
  const g = GENERATORS[key];
  const out = [];
  for (let i = 0; out.length < n && i < n * 10; i++) {
    const q = g.make();
    if (q && !out.some(o => o.q === q.q && o.c.join() === q.c.join())) out.push({ ...q, id: `G:${key}:${Date.now()}:${i}` });
  }
  return out;
}
// 全ジェネレーターから混ぜて出す
export function generateMix(n = 10, keys = Object.keys(GENERATORS)) {
  const out = [];
  for (let i = 0; out.length < n && i < n * 10; i++) {
    const k = pick(keys);
    const q = GENERATORS[k].make();
    if (q) out.push({ ...q, id: `G:${k}:${Date.now()}:${i}` });
  }
  return out;
}
