<?php
// 判定結果の記録と、結果ページの入場チェック

function start_quiz_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('quiz_session');
    session_set_cookie_params([
        'lifetime' => 3600,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']),
    ]);
    session_start();
}

// 判定結果をセッション（サーバー側）に記録する
function save_result(string $puzzleId, bool $correct): void
{
    start_quiz_session();
    $_SESSION['result'] = [
        'puzzleId' => $puzzleId,
        'correct'  => $correct,
        'expires'  => time() + 3600,
    ];
    session_write_close();
}

// 直前の判定結果と一致しないときは問題ページへ戻す
function require_result(bool $expectCorrect): void
{
    start_quiz_session();
    $result = $_SESSION['result'] ?? null;
    $id = $_GET['id'] ?? null;
    $valid = is_array($result)
        && is_string($id)
        && $result['correct'] === $expectCorrect
        && $result['puzzleId'] === $id
        && $result['expires'] > time();
    session_write_close();

    if (!$valid) {
        header('Location: puzzlesolves.html');
        exit;
    }
    header('Cache-Control: no-store');
}