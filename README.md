# KASAMA INARI QUEST

デジタル学園祭 第4回「全国情報教育コンテスト」応募作品のソースコードです。作品の説明は応募用紙(PDF)をご覧ください。

| しくみ | フォルダ |
| --- | --- |
| 謎解きサイト(A コース 5 問 / B コース 7 問) | `solvespagecoursea/` `solvespagecourseb/` |
| AR 観光ガイド(10 か所) | `nariar/` |

---

## 主なファイルの場所

| 見たいこと | ファイル |
| --- | --- |
| 答えの判定 | `solvespagecoursea/api/check.php`(B コースも同じ構成) |
| 答えの保管場所 | `solvespagecoursea/private/answers.php` / `solvespagecourseb/private/answers.php` |
| 結果ページに URL 直打ちで入れない仕組み | `*/private/result_guard.php` |
| 問題画像の拡大縮小・メモ書き | `solvespagecoursea/js/puzzlesolves.js` |
| AR の本体(画像認識・吹き出し・音声) | `nariar/js/ar.js` |
| 3D モデルを吹き出しと別の層に重ねる処理 | `nariar/js/model-overlay.js` |
| QR の読み取り | `nariar/js/qr.js` |
| 解説文・音声の定義(追加・差し替えはここだけ) | `nariar/js/spots.js` |
| 省電力・バックグラウンド対応 | `nariar/js/lifecycle.js` |
| 3D モデルと一緒に撮る写真 | `nariar/js/capture.js` |

## フォルダ構成

```
.
├── solvespagecoursea/      謎解きサイト A コース(5 問)
├── solvespagecourseb/      謎解きサイト B コース(7 問)
│   ├── index.html          タイトル(?id=問題番号)
│   ├── puzzlesolves.html   問題・回答入力・メモ
│   ├── hint.html           ヒント(3 段階)
│   ├── story.html          ストーリー
│   ├── correct.php         正解ページ
│   ├── incorrect.php       不正解ページ
│   ├── answers.php         不正解のあと「答えを見る」から開くページ
│   ├── api/check.php       答えの判定 API
│   ├── private/            答えと入場チェック(ブラウザから直接開けない)
│   └── css/  js/  images/
├── nariar/                 AR 観光ガイド
│   ├── index.html
│   ├── js/                 ar.js / model-overlay.js / qr.js / spots.js / lifecycle.js / capture.js
│   ├── css/ar.css
│   ├── fox.glb             キツネの 3D モデル
│   ├── targets.mind        画像認識用データ(MindAR)
│   ├── voice/              解説の音声(スポットごと)
│   ├── frames/             撮影用フレーム
│   └── qr/                 看板用の QR コード(10 か所)
└── js/                     AR で使うライブラリ(同梱)
    ├── aframe/             A-Frame
    └── three/              GLTFLoader(three.js)
```

## 実装メモ

謎解きサイトの画面の流れ:

```
看板の QR → index.html → puzzlesolves.html(回答を入力)
                              │ POST api/check.php
                              ▼
                  正解 → correct.php → story.html(次のスポットへ)
                  不正解 → incorrect.php → ヒント / answers.php(答えを見る)
```

- 連続送信の制限(同じ IP から 1 分間に 30 回まで)では、IP をハッシュ化した値をサーバの一時ファイルに 60 秒間だけ保持します。
- 結果ページの入場確認では、判定結果をサーバ側のセッション(Cookie `quiz_session`、有効 1 時間)に記録し、直前の判定と一致するときだけ表示します。
- AR 観光ガイドは Cookie やローカル保存を使いません。

## 使っているライブラリ

| 用途 | ライブラリ | ライセンス |
| --- | --- | --- |
| 3D 表示 | [A-Frame](https://aframe.io/) 1.4.2(`js/aframe/`) | MIT |
| 3D モデルの読み込み | [three.js](https://threejs.org/) の GLTFLoader(`js/three/`) | MIT |
| 画像認識 | [MindAR](https://github.com/hiukim/mind-ar-js) 1.2.5(jsDelivr から読み込み) | MIT |
| QR 読み取り | [jsQR](https://github.com/cozmo/jsQR) 1.4.0(jsDelivr から読み込み) | Apache-2.0 |
| 音声 | VOICEVOX:あんこもん(AR 画面にクレジットを表示) | |

## 動かすには(公開サーバに置く場合)

1. PHP 7.4 以上(mbstring 拡張が有効)のサーバに、`solvespagecoursea/` `solvespagecourseb/` `nariar/` `js/` を置きます。
2. `solvespagecourse*/private/htaccess` を、サーバ上で **`.htaccess`** という名前にします(答えのフォルダを直接開けなくするため)。
3. `nariar/index.html` は `/js/aframe/...` のように**サイトの直下の `js/`** を読み込むので、`js/` はサイトのルートに置きます。
4. AR はカメラを使うため、**HTTPS** で公開します。
5. 看板の QR には、`https://(公開サイト)/nariar/?id=1`〜`?id=10` の形の URL を入れます(`nariar/qr/` に作成した QR を入れています)。謎解きは `.../solvespagecoursea/?id=1`〜`5`、`.../solvespagecourseb/?id=1`〜`7` です。

---

著作権は制作チームに帰属します。第三者のライブラリは、それぞれのライセンスに従います。