// idごとのタイトル画像
const TITLE_IMAGES = {
    1: "TitleImageB1.webp",
    2: "TitleImageB2.webp",
    3: "TitleImageB3.webp",
    4: "TitleImageB4.webp",
    5: "TitleImageB5.webp",
    6: "TitleImageB6.webp",
    7: "TitleImageB7.webp"
};
const DEFAULT_ID = 1; // idが無い・不正なときに使うid

// URLの ?id=○ に合わせてタイトル画像を切り替える
function setTitleImage() {
    const id = new URLSearchParams(location.search).get("id");
    const file = TITLE_IMAGES[id] || TITLE_IMAGES[DEFAULT_ID];
    document.getElementById("titleImage").src = `images/${file}`;
}

setTitleImage();

// スタートボタンにも ?id= を引き継ぐ（不正・未指定のときは DEFAULT_ID）
function setStartLink() {
    const id = new URLSearchParams(location.search).get("id");
    const validId = TITLE_IMAGES[id] ? id : DEFAULT_ID;
    document.getElementById("startLink").href =
        `puzzlesolves.html?id=${encodeURIComponent(validId)}`;
}

setStartLink();

const CIRCLE_TEXT = "謎解きゲーム";
const MIN_CHAR_WIDTH = 17;
const CHAR_WIDTH_RATIO = 0.03575;
const ARC_RADIUS = 500;

// 文字を円弧状に配置してトップページへ表示
function renderCircularText(text) {
    const circle = document.getElementById("circle");
    circle.querySelectorAll(".circle__char").forEach((el) => el.remove());

    if (!text || text.length === 0) {
        return;
    }

    const totalChars = text.length;
    const charWidth = Math.max(MIN_CHAR_WIDTH, window.innerHeight * CHAR_WIDTH_RATIO);
    const centerIndex = (totalChars - 1) / 2;

    for (let i = 0; i < totalChars; i++) {
        const char = text[i];

        const x = (i - centerIndex) * charWidth;
        // 円弧上の各文字を、中心からの距離に応じて配置
        const y = (x * x) / (2 * ARC_RADIUS);
        const degree = (Math.atan(x / ARC_RADIUS) * 180) / Math.PI;

        const span = document.createElement("span");
        span.className = "circle__char";
        span.textContent = char;
        span.style.transform =
        `translate(${x}px, ${y}px) rotate(${degree}deg) translate(-50%, -50%)`;

        circle.appendChild(span);
    }
}

renderCircularText(CIRCLE_TEXT);

window.addEventListener("resize", () => {
    renderCircularText(CIRCLE_TEXT);
});