const express = require("express");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// ---- 答えの読み込み（answers.json は公開しない） ----

// 表記ゆれを吸収: 全角/半角, 大文字/小文字, 空白, カタカナ→ひらがな
function normalize(text) {
    return String(text)
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

const rawAnswers = JSON.parse(fs.readFileSync(path.join(ROOT, "answers.json"), "utf8"));
const answers = {};
for (const [id, list] of Object.entries(rawAnswers)) {
    answers[id] = new Set(list.map(normalize));
}

// ---- 総当たり対策（IPごとに1分間30回まで） ----
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 30;
const hits = new Map();

function rateLimit(req, res, next) {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_REQUESTS) {
        return res.status(429).json({ error: "too many requests" });
    }
    recent.push(now);
    hits.set(req.ip, recent);
    next();
}

setInterval(() => {
    const now = Date.now();
    for (const [ip, times] of hits) {
        if (times.every((t) => now - t >= WINDOW_MS)) {
            hits.delete(ip);
        }
    }
}, WINDOW_MS).unref();

// ---- 判定結果の記録（結果ページを直接開かせないための仕組み） ----
// 判定のたびに合言葉(トークン)を発行し、Cookieでブラウザに持たせる
const RESULT_TTL_MS = 60 * 60 * 1000;
const results = new Map();

function issueResult(res, req, puzzleId, correct) {
    const token = crypto.randomBytes(16).toString("hex");
    results.set(token, { puzzleId, correct, expires: Date.now() + RESULT_TTL_MS });
    const secure = req.secure ? "; Secure" : "";
    res.setHeader(
        "Set-Cookie",
        `result=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${RESULT_TTL_MS / 1000}${secure}`
    );
}

function getCookie(req, name) {
    const match = (req.headers.cookie || "")
        .split(";")
        .map((part) => part.trim().split("="))
        .find(([key]) => key === name);
    return match ? match[1] : undefined;
}

setInterval(() => {
    const now = Date.now();
    for (const [token, record] of results) {
        if (record.expires < now) {
            results.delete(token);
        }
    }
}, 10 * 60 * 1000).unref();

// 直前の判定結果が一致するときだけ結果ページを返す。違えば問題ページへ戻す
function serveResultPage(file, expectCorrect) {
    return (req, res) => {
        const record = results.get(getCookie(req, "result"));
        const valid =
            record &&
            record.expires > Date.now() &&
            record.correct === expectCorrect &&
            record.puzzleId === req.query.id;
        if (!valid) {
            return res.redirect("/puzzlesolves.html");
        }
        res.set("Cache-Control", "no-store");
        res.sendFile(path.join(ROOT, file));
    };
}

// ---- サーバー本体 ----
const app = express();
app.use(express.json({ limit: "1kb" }));

// 公開するのは画面に必要なファイルだけ（server.js / answers.json は配信しない）
app.use("/css", express.static(path.join(ROOT, "css")));
app.use("/js", express.static(path.join(ROOT, "js")));
app.use("/images", express.static(path.join(ROOT, "images")));
app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(ROOT, "index.html")));
app.get(["/puzzlesolves.html", "/hint.html", "/story.html"], (req, res) => {
    res.sendFile(path.join(ROOT, path.basename(req.path)));
});

// 結果ページは判定を通ったときだけ開ける
app.get("/correct.html", serveResultPage("correct.html", true));
app.get("/incorrect.html", serveResultPage("incorrect.html", false));

// 正誤判定API: 正解かどうかだけを返す
app.post("/api/check", rateLimit, (req, res) => {
    const { puzzleId, answer } = req.body || {};
    if (typeof puzzleId !== "string" || typeof answer !== "string" || answer.length > 100) {
        return res.status(400).json({ error: "bad request" });
    }
    const accepted = answers[puzzleId];
    if (!accepted) {
        return res.status(404).json({ error: "unknown puzzle" });
    }
    const correct = accepted.has(normalize(answer));
    issueResult(res, req, puzzleId, correct);
    res.json({ correct });
});

app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
});