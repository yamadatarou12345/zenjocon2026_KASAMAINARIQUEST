<?php
require __DIR__ . '/private/result_guard.php';
require_result(false);

$id = (string)($_GET['id'] ?? '');
$idForUrl = urlencode($id);
?><!DOCTYPE html>
<html lang="ja">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>KASAMA INARI QUEST</title>
	<link rel="icon" href="images/favicon.png" type="image/png">
	<link rel="stylesheet" href="css/style.css">
	<link rel="stylesheet" href="css/incorrect.css">
</head>
<body>
	<div class="incorrect-page">
		<h1 class="incorrect-title">不正解</h1>

		<div class="stick-area">
			<!-- 答えを見るボタンの上に出る串 -->
			<img class="stick-top-img" src="images/IncorrectBottom.webp" alt="">

			<button type="button" class="img-button circle-answer" id="openConfirm">
				<img src="images/IncorrectViewAnswerButton.webp" alt="答えを見る">
			</button>
			<a class="img-button circle-hint" href="hint.html?no=<?= $idForUrl ?>">
				<img src="images/IncorrectHintButton.webp" alt="ヒント">
			</a>

			<div class="stick-tail">
				<img class="stick-img" src="images/IncorrectTop.webp" alt="">
				<a class="img-button back-button" href="puzzlesolves.html?id=<?= $idForUrl ?>">
					<img src="images/IncorrectBackButton.webp" alt="戻る">
				</a>
				<img class="stick-img" src="images/IncorrectBottom.webp" alt="">
			</div>
		</div>
	</div>

	<!-- 「答えを見る」を押した時の確認 -->
	<dialog class="confirm-dialog" id="confirmDialog" aria-label="本当に答えを表示しますか？">
		<div class="confirm-box">
			<img class="confirm-bg" src="images/WarningImage.webp" alt="本当に答えを表示しますか？">
			<div class="confirm-buttons">
				<a class="confirm-yes" href="answers.php?id=<?= $idForUrl ?>">
					<img src="images/ViewAnswerButton.webp" alt="答えを見る">
				</a>
				<button type="button" class="confirm-no" id="closeConfirm">
					<img src="images/ViewAnswerBuckButton.webp" alt="戻る">
				</button>
			</div>
		</div>
	</dialog>

	<script>
		var dialog = document.getElementById('confirmDialog');

		document.getElementById('openConfirm').addEventListener('click', function () {
			dialog.showModal();
		});
		document.getElementById('closeConfirm').addEventListener('click', function () {
			dialog.close();
		});
		// 枠の外（暗い部分）を押しても閉じる
		dialog.addEventListener('click', function (event) {
			if (event.target === dialog) {
				dialog.close();
			}
		});
	</script>
</body>
</html>