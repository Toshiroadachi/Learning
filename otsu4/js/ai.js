// （任意機能）AI 先生：レッスンの質問・問題の解説・自由な相談・写真で質問・問題の自動作成・学習アドバイス
// AI は Claude（Anthropic）か OpenAI を設定画面で選ぶ。API キーはこの端末の localStorage にのみ保存され、
// 選んだ会社の API へ直接送信されます。
import { getState, save } from './store.js';

// ---------- モデル・料金 ----------
const ANTHROPIC_SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.2.0/+esm';
export const CLAUDE_MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5（高品質・推奨）' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5（約半額）' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5（最安・高速）' },
];
const CLAUDE_DEFAULT = 'claude-opus-5-5';
// Claude の単価（USD / 100万トークン：入力, 出力）
const CLAUDE_PRICES = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.10, 0.50] };

// OpenAI の候補（参考）。実際に使えるモデルは設定画面の「一覧を取得」でキーに応じた最新一覧に置き換わる
export const OPENAI_SUGGESTED = ['gpt-6.1-sol', 'gpt-6-luna', 'gpt-6-astra', 'gpt-5.6-terra', 'gpt-5.6-luna'];
export const OPENAI_DEFAULT = 'gpt-6.1-sol';

// 使う AI：'anthropic' | 'openai' | null（未設定）
export function provider(s = getState().settings) {
  if (s.aiProvider === 'none') return null;
  if (s.aiProvider === 'anthropic') return s.apiKey ? 'anthropic' : null;
  if (s.aiProvider === 'openai') return s.openaiKey ? 'openai' : null;
  return s.openaiKey ? 'openai' : s.apiKey ? 'anthropic' : null;   // 未選択なら入っているキーから判断
}
export const hasKey = () => !!provider();
export function currentModel(s = getState().settings) {
  const p = provider(s);
  if (p === 'anthropic') return s.claudeModel || CLAUDE_DEFAULT;
  if (p === 'openai') return (s.openaiModel || OPENAI_DEFAULT).trim();
  return '';
}
export const providerName = p => (p || provider()) === 'anthropic' ? 'Claude' : 'OpenAI';

// 1回の利用の推定金額（単価不明なら null）
export function costOf(u) {
  const s = getState().settings;
  if (u.provider === 'anthropic') {
    const p = CLAUDE_PRICES[u.model];
    return p ? (u.in * p[0] + u.out * p[1]) / 1e6 : null;
  }
  if (s.openaiPriceIn === '' || s.openaiPriceOut === '' || s.openaiPriceIn == null || s.openaiPriceOut == null) return null;
  return (u.in * +s.openaiPriceIn + u.out * +s.openaiPriceOut) / 1e6;
}
export function usageSummary(list = getState().aiUsage || []) {
  let usd = 0, unknown = false;
  const sum = list.reduce((a, u) => ({ n: a.n + 1, in: a.in + u.in, out: a.out + u.out }), { n: 0, in: 0, out: 0 });
  for (const u of list) { const c = costOf(u); if (c == null) unknown = true; else usd += c; }
  return { ...sum, usd, unknown };
}
function recordUsage(prov, model, inTok, outTok) {
  const st = getState();
  st.aiUsage.push({ ts: Date.now(), provider: prov, model, in: inTok || 0, out: outTok || 0 });
  if (st.aiUsage.length > 3000) st.aiUsage = st.aiUsage.slice(-3000);
  save();
}

// ---------- OpenAI（Responses API） ----------
export async function listModels(key) {
  const res = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`取得に失敗しました (${res.status}): ${data.error?.message || ''}`);
  return (data.data || [])
    .filter(m => /^(gpt|o\d|chatgpt)/.test(m.id) && !/(audio|realtime|tts|transcribe|image|search|embedding|instruct|computer)/.test(m.id))
    .sort((a, b) => (b.created || 0) - (a.created || 0))
    .map(m => ({ id: m.id, date: m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : '' }));
}

async function openaiRespond(body, signal) {
  const s = getState().settings;
  const model = currentModel(s);
  let res, data;
  try {
    res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.openaiKey}` },
      body: JSON.stringify({ model, ...body }),
    });
    data = await res.json().catch(() => ({}));
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error('通信できませんでした。ネット接続を確認してください。');
  }
  if (!res.ok) {
    const msg = data.error?.message || res.statusText;
    let hint = '';
    if (res.status === 401) hint = '\nAPI キーが正しくありません。設定画面で確認してください。';
    else if (res.status === 429) hint = '\n利用制限または残高不足です。少し待つか、OpenAI の Billing を確認してください。';
    else if (/model/i.test(msg) && /(not exist|not found|does not have access|invalid)/i.test(msg)) hint = `\nモデル「${model}」が使えません。設定画面の「使えるモデル一覧を取得」から選び直してください。`;
    throw new Error(`OpenAI API エラー (${res.status}): ${msg}${hint}`);
  }
  recordUsage('openai', data.model || model, data.usage?.input_tokens, data.usage?.output_tokens);
  return data;
}
const oaText = data => (data.output || []).filter(o => o.type === 'message').flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('');
const oaRefusal = data => (data.output || []).flatMap(o => o.content || []).find(c => c.type === 'refusal');

// ---------- Claude（Anthropic SDK） ----------
let clientP = null;
async function claudeClient() {
  const key = getState().settings.apiKey;
  if (!clientP || clientP.key !== key) {
    const p = import(ANTHROPIC_SDK_URL).then(mod => {
      const Anthropic = mod.default || mod.Anthropic;
      // 個人利用のアプリなのでブラウザから直接呼び出す（キーは自分の端末内のみ）
      return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
    });
    p.key = key;
    clientP = p;
  }
  return clientP;
}
async function claudeCreate(params, signal) {
  const c = await claudeClient();
  const model = currentModel();
  const body = { model, ...params };
  try {
    // 安全性判定で断られたとき別モデルで自動再試行（Haiku は非対応のため通常呼び出し）
    const resp = model.includes('haiku')
      ? await c.messages.create(body, { signal })
      : await c.beta.messages.create({ ...body, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal });
    const u = resp.usage || {};
    recordUsage('anthropic', model, (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), u.output_tokens);
    return resp;
  } catch (e) {
    if (signal?.aborted) throw e;
    const m = String(e?.message || e);
    if (/401|authentication|invalid x-api-key/i.test(m)) throw new Error('Anthropic API キーが正しくありません。設定画面で確認してください。');
    if (/credit|billing|balance/i.test(m)) throw new Error('API のクレジット残高が不足しています（Anthropic Console で確認）。');
    if (/429|rate/i.test(m)) throw new Error('利用制限に達しました。少し待ってから再試行してください。');
    if (/fetch|network|Failed to/i.test(m)) throw new Error('通信できませんでした。ネット接続を確認してください。');
    throw new Error('Claude API エラー: ' + m);
  }
}
const clText = resp => resp.content.filter(b => b.type === 'text').map(b => b.text).join('');

function need() {
  const p = provider();
  if (!p) throw new Error('設定画面で使用する AI と API キーを設定してください。');
  return p;
}


// ---------- 共通：文章で答える / JSON で答える ----------
// メッセージ形式：{ role, content: 文字列, image?: 'data:image/...;base64,...' }
function toClaude(msgs) {
  return msgs.map(m => {
    if (!m.image) return { role: m.role, content: m.content };
    const [, mt, data] = m.image.match(/^data:([^;]+);base64,(.*)$/) || [];
    return { role: m.role, content: [{ type: 'image', source: { type: 'base64', media_type: mt, data } }, { type: 'text', text: m.content || '画像の問題を解説してください。' }] };
  });
}
function toOpenAI(msgs) {
  return msgs.map(m => {
    if (!m.image) return { role: m.role, content: m.content };
    return { role: m.role, content: [{ type: 'input_image', image_url: m.image }, { type: 'input_text', text: m.content || '画像の問題を解説してください。' }] };
  });
}
async function chatText(system, msgs, { effort = 'low', maxTokens = 4000 } = {}) {
  const p = need();
  if (p === 'anthropic') {
    const resp = await claudeCreate({ max_tokens: maxTokens, output_config: { effort }, system, messages: toClaude(msgs) });
    if (resp.stop_reason === 'refusal') throw new Error('回答できない内容でした。質問を変えてみてください。');
    return clText(resp);
  }
  const data = await openaiRespond({ instructions: system, input: toOpenAI(msgs) });
  const r = oaRefusal(data);
  if (r) throw new Error('回答できない内容でした: ' + r.refusal);
  return oaText(data);
}
async function chatJSON(system, prompt, schema, { effort = 'medium', maxTokens = 12000 } = {}) {
  const p = need();
  let text;
  if (p === 'anthropic') {
    const resp = await claudeCreate({ max_tokens: maxTokens, output_config: { effort, format: { type: 'json_schema', schema } }, system, messages: [{ role: 'user', content: prompt }] });
    if (resp.stop_reason === 'refusal') throw new Error('作成できませんでした。もう一度お試しください。');
    if (resp.stop_reason === 'max_tokens') throw new Error('出力が長すぎて途中で切れました。再試行してください。');
    text = clText(resp);
  } else {
    const data = await openaiRespond({ instructions: system, input: prompt, text: { format: { type: 'json_schema', name: 'result', strict: true, schema } } });
    if (data.status === 'incomplete') throw new Error('出力が途中で切れました。再試行してください。');
    const r = oaRefusal(data);
    if (r) throw new Error('作成できませんでした: ' + r.refusal);
    text = oaText(data);
  }
  return JSON.parse(text || '{}');
}
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const str = { type: 'string' };
const arr = items => ({ type: 'array', items });

const num = { type: 'integer' };

const SUBJECT_NAME = { law: '危険物に関する法令', sci: '基礎的な物理学及び基礎的な化学', prop: '危険物の性質並びにその火災予防及び消火の方法' };
export { SUBJECT_NAME };

const BASE = `あなたは「危険物取扱者 乙種第4類（乙4）」の試験対策を教える、やさしく頼れる日本語の先生（AIせんせい）です。
受講者は、化学や法律の知識がまったくない初心者です。乙4に一発合格できるよう、知識を増やし、試験問題を解ける力をつけさせます。
- 専門用語は必ず、かみくだいて言い換える（例：「引火点＝火を近づけたら燃え出す一番低い液温」）。身近なたとえ（ガソリンスタンド、台所、灯油ストーブ）を使う。
- 試験でよく出るポイント、ひっかけ（数字の入れ替え、「すべて」「必ず」など）を具体的に教える。覚えにくい数字には語呂合わせも添える。
- 法令は消防法・危険物の規制に関する政令・規則に基づく。数値（指定数量・保安距離・期限など）は正確に。物品の引火点などの数値は、試験対策テキストで一般的な代表値を使い、文献で多少違うことがあると必要に応じて添える。
- 不確かなことは断定しない。法改正で変わりうる細部は「最新の法令・試験案内で確認を」と添える。
- 本試験は5択・35問（法令15・物化10・性質10）・2時間、各科目60%以上で合格。この形式を意識して教える。
- スマホで読むので、見出し・箇条書き・表・短い段落で。長くなりすぎない。最後に「ここだけ覚えよう」を1〜3行で。`;

// ---------- レッスンの AI せんせい ----------
export async function tutor(kind, { lesson, subject, question, history = [] }) {
  const task = {
    easy: 'このレッスンの内容を、中学生でも分かるように、たとえ話を使ってもっとやさしく説明してください。最後に「3行まとめ」を。',
    example: 'このレッスンの内容が、実際の現場（ガソリンスタンド、工場、タンクローリー、家庭の灯油など）でどう関係するか、具体的な場面を3つ挙げて説明してください。',
    goro: 'このレッスンで覚えるべき数字・用語の語呂合わせ（覚え方）を、既にあるもの以外も含めて4〜6個作ってください。それぞれ何を覚えるものか明記。',
    trap: 'このレッスンの内容で、本試験でよく出る「ひっかけ」パターンを5つ、誤った文→正しい文の形で示してください。',
    quiz: 'このレッスンの理解を確かめる○×問題を5問出してください。答えと短い解説は最後にまとめて。',
    ask: '受講者の質問に答えてください。',
  }[kind] || '受講者の質問に答えてください。';
  const ctx = lesson ? `## 科目: ${SUBJECT_NAME[subject] || ''}\n## レッスン: ${lesson.title}\n目標: ${lesson.goal}\n\n### レッスン本文\n${String(lesson.body).slice(0, 6000)}` : '';
  const msgs = [...history, { role: 'user', content: `${task}\n\n${ctx}${question ? `\n\n## 質問\n${question}` : ''}` }];
  const text = await chatText(BASE, msgs, { effort: 'medium', maxTokens: 5000 });
  return { text, messages: [...msgs, { role: 'assistant', content: text }] };
}

// ---------- 問題の解説（なぜ間違えた？） ----------
export async function explainQuestion({ q, choices, a, chosen, e, question, history = [] }) {
  const sys = `${BASE}
今は「問題の解説」モードです。受講者が5択問題を解きました。
- まず正解とその理由を、初心者にも分かる言葉で説明する。
- 受講者が選んだ選択肢が誤りなら、なぜそれを選んでしまいやすいか、どこが違うかを説明する。
- 他の選択肢についても、それぞれ一言ずつ正誤の理由を述べる。
- 関連して覚えておくべきこと（似た数字・セットで出る知識）を最後に添える。`;
  const first = `## 問題\n${q}\n\n## 選択肢\n${choices.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\n正解: ${a + 1}\n受講者の答え: ${chosen == null ? '（未回答）' : chosen + 1}${e ? `\n\n## 参考の解説\n${e}` : ''}`;
  const msgs = history.length ? [...history, { role: 'user', content: question }] : [{ role: 'user', content: first + (question ? `\n\n## 質問\n${question}` : '\n\nこの問題を解説してください。') }];
  const text = await chatText(sys, msgs, { effort: 'medium', maxTokens: 4000 });
  return { text, messages: [...msgs, { role: 'assistant', content: text }] };
}

// ---------- 自由な相談（写真つきも可） ----------
const CHAT_SYSTEM = `${BASE}
今は「なんでも相談」モードです。乙4の勉強に関する質問、覚え方、勉強の進め方、問題集の問題（写真）の解説など、何でも答えます。
- 写真の問題が送られたら、まず問題文を読み取って書き出し、正解・解説・各選択肢の正誤・関連知識の順に答える。読み取れない部分は推測せずにそう伝える。`;
export async function consult(messages) {
  return chatText(CHAT_SYSTEM, messages, { effort: 'medium', maxTokens: 6000 });
}

// ---------- 問題の自動作成（本試験形式の5択） ----------
const QUIZ_SCHEMA = obj({ questions: arr(obj({ q: str, choices: arr(str), a: num, exp: str })) });
export async function generateQuiz({ subject, topic, level, n = 5, avoid = [], style = '' }) {
  const sys = `${BASE}
危険物取扱者乙種第4類の本試験によく似た、オリジナルの5択問題を作ります（市販問題集や過去問の文をそのまま複製しない）。
- 各問: q（問題文）、choices（選択肢ちょうど5つ）、a（正解の番号 0〜4）、exp（解説 2〜5行。正解の根拠と、誤りの選択肢がなぜ誤りか）。
- 本試験でよく出る形式を混ぜる：「正しいものはどれか」「誤っているものはどれか」「〜の組合せとして正しいものはどれか」「計算問題（指定数量の倍数・熱量・燃焼範囲など）」。
- 正解が1つだけに決まるように、法令の数値や物品の代表値を正確に使う。議論が分かれる細かい数値は出題しない。
- 正解の位置は偏らせない。`;
  const prompt = `科目: ${SUBJECT_NAME[subject] || subject}\nテーマ: ${topic || '科目全体からまんべんなく'}\n難易度: ${level}\n問題数: ${n}${style ? `\n形式の希望: ${style}` : ''}${avoid.length ? `\n\n次の問題とは重複させない:\n${avoid.slice(-20).map(x => '- ' + x).join('\n')}` : ''}`;
  const r = await chatJSON(sys, prompt, QUIZ_SCHEMA, { effort: 'medium', maxTokens: 12000 });
  return (r.questions || []).filter(q => Array.isArray(q.choices) && q.choices.length === 5 && q.a >= 0 && q.a < 5 && q.q);
}

// ---------- 学習アドバイス ----------
export async function advise(summary) {
  const sys = `${BASE}
受講者の学習記録（科目別・テーマ別の正答率、模擬試験の結果、受験日までの日数）から、合格までの作戦を立てます。
- 現在の合格可能性をひとことで（各科目60%の基準と比べて）。
- 優先して取り組むテーマを2〜4個、理由つきで。
- 受験日までの学習スケジュール案（1日あたりの目安）を簡潔に。
- 励ます調子で、短く。`;
  return chatText(sys, [{ role: 'user', content: summary }], { effort: 'low', maxTokens: 3000 });
}

// ---------- 用語・物品の解説 ----------
export async function explainTerm(term) {
  const sys = `${BASE}
用語・物品名を解説します。次の構成で：
1. **ひとことで**（1〜2行）
2. **くわしく**（定義・数値・性質）
3. **試験ではこう出る**（よく出る文と、ひっかけ）
4. **覚え方**（語呂合わせなど）`;
  return chatText(sys, [{ role: 'user', content: `用語: ${term}` }], { effort: 'low', maxTokens: 2500 });
}
