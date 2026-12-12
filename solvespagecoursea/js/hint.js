// 問題ごとのヒント（ヒント1〜3）
const HINTS = {
    1: ["人の絵は「キング」だよ",
        "井筒屋の周辺をよく探索してみて、写真と同じものを探そう",
        "写真は「ライオン」が隠されているね"],
    2: ["ほんまやの入り口付近をよく観察して、同じものを探してみよう",
        "答えは動物名だよ",
        "シルエットの左上には菊の絵があるね"],
    3: ["上の方を見てみよう",
        "③には二桁の数字が入るよ",
        "黒い数字は画数だよ"],
    4: ["色が手掛かりになりそうだよ",
        "矢印で示されている部分の色をひらがなで書き出してみよう",
        "「あか」の1文字目と「しろ」の1文字目と「あか」の2文字目だね"],
    5: ["正面から見て、消えている部分には何がある？",
        "右側に立派な＿があるね",
        "この時期だと枯れているかもしれないね"],
};

const MAX_PUZZLE_ID = 5;
const DEFAULT_HINTS = ["準備中です。", "準備中です。", "準備中です。"];

// 問題番号は ?no= から取得（1〜5以外は 1）
const rawNo = Number(new URLSearchParams(location.search).get("no"));
const puzzleNo = Number.isInteger(rawNo) && rawNo >= 1 && rawNo <= MAX_PUZZLE_ID ? rawNo : 1;
const hints = HINTS[puzzleNo] || DEFAULT_HINTS;

// 戻るボタンに問題番号を引き継ぐ
const backLink = document.querySelector(".back-button");
if (backLink) {
    backLink.href = `puzzlesolves.html?id=${encodeURIComponent(puzzleNo)}`;
}

// ボタンを押すと、そのヒントの文章を開閉する
document.querySelectorAll(".hint-button").forEach((button) => {
    const text = button.nextElementSibling;
    text.textContent = hints[Number(button.dataset.index)] || "";

    button.addEventListener("click", () => {
        const willOpen = text.hidden;
        text.hidden = !willOpen;
        button.setAttribute("aria-expanded", String(willOpen));
    });
});