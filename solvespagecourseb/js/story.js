/* ===== シナリオ ===== */
/* story.html?id=1 〜 7 で、表示するシナリオが切り替わる。id の指定がない・範囲外のときは 1 */
/* who:'私' → 名前が表示される / who:'' → 名前なし（地の文） */
const SCENARIOS = {
  1: {
    start: { who: '', t: '私たちはまず、井筒屋の周囲を探してみることにした。', next: 'a' },
    a: { who: '私', t: '「井筒屋の敷地内も綺麗な菊で彩られていますね。ですが、立ち立った場所の周辺には落ちていなさそうです」', next: 'b' },
    b: { who: 'なりくん', t: '「クンクン……！ 敷地内には見当たらないぞ！」', next: 'c' },
    c: { who: '女性', t: '「ここにはなさそうですね……。では、次に立ち寄った『ポケットパーク』に向かってみましょう」', next: 'end' }
  },
  2: {
    start: { who: '', t: '私たちは憩いの場である「ポケットパーク」に到着した。', next: 'a' },
    a: { who: '私', t: '「ここは綺麗な菊の花がたくさん飾られていますね。ベンチに腰掛けて休憩されたとおっしゃっていましたね」', next: 'b' },
    b: { who: 'なりくん', t: '「クンクン……！ 菊のお花もいいにおいだけど、キーホルダーはどこなんだぞ？」', next: 'c' },
    c: { who: '女性', t: '「お茶を飲んだときに落としたかも……。鉢植えの周りも探してみますね」', next: 'd' },
    d: { who: '', t: '三人はベンチや菊の花壇の周りを細かく調べたが、見当たらなかった。', next: 'e' },
    e: { who: '女性', t: '「ここにも無さそうですね。次は『ほんまや』に向かってみましょう」', next: 'end' }
  },
  3: {
    start: { who: '', t: '続いて、名物のとうふ豚まんやお土産品で有名な「ほんまや」の前にやってきた。', next: 'a' },
    a: { who: 'なりくん', t: '「クンクン！ 美味しそうなとうふ豚まんのにおいがするぞ！ 食べてみたいんだぞ！」', next: 'b' },
    b: { who: '私', t: '「こらこら、仕事中ですよ。……お店の方に確認しましたが、落とし物は届いていないようですね」', next: 'c' },
    c: { who: '女性', t: '「そうですか……ここでもなかったんですね。次は『笠間稲荷神社駐車場大型車御祓所』へ行ってみましょう」', next: 'd' }
  },
  4: {
    start: { who: '', t: '「笠間稲荷神社駐車場 大型車御祓所」の近くまで移動してきた。', next: 'a' },
    a: { who: '私', t: '「ここは大型車などのご祈祷をする場所ですが、ここにも立ち寄られたのですね」', next: 'b' },
    b: { who: '女性', t: '「菊まつりツアーの大きな観光バスがお祓いを受けているのを眺めていたんです。でも……落ちていませんね」', next: 'c' },
    c: { who: 'なりくん', t: '「見通しも良い場所だし、ここにはなさそうだぞ！」', next: 'd' },
    d: { who: '女性', t: '「そうですね。では、次は参道にある『常夜灯』に向かってみましょう」', next: 'end' }
  },
  5: {
    start: { who: '', t: '鮮やかな菊の花で彩られた参道を進み、立派な「常夜灯」の前にやってきた。', next: 'a' },
    a: { who: '女性', t: '「常夜灯と菊の飾りが美しかったので、近くでスマホを出して写真を撮ったんです」', next: 'b' },
    b: { who: '私', t: '「スマホを取り出した際に一緒に落ちた可能性がありますね」', next: 'c' },
    c: { who: 'なりくん', t: '「石畳や菊の鉢植えの影もしっかりチェックするんだぞ！」', next: 'd' },
    d: { who: '', t: '台座や飾り付けの周りを念入りに捜索したものの、手がかりは得られなかった。', next: 'e' },
    e: { who: '女性', t: '「ここにも見当たりませんね……。次は神社の奥にある『狐塚』に向かってみましょう」', next: 'end' }
  },
  6: {
    start: { who: '', t: '神社の奥深くに位置する「狐塚」へとやってきた。', next: 'a' },
    a: { who: 'なりくん', t: '「うわあ、たくさんの仲間たちも菊の花で綺麗におめかししてるぞ！」', next: 'b' },
    b: { who: '女性', t: '「すごく神秘的な場所でしたので、ここでお参りをしました」', next: 'c' },
    c: { who: '私', t: '「お稲荷様のお使いが持っていった……というわけでもなさそうですが、ここにも見当たりませんね」', next: 'd' },
    d: { who: '女性', t: '「一体どこで落としてしまったのかしら……。最後に向かったスポットが『瑞鳳閣』なんです」', next: 'end' }
  },
  7: {
    start: { who: '', t: '見事な菊人形が展示されている最後のスポット「瑞鳳閣」の前にやってきた。', next: 'a' },
    a: { who: '女性', t: '「これで今日立ち寄った場所は全部です。ここにも無いとなると、一体どこへ……」', next: 'b' },
    b: { who: '', t: '――プルルルッ、と私のスマートフォンが鳴り響いた。', next: 'c' },
    c: { who: '私', t: '「失礼、電話ですね。……はい、私です。……えっ、本当ですか！ 分かりました、ありがとうございます」', next: 'd' },
    d: { who: 'なりくん', t: '「井筒屋さんから電話だぞ？ 何て言ってたんだぞ！？」', next: 'e' },
    e: { who: '私', t: '「朗報だよ。館内の2階にキーホルダーが落ちていたそうだ」', next: 'f' },
    f: { who: '女性', t: '「本当ですか！？ 井筒屋にあったんですね……！ お二人とも、菊まつりで賑わう中、最後まで一緒にお付き合いくださって本当にありがとうございました！」', next: 'g' },
    g: { who: '女性', t: '「実は見つかったら、お礼としてお二人にそのキーホルダーをプレゼントしようと決めていたんです。さあ、井筒屋へ取りに行きましょう！」', next: 'h' },
    h: { who: 'なりくん', t: '「えっ！ 僕たちにくれるんだぞ！？ やったー、最高の菊まつりの思い出になるぞ！」', next: 'i' },
    i: { who: '私', t: '「ありがとうございます、大切にしますね。では、さっそく井筒屋へ戻りましょう！」', next: 'j' },
    j: { who: '', t: '『かさま歴史交流館井筒屋2階』でキーホルダーを貰おう！アンケートに回答頂ける場合は「NEXT」を押してください。', next: 'end' }
  },
};

// URL の ?id= を読む。1〜7 以外・指定なしのときは 1
const storyId = new URLSearchParams(location.search).get('id');
const normalizedStoryId = SCENARIOS[storyId] ? storyId : '1';
const S = SCENARIOS[normalizedStoryId];

// 1文字が出る間隔（ミリ秒）。小さいほど速い
const TEXT_SPEED = 50;
const SURVEY_URL = 'https://forms.gle/xVuuxdSQb7Z5uj3D8';

const $ = id => document.getElementById(id);
const background = document.querySelector('.bg');
const hero = document.querySelector('.hero');
const nari = document.querySelector('.nari');
const client = document.querySelector('.client');

background.style.backgroundImage =
  `url("images/bg${normalizedStoryId}.webp"), url("images/bg.webp")`;

let cur = 'start';   // 今表示している行
let trail = [];      // 戻るための履歴
let raf = null;
let count = 0;       // 表示した文字数（小数）
let last = null;     // 前のフレームの時刻
let ready = false;   // 画像の読み込みが終わったか
let typing = false;
let full = '';

// 次の行があるか（'end' のように定義されていない行は「最後」とみなす）
function hasNext(id) {
  return !!S[S[id].next];
}

function isSurveyStep() {
  return normalizedStoryId === '7' && cur === 'j';
}

function renderColoredText(element, text, quoted = false) {
  element.textContent = '';
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (character !== '『' && character !== '』') continue;

    if (i > start) {
      const span = document.createElement('span');
      span.className = quoted ? 'quoted' : '';
      span.textContent = text.slice(start, i);
      element.appendChild(span);
    }

    const quote = document.createElement('span');
    quote.className = 'quoted';
    quote.textContent = character;
    element.appendChild(quote);
    quoted = character === '『';
    start = i + 1;
  }

  if (start < text.length) {
    const span = document.createElement('span');
    span.className = quoted ? 'quoted' : '';
    span.textContent = text.slice(start);
    element.appendChild(span);
  }
}

// n文字目まで表示する（残りは見えない状態で場所だけ確保する）
function render(n) {
  const shown = full.slice(0, n);
  renderColoredText($('shown'), shown);
  renderColoredText($('hidden'), full.slice(n), (shown.match(/『/g) || []).length > (shown.match(/』/g) || []).length);
}

// フレームごとに少しずつ文字を増やす
// 1フレームで進める時間は最大50msまでにして、一瞬止まっても一気に出ないようにする
function tick(now) {
  if (last === null) last = now;
  const dt = Math.min(now - last, 50);
  last = now;
  count += dt / TEXT_SPEED;

  if (count >= full.length) {
    done();
    return;
  }
  render(Math.floor(count));
  raf = requestAnimationFrame(tick);
}

// 1行を表示する（instant=true なら文字送りなしで全文表示）
function show(id, instant = false) {
  cur = id;
  const s = S[id];

  $('name').style.display = s.who ? 'block' : 'none';
  $('name').textContent = s.who || '';

  // 話者が喋るときは大きく、それ以外は小さく薄くする
  const nariSpeaking = s.who === 'なりくん';
  const heroSpeaking = s.who === '私';
  const clientSpeaking = s.who === '女性';

  hero.classList.toggle('speaking', heroSpeaking);
  hero.classList.toggle('narrator', !heroSpeaking);
  if (nari) {
    nari.classList.toggle('speaking', nariSpeaking);
    nari.classList.toggle('narrator', !nariSpeaking);
  }
  if (client) {
    client.classList.toggle('speaking', clientSpeaking);
    client.classList.toggle('narrator', !clientSpeaking);
  }
  $('forward').classList.remove('ready');

  full = s.t;
  cancelAnimationFrame(raf);

  if (instant) {
    done();
  } else {
    typing = true;
    render(0);
    count = 0;
    last = null;
    raf = requestAnimationFrame(tick);
  }
  updateButtons();
}

// 文字送りを完了させる
function done() {
  cancelAnimationFrame(raf);
  typing = false;
  render(full.length);
  if (hasNext(cur) || isSurveyStep()) $('forward').classList.add('ready');
}

// 進む
function forward() {
  if (!ready) return;
  if (typing) { done(); return; }
  if (isSurveyStep()) {
    location.href = SURVEY_URL;
    return;
  }
  if (hasNext(cur)) {
    const next = S[cur].next;
    trail.push(cur);
    show(next);
  }
}

// 戻る
function back() {
  if (!ready) return;
  if (trail.length === 0) return;
  show(trail.pop(), true);
}

// ボタンの有効・無効
function updateButtons() {
  $('back').disabled = trail.length === 0;
  $('forward').disabled = !hasNext(cur) && !isSurveyStep();
}

// 最初から
function restart() {
  if (!ready) return;
  trail = [];
  show('start');
}

// ボタン
$('forward').addEventListener('click', forward);
$('back').addEventListener('click', back);
$('restart').addEventListener('click', restart);

// 背景・立ち絵などの画像を読み込んでから始める（読み込み中のカクつきで文字が止まらないように）
function loadImages() {
  const backgrounds = ['images/bg.webp', `images/bg${normalizedStoryId}.webp`]
    .map(src => {
      const image = new Image();
      image.src = src;
      return image;
    });
  const list = [...backgrounds, ...document.images].map(img =>
    img.decode ? img.decode().catch(() => {}) : Promise.resolve()
  );
  const wait = Promise.all(list);
  const timeout = new Promise(resolve => setTimeout(resolve, 5000)); // 5秒待っても終わらなければ始める
  return Promise.race([wait, timeout]);
}

loadImages().then(() => {
  ready = true;
  show('start');
});