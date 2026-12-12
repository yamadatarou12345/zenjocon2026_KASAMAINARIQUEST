const MIN_IMAGE_HEIGHT = 85;
const MAX_IMAGE_HEIGHT = 150;
const IMAGE_HEIGHT_STEP = 20;

const elements = {
    image: document.querySelector(".puzzle-image"),
    frame: document.querySelector(".quiz-image"),
    zoomInButton: document.querySelector(".zoom-in"),
    zoomOutButton: document.querySelector(".zoom-out"),
    memoButton: document.querySelector(".memo-button-image"),
    canvas: document.querySelector(".memo-canvas"),
    memoTools: document.querySelector(".memo-tools"),
    undoButton: document.querySelector(".memo-undo"),
    clearButton: document.querySelector(".memo-clear")
};

// 描いたメモを線ごとに記録（一つ戻す・全削除用）
const memoStrokes = [];
let currentStroke = null;

const memoContext = elements.canvas.getContext("2d");
const state = {
    imageHeight: MIN_IMAGE_HEIGHT,
    imageOffsetX: 0,
    imageOffsetY: 0,
    pointerStartX: 0,
    pointerStartY: 0,
    lastDrawX: 0,
    lastDrawY: 0,
    isPointerDown: false,
    isMemoMode: false
};

// メモ用キャンバスのサイズと線の設定を初期化
function resizeMemoCanvas() {
    elements.canvas.width = 1000;
    elements.canvas.height = 1000;
    memoContext.strokeStyle = "#e53935";
    memoContext.lineWidth = 5;
    memoContext.lineCap = "round";
    memoContext.lineJoin = "round";
    updateMemoCanvasPosition();
    redrawMemo(); // キャンバスのサイズ設定で消えるため、記録から描き直す
}

// 記録している線をすべて描き直す
function redrawMemo() {
    memoContext.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    memoStrokes.forEach((stroke) => {
        memoContext.beginPath();
        memoContext.moveTo(stroke[0].x, stroke[0].y);
        if (stroke.length === 1) {
            memoContext.lineTo(stroke[0].x, stroke[0].y);
        }
        for (let i = 1; i < stroke.length; i++) {
            memoContext.lineTo(stroke[i].x, stroke[i].y);
        }
        memoContext.stroke();
    });
    updateMemoToolButtons();
}

// 戻す・全削除ボタンの有効/無効を更新
function updateMemoToolButtons() {
    const isEmpty = memoStrokes.length === 0;
    // HTMLが古くてボタンが無くても、メモ本体は動くようにする
    if (elements.undoButton) elements.undoButton.disabled = isEmpty;
    if (elements.clearButton) elements.clearButton.disabled = isEmpty;
}

// メモ用キャンバスを画像のサイズと位置に合わせる
function updateMemoCanvasPosition() {
    elements.canvas.style.width = `${elements.image.offsetWidth}px`;
    elements.canvas.style.height = `${elements.image.offsetHeight}px`;
    elements.canvas.style.transform = getImageTransform();
}

// 現在の画像位置からCSSの変形値を作成
function getImageTransform() {
    return `translate(calc(-50% + ${state.imageOffsetX}px), calc(-50% + ${state.imageOffsetY}px))`;
}

// ポインター座標をキャンバス上の座標に変換
function getCanvasPoint(event) {
    const canvasBounds = elements.canvas.getBoundingClientRect();
    return {
        x: (event.clientX - canvasBounds.left) * (elements.canvas.width / canvasBounds.width),
        y: (event.clientY - canvasBounds.top) * (elements.canvas.height / canvasBounds.height)
    };
}

resizeMemoCanvas();
window.addEventListener("resize", resizeMemoCanvas);

// 画像が表示枠からはみ出さないよう移動範囲を制限
function limitImageOffset() {
    const maxOffsetX = Math.max(0, (elements.image.offsetWidth - elements.frame.clientWidth) / 2);
    const maxOffsetY = Math.max(0, (elements.image.offsetHeight - elements.frame.clientHeight) / 2);
    state.imageOffsetX = clamp(state.imageOffsetX, -maxOffsetX, maxOffsetX);
    state.imageOffsetY = clamp(state.imageOffsetY, -maxOffsetY, maxOffsetY);
}

// 値を指定した最小値から最大値の範囲に収める
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// 画像サイズを更新し、位置とメモ用キャンバスを再調整
function updatePuzzleImageSize() {
    elements.image.style.height = `${state.imageHeight}vmin`;
    if (state.imageHeight === MIN_IMAGE_HEIGHT) {
        state.imageOffsetX = 0;
        state.imageOffsetY = 0;
    }

    requestAnimationFrame(() => {
        limitImageOffset();
        elements.image.style.transform = getImageTransform();
        updateMemoCanvasPosition();
    });
}

// 拡大・縮小量を反映して画像サイズを変更
function changeImageHeight(amount) {
    state.imageHeight = clamp(
        state.imageHeight + amount,
        MIN_IMAGE_HEIGHT,
        MAX_IMAGE_HEIGHT
    );
    updatePuzzleImageSize();
}

elements.zoomInButton.addEventListener("click", () => {
    changeImageHeight(IMAGE_HEIGHT_STEP);
});

elements.zoomOutButton.addEventListener("click", () => {
    changeImageHeight(-IMAGE_HEIGHT_STEP);
});

elements.memoButton.addEventListener("click", () => {
    state.isMemoMode = !state.isMemoMode;
    elements.memoButton.src = state.isMemoMode
        ? "images/MemoButtonImage-Color.webp"
        : "images/MemoButtonImage-BlackAndWhite.webp";
    elements.memoButton.alt = state.isMemoMode ? "メモモードを終了" : "メモモードを開始";
    elements.frame.classList.toggle("is-memo-mode", state.isMemoMode);
    if (elements.memoTools) elements.memoTools.hidden = !state.isMemoMode;
});

if (elements.undoButton) {
    elements.undoButton.addEventListener("click", () => {
        memoStrokes.pop();
        redrawMemo();
    });
}

if (elements.clearButton) {
    elements.clearButton.addEventListener("click", () => {
        memoStrokes.length = 0;
        redrawMemo();
    });
}

// ポインター操作を開始し、移動または描画の準備
function startPointerAction(event) {
    if (event.target.closest(".zoom-buttons, .memo-tools")) {
        return;
    }

    event.preventDefault();
    state.isPointerDown = true;
    if (state.isMemoMode) {
        const point = getCanvasPoint(event);
        state.lastDrawX = point.x;
        state.lastDrawY = point.y;
        currentStroke = [point];
        elements.frame.classList.add("is-drawing");
    } else {
        state.pointerStartX = event.clientX - state.imageOffsetX;
        state.pointerStartY = event.clientY - state.imageOffsetY;
        elements.frame.classList.add("is-dragging");
    }
    elements.frame.setPointerCapture(event.pointerId);
}

// ポインターの移動に合わせて画像を動かすかメモを描く
function movePointerAction(event) {
    if (!state.isPointerDown) {
        return;
    }

    if (state.isMemoMode) {
        drawMemoLine(event);
        return;
    }

    state.imageOffsetX = event.clientX - state.pointerStartX;
    state.imageOffsetY = event.clientY - state.pointerStartY;
    limitImageOffset();
    elements.image.style.transform = getImageTransform();
    updateMemoCanvasPosition();
}

// 前回の座標から現在の座標までメモ線を描く
function drawMemoLine(event) {
    const point = getCanvasPoint(event);
    memoContext.beginPath();
    memoContext.moveTo(state.lastDrawX, state.lastDrawY);
    memoContext.lineTo(point.x, point.y);
    memoContext.stroke();
    if (currentStroke) {
        currentStroke.push(point);
    }
    state.lastDrawX = point.x;
    state.lastDrawY = point.y;
}

// ポインター操作を終了し、操作中の状態を解除する
function stopPointerAction(event) {
    if (!state.isPointerDown) {
        return;
    }

    state.isPointerDown = false;
    if (currentStroke) {
        memoStrokes.push(currentStroke);
        currentStroke = null;
        updateMemoToolButtons();
    }
    elements.frame.classList.remove("is-dragging", "is-drawing");
    if (event.pointerId !== undefined && elements.frame.hasPointerCapture(event.pointerId)) {
        elements.frame.releasePointerCapture(event.pointerId);
    }
}

// ブラウザ標準の画像ドラッグ（ゴースト画像）を無効にする
elements.frame.addEventListener("dragstart", (event) => event.preventDefault());

elements.frame.addEventListener("pointerdown", startPointerAction);
elements.frame.addEventListener("pointermove", movePointerAction);
elements.frame.addEventListener("pointerup", stopPointerAction);
elements.frame.addEventListener("pointercancel", stopPointerAction);

// ==========================================================
// 回答の正誤判定（答えはサーバー側だけが持つ）
// ==========================================================
const answerElements = {
    input: document.querySelector(".answer-input"),
    doneButton: document.querySelector(".answer-done-button-image"),
    result: document.querySelector(".answer-result")
};

// 問題idはURLの ?id= から取得（1〜5以外は 1）
const MAX_PUZZLE_ID = 5;
const rawId = Number(new URLSearchParams(location.search).get("id"));
const puzzleId = String(
    Number.isInteger(rawId) && rawId >= 1 && rawId <= MAX_PUZZLE_ID ? rawId : 1
);

// ヒントボタンに問題番号を引き継ぐ（hint.js は ?no= を読む）
const hintLink = document.querySelector(".hint-link");
if (hintLink) {
    hintLink.href = `hint.html?no=${encodeURIComponent(puzzleId)}`;
}

// 問題画像を id に合わせて切り替える（images/Quiz1.webp 〜 Quiz7.webp）
// 画像が読み込まれてから、メモ用キャンバスの大きさを合わせ直す
elements.image.addEventListener("load", () => {
    limitImageOffset();
    elements.image.style.transform = getImageTransform();
    updateMemoCanvasPosition();
});
elements.image.src = `images/Quiz${puzzleId}.webp`;
let isChecking = false;

// 問題番号の表示を puzzleId に合わせる（NO1, NO2, ...）
const puzzleNumberElement = document.querySelector(".puzzle-number");
if (puzzleNumberElement && puzzleId) {
    puzzleNumberElement.textContent = `NO${puzzleId}`;
}

// 判定結果をメッセージとして表示
function showResult(message, className) {
    answerElements.result.textContent = message;
    answerElements.result.classList.remove("is-correct", "is-wrong");
    if (className) {
        answerElements.result.classList.add(className);
    }
}

// 入力された回答をサーバーへ送り、正誤を表示
async function checkAnswer() {
    const answer = answerElements.input.value.trim();
    if (isChecking || answer === "") {
        return;
    }

    isChecking = true;
    try {
        const response = await fetch("api/check.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ puzzleId, answer })
        });
        if (response.status === 429) {
            showResult("回答が多すぎます。少し待ってね", "is-wrong");
            return;
        }
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        // 正誤に応じて結果ページへ移動（問題番号を渡す）
        const nextPage = data.correct ? "correct.php" : "incorrect.php";
        window.location.href = `${nextPage}?id=${encodeURIComponent(puzzleId)}`;
    } catch (error) {
        showResult("通信に失敗しました", "is-wrong");
    } finally {
        isChecking = false;
    }
}

answerElements.doneButton.addEventListener("click", checkAnswer);
answerElements.input.addEventListener("keydown", (event) => {
    // 日本語変換の確定Enterでは送信しない
    if (event.key === "Enter" && !event.isComposing) {
        checkAnswer();
    }
});