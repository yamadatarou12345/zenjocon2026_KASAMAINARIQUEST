// 問題ごとのヒント（ヒント1〜3）
const HINTS = {
    1: ["難しく考えず、まずは思ったままに答えてみよう",
        "赤色の背景には赤と書いてある",
        "赤色の背景には赤、青色の背景には青、緑色の背景には緑、白色の背景には？"],
    2: ["斜めと斜めだよ",
        "文字をよく読めば答えは書いてあるよ",
        "左上と右下を繋げると？"],
    3: ["ひらがなにしてみよう",
        "頭と頭を繋げると？",
        "「起」の頭文字は「き」、「承」の頭文字は「し」"],
    4: ["表を思い浮かべてみよう",
        "50音表だよ",
        "50音表を、矢印の通りに移動させてみよう"],
    5: ["「ひ」を回そう",
        "植物の名前になるよ",
        "「ひ」のまわりを回っているね"],
    6: ["身近にある六面体を思い浮かべてみよう",
        "その数字と対になる数字だよ",
        "サイコロで3の反対は？"],
    7: ["4つの文字と四角があるけど、四角を当てはめたら単語になるわけではないよ",
        "規則性を見つけてみよう。子音に着目して",
        "50音表で「か」と「く」の間で、「い」と「し」の間の文字は「き」だね"]
};

const MAX_PUZZLE_ID = 7;
const DEFAULT_HINTS = ["準備中です。", "準備中です。", "準備中です。"];

// 問題番号は ?no= から取得（1〜7以外は 1）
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