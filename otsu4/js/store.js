// localStorage への保存（この端末のみ）。設定画面からバックアップ可能。
const KEY = 'otsu4:v1';

function fresh() {
  return {
    settings: {
      aiProvider: '',                  // '' | 'none' | 'anthropic' | 'openai'
      apiKey: '',                      // Anthropic API キー（任意）
      claudeModel: 'claude-opus-5-5',
      openaiKey: '',                   // OpenAI API キー（任意）
      openaiModel: '',
      openaiModels: [],
      openaiPriceIn: '',
      openaiPriceOut: '',
      theme: '',
      yen: 150,
      examDate: '',                    // 受験日（YYYY-MM-DD）
      dailyGoal: 20,                   // 1日の目標問題数
      v: 1,
    },
    lessons: {},     // lessonId -> { done: true, ts }
    ans: {},         // 問題キー -> { n, ok, last(bool), ts, box, due }（間隔反復）
    hist: [],        // { ts, key, t, ok }（直近の解答履歴）
    exams: [],       // 模擬試験 { ts, law:[ok,n], sci:[ok,n], prop:[ok,n], sec }
    aiQ: [],         // AI が作った問題 { id, t, q, c, a, e, ts }
    aiNotes: {},     // lessonId -> [{ kind, text, ts }]
    chats: {},       // AI 先生の相談履歴
    bookmarks: {},   // 問題キー -> true（あとで見直す）
    cards: {},       // 暗記カード id -> { box, due }
    log: [],         // { ts, kind, id }
    aiUsage: [],     // { ts, provider, model, in, out }
  };
}

let state = null;
export function getState() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? merge(fresh(), JSON.parse(raw)) : fresh();
  } catch { state = fresh(); }
  return state;
}
function merge(base, saved) {
  for (const k of Object.keys(saved)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]))
      base[k] = { ...base[k], ...saved[k] };
    else base[k] = saved[k];
  }
  return base;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(getState())); }
  catch (e) { console.warn('保存できませんでした', e); }
}
export function logActivity(kind, id) {
  const st = getState();
  st.log.push({ ts: Date.now(), kind, id });
  if (st.log.length > 5000) st.log = st.log.slice(-5000);
  save();
}
export function exportData() { return JSON.stringify(getState(), null, 2); }
export function importData(text) { state = merge(fresh(), JSON.parse(text)); save(); }
export function resetAll() { state = fresh(); save(); }
export function streak() {
  const days = new Set(getState().log.map(l => new Date(l.ts).toDateString()));
  let n = 0; const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function todayAnswered() {
  const t = new Date().toDateString();
  return getState().hist.filter(h => new Date(h.ts).toDateString() === t).length;
}

// ---------- 解答の記録と間隔反復（間違えた問題 → 1→3→7→16→35日で再出題） ----------
const INTERVALS = [0, 1, 3, 7, 16, 35];
const DAY = 86400000;
export function recordAnswer(key, t, ok) {
  const st = getState();
  const r = st.ans[key] || { n: 0, ok: 0, box: 0 };
  r.n++; if (ok) r.ok++;
  r.last = ok; r.ts = Date.now();
  if (ok) { if (r.box > 0) r.box = Math.min(INTERVALS.length - 1, r.box + 1); }
  else r.box = 1;
  r.due = r.box > 0 ? Date.now() + INTERVALS[r.box] * DAY - 3600000 : null;
  if (ok && r.box >= INTERVALS.length - 1) { r.box = 0; r.due = null; }   // 卒業
  st.ans[key] = r;
  st.hist.push({ ts: Date.now(), key, t, ok });
  if (st.hist.length > 8000) st.hist = st.hist.slice(-8000);
  st.log.push({ ts: Date.now(), kind: 'q', id: key });
  if (st.log.length > 5000) st.log = st.log.slice(-5000);
  save();
}
export function dueReviews(now = Date.now()) {
  const st = getState();
  return Object.entries(st.ans).filter(([, r]) => r.box > 0 && r.due && r.due <= now).map(([k]) => k);
}
export function wrongKeys() {
  return Object.entries(getState().ans).filter(([, r]) => r.box > 0).map(([k]) => k);
}
// 暗記カード
export function rateCard(id, ok) {
  const st = getState();
  const c = st.cards[id] || { box: 0 };
  const box = ok ? Math.min(INTERVALS.length - 1, (c.box || 0) + 1) : 1;
  st.cards[id] = { box, due: Date.now() + INTERVALS[box] * DAY - 3600000, ts: Date.now() };
  st.log.push({ ts: Date.now(), kind: 'card', id });
  save();
}
