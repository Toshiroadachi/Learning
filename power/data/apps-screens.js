// Power Apps 演習用のアプリ（データソース・画面・コントロール）
// props の値はすべて Power Fx の数式（文字列）。template = ギャラリーの中のコントロール

const EXPENSES = [
  { ID: 1, 件名: '大阪出張 新幹線代', 申請者: '田中 誠', 部署: '営業部', 金額: 28400, 区分: '交通費', ステータス: '承認待ち', 申請日: '2026-05-07' },
  { ID: 2, 件名: '会議用お茶菓子', 申請者: '伊藤 恵', 部署: '営業部', 金額: 3500, 区分: '会議費', ステータス: '承認済み', 申請日: '2026-05-08' },
  { ID: 3, 件名: 'タクシー代（顧客訪問）', 申請者: '田中 誠', 部署: '営業部', 金額: 2800, 区分: '交通費', ステータス: '差し戻し', 申請日: '2026-05-12' },
  { ID: 4, 件名: 'プリンタートナー', 申請者: '小林 翔', 部署: '総務部', 金額: 12800, 区分: '消耗品費', ステータス: '承認待ち', 申請日: '2026-05-15' },
  { ID: 5, 件名: 'Power BI 入門書', 申請者: '吉田 彩', 部署: '開発部', 金額: 3080, 区分: '書籍代', ステータス: '承認済み', 申請日: '2026-05-18' },
  { ID: 6, 件名: '福岡出張 航空券', 申請者: '伊藤 恵', 部署: '営業部', 金額: 41200, 区分: '交通費', ステータス: '承認待ち', 申請日: '2026-05-21' },
  { ID: 7, 件名: '展示会 入場料', 申請者: '山本 健', 部署: '開発部', 金額: 5000, 区分: '会議費', ステータス: '承認済み', 申請日: '2026-05-26' },
  { ID: 8, 件名: '電車代（研修会場）', 申請者: '山本 健', 部署: '開発部', 金額: 1240, 区分: '交通費', ステータス: '承認待ち', 申請日: '2026-06-02' },
  { ID: 9, 件名: 'コピー用紙', 申請者: '小林 翔', 部署: '総務部', 金額: 4600, 区分: '消耗品費', ステータス: '承認済み', 申請日: '2026-06-04' },
  { ID: 10, 件名: '技術書 2冊', 申請者: '吉田 彩', 部署: '開発部', 金額: 7480, 区分: '書籍代', ステータス: '差し戻し', 申請日: '2026-06-09' },
];
const STAFF = [
  { 社員番号: 'E001', 氏名: '田中 誠', 部署: '営業部', 役職: '課長', 内線: 101, メール: 'tanaka@contoso.co.jp' },
  { 社員番号: 'E002', 氏名: '伊藤 恵', 部署: '営業部', 役職: '主任', 内線: 102, メール: 'ito@contoso.co.jp' },
  { 社員番号: 'E003', 氏名: '小林 翔', 部署: '総務部', 役職: '一般', 内線: 201, メール: 'kobayashi@contoso.co.jp' },
  { 社員番号: 'E004', 氏名: '吉田 彩', 部署: '開発部', 役職: '課長', 内線: 301, メール: 'yoshida@contoso.co.jp' },
  { 社員番号: 'E005', 氏名: '山本 健', 部署: '開発部', 役職: '一般', 内線: 302, メール: 'yamamoto@contoso.co.jp' },
];
const PRODUCTS = [
  { ID: 1, 商品名: 'コーヒー豆', カテゴリ: 'ドリンク', 単価: 1500, 在庫: 12 },
  { ID: 2, 商品名: '紅茶ティーバッグ', カテゴリ: 'ドリンク', 単価: 600, 在庫: 0 },
  { ID: 3, 商品名: '緑茶ボトル', カテゴリ: 'ドリンク', 単価: 150, 在庫: 48 },
  { ID: 4, 商品名: 'チョコレート', カテゴリ: '菓子', 単価: 300, 在庫: 30 },
  { ID: 5, 商品名: 'クッキー', カテゴリ: '菓子', 単価: 450, 在庫: 0 },
  { ID: 6, 商品名: 'ノート', カテゴリ: '文具', 単価: 220, 在庫: 150 },
  { ID: 7, 商品名: 'ボールペン', カテゴリ: '文具', 単価: 120, 在庫: 200 },
  { ID: 8, 商品名: 'マグカップ', カテゴリ: '雑貨', 単価: 1200, 在庫: 6 },
];

const LOANS = [
  { ID: 1, 備品: 'ノートPC（1号機）', 借りた人: '田中 誠', 貸出日: '2026-06-01', 返却予定日: '2026-06-08', 状態: '貸出中' },
  { ID: 2, 備品: 'プロジェクター', 借りた人: '伊藤 恵', 貸出日: '2026-06-10', 返却予定日: '2026-06-17', 状態: '貸出中' },
  { ID: 3, 備品: 'デジタルカメラ', 借りた人: '小林 翔', 貸出日: '2026-06-02', 返却予定日: '2026-06-05', 状態: '返却済み' },
  { ID: 4, 備品: 'モバイルWi-Fi', 借りた人: '吉田 彩', 貸出日: '2026-06-05', 返却予定日: '2026-06-12', 状態: '貸出中' },
  { ID: 5, 備品: 'ノートPC（2号機）', 借りた人: '山本 健', 貸出日: '2026-06-12', 返却予定日: '2026-06-19', 状態: '貸出中' },
  { ID: 6, 備品: '延長コード', 借りた人: '田中 誠', 貸出日: '2026-06-03', 返却予定日: '2026-06-04', 状態: '返却済み' },
  { ID: 7, 備品: 'ホワイトボード（移動式）', 借りた人: '伊藤 恵', 貸出日: '2026-06-14', 返却予定日: '2026-06-15', 状態: '貸出中' },
];
const BOOKINGS = [
  { ID: 1, 会議室: 'A会議室', 日付: '2026-06-15', 開始: 9, 終了: 10, 予約者: '田中 誠', 用件: '朝会' },
  { ID: 2, 会議室: 'A会議室', 日付: '2026-06-15', 開始: 13, 終了: 15, 予約者: '吉田 彩', 用件: '設計レビュー' },
  { ID: 3, 会議室: 'B会議室', 日付: '2026-06-15', 開始: 10, 終了: 12, 予約者: '伊藤 恵', 用件: '商談準備' },
  { ID: 4, 会議室: 'A会議室', 日付: '2026-06-16', 開始: 9, 終了: 11, 予約者: '小林 翔', 用件: '研修' },
  { ID: 5, 会議室: '応接室', 日付: '2026-06-15', 開始: 15, 終了: 16, 予約者: '田中 誠', 用件: '来客（青葉商事）' },
  { ID: 6, 会議室: 'A会議室', 日付: '2026-06-15', 開始: 10, 終了: 11, 予約者: '山本 健', 用件: '1on1' },
];
const HOURS = n => '[' + Array.from({ length: 10 }, (_, i) => `"${i + n}"`).join(', ') + ']';

export const APPS = {
  expense: {
    title: '経費申請アプリ',
    sourceInfo: { 経費申請: 'SharePoint リスト', 社員: 'Excel（OneDrive）' },
    data: { 経費申請: EXPENSES, 社員: STAFF },
    delegable: ['経費申請'],
    screens: [
      { name: '一覧画面', controls: [
        { type: 'Label', name: 'タイトル', props: { Text: '"経費申請一覧"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'TextInput', name: 'TextInput1', props: { Default: '""', HintText: '"件名・申請者で検索"' } },
        { type: 'Dropdown', name: 'Dropdown1', props: { Items: '["すべて", "承認待ち", "承認済み", "差し戻し"]' } },
        { type: 'Toggle', name: 'Toggle1', props: { Default: 'false', Text: '"金額の大きい順"' } },
        { type: 'Gallery', name: 'Gallery1', props: { Items: '経費申請', OnSelect: '' }, template: [
          { type: 'Label', name: 'Title1', props: { Text: 'ThisItem.件名', FontWeight: 'FontWeight.Bold' } },
          { type: 'Label', name: 'Subtitle1', props: { Text: 'ThisItem.申請者 & " / " & Text(ThisItem.金額, "¥#,##0")' } },
          { type: 'Label', name: 'Status1', props: { Text: 'ThisItem.ステータス', Color: 'Color.Gray' } },
        ] },
        { type: 'Label', name: 'Label1', props: { Text: '""' } },
        { type: 'Button', name: 'Button1', props: { Text: '"承認する"', OnSelect: '' } },
      ] },
      { name: '詳細画面', controls: [
        { type: 'Label', name: '詳細タイトル', props: { Text: 'Gallery1.Selected.件名', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'Label', name: '詳細金額', props: { Text: 'Text(Gallery1.Selected.金額, "¥#,##0")' } },
        { type: 'Label', name: '詳細日付', props: { Text: '""' } },
        { type: 'Button', name: '戻るボタン', props: { Text: '"＜ 戻る"', OnSelect: 'Back()' } },
      ] },
      { name: '申請画面', controls: [
        { type: 'Label', name: '申請見出し', props: { Text: '"新しい申請"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'TextInput', name: 'txt件名', props: { Default: '""', HintText: '"件名"' } },
        { type: 'TextInput', name: 'txt金額', props: { Default: '""', HintText: '"金額（数字）"' } },
        { type: 'Dropdown', name: 'drp区分', props: { Items: '["交通費", "会議費", "消耗品費", "書籍代"]' } },
        { type: 'Button', name: 'btn送信', props: { Text: '"申請する"', OnSelect: '' } },
        { type: 'Label', name: 'lblメッセージ', props: { Text: '""', Color: 'Color.Red' } },
      ] },
    ],
  },
  catalog: {
    title: '備品カタログアプリ',
    sourceInfo: { 商品: 'Dataverse テーブル', カート: 'コレクション' },
    data: { 商品: PRODUCTS },
    collections: { カート: [] },
    delegable: [],
    screens: [
      { name: '商品画面', controls: [
        { type: 'Label', name: '見出し', props: { Text: '"備品カタログ"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'Dropdown', name: 'drpカテゴリ', props: { Items: '["すべて", "ドリンク", "菓子", "文具", "雑貨"]' } },
        { type: 'Toggle', name: 'tgl在庫あり', props: { Default: 'false', Text: '"在庫ありのみ"' } },
        { type: 'Gallery', name: 'galProducts', props: { Items: '商品' }, template: [
          { type: 'Label', name: 'lbl商品名', props: { Text: 'ThisItem.商品名', FontWeight: 'FontWeight.Bold' } },
          { type: 'Label', name: 'lbl単価', props: { Text: 'Text(ThisItem.単価, "¥#,##0")' } },
          { type: 'Label', name: 'lbl在庫', props: { Text: '"在庫 " & ThisItem.在庫' } },
        ] },
        { type: 'Button', name: 'btn追加', props: { Text: '"カートに追加"', OnSelect: '' } },
        { type: 'Label', name: 'lbl合計', props: { Text: '""' } },
      ] },
      { name: 'カート画面', controls: [
        { type: 'Gallery', name: 'galCart', props: { Items: 'カート' }, template: [
          { type: 'Label', name: 'lblカート商品', props: { Text: 'ThisItem.商品名 & " × " & ThisItem.数量' } },
        ] },
        { type: 'Button', name: 'btnクリア', props: { Text: '"カートを空にする"', OnSelect: '' } },
      ] },
    ],
  },
  rental: {
    title: '備品貸出管理アプリ',
    sourceInfo: { 貸出: 'SharePoint リスト' },
    data: { 貸出: LOANS },
    delegable: ['貸出'],
    screens: [
      { name: '一覧画面', controls: [
        { type: 'Label', name: 'lblタイトル', props: { Text: '"備品貸出管理"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'TextInput', name: 'txt検索', props: { Default: '""', HintText: '"備品名・氏名で検索"' } },
        { type: 'Toggle', name: 'tgl貸出中', props: { Default: 'false', Text: '"貸出中のみ表示"' } },
        { type: 'Label', name: 'lbl件数', props: { Text: '""', Color: 'Color.Gray' } },
        { type: 'Gallery', name: 'galLoans', props: { Items: '貸出' }, template: [
          { type: 'Label', name: 'lbl備品', props: { Text: 'ThisItem.備品', FontWeight: 'FontWeight.Bold' } },
          { type: 'Label', name: 'lbl借用者', props: { Text: 'ThisItem.借りた人 & " / 返却予定 " & Text(ThisItem.返却予定日, "yyyy/mm/dd")' } },
          { type: 'Label', name: 'lbl状態', props: { Text: 'ThisItem.状態' } },
        ] },
        { type: 'Button', name: 'btn返却', props: { Text: '"選んだ備品を返却する"', OnSelect: '' } },
        { type: 'Button', name: 'btn新規', props: { Text: '"＋ 新しく貸し出す"', OnSelect: 'Navigate(登録画面)' } },
      ] },
      { name: '登録画面', controls: [
        { type: 'Label', name: 'lbl登録見出し', props: { Text: '"貸し出しの登録"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'TextInput', name: 'txt備品', props: { Default: '""', HintText: '"備品名"' } },
        { type: 'TextInput', name: 'txt氏名', props: { Default: '""', HintText: '"借りる人の氏名"' } },
        { type: 'Dropdown', name: 'drp日数', props: { Items: '["3", "7", "14"]' } },
        { type: 'Button', name: 'btn登録', props: { Text: '"貸し出す"', OnSelect: '' } },
        { type: 'Button', name: 'btn戻る', props: { Text: '"＜ 戻る"', OnSelect: 'Back()' } },
      ] },
    ],
  },
  room: {
    title: '会議室予約アプリ',
    sourceInfo: { 予約: 'SharePoint リスト' },
    data: { 予約: BOOKINGS },
    delegable: ['予約'],
    screens: [
      { name: '予約画面', controls: [
        { type: 'Label', name: 'lbl見出し', props: { Text: '"会議室予約（今日）"', Size: '18', FontWeight: 'FontWeight.Bold' } },
        { type: 'Dropdown', name: 'drp会議室', props: { Items: '["A会議室", "B会議室", "応接室"]' } },
        { type: 'Gallery', name: 'galDay', props: { Items: '予約' }, template: [
          { type: 'Label', name: 'lbl時間', props: { Text: 'ThisItem.開始', FontWeight: 'FontWeight.Bold' } },
          { type: 'Label', name: 'lbl予約者', props: { Text: 'ThisItem.予約者 & "（" & ThisItem.用件 & "）"' } },
        ] },
        { type: 'Label', name: 'lbl新規', props: { Text: '"▼ 新しい予約（開始・終了の時刻）"', FontWeight: 'FontWeight.Bold' } },
        { type: 'Dropdown', name: 'drp開始', props: { Items: HOURS(9) } },
        { type: 'Dropdown', name: 'drp終了', props: { Items: HOURS(10) } },
        { type: 'TextInput', name: 'txt用件', props: { Default: '""', HintText: '"用件"' } },
        { type: 'Label', name: 'lbl判定', props: { Text: '""' } },
        { type: 'Button', name: 'btn予約', props: { Text: '"予約する"', OnSelect: '' } },
      ] },
    ],
  },
};
