// Day 1〜30 の「ウォームアップ」演習（やさしい問題）。各日の本番の演習の前に、1つの書き方だけを練習する。
// ___ の部分を埋めるだけで解けるものが中心。採点は、空白の有無や全角・半角の違いは正解として扱う（py-worker.js）。
// テンプレート内で ` を使いたいときは « » と書く（下の E() で ` に置き換える）。
const bt = s => s.replace(/[«»]/g, '`');
function E(id, title, prompt, starter, solution, tests, hint, steps) {
  return {
    id, title, easy: true, prompt: bt(prompt), starter, solution, hint: bt(hint), steps: bt(steps),
    tests: tests.map(([name, inputs, check]) => ({ name, ...(inputs ? { inputs } : {}), check })),
  };
}

export const EASY = {
1: [
  E('d1-e1', '好きな食べ物を表示', '変数 «food» に入っている食べ物を使って、«私の好きな食べ物はカレーです» と表示しよう。\n\n«___» の部分を書きかえるだけでOK。',
    String.raw`food = "カレー"
print("私の好きな食べ物は" + ___ + "です")
`, String.raw`food = "カレー"
print("私の好きな食べ物は" + food + "です")
`, [['表示', null, String.raw`assert "私の好きな食べ物はカレーです" in __out__, "「私の好きな食べ物はカレーです」と表示しよう"`]],
    '«___» を変数の名前 «food» にします（クォートは付けない）。',
    '1. «+» は文字列をつなげる記号\n2. «___» に変数名 «food» を書く\n3. ▶ 実行で表示を確かめてから ✓ 採点'),
  E('d1-e2', 'あいさつ', '名前を入力してもらい、«こんにちは、はなこさん» のように表示しよう。',
    String.raw`name = input("名前は？ ")
# ここに print を書こう
`, String.raw`name = input("名前は？ ")
print("こんにちは、" + name + "さん")
`, [['はなこ', ['はなこ'], String.raw`assert "こんにちは、はなこさん" in __out__, "期待: こんにちは、はなこさん"`],
      ['たろう', ['たろう'], String.raw`assert "こんにちは、たろうさん" in __out__, "入力された名前を使っていますか？"`]],
    '«print("こんにちは、" + name + "さん")»',
    '1. 名前は変数 «name» に入っている\n2. «"こんにちは、"» と «name» と «"さん"» を «+» でつなぐ\n3. それを «print( )» で表示する'),
],
2: [
  E('d2-e1', '合計金額', '1個 120 円のりんごを 5 個買ったときの合計を計算して、«合計は 600 円» と表示しよう。',
    String.raw`price = 120
count = 5
total = ___
print(f"合計は {total} 円")
`, String.raw`price = 120
count = 5
total = price * count
print(f"合計は {total} 円")
`, [['600円', null, String.raw`assert "合計は 600 円" in __out__, "期待: 合計は 600 円"`]],
    'かけ算の記号は «*» です。«total = price * count»',
    '1. 合計 ＝ 値段 × 個数\n2. Python のかけ算は «*»\n3. f文字列 «{total}» の部分に計算結果が入る'),
  E('d2-e2', '来年の年齢', '年齢を入力してもらい、«来年は 17 歳» のように表示しよう。\n\n«input()» の結果は**文字列**なので、«int()» で数値にしてから 1 を足します。',
    String.raw`age = input("年齢は？ ")
# int() で数値にして 1 を足そう
`, String.raw`age = input("年齢は？ ")
next_age = int(age) + 1
print(f"来年は {next_age} 歳")
`, [['16歳', ['16'], String.raw`assert "来年は 17 歳" in __out__, "期待: 来年は 17 歳"`],
      ['40歳', ['40'], String.raw`assert "来年は 41 歳" in __out__, "期待: 来年は 41 歳"`]],
    '«next_age = int(age) + 1» で計算し、«print(f"来年は {next_age} 歳")»',
    '1. «int(age)» で文字列 "16" を数値 16 にする\n2. それに 1 を足して変数に入れる\n3. f文字列で表示する'),
],
3: [
  E('d3-e1', '合格？不合格？', '点数を入力してもらい、60 点以上なら «合格»、そうでなければ «不合格» と表示しよう。',
    String.raw`score = int(input("点数は？ "))
if ___:
    print("合格")
else:
    print("不合格")
`, String.raw`score = int(input("点数は？ "))
if score >= 60:
    print("合格")
else:
    print("不合格")
`, [['80点', ['80'], String.raw`assert "合格" in __out__ and "不合格" not in __out__, "80点は合格"`],
      ['60点', ['60'], String.raw`assert "合格" in __out__ and "不合格" not in __out__, "60点ちょうども合格（以上は >=）"`],
      ['59点', ['59'], String.raw`assert "不合格" in __out__, "59点は不合格"`]],
    '「以上」は «>=» です。«if score >= 60:»',
    '1. 条件は「score が 60 以上」\n2. 以上は «>=»、より大きいは «>»\n3. «___» を条件の式に書きかえる'),
  E('d3-e2', '今日の気温', '気温を入力してもらい、30 以上なら «暑い»、15 以上なら «ちょうどいい»、それより低ければ «寒い» と表示しよう。',
    String.raw`temp = int(input("気温は？ "))
if temp >= 30:
    print("暑い")
# elif と else を書こう
`, String.raw`temp = int(input("気温は？ "))
if temp >= 30:
    print("暑い")
elif temp >= 15:
    print("ちょうどいい")
else:
    print("寒い")
`, [['32度', ['32'], String.raw`assert "暑い" in __out__ and "ちょうどいい" not in __out__, "32度は「暑い」だけ"`],
      ['20度', ['20'], String.raw`assert "ちょうどいい" in __out__ and "暑い" not in __out__, "20度は「ちょうどいい」"`],
      ['5度', ['5'], String.raw`assert "寒い" in __out__, "5度は「寒い」"`]],
    '«elif temp >= 15:» の下に «print("ちょうどいい")»、«else:» の下に «print("寒い")»',
    '1. 上から順に調べる。最初の if で 30 以上は終わり\n2. 次に «elif temp >= 15:»\n3. どれでもなければ «else:»\n4. «:» の次の行はスペース4つで字下げ'),
],
4: [
  E('d4-e1', 'リストの基本', 'リスト «fruits» の**最初の要素**を表示し、«"ぶどう"» を追加してから、要素の**数**を表示しよう。\n\n表示は2行：\n```\nりんご\n4\n```',
    String.raw`fruits = ["りんご", "バナナ", "みかん"]
print(fruits[___])
fruits.append(___)
print(len(fruits))
`, String.raw`fruits = ["りんご", "バナナ", "みかん"]
print(fruits[0])
fruits.append("ぶどう")
print(len(fruits))
`, [['2行', null, String.raw`assert __lines__ == ["りんご", "4"], f"表示された行: {__lines__}"`]],
    'リストの番号は 0 から始まります。追加は «fruits.append("ぶどう")»',
    '1. 最初の要素は «fruits[0]»（1 ではない）\n2. «append()» でリストの最後に追加\n3. «len()» で要素の数'),
  E('d4-e2', '今日の夕食', '«random.choice()» を使って、リスト «menu» からランダムに1つ選び、«今日の夕食は すし» のように表示しよう。',
    String.raw`import random
menu = ["カレー", "ラーメン", "すし"]
today = ___
print("今日の夕食は " + today)
`, String.raw`import random
menu = ["カレー", "ラーメン", "すし"]
today = random.choice(menu)
print("今日の夕食は " + today)
`, [['ランダム', null, String.raw`assert any(f"今日の夕食は {m}" in __out__ for m in ["カレー", "ラーメン", "すし"]), "menu の中から1つ選んで表示しよう"
assert "choice" in __code_src__, "random.choice() を使ってみよう"`]],
    '«today = random.choice(menu)»',
    '1. «import random» はもう書いてある\n2. «random.choice(リスト)» でリストから1つ選べる\n3. 選んだものを «today» に入れる'),
],
5: [
  E('d5-e1', '1から5まで', '«for» と «range()» を使って、1 から 5 までの数を1行ずつ表示しよう。',
    String.raw`for i in range(___, ___):
    print(i)
`, String.raw`for i in range(1, 6):
    print(i)
`, [['1〜5', null, String.raw`assert __lines__ == ["1", "2", "3", "4", "5"], f"表示された行: {__lines__}"`]],
    '«range(1, 6)» は 1,2,3,4,5（終わりの 6 は含まない）',
    '1. «range(始め, 終わり)» の「終わり」は**含まれない**\n2. 5 まで出したいので終わりは 6'),
  E('d5-e2', '点数の合計', '«for» を使って、リスト «scores» の点数を合計し、«合計: 245» と表示しよう。',
    String.raw`scores = [70, 85, 90]
total = 0
for s in scores:
    ___
print("合計:", total)
`, String.raw`scores = [70, 85, 90]
total = 0
for s in scores:
    total += s
print("合計:", total)
`, [['245', null, String.raw`assert "合計: 245" in __out__, "期待: 合計: 245"`]],
    '«total += s»（total に s を足す）',
    '1. «total» は 0 から始める\n2. ループのたびに、取り出した点数 «s» を total に足す\n3. «total += s» は «total = total + s» と同じ'),
],
6: [
  E('d6-e1', 'あいさつ関数', '«おはよう！» と表示する関数 «greet()» を作り、**3回**呼び出そう。',
    String.raw`def greet():
    ___

# ここで greet() を3回呼ぼう
`, String.raw`def greet():
    print("おはよう！")

greet()
greet()
greet()
`, [['3回', null, String.raw`assert __lines__ == ["おはよう！"] * 3, f"「おはよう！」を3行表示しよう: {__lines__}"`]],
    '関数の中は «print("おはよう！")»。呼び出しは «greet()» を3行',
    '1. «def» の中（字下げした部分）に、関数がすることを書く\n2. 定義しただけでは動かない。«greet()» と書いて呼び出す'),
  E('d6-e2', 'カウントダウン', '«while» を使って «3»、«2»、«1» と表示し、最後に «発射！» と表示しよう。',
    String.raw`n = 3
while ___:
    print(n)
    n -= 1
print("発射！")
`, String.raw`n = 3
while n > 0:
    print(n)
    n -= 1
print("発射！")
`, [['3,2,1,発射', null, String.raw`assert __lines__ == ["3", "2", "1", "発射！"], f"表示された行: {__lines__}"`]],
    '«while n > 0:»（n が 0 より大きい間くり返す）',
    '1. «while 条件:» は条件が True の間くり返す\n2. n は 3→2→1→0 と減る\n3. 0 になったら止めたいので、条件は «n > 0»'),
],
7: [
  E('d7-e1', '文字は入ってる？', '1文字入力してもらい、その文字が単語 «apple» に入っていれば «あたり»、なければ «はずれ» と表示しよう。',
    String.raw`word = "apple"
guess = input("1文字入力: ")
if ___:
    print("あたり")
else:
    print("はずれ")
`, String.raw`word = "apple"
guess = input("1文字入力: ")
if guess in word:
    print("あたり")
else:
    print("はずれ")
`, [['p', ['p'], String.raw`assert "あたり" in __out__, "p は apple に入っている"`],
      ['z', ['z'], String.raw`assert "はずれ" in __out__, "z は apple に入っていない"`]],
    '«if guess in word:»',
    '1. «文字 in 文字列» で「入っているか」を True / False で調べられる\n2. «___» を «guess in word» にする'),
  E('d7-e2', '伏せ字', '単語 «cat» の文字を1つずつ調べて、«guess» と同じ文字はそのまま、違う文字は «_» にしたリストを作り、«_ a _» と表示しよう。',
    String.raw`word = "cat"
guess = "a"
display = []
for letter in word:
    if ___:
        display.append(letter)
    else:
        display.append("_")
print(" ".join(display))
`, String.raw`word = "cat"
guess = "a"
display = []
for letter in word:
    if letter == guess:
        display.append(letter)
    else:
        display.append("_")
print(" ".join(display))
`, [['_ a _', null, String.raw`assert "_ a _" in __out__, f"期待: _ a _（表示: {__out__.strip()}）"`]],
    '«if letter == guess:»',
    '1. for で «c»→«a»→«t» と1文字ずつ取り出す\n2. 取り出した文字が guess と**同じ**か比べる（比較は «==»）\n3. «" ".join(リスト)» で、間に空白を入れてつなげて表示'),
],
8: [
  E('d8-e1', '名前を受け取る関数', '引数 «name» を受け取って «こんにちは、たろうさん» と表示する関数 «greet(name)» を作ろう。下の2行の呼び出しはそのまま使います。',
    String.raw`def greet(name):
    ___

greet("たろう")
greet("はなこ")
`, String.raw`def greet(name):
    print(f"こんにちは、{name}さん")

greet("たろう")
greet("はなこ")
`, [['2人', null, String.raw`assert __lines__ == ["こんにちは、たろうさん", "こんにちは、はなこさん"], f"表示された行: {__lines__}"`]],
    '«print(f"こんにちは、{name}さん")»',
    '1. «greet("たろう")» と呼ぶと、関数の中では «name» が "たろう" になる\n2. f文字列で «{name}» を埋め込む'),
  E('d8-e2', '長方形の面積', '横 «width» と縦 «height» を受け取り、面積を表示する関数 «area()» を作ろう。\n\n«area(3, 4)» は «12»、«area(height=5, width=2)» は «10» と表示されます。',
    String.raw`def area(width, height):
    ___

area(3, 4)
area(height=5, width=2)
`, String.raw`def area(width, height):
    print(width * height)

area(3, 4)
area(height=5, width=2)
`, [['12 と 10', null, String.raw`assert __lines__ == ["12", "10"], f"表示された行: {__lines__}"`]],
    '«print(width * height)»',
    '1. 面積 ＝ 横 × 縦\n2. «height=5, width=2» のように名前を付けて渡すと、順番が逆でも正しく入る（キーワード引数）'),
],
9: [
  E('d9-e1', '値段表（辞書）', '辞書 «prices» から «バナナ» の値段を表示し、«"みかん": 60» を追加してから、品数を表示しよう。\n\n表示は2行：\n```\n90\n3\n```',
    String.raw`prices = {"りんご": 120, "バナナ": 90}
print(prices[___])
prices[___] = 60
print(len(prices))
`, String.raw`prices = {"りんご": 120, "バナナ": 90}
print(prices["バナナ"])
prices["みかん"] = 60
print(len(prices))
`, [['2行', null, String.raw`assert __lines__ == ["90", "3"], f"表示された行: {__lines__}"`]],
    '«prices["バナナ"]» で取り出し、«prices["みかん"] = 60» で追加',
    '1. 辞書は «辞書[キー]» で値を取り出す\n2. «辞書[新しいキー] = 値» で追加\n3. キーは文字列なのでクォートで囲む'),
  E('d9-e2', '成績を一覧表示', '辞書 «scores» をループして、«たろう: 80点» のように1人1行で表示しよう。',
    String.raw`scores = {"たろう": 80, "はなこ": 95}
for name, score in scores.___():
    print(f"{name}: {score}点")
`, String.raw`scores = {"たろう": 80, "はなこ": 95}
for name, score in scores.items():
    print(f"{name}: {score}点")
`, [['2人', null, String.raw`assert __lines__ == ["たろう: 80点", "はなこ: 95点"], f"表示された行: {__lines__}"`]],
    '«scores.items()» でキーと値の組を取り出せます',
    '1. «.items()» は (キー, 値) の組を順に返す\n2. «for name, score in ...» で2つの変数に分けて受け取る'),
],
10: [
  E('d10-e1', '2倍にする関数', '数 «n» を受け取って、2倍した値を **return で返す** 関数 «double(n)» を作ろう。',
    String.raw`def double(n):
    ___

print(double(4))
`, String.raw`def double(n):
    return n * 2

print(double(4))
`, [['double(4)', null, String.raw`assert double(4) == 8, f"double(4) は 8 のはず（{double(4)} が返った）"
assert double(0) == 0 and double(-3) == -6, "どんな数でも2倍を返そう"`]],
    '«return n * 2»',
    '1. print ではなく «return» で値を**返す**\n2. 返した値は、呼び出した側で «print(double(4))» のように使える'),
  E('d10-e2', '大人かどうか', '年齢 «age» が 18 以上なら «True»、そうでなければ «False» を返す関数 «is_adult(age)» を作ろう。',
    String.raw`def is_adult(age):
    ___

print(is_adult(20))
print(is_adult(16))
`, String.raw`def is_adult(age):
    return age >= 18

print(is_adult(20))
print(is_adult(16))
`, [['判定', null, String.raw`assert is_adult(20) is True and is_adult(18) is True, "18歳以上は True"
assert is_adult(16) is False, "17歳以下は False"`]],
    '«return age >= 18»（比較の結果そのものが True / False）',
    '1. «age >= 18» は True か False になる式\n2. if を使わずに、その式をそのまま return できる'),
],
11: [
  E('d11-e1', '手札の合計', 'カードのリストを受け取って、その合計を返す関数 «total(cards)» を作ろう。',
    String.raw`def total(cards):
    ___

print(total([10, 7]))
`, String.raw`def total(cards):
    return sum(cards)

print(total([10, 7]))
`, [['合計', null, String.raw`assert total([10, 7]) == 17, "total([10, 7]) は 17"
assert total([11, 5, 3]) == 19, "total([11, 5, 3]) は 19"`]],
    '«return sum(cards)»',
    '1. «sum(リスト)» でリストの数を全部足せる\n2. その結果を return する'),
  E('d11-e2', 'バーストしたか', '点数 «score» が 21 より大きければ «"バースト"»、そうでなければ «"セーフ"» を返す関数 «judge(score)» を作ろう。',
    String.raw`def judge(score):
    if ___:
        return "バースト"
    return "セーフ"

print(judge(25))
`, String.raw`def judge(score):
    if score > 21:
        return "バースト"
    return "セーフ"

print(judge(25))
`, [['判定', null, String.raw`assert judge(25) == "バースト", "25 はバースト"
assert judge(21) == "セーフ", "21 ちょうどはセーフ（「より大きい」は >）"
assert judge(15) == "セーフ", "15 はセーフ"`]],
    '«if score > 21:»',
    '1. 「21 より大きい」は «> 21»（21 は含まない）\n2. return した時点で関数は終わるので、else がなくても大丈夫'),
],
12: [
  E('d12-e1', '定数を使う', '定数 «MAX_LIVES» を使って、«残りライフ: 3» と表示する関数を完成させよう。',
    String.raw`MAX_LIVES = 3

def show_lives():
    print(f"残りライフ: {___}")

show_lives()
`, String.raw`MAX_LIVES = 3

def show_lives():
    print(f"残りライフ: {MAX_LIVES}")

show_lives()
`, [['表示', null, String.raw`assert "残りライフ: 3" in __out__, "期待: 残りライフ: 3"`]],
    '«{MAX_LIVES}»',
    '1. 関数の外（グローバル）で作った変数は、関数の中で**読む**ことはできる\n2. 変わらない値は大文字の名前にする（定数）のが習慣'),
  E('d12-e2', 'global を使わずに点数を増やす', '関数 «add_point(points)» は、受け取った点数に 1 を足して返します。これを3回使って «score» を 3 にしよう（«global» は使わない）。',
    String.raw`def add_point(points):
    return points + 1

score = 0
score = ___
score = ___
score = ___
print(score)
`, String.raw`def add_point(points):
    return points + 1

score = 0
score = add_point(score)
score = add_point(score)
score = add_point(score)
print(score)
`, [['3点', null, String.raw`assert score == 3, f"score は 3 のはず（{score}）"
assert "global" not in __code_src__, "global を使わずに書こう"`]],
    '«score = add_point(score)» を3回',
    '1. 関数に今の点数を渡して、返ってきた値で score を上書きする\n2. こうすると global なしで値を更新できる'),
],
13: [
  E('d13-e1', 'バグ修正：文字と数', '次のコードは «TypeError» になります。直して «合計: 10» と表示されるようにしよう。',
    String.raw`total = 10
print("合計: " + total)
`, String.raw`total = 10
print("合計: " + str(total))
`, [['表示', null, String.raw`assert "合計: 10" in __out__, "期待: 合計: 10"`]],
    '数値は «str(total)» で文字列にしてからつなげます（f文字列でもOK）',
    '1. ▶ 実行して、エラーメッセージを読む\n2. 「str と int は + でつなげない」という意味\n3. «str()» で変換するか «f"合計: {total}"» にする'),
  E('d13-e2', 'バグ修正：1つ足りない', '1 から 5 までの合計（15）を表示したいのに、10 と表示されます。直そう。',
    String.raw`total = 0
for i in range(1, 5):
    total += i
print(total)
`, String.raw`total = 0
for i in range(1, 6):
    total += i
print(total)
`, [['15', null, String.raw`assert __lines__ == ["15"], f"表示: {__lines__}（15 になるはず）"`]],
    '«range(1, 5)» は 1〜4。5 まで入れるには «range(1, 6)»',
    '1. ループの中に «print(i)» を入れて、i が何になっているか確かめる（print デバッグ）\n2. 5 が出てこないことに気づく\n3. range の終わりを 1 増やす'),
],
14: [
  E('d14-e1', 'フォロワーが多いのは？', '2人のうち、フォロワー数（«"followers"»）が多い人の名前を表示しよう。',
    String.raw`a = {"name": "ねこ太郎", "followers": 300}
b = {"name": "いぬ花子", "followers": 500}
if a["followers"] > ___:
    print(a["name"])
else:
    print(___)
`, String.raw`a = {"name": "ねこ太郎", "followers": 300}
b = {"name": "いぬ花子", "followers": 500}
if a["followers"] > b["followers"]:
    print(a["name"])
else:
    print(b["name"])
`, [['いぬ花子', null, String.raw`assert __lines__ == ["いぬ花子"], f"表示: {__lines__}"`]],
    '«b["followers"]» と «b["name"]»',
    '1. 辞書から値を取り出すには «辞書["キー"]»\n2. a と b のフォロワー数を比べる\n3. 多い方の «"name"» を表示'),
  E('d14-e2', '答え合わせの関数', '«guess» が «"a"» なら「a の方が多い」、«"b"» なら「b の方が多い」という予想です。予想が当たっていれば «True» を返す関数 «check(a, b, guess)» を完成させよう。',
    String.raw`def check(a, b, guess):
    if a > b:
        return guess == "a"
    else:
        return ___

print(check(300, 500, "b"))
`, String.raw`def check(a, b, guess):
    if a > b:
        return guess == "a"
    else:
        return guess == "b"

print(check(300, 500, "b"))
`, [['判定', null, String.raw`assert check(300, 500, "b") is True, "300 < 500 で b と予想 → True"
assert check(300, 500, "a") is False, "300 < 500 で a と予想 → False"
assert check(900, 100, "a") is True, "900 > 100 で a と予想 → True"`]],
    '«return guess == "b"»',
    '1. a > b なら正解は "a"\n2. そうでなければ正解は "b"\n3. 予想と正解が同じかを «==» で比べて返す'),
],
15: [
  E('d15-e1', '在庫はある？', '商品名を受け取り、在庫が 1 個以上なら «True» を返す関数 «can_buy(item)» を作ろう。',
    String.raw`stock = {"お茶": 3, "コーラ": 0}

def can_buy(item):
    ___

print(can_buy("お茶"))
`, String.raw`stock = {"お茶": 3, "コーラ": 0}

def can_buy(item):
    return stock[item] > 0

print(can_buy("お茶"))
`, [['判定', null, String.raw`assert can_buy("お茶") is True, "お茶は3個ある → True"
assert can_buy("コーラ") is False, "コーラは0個 → False"`]],
    '«return stock[item] > 0»',
    '1. «stock[item]» で在庫の数が取れる\n2. それが 0 より大きいかを返す'),
  E('d15-e2', 'おつりの計算', '130 円のジュースを買います。払った金額を入力してもらい、«おつりは 370 円» のように表示しよう。',
    String.raw`price = 130
paid = int(input("いくら払う？ "))
# おつりを計算して表示しよう
`, String.raw`price = 130
paid = int(input("いくら払う？ "))
print(f"おつりは {paid - price} 円")
`, [['500円', ['500'], String.raw`assert "おつりは 370 円" in __out__, "500円払うとおつりは 370 円"`],
      ['1000円', ['1000'], String.raw`assert "おつりは 870 円" in __out__, "1000円払うとおつりは 870 円"`]],
    '«print(f"おつりは {paid - price} 円")»',
    '1. おつり ＝ 払った金額 − 値段\n2. f文字列の «{ }» の中には計算式も書ける'),
],
16: [
  E('d16-e1', '文字列のメソッド', '文字列 «text» を**大文字**にして表示し、次の行に «"o"» が何個あるかを表示しよう。\n\n```\nHELLO PYTHON\n2\n```',
    String.raw`text = "hello python"
print(text.___())
print(text.count(___))
`, String.raw`text = "hello python"
print(text.upper())
print(text.count("o"))
`, [['2行', null, String.raw`assert __lines__ == ["HELLO PYTHON", "2"], f"表示された行: {__lines__}"`]],
    '«text.upper()» と «text.count("o")»',
    '1. 文字列はオブジェクトで、便利なメソッド（命令）を持っている\n2. «.upper()» は大文字にしたものを返す\n3. «.count("o")» は "o" の個数を返す'),
  E('d16-e2', 'クリスマスまで何日？', '«date» オブジェクトを使って、12月1日から12月25日まで何日あるかを表示しよう（«24» と表示されます）。',
    String.raw`from datetime import date
start = date(2026, 12, 1)
xmas = date(2026, 12, ___)
diff = xmas - start
print(diff.___)
`, String.raw`from datetime import date
start = date(2026, 12, 1)
xmas = date(2026, 12, 25)
diff = xmas - start
print(diff.days)
`, [['24日', null, String.raw`assert __lines__ == ["24"], f"表示: {__lines__}"`]],
    '«date(2026, 12, 25)» と «diff.days»',
    '1. «date(年, 月, 日)» で日付のオブジェクトを作る\n2. 日付どうしの引き算で「差」のオブジェクトができる\n3. その «.days» 属性が日数'),
],
17: [
  E('d17-e1', '犬のクラス', 'クラス «Dog» を完成させよう。«__init__» で名前を «self.name» に保存し、«bark()» で «ポチ: ワン！» のように表示します。',
    String.raw`class Dog:
    def __init__(self, name):
        self.name = ___

    def bark(self):
        print(f"{self.name}: ワン！")

pochi = Dog("ポチ")
pochi.bark()
`, String.raw`class Dog:
    def __init__(self, name):
        self.name = name

    def bark(self):
        print(f"{self.name}: ワン！")

pochi = Dog("ポチ")
pochi.bark()
`, [['ポチ', null, String.raw`assert "ポチ: ワン！" in __out__, "期待: ポチ: ワン！"
d = Dog("シロ")
assert d.name == "シロ", "Dog(\"シロ\") の name は シロ"`]],
    '«self.name = name»',
    '1. «Dog("ポチ")» と作ると、«__init__» の «name» に "ポチ" が入る\n2. それを «self.name» に保存すると、他のメソッドからも使える'),
  E('d17-e2', 'カウンター', '«up()» を呼ぶたびに «count» が 1 増えるクラス «Counter» を作ろう。最初の «count» は 0。',
    String.raw`class Counter:
    def __init__(self):
        self.count = 0

    def up(self):
        ___

c = Counter()
c.up()
c.up()
c.up()
print(c.count)
`, String.raw`class Counter:
    def __init__(self):
        self.count = 0

    def up(self):
        self.count += 1

c = Counter()
c.up()
c.up()
c.up()
print(c.count)
`, [['3回', null, String.raw`assert __lines__ == ["3"], f"表示: {__lines__}"
k = Counter(); k.up(); k.up()
assert k.count == 2, "up() を2回で count は 2"`]],
    '«self.count += 1»',
    '1. オブジェクトの値は «self.属性» で読み書きする\n2. «count += 1» だけだと関数の中の変数になってしまう。«self.» を忘れずに'),
],
18: [
  E('d18-e1', '正方形を描く', '1辺 100 の正方形を描こう。«for» で4回、«forward(100)» と «left(90)» をくり返します。',
    String.raw`from turtle import Turtle
t = Turtle()
for _ in range(___):
    t.forward(100)
    t.left(___)
`, String.raw`from turtle import Turtle
t = Turtle()
for _ in range(4):
    t.forward(100)
    t.left(90)
`, [['正方形', null, String.raw`import math
lines = [op for op in __turtle__ if op[0] == "l"]
assert len(lines) == 4, f"線が {len(lines)} 本（正方形なら4本）"
assert all(abs(math.hypot(op[3]-op[1], op[4]-op[2]) - 100) < 0.01 for op in lines), "1辺の長さは 100"
assert abs(lines[-1][3]) < 0.01 and abs(lines[-1][4]) < 0.01, "最後にスタート地点に戻ってくるはず（角度は 90）"`]],
    '«range(4)» と «left(90)»',
    '1. 正方形は「進む → 90度曲がる」を4回\n2. 4回くり返すのは «range(4)»'),
  E('d18-e2', '赤い三角形', '色を «"red"» にして、1辺 100 の正三角形を描こう（3回くり返し、120 度ずつ曲がる）。',
    String.raw`from turtle import Turtle
t = Turtle()
t.color(___)
for _ in range(3):
    t.forward(100)
    t.left(___)
`, String.raw`from turtle import Turtle
t = Turtle()
t.color("red")
for _ in range(3):
    t.forward(100)
    t.left(120)
`, [['三角形', null, String.raw`lines = [op for op in __turtle__ if op[0] == "l"]
assert len(lines) == 3, f"線が {len(lines)} 本（三角形なら3本）"
assert all(op[5] == "red" for op in lines), "色を \"red\" にしよう"
assert abs(lines[-1][3]) < 0.01 and abs(lines[-1][4]) < 0.01, "スタート地点に戻ってくるはず（正三角形は 120 度ずつ曲がる）"`]],
    '«t.color("red")»、曲がる角度は «120»',
    '1. «color("red")» で線の色が赤になる\n2. 1周 360 度 ÷ 3 ＝ 120 度ずつ曲がる'),
],
19: [
  E('d19-e1', 'それぞれの位置', '同じクラス «Runner» から2人を作り、それぞれ別に進ませよう。«a» は 3 と 2、«b» は 5 進むので、«5 5» と表示されます。',
    String.raw`class Runner:
    def __init__(self, name):
        self.name = name
        self.pos = 0

    def move(self, steps):
        self.pos += steps

a = Runner("あか")
b = Runner("あお")
a.move(3)
___
a.move(2)
print(a.pos, b.pos)
`, String.raw`class Runner:
    def __init__(self, name):
        self.name = name
        self.pos = 0

    def move(self, steps):
        self.pos += steps

a = Runner("あか")
b = Runner("あお")
a.move(3)
b.move(5)
a.move(2)
print(a.pos, b.pos)
`, [['5 5', null, String.raw`assert __lines__ == ["5 5"], f"表示: {__lines__}"`]],
    '«b.move(5)»',
    '1. a と b は同じ設計図から作った**別々の**オブジェクト\n2. «a.move()» は a の pos だけを変える\n3. b を 5 進めるには «b.move(5)»'),
  E('d19-e2', 'リストでたくさん作る', '«names» の色ごとに «Runner» を作ってリスト «racers» に入れ、人数と2番目の名前を表示しよう。\n\n```\n3\nあお\n```',
    String.raw`class Runner:
    def __init__(self, name):
        self.name = name

names = ["あか", "あお", "みどり"]
racers = []
for n in names:
    racers.append(___)
print(len(racers))
print(racers[1].name)
`, String.raw`class Runner:
    def __init__(self, name):
        self.name = name

names = ["あか", "あお", "みどり"]
racers = []
for n in names:
    racers.append(Runner(n))
print(len(racers))
print(racers[1].name)
`, [['3人', null, String.raw`assert __lines__ == ["3", "あお"], f"表示された行: {__lines__}"
assert all(isinstance(r, Runner) for r in racers), "racers には Runner オブジェクトを入れよう"`]],
    '«racers.append(Runner(n))»',
    '1. «Runner(n)» でオブジェクトを1つ作る\n2. それを «append()» でリストに入れる\n3. ループで3回くり返すと3人できる'),
],
20: [
  E('d20-e1', 'ヘビの体', 'ヘビの体を座標のリストで表します。頭（最初の要素）と、体の長さを表示しよう。\n\n```\n(0, 0)\n3\n```',
    String.raw`body = [(0, 0), (-20, 0), (-40, 0)]
head = body[___]
print(head)
print(___)
`, String.raw`body = [(0, 0), (-20, 0), (-40, 0)]
head = body[0]
print(head)
print(len(body))
`, [['2行', null, String.raw`assert __lines__ == ["(0, 0)", "3"], f"表示された行: {__lines__}"`]],
    '«body[0]» と «len(body)»',
    '1. «(x, y)» は「タプル」。座標をひとまとめにできる\n2. 頭はリストの最初 «[0]»\n3. 長さは «len()»'),
  E('d20-e2', 'ヘビを1歩進める', '頭を右に 20 進めた座標を先頭に入れ（«insert(0, ...)»）、しっぽ（最後）を消して（«pop()»）、体を表示しよう。\n\n```\n[(20, 0), (0, 0), (-20, 0)]\n```',
    String.raw`body = [(0, 0), (-20, 0), (-40, 0)]
x, y = body[0]
new_head = (x + 20, y)
body.insert(0, ___)
body.___()
print(body)
`, String.raw`body = [(0, 0), (-20, 0), (-40, 0)]
x, y = body[0]
new_head = (x + 20, y)
body.insert(0, new_head)
body.pop()
print(body)
`, [['移動', null, String.raw`assert body == [(20, 0), (0, 0), (-20, 0)], f"body: {body}"`]],
    '«body.insert(0, new_head)» と «body.pop()»',
    '1. 新しい頭を先頭（番号 0）に入れる\n2. しっぽを1つ消すと、長さは同じまま1歩進んだことになる\n3. «pop()» は最後の要素を取り除く'),
],
21: [
  E('d21-e1', 'スライス', 'スライスを使って、リスト «nums» の**2番目と3番目**、次に**逆順**を表示しよう。\n\n```\n[20, 30]\n[50, 40, 30, 20, 10]\n```',
    String.raw`nums = [10, 20, 30, 40, 50]
print(nums[1:___])
print(nums[::___])
`, String.raw`nums = [10, 20, 30, 40, 50]
print(nums[1:3])
print(nums[::-1])
`, [['2行', null, String.raw`assert __lines__ == ["[20, 30]", "[50, 40, 30, 20, 10]"], f"表示された行: {__lines__}"`]],
    '«nums[1:3]» と «nums[::-1]»',
    '1. «[始め:終わり]» の終わりは含まない → 1番と2番（2番目と3番目の要素）\n2. «[::-1]» は「後ろから1つずつ」＝逆順'),
  E('d21-e2', '継承', 'クラス «Animal» を**継承**して «Cat» を作り、«speak()» が «"ニャー"» を返すようにしよう。«name» は親クラスの «__init__» が用意してくれます。',
    String.raw`class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Cat(___):
    def speak(self):
        return ___

tama = Cat("タマ")
print(tama.name, tama.speak())
`, String.raw`class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Cat(Animal):
    def speak(self):
        return "ニャー"

tama = Cat("タマ")
print(tama.name, tama.speak())
`, [['タマ', null, String.raw`assert issubclass(Cat, Animal), "class Cat(Animal): と書いて継承しよう"
assert __lines__ == ["タマ ニャー"], f"表示: {__lines__}"`]],
    '«class Cat(Animal):» と «return "ニャー"»',
    '1. «class 子(親):» で親の機能を引きつぐ\n2. 同じ名前のメソッドを書くと、子の方で上書きできる（オーバーライド）'),
],
22: [
  E('d22-e1', 'ボールを動かす', 'ボールは1回ごとに x も y も 10 ずつ動きます。3回動かしたあとの位置を表示しよう（«30 30»）。',
    String.raw`x, y = 0, 0
dx, dy = 10, 10
for _ in range(3):
    x += ___
    y += ___
print(x, y)
`, String.raw`x, y = 0, 0
dx, dy = 10, 10
for _ in range(3):
    x += dx
    y += dy
print(x, y)
`, [['30 30', null, String.raw`assert __lines__ == ["30 30"], f"表示: {__lines__}"`]],
    '«x += dx»、«y += dy»',
    '1. dx, dy は「1回で進む量（速度）」\n2. 位置に速度を足すと、1回分動く'),
  E('d22-e2', '壁で跳ね返る', 'ボールの y 座標が 280 より外（«abs(y) > 280»）なら、縦の速度 «dy» の向きを逆にして返す関数 «bounce(y, dy)» を作ろう。',
    String.raw`def bounce(y, dy):
    if abs(y) > 280:
        return ___
    return dy

print(bounce(290, 10))
`, String.raw`def bounce(y, dy):
    if abs(y) > 280:
        return -dy
    return dy

print(bounce(290, 10))
`, [['跳ね返り', null, String.raw`assert bounce(290, 10) == -10, "上の壁を越えたら -10"
assert bounce(-285, -10) == 10, "下の壁を越えたら 10"
assert bounce(0, 10) == 10, "壁に当たっていなければそのまま"`]],
    '«return -dy»',
    '1. 向きを逆にする ＝ 符号を反対にする\n2. «-dy» で 10 は -10、-10 は 10 になる'),
],
23: [
  E('d23-e1', '車を全部動かす', 'リスト «cars» の車の x 座標を、すべて 10 ずつ減らそう（左に動かす）。',
    String.raw`cars = [100, 200, 300]
for i in range(len(cars)):
    cars[i] ___ 10
print(cars)
`, String.raw`cars = [100, 200, 300]
for i in range(len(cars)):
    cars[i] -= 10
print(cars)
`, [['移動', null, String.raw`assert cars == [90, 190, 290], f"cars: {cars}"`]],
    '«cars[i] -= 10»',
    '1. «range(len(cars))» で番号 0, 1, 2 を順に取り出す\n2. «cars[i]» をその場で書きかえる'),
  E('d23-e2', 'ぶつかった？', 'プレイヤー «(px, py)» と車 «(cx, cy)» の距離が、x も y も 20 未満なら «True» を返す関数 «hit()» を作ろう。',
    String.raw`def hit(px, py, cx, cy):
    return abs(px - cx) < 20 and ___

print(hit(0, 0, 10, 5))
`, String.raw`def hit(px, py, cx, cy):
    return abs(px - cx) < 20 and abs(py - cy) < 20

print(hit(0, 0, 10, 5))
`, [['判定', null, String.raw`assert hit(0, 0, 10, 5) is True, "近いので True"
assert hit(0, 0, 50, 0) is False, "x が 50 離れているので False"
assert hit(0, 0, 0, 30) is False, "y が 30 離れているので False"`]],
    '«abs(py - cy) < 20»',
    '1. «abs()» は絶対値（マイナスを取る）\n2. x の差と y の差の**両方**が 20 未満なら当たり → «and»'),
],
24: [
  E('d24-e1', 'メモを書いて読む', 'ファイル «memo.txt» に «こんにちは» と書き込み、そのファイルを読み込んで表示しよう。',
    String.raw`with open("memo.txt", "w") as f:
    f.write("こんにちは")

with open("memo.txt") as f:
    text = ___
print(text)
`, String.raw`with open("memo.txt", "w") as f:
    f.write("こんにちは")

with open("memo.txt") as f:
    text = f.read()
print(text)
`, [['読み込み', null, String.raw`assert __lines__ == ["こんにちは"], f"表示: {__lines__}"
assert "read" in __code_src__, "f.read() でファイルから読み込もう"`]],
    '«text = f.read()»',
    '1. «"w"» は書き込みモード、何も書かなければ読み込みモード\n2. «f.read()» でファイルの中身を全部読み込む\n3. «with» を使うと自動でファイルが閉じられる'),
  E('d24-e2', '行数を数える', '3行のファイルを作り、1行ずつ読み込んで行数を数え、«3» と表示しよう。',
    String.raw`with open("list.txt", "w") as f:
    f.write("りんご\nバナナ\nみかん\n")

count = 0
with open("list.txt") as f:
    for line in f:
        ___
print(count)
`, String.raw`with open("list.txt", "w") as f:
    f.write("りんご\nバナナ\nみかん\n")

count = 0
with open("list.txt") as f:
    for line in f:
        count += 1
print(count)
`, [['3行', null, String.raw`assert __lines__ == ["3"], f"表示: {__lines__}"`]],
    '«count += 1»',
    '1. «for line in f:» でファイルを1行ずつ取り出せる\n2. 1行ごとに count を 1 増やす'),
],
25: [
  E('d25-e1', 'CSV を読む', '«csv.reader» で CSV を読み、見出しの行を飛ばして名前だけを1行ずつ表示しよう。\n\n```\nたろう\nはなこ\n```',
    String.raw`import csv
with open("scores.csv", "w") as f:
    f.write("名前,点数\nたろう,80\nはなこ,95\n")

with open("scores.csv") as f:
    rows = list(csv.reader(f))
for row in rows[1:]:
    print(row[___])
`, String.raw`import csv
with open("scores.csv", "w") as f:
    f.write("名前,点数\nたろう,80\nはなこ,95\n")

with open("scores.csv") as f:
    rows = list(csv.reader(f))
for row in rows[1:]:
    print(row[0])
`, [['名前', null, String.raw`assert __lines__ == ["たろう", "はなこ"], f"表示された行: {__lines__}"`]],
    '«row[0]»（名前は1列目）',
    '1. «csv.reader» は1行を «["たろう", "80"]» のようなリストにする\n2. «rows[1:]» で見出しの行を飛ばす\n3. 名前は最初の列なので番号 0'),
  E('d25-e2', '平均点', '«csv.DictReader» で読み、«点数» の平均を «平均: 87.5» と表示しよう。',
    String.raw`import csv
with open("scores.csv", "w") as f:
    f.write("名前,点数\nたろう,80\nはなこ,95\n")

total = 0
count = 0
with open("scores.csv") as f:
    for row in csv.DictReader(f):
        total += int(row[___])
        count += 1
print(f"平均: {total / count}")
`, String.raw`import csv
with open("scores.csv", "w") as f:
    f.write("名前,点数\nたろう,80\nはなこ,95\n")

total = 0
count = 0
with open("scores.csv") as f:
    for row in csv.DictReader(f):
        total += int(row["点数"])
        count += 1
print(f"平均: {total / count}")
`, [['87.5', null, String.raw`assert "平均: 87.5" in __out__, "期待: 平均: 87.5"`]],
    '«row["点数"]»',
    '1. «DictReader» は1行を «{"名前": "たろう", "点数": "80"}» という辞書にする\n2. 値は文字列なので «int()» で数値に\n3. 平均 ＝ 合計 ÷ 人数'),
],
26: [
  E('d26-e1', '2乗のリスト', 'リスト内包表記で、1〜5 の2乗のリスト «squares» を作ろう（«[1, 4, 9, 16, 25]»）。',
    String.raw`squares = [___ for n in range(1, 6)]
print(squares)
`, String.raw`squares = [n * n for n in range(1, 6)]
print(squares)
`, [['2乗', null, String.raw`assert squares == [1, 4, 9, 16, 25], f"squares: {squares}"`]],
    '«[n * n for n in range(1, 6)]»',
    '1. 内包表記は «[作りたい値 for 変数 in くり返すもの]»\n2. 作りたい値は「n の2乗」＝ «n * n»（«n ** 2» でもOK）'),
  E('d26-e2', '偶数だけ取り出す', 'リスト内包表記で、«nums» から**偶数だけ**を集めたリスト «evens» を作ろう。',
    String.raw`nums = [1, 2, 3, 4, 5, 6]
evens = [n for n in nums if ___]
print(evens)
`, String.raw`nums = [1, 2, 3, 4, 5, 6]
evens = [n for n in nums if n % 2 == 0]
print(evens)
`, [['偶数', null, String.raw`assert evens == [2, 4, 6], f"evens: {evens}"`]],
    '«if n % 2 == 0»',
    '1. 後ろに «if 条件» を付けると、条件に合うものだけが残る\n2. 偶数は「2 で割った余りが 0」→ «n % 2 == 0»'),
],
27: [
  E('d27-e1', 'デフォルト値', '«greeting» を省略したときは «"こんにちは"» になるように、関数 «greet()» を完成させよう。',
    String.raw`def greet(name, greeting=___):
    return f"{greeting}、{name}さん"

print(greet("たろう"))
print(greet("はなこ", "おはよう"))
`, String.raw`def greet(name, greeting="こんにちは"):
    return f"{greeting}、{name}さん"

print(greet("たろう"))
print(greet("はなこ", "おはよう"))
`, [['あいさつ', null, String.raw`assert greet("たろう") == "こんにちは、たろうさん", "省略したら「こんにちは」"
assert greet("はなこ", "おはよう") == "おはよう、はなこさん", "渡したらその言葉"`]],
    '«greeting="こんにちは"»',
    '1. «引数=値» と書くと、省略されたときの値（デフォルト値）になる\n2. 渡されたときは、渡された値が優先される'),
  E('d27-e2', 'いくつでも足す', '«*nums» を使って、いくつ渡しても合計を返す関数 «total()» を作ろう。',
    String.raw`def total(*nums):
    ___

print(total(1, 2, 3))
`, String.raw`def total(*nums):
    return sum(nums)

print(total(1, 2, 3))
`, [['合計', null, String.raw`assert total(1, 2, 3) == 6, "total(1, 2, 3) は 6"
assert total(5) == 5, "total(5) は 5"
assert total() == 0, "何も渡さなければ 0"`]],
    '«return sum(nums)»',
    '1. «*nums» と書くと、渡した値が全部タプル «(1, 2, 3)» にまとまる\n2. タプルも «sum()» で合計できる'),
],
28: [
  E('d28-e1', '秒を分と秒に', '秒数を入力してもらい、«divmod()» で «2分5秒» のように表示しよう。',
    String.raw`sec = int(input("秒数は？ "))
m, s = divmod(sec, ___)
print(f"{m}分{s}秒")
`, String.raw`sec = int(input("秒数は？ "))
m, s = divmod(sec, 60)
print(f"{m}分{s}秒")
`, [['125秒', ['125'], String.raw`assert "2分5秒" in __out__, "125秒は 2分5秒"`],
      ['60秒', ['60'], String.raw`assert "1分0秒" in __out__, "60秒は 1分0秒"`]],
    '«divmod(sec, 60)»',
    '1. «divmod(a, b)» は「a ÷ b の商と余り」を同時に返す\n2. 1分 ＝ 60秒 なので 60 で割る'),
  E('d28-e2', '25分後は何時？', '9時ちょうどから 25 分後の時刻を «09:25» の形で表示しよう。',
    String.raw`from datetime import datetime, timedelta
start = datetime(2026, 1, 1, 9, 0)
end = start + timedelta(minutes=___)
print(end.strftime("%H:%M"))
`, String.raw`from datetime import datetime, timedelta
start = datetime(2026, 1, 1, 9, 0)
end = start + timedelta(minutes=25)
print(end.strftime("%H:%M"))
`, [['09:25', null, String.raw`assert __lines__ == ["09:25"], f"表示: {__lines__}"`]],
    '«timedelta(minutes=25)»',
    '1. «timedelta» は「時間の長さ」\n2. 時刻に足すと、その分あとの時刻になる\n3. «strftime("%H:%M")» で「時:分」の文字にする'),
],
29: [
  E('d29-e1', '数字じゃなかったら', '入力を «int()» で数値にします。数字でなければ «ValueError» になるので、«except» で受け止めて «数字ではありません» と表示しよう。',
    String.raw`text = input("数を入力: ")
try:
    n = int(text)
    print(f"{n} を受け取りました")
except ___:
    print("数字ではありません")
`, String.raw`text = input("数を入力: ")
try:
    n = int(text)
    print(f"{n} を受け取りました")
except ValueError:
    print("数字ではありません")
`, [['12', ['12'], String.raw`assert "12 を受け取りました" in __out__, "数字ならそのまま受け取る"`],
      ['abc', ['abc'], String.raw`assert "数字ではありません" in __out__, "abc は数字ではありません"`]],
    '«except ValueError:»',
    '1. «try:» の中でエラーが起きると、«except» に飛ぶ\n2. «int("abc")» で起きるエラーの名前は «ValueError»'),
  E('d29-e2', '0で割らない', '割り算の結果を返す関数 «safe_div(a, b)» を作ろう。0 で割ろうとしたら（«ZeroDivisionError»）«None» を返します。',
    String.raw`def safe_div(a, b):
    try:
        return a / b
    except ___:
        return None

print(safe_div(10, 2))
`, String.raw`def safe_div(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None

print(safe_div(10, 2))
`, [['割り算', null, String.raw`assert safe_div(10, 2) == 5, "10 / 2 は 5"
assert safe_div(1, 0) is None, "0 で割ったら None"`]],
    '«except ZeroDivisionError:»',
    '1. 0 で割ると «ZeroDivisionError» が起きる\n2. それを except で受け止めて None を返す'),
],
30: [
  E('d30-e1', 'JSON を読む', 'JSON の文字列を «json.loads()» で辞書に変えて、名前を表示しよう。',
    String.raw`import json
text = '{"name": "たろう", "age": 16}'
data = json.___(text)
print(data["name"])
`, String.raw`import json
text = '{"name": "たろう", "age": 16}'
data = json.loads(text)
print(data["name"])
`, [['たろう', null, String.raw`assert __lines__ == ["たろう"], f"表示: {__lines__}"`]],
    '«json.loads(text)»',
    '1. JSON はデータを文字で表す書き方\n2. «json.loads(文字列)» で Python の辞書になる\n3. あとは «data["name"]» で取り出せる'),
  E('d30-e2', 'JSON で保存して読む', '辞書をファイル «data.json» に «json.dump()» で保存し、«json.load()» で読み込んで、«score» を表示しよう（«80»）。',
    String.raw`import json
user = {"name": "はなこ", "score": 80}
with open("data.json", "w") as f:
    json.dump(___, f)

with open("data.json") as f:
    loaded = json.___(f)
print(loaded["score"])
`, String.raw`import json
user = {"name": "はなこ", "score": 80}
with open("data.json", "w") as f:
    json.dump(user, f)

with open("data.json") as f:
    loaded = json.load(f)
print(loaded["score"])
`, [['80', null, String.raw`assert __lines__ == ["80"], f"表示: {__lines__}"
assert "json.load" in __code_src__, "json.load() でファイルから読み込もう"`]],
    '«json.dump(user, f)» と «json.load(f)»',
    '1. «dump» は保存（辞書 → ファイル）、«load» は読み込み（ファイル → 辞書）\n2. «s» の付いた «dumps / loads» は文字列用'),
],
};
