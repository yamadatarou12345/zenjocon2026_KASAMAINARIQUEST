<?php
require __DIR__ . '/private/result_guard.php';
require_result(false);   // 不正解のあと「答えを見る」から来たときだけ開ける

// 表示する答え（answers.php の先頭の答え）
$answers = require __DIR__ . '/private/answers.php';
$id = (string)($_GET['id'] ?? '');
$answerText = $answers[$id][0] ?? '';
?><!DOCTYPE html>
<html lang="ja">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>KASAMA INARI QUEST</title>
	<link rel="icon" href="images/favicon.png" type="image/png">
	<link rel="stylesheet" href="css/style.css">
	<link rel="stylesheet" href="css/answers.css">
</head>
<body>
	<div class="correct-page">
		<div class="correct-content">
		<div class="correct-stack">
			<img class="correct-top" src="images/IncorrectTop.webp" alt="">
			<img src="images/CorrectAnswer.webp" alt="答え">
			<button type="button" class="show-answer-button" id="showAnswerButton">
				<img src="images/CorrectShowAnswerButton.webp" alt="答えの表示">
				<!-- ボタンを押すと「答えの表示」の文字に重ねて表示される -->
				<span class="answer-reveal" id="answerReveal" role="status" aria-live="polite" hidden><?= htmlspecialchars($answerText, ENT_QUOTES, 'UTF-8') ?></span>
			</button>
			<img class="correct-bottom" src="images/CorrectBottom.webp" alt="">
		</div>

		<a class="next-button" href="story.html?id=<?= urlencode($id) ?>">次へ</a>
		</div>
	</div>

	<script>
		document.getElementById('showAnswerButton').addEventListener('click', function () {
			document.getElementById('answerReveal').hidden = false;
		});
	</script>
</body>
</html>