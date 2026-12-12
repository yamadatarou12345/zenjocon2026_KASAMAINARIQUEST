/* ===== シナリオ ===== */
/* story.html?id=1 〜 5 で、表示するシナリオが切り替わる。id の指定がない・範囲外のときは 1 */
/* who:'私' → 名前が表示される / who:'' → 名前なし（地の文） */
const SCENARIOS = {
  1: {
    start: { who: '', t: '私たちはまず、井筒屋の周囲を探してみることにした。', next: 'a' },
    a: { who: '私', t: '「井筒屋の敷地内も綺麗な菊で彩られていますね。ですが、立ち立った場所の周辺には落ちていなさそうです」', next: 'b' },
    b: { who: 'なりくん', t: '「クンクン……！ 敷地内には見当たらないぞ！」', next: 'c' },
    c: { who: '女性', t: '「ここにはなさそうですね……。では、次に立ち寄った『ほんまや』に向かってみましょう」', next: 'end' }
  },
  2: {
    start: { who: '', t: '続いて、名物のとうふ豚まんやお土産品で有名な「ほんまや」の前にやってきた。', next: 'a' },
    a: { who: 'なりくん', t: '「クンクン！ 美味しそうなとうふ豚まんのにおいがするぞ！ 食べてみたいんだぞ！」', next: 'b' },
    b: { who: '私', t: '「こらこら、仕事中ですよ。……お店の方に確認しましたが、落とし物は届いていないようですね」', next: 'c' },
    c: { who: '女性', t: '「そうですか……ここでもなかったんですね。次は『笠間稲荷神社駐車場大型車御祓所』へ行ってみましょう」', next: 'd' }
  },
  3: {
    start: { who: '', t: '「笠間稲荷神社駐車場 大型車御祓所」の近くまで移動してきた。', next: 'a' },
    a: { who: '私', t: '「ここは大型車などのご祈祷をする場所ですが、ここにも立ち寄られたのですね」', next: 'b' },
    b: { who: '女性', t: '「菊まつりツアーの大きな観光バスがお祓いを受けているのを眺めていたんです。でも……落ちていませんね」', next: 'c' },
    c: { who: 'なりくん', t: '「見通しも良い場所だし、ここにはなさそうだぞ！」', next: 'd' },
    d: { who: '女性', t: '「そうですね。では、次は参道にある『狐塚』に向かってみましょう」', next: 'end' }
  },
  4: {
    start: { who: '', t: '神社の奥深くに位置する「狐塚」へとやってきた。', next: 'a' },
    a: { who: 'なりくん', t: '「うわあ、たくさんの仲間たちも菊の花で綺麗におめかししてるぞ！」', next: 'b' },
    b: { who: '女性', t: '「すごく神秘的な場所でしたので、ここでお参りをしました」', next: 'c' },
    c: { who: '私', t: '「お稲荷様のお使いが持っていった……というわけでもなさそうですが、ここにも見当たりませんね」', next: 'd' },
    d: { who: '女性', t: '「一体どこで落としてしまったのかしら……。最後に向かったスポットが『瑞鳳閣』なんです」', next: 'end' }
  },
  5: {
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

// URL の ?id= を読む。1〜5 以外・指定なしのときは 1
const storyId = new URLSearchParams(location.search).get('id');
const numericStoryId = Number(storyId);
const validStoryId = Number.isInteger(numericStoryId) && numericStoryId >= 1 && numericStoryId <= 5
  ? numericStoryId
  : 1;
const S = SCENARIOS[validStoryId];
const backgroundPath = `images/bg${validStoryId}.webp`;
const fallbackBackgroundPath = 'images/bg.webp';
const surveyUrl = 'https://forms.gle/xVuuxdSQb7Z5uj3D8';

// 1文字が出る間隔（ミリ秒）。小さいほど速い
const TEXT_SPEED = 50;

const $ = id => document.getElementById(id);
const characters = {
  '私': document.querySelector('.hero'),
  'なりくん': document.querySelector('.nari'),
  '女性': document.querySelector('.client')
};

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

function canAdvance() {
  return hasNext(cur) || (validStoryId === 5 && !hasNext(cur));
}

// n文字目まで表示する（残りは見えない状態で場所だけ確保する）
function render(n) {
  renderPart($('shown'), full.slice(0, n), 0);
  renderPart($('hidden'), full.slice(n), n);
}

function renderPart(container, text, offset) {
  container.replaceChildren();
  const quotedRanges = [...full.matchAll(/『[^』]*』/g)]
    .map(match => [match.index, match.index + match[0].length]);
  let position = 0;

  quotedRanges.forEach(([start, end]) => {
    const localStart = Math.max(start - offset, 0);
    const localEnd = Math.min(end - offset, text.length);
    if (localStart >= text.length || localEnd <= 0) return;

    if (position < localStart) {
      container.append(document.createTextNode(text.slice(position, localStart)));
    }
    const quoted = document.createElement('span');
    quoted.className = 'quoted';
    quoted.textContent = text.slice(localStart, localEnd);
    container.append(quoted);
    position = localEnd;
  });

  if (position < text.length) {
    container.append(document.createTextNode(text.slice(position)));
  }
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

  Object.entries(characters).forEach(([name, character]) => {
    character.classList.toggle('speaking', name === s.who);
    character.classList.toggle('narrator', name !== s.who);
  });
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
  if (canAdvance()) $('forward').classList.add('ready');
}

// 進む
function forward() {
  if (!ready) return;
  if (typing) { done(); return; }
  if (hasNext(cur)) {
    const next = S[cur].next;
    trail.push(cur);
    show(next);
  } else if (validStoryId === 5) {
    window.location.href = surveyUrl;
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
  $('forward').disabled = !canAdvance();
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
  const backgroundElement = document.querySelector('.bg');
  const bg = new Image();
  backgroundElement.style.backgroundImage = `url("${backgroundPath}")`;
  bg.src = backgroundPath;
  bg.onerror = () => {
    backgroundElement.style.backgroundImage = `url("${fallbackBackgroundPath}")`;
    bg.src = fallbackBackgroundPath;
  };
  const list = [bg, ...document.images].map(img =>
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