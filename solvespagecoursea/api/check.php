<?php
declare(strict_types=1);

require __DIR__ . '/../private/result_guard.php';
$answers = require __DIR__ . '/../private/answers.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

// 表記ゆれを吸収: 全角/半角, 大文字/小文字, 空白, カタカナ→ひらがな
function normalize(string $text): string
{
    $text = mb_convert_kana($text, 'KVa', 'UTF-8');
    $text = mb_strtolower($text, 'UTF-8');
    $text = preg_replace('/\s+/u', '', $text) ?? '';
    return mb_convert_kana($text, 'c', 'UTF-8');
}

// 総当たり対策（IPごとに1分間30回まで）
function is_rate_limited(): bool
{
    $file = sys_get_temp_dir() . '/quiz_rl_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
    $fp = fopen($file, 'c+');
    if (!$fp) {
        return false;
    }
    flock($fp, LOCK_EX);
    $times = json_decode(stream_get_contents($fp) ?: '[]', true) ?: [];
    $now = time();
    $times = array_values(array_filter($times, fn($t) => $now - $t < 60));
    $limited = count($times) >= 30;
    if (!$limited) {
        $times[] = $now;
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($times));
    flock($fp, LOCK_UN);
    fclose($fp);
    return $limited;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['error' => 'method not allowed']);
}
if (is_rate_limited()) {
    respond(429, ['error' => 'too many requests']);
}

$raw = file_get_contents('php://input');
$input = (is_string($raw) && strlen($raw) <= 1024) ? json_decode($raw, true) : null;
$puzzleId = is_array($input) ? ($input['puzzleId'] ?? null) : null;
$answer = is_array($input) ? ($input['answer'] ?? null) : null;

if (!is_string($puzzleId) || !is_string($answer) || mb_strlen($answer) > 100) {
    respond(400, ['error' => 'bad request']);
}
if (!isset($answers[$puzzleId])) {
    respond(404, ['error' => 'unknown puzzle']);
}

$accepted = array_map('normalize', $answers[$puzzleId]);
$correct = in_array(normalize($answer), $accepted, true);

save_result($puzzleId, $correct);
respond(200, ['correct' => $correct]);