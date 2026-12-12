// MindAR の getUserMedia を上書きして高解像度を強制する
(function () {
    const originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = function (constraints) {
        if (constraints && constraints.video) {
            constraints.video = Object.assign(
                typeof constraints.video === 'object' ? constraints.video : {},
                {
                    width:  { ideal: 1920 },
                    height: { ideal: 1080 },
                }
            );
        }
        return originalGetUserMedia(constraints);
    };
})();

// ============================================================
//  説明文・音声は spots.js (SPOTS) から読み込む
// ============================================================
const MESSAGES = {};
const VOICE_FILES = {};
Object.entries(SPOTS).forEach(([key, spot]) => {
	MESSAGES[key] = spot.messages;
	VOICE_FILES[key] = spot.voices;
});

// ============================================================
//  BT_PREWARM_DELAY_MS : 旧方式の遅延値（現在はwarmupBluetooth()で管理するため未使用）
// ============================================================
const BT_PREWARM_DELAY_MS = 350;

// ============================================================
//  音声のオン/オフ — トグルボタンで制御
// ============================================================

// 音声有効フラグ（トグルボタンで切り替え）。デフォルトはオフ。
let audioEnabled = false;
// 初回オン時の警告を表示したかどうか
let audioWarningShown = false;

// ============================================================
//  無音WAV (base64) — <audio>要素でループ再生してBT経路を常時維持
//  AudioContextの無音ストリームはWeb Audio API経路のみ維持し、
//  <audio>要素のメディア経路は別扱いのためこちらが必要。
// ============================================================
const SILENCE_DATA_URI = 'data:audio/wav;base64,UklGRpgiAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YXQiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

const bubbleA = document.getElementById('bubble-a');
const bubbleB = document.getElementById('bubble-b');

let indexA = 0;
let indexB = 0;
let timerA = null;
let timerB = null;
let isTargetAVisible = false;
let isTargetBVisible = false;
let silenceAudio = null;
let hasUserInteracted = false;

// 再生試行カウント（ウォームアップ判定）
let playAttemptCount = 0;

// ============================================================
//  AudioContext 無音ストリーム (Web Audio API経路のkeepAlive)
// ============================================================
let audioCtx = null;
let silentNodeConnected = false;
let keepAliveOscillator = null;
let keepAliveGain = null;
let keepAliveOscillatorStarted = false;
let hasAutoPlayedA = false;
let hasAutoPlayedB = false;

function startSilentStream() {
	if (silentNodeConnected) return;
	try {
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return;
		audioCtx = new AudioCtx();
		
		// 超低周波数オシレータ (10Hz) で微妙な信号を生成
		// ただしAudioContextがsuspendedの場合、start()後も音声は出力されない
		// resumeAudioContext()で確実に開始される
		keepAliveOscillator = audioCtx.createOscillator();
		keepAliveOscillator.frequency.value = 10; // 人間に聞こえない周波数
		
		keepAliveGain = audioCtx.createGain();
		keepAliveGain.gain.value = 0.05; // デバッグ用に引き上げ - 実際に出力されているか確認
		
		keepAliveOscillator.connect(keepAliveGain);
		keepAliveGain.connect(audioCtx.destination);
		
		// AudioContextのstate確認：suspended = 後で開始, running = 今開始
		if (audioCtx.state === 'running') {
			keepAliveOscillator.start();
			keepAliveOscillatorStarted = true;
			console.log('AudioContext ultra-low frequency stream started immediately (running state)');
		} else {
			console.log('AudioContext suspended; oscillator will be started on first user interaction');
		}
		
		silentNodeConnected = true;
		// AudioContext生成直後に全音声をデコード＆キャッシュ開始
		preloadAllVoiceFiles();
	} catch (e) {
		console.log('startSilentStream failed:', e);
	}
}

// ============================================================
//  <audio>要素による超低周波循環 (メディア経路のBT keepAlive)
//  Web Audio APIと連携して、二重にBT接続を維持
//  初回タップ後に呼ぶ（autoplayポリシー回避）
// ============================================================
function startSilenceLoop() {
	if (silenceAudio) return;
	try {
		silenceAudio = new Audio(SILENCE_DATA_URI);
		silenceAudio.loop = true;
		// デバッグ用に0.1に設定（本来は0.01）
		silenceAudio.volume = 0.1;
		silenceAudio.play().then(() => {
			console.log('Ultra-low frequency loop started via <audio>: BT media path keepalive active');
		}).catch((e) => {
			console.log('Ultra-low frequency loop failed (will retry on next tap):', e);
			silenceAudio = null;
		});
	} catch (e) {
		console.log('startSilenceLoop error:', e);
		silenceAudio = null;
	}
}

// ============================================================
//  吹き出し表示制御
// ============================================================
function updateBubbleText(bubble, messageArray, index) {
	bubble.textContent = '';
	bubble.append(
		document.createTextNode(`${messageArray[index]}\n\n`),
		Object.assign(document.createElement('span'), {
			className: 'bubble-page',
			textContent: `${index + 1}/${messageArray.length}`,
		}),
		Object.assign(document.createElement('span'), {
			className: 'bubble-hint',
			textContent: index === messageArray.length - 1 ? 'タップで戻る' : 'タップで次へ',
		})
	);
}

function showBubble(bubble) {
	bubble.classList.add('visible');
	const closeButton = document.getElementById('bubble-close-btn');
	if (closeButton) closeButton.classList.add('visible');
}

function hideBubble(bubble) {
	bubble.classList.remove('visible');
	const closeButton = document.getElementById('bubble-close-btn');
	if (closeButton && !document.querySelector('.bubble.visible')) {
		closeButton.classList.remove('visible');
	}
}

function showExclusiveBubble(activeBubble, inactiveBubble, inactiveTimer) {
	clearTimeout(inactiveTimer);
	hideBubble(inactiveBubble);
	showBubble(activeBubble);
}

// ============================================================
//  BT ウォームアップ — <audio> 要素ベース
//
//  AudioContext は Autoplay Policy でタップなしに resume 不可。
//  一方 <audio> 要素はカメラ起動などの操作後であれば再生できるケースが多い。
//  targetFound 時に無音 <audio> を流して BT A2DP を起こし、
//  完了後に BufferSource で実音声を再生する。
// ============================================================
// silenceLoopを即開始してBT A2DPを常時維持する
// 「完了待ち」はしない — 常時流し続けることで経路を眠らせないのが目的
function warmupBluetooth() {
	startSilenceLoop();
	return Promise.resolve();
}

// ============================================================
//  AudioContext resume + オシレータ開始（共通処理）
// ============================================================
function ensureAudioContextReady() {
	if (!audioCtx) return;
	try {
		// AudioContextをresume
		if (audioCtx.state === 'suspended') {
			audioCtx.resume().then(() => {
				console.log('AudioContext resumed for playback');
			}).catch((e) => {
				console.log('AudioContext resume failed:', e?.message || e);
			});
		}
		// オシレータをstart（まだ開始されていなかった場合）
		if (keepAliveOscillator && silentNodeConnected && !keepAliveOscillatorStarted) {
			try {
				keepAliveOscillator.start();
				keepAliveOscillatorStarted = true;
				console.log('Oscillator started for playback');
			} catch (e) {
				console.log('Oscillator already running:', e.message);
			}
		}
		// 無音ループも開始
		startSilenceLoop();
		// BTウォームアップ開始（初回のみ）
		warmupBluetooth();
	} catch (e) {
		console.log('ensureAudioContextReady failed:', e);
	}
}

function playAfterAudioReady(targetKey, bubble, messageArray, index, delayMs) {
	if (audioCtx && audioCtx.state === 'suspended') {
		audioCtx.resume().then(() => {
			updateMessageAndAudio(targetKey, bubble, messageArray, index, delayMs);
		}).catch(() => {
			// resume失敗時でも再生は試す
			updateMessageAndAudio(targetKey, bubble, messageArray, index, delayMs);
		});
		return;
	}
	updateMessageAndAudio(targetKey, bubble, messageArray, index, delayMs);
}
// ============================================================
//  音声再生 — Web Audio API (BufferSource) 方式
//
//  <audio>要素方式の問題点（Android BT）:
//  ・pause() / src='' が非同期 → 前の音が遅れて届き冒頭2重再生
//  ・new Audio() のたびにBT A2DP経路が揺らぐ
//
//  BufferSource方式の利点:
//  ・stop() が即座・同期的 → 重複再生ゼロ
//  ・AudioContext経路を一本化 → keepAliveと同じ経路で常時維持
//  ・デコード済みバッファをキャッシュ → 再生開始が高速
// ============================================================

// デコード済み音声バッファのキャッシュ
const audioBufferCache = {};
// 現在再生中の BufferSource
let currentSource = null;
// BT経路維持用の無音ループ BufferSource
let keepAliveSource = null;
// キャンセル用シーケンス番号
let playSeq = 0;

// 音声再生終了後にAudioContext経路で無音をループさせてBT A2DPを維持する
function startAudioContextKeepAlive() {
	if (!audioCtx || audioCtx.state !== 'running') return;
	if (keepAliveSource) return; // すでに動いている
	try {
		// 1秒の無音バッファをループ再生
		const buf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
		const src = audioCtx.createBufferSource();
		src.buffer = buf;
		src.loop = true;
		const gain = audioCtx.createGain();
		gain.gain.value = 0.001;
		src.connect(gain);
		gain.connect(audioCtx.destination);
		src.start(0);
		keepAliveSource = src;
		console.log('AudioContext keepAlive loop started');
	} catch (e) {
		console.log('AudioContext keepAlive failed:', e);
	}
}

function stopAudioContextKeepAlive() {
	if (!keepAliveSource) return;
	try { keepAliveSource.stop(); } catch (e) {}
	keepAliveSource = null;
}

function stopCurrentAudio() {
	playSeq++;
	if (currentSource) {
		try { currentSource.stop(); } catch (e) {}
		currentSource = null;
	}
}

// 全音声ファイルをフェッチ＆デコードしてキャッシュ
function preloadAllVoiceFiles() {
	if (!audioCtx) return;
	Object.entries(VOICE_FILES).forEach(([key, files]) => {
		files.forEach((src, i) => {
			const cacheKey = `${key}_${i}`;
			if (audioBufferCache[cacheKey]) return;
			fetch(src)
				.then(r => r.arrayBuffer())
				.then(ab => audioCtx.decodeAudioData(ab))
				.then(buf => {
					audioBufferCache[cacheKey] = buf;
					console.log(`Preloaded: ${cacheKey}`);
				})
				.catch(e => console.log(`Preload failed ${cacheKey}:`, e));
		});
	});
}

function playMessageAudio(targetKey, messageIndex, delayMs) {
	// 撮影モード中は再生しない
	if (window.isCaptureModeActive) return Promise.resolve(false);
	// イヤホン未接続と判定された場合は再生しない
	if (!audioEnabled) return Promise.resolve(false);

	const sourceList = VOICE_FILES[targetKey];
	if (!sourceList || !sourceList[messageIndex]) return Promise.resolve(false);

	// AudioContextが使えない場合は<audio>にフォールバック
	if (!audioCtx) return playMessageAudioFallback(targetKey, messageIndex, delayMs);

	stopCurrentAudio();
	const mySeq = playSeq;

	playAttemptCount++;
	console.log(`BufferSource attempt #${playAttemptCount}, seq=${mySeq}`);

	const cacheKey = `${targetKey}_${messageIndex}`;
	const src = sourceList[messageIndex];

	// バッファ取得（キャッシュ済みならそのまま、未キャッシュならfetch）
	const getBuffer = () => {
		if (audioBufferCache[cacheKey]) return Promise.resolve(audioBufferCache[cacheKey]);
		return fetch(src)
			.then(r => r.arrayBuffer())
			.then(ab => audioCtx.decodeAudioData(ab))
			.then(buf => { audioBufferCache[cacheKey] = buf; return buf; });
	};

	// バッファ準備が揃い次第すぐ再生（silenceLoopで経路は常時維持済み）
	return getBuffer()
		.then((buf) => {
			if (playSeq !== mySeq) return false;
			return new Promise((resolve) => {
				if (audioCtx.state === 'suspended') {
					audioCtx.resume().catch(() => {});
				}
				if (playSeq !== mySeq) { resolve(false); return; }
				const source = audioCtx.createBufferSource();
				source.buffer = buf;
				source.connect(audioCtx.destination);
				source.onended = () => {
					if (currentSource === source) {
						currentSource = null;
						// 再生終了後もBT経路を維持するため無音ループを開始
						startAudioContextKeepAlive();
					}
				};
				// 実音声再生中はkeepAliveは不要（実音声自体が経路を維持する）
				stopAudioContextKeepAlive();
				currentSource = source;
				source.start(0);
				resolve(true);
			});
		})
		.catch(() => Promise.resolve(false));
}

// AudioContextが使えない環境向け <audio> フォールバック
let fallbackAudio = null;
function playMessageAudioFallback(targetKey, messageIndex, delayMs) {
	const src = VOICE_FILES[targetKey]?.[messageIndex];
	if (!src) return Promise.resolve(false);
	if (fallbackAudio) { fallbackAudio.pause(); fallbackAudio.src = ''; }
	const audio = new Audio(src);
	fallbackAudio = audio;
	const play = () => audio.play().then(() => true).catch(() => false);
	if (delayMs > 0) return new Promise(r => setTimeout(() => play().then(r), delayMs));
	return play();
}

function updateMessageAndAudio(targetKey, bubble, messageArray, index, delayMs) {
	updateBubbleText(bubble, messageArray, index);
	playMessageAudio(targetKey, index, delayMs);
}

// ============================================================
//  A-Frame / MindAR イベント
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
	if (!bubbleA || !bubbleB) {
		console.error('Bubble elements not found.');
		return;
	}

	// ---- 音声トグルボタン ----
	const audioToggleBtn = document.getElementById('audio-toggle-btn');
	const audioIconOn  = document.getElementById('audio-icon-on');
	const audioIconOff = document.getElementById('audio-icon-off');

	function updateAudioToggleUI() {
		if (audioEnabled) {
			audioToggleBtn.classList.remove('muted');
			audioIconOn.style.display  = '';
			audioIconOff.style.display = 'none';
			audioToggleBtn.title = '音声オフにする';
		} else {
			audioToggleBtn.classList.add('muted');
			audioIconOn.style.display  = 'none';
			audioIconOff.style.display = '';
			audioToggleBtn.title = '音声オンにする';
		}
	}

	audioToggleBtn.addEventListener('click', () => {
		hasUserInteracted = true;
		ensureAudioContextReady();

		if (!audioEnabled && !audioWarningShown) {
			// 初回オン時のみ警告を表示し、確認後にオンにする
			audioWarningShown = true;
			const ok = window.confirm(
				'音声をオンにします。\n' +
				'イヤホン・ヘッドホンを接続した状態でご利用ください。\n\n' +
				'OKを押すと音声が有効になります。'
			);
			if (!ok) return; // キャンセル時はオフのまま
		}

		audioEnabled = !audioEnabled;
		if (!audioEnabled) stopCurrentAudio();
		updateAudioToggleUI();
		console.log('Audio toggled:', audioEnabled ? 'ON' : 'OFF');
	});

	updateAudioToggleUI(); // 初期状態を反映

	startSilentStream(); // ← この中でpreloadAllVoiceFilesも呼ばれる

	// ============================================================
	//  省電力モード用グローバル関数
	//  capture.js の applyCameraPowerSave から呼ばれる
	// ============================================================
	window.stopAudioKeepalive = function() {
		// <audio> 無音ループを停止
		if (silenceAudio) {
			silenceAudio.pause();
			silenceAudio.src = '';
			silenceAudio = null;
		}
		// AudioContext オシレータを停止
		if (keepAliveOscillator && keepAliveOscillatorStarted) {
			try { keepAliveOscillator.stop(); } catch (_) {}
			keepAliveOscillatorStarted = false;
		}
		stopAudioContextKeepAlive();
		// AudioContext 自体を suspend して CPU 負荷も下げる
		if (audioCtx && audioCtx.state === 'running') {
			audioCtx.suspend().catch(() => {});
		}
		console.log('[ar] audio keepalive stopped for power save');
	};

	window.startAudioKeepalive = function() {
		// AudioContext を resume してオシレータを再開
		if (audioCtx && audioCtx.state === 'suspended') {
			audioCtx.resume().then(() => {
				if (keepAliveOscillator && !keepAliveOscillatorStarted) {
					try {
						keepAliveOscillator.start();
						keepAliveOscillatorStarted = true;
					} catch (_) {}
				}
			}).catch(() => {});
		}
		// <audio> 無音ループを再開（BT keepAlive）
		startSilenceLoop();
		console.log('[ar] audio keepalive restarted after power save');
	};

	// 初回タップ: AudioContext resume + オシレータ開始 + 無音ループ開始
	document.addEventListener('pointerdown', () => {
		hasUserInteracted = true;
		ensureAudioContextReady();
	}, { once: true });

	bubbleA.addEventListener('click', (e) => {
		e.stopPropagation();
		hasUserInteracted = true;
		ensureAudioContextReady();
		// テキストは常に次へ進める（音声オン/オフに関わらず）
		indexA = (indexA + 1) % MESSAGES['1'].length;

		// 既存タイマーをすべてクリアして吹き出しを確実に表示
		clearTimeout(timerA);
		clearTimeout(timerB);
		updateBubbleText(bubbleA, MESSAGES['1'], indexA);
		hideBubble(bubbleB);
		showBubble(bubbleA);

		// 音声再生（オフなら何もしない）
		playMessageAudio('1', indexA, 0).then((played) => {
			if (played) hasAutoPlayedA = true;
		});
	});

	bubbleB.addEventListener('click', (e) => {
		e.stopPropagation();
		hasUserInteracted = true;
		ensureAudioContextReady();
		// テキストは常に次へ進める（音声オン/オフに関わらず）
		indexB = (indexB + 1) % MESSAGES['2'].length;

		// 既存タイマーをすべてクリアして吹き出しを確実に表示
		clearTimeout(timerA);
		clearTimeout(timerB);
		updateBubbleText(bubbleB, MESSAGES['2'], indexB);
		hideBubble(bubbleA);
		showBubble(bubbleB);

		// 音声再生（オフなら何もしない）
		playMessageAudio('2', indexB, 0).then((played) => {
			if (played) hasAutoPlayedB = true;
		});
	});

	const closeButton = document.getElementById('bubble-close-btn');
	if (closeButton) {
		closeButton.addEventListener('click', (e) => {
			e.stopPropagation();
			clearTimeout(timerA);
			clearTimeout(timerB);
			hideBubble(bubbleA);
			hideBubble(bubbleB);
			hideBubble(document.getElementById('bubble-qr'));
			stopCurrentAudio();
			document.dispatchEvent(new CustomEvent('bubbleDismissed'));
		});
	}

	const sceneEl = document.querySelector('a-scene');
	if (!sceneEl) {
		console.error('a-scene element not found.');
		return;
	}
		const targets = document.querySelectorAll('[mindar-image-target]');
		if (targets.length < 2) {
			console.error('mindar-image-target elements are missing.');
			return;
		}

		const targetA = targets[0];
		targetA.addEventListener('targetFound', () => {
			isTargetAVisible = true;
			clearTimeout(timerA);
			indexA = 0;
			showExclusiveBubble(bubbleA, bubbleB, timerB);
			ensureAudioContextReady();
			startSilenceLoop(); // BT経路を即座に維持開始
			updateBubbleText(bubbleA, MESSAGES['1'], indexA);
			// 毎回自動再生：初回はBT安定まで3秒待機、2回目以降はAudioContext済みなので短縮
			const delay = hasAutoPlayedA ? 800 : 3000;
			setTimeout(() => {
				playMessageAudio('1', indexA).then((played) => {
					if (played) hasAutoPlayedA = true;
				});
			}, delay);
		});
		targetA.addEventListener('targetLost', () => {
			isTargetAVisible = false;
		});

		const targetB = targets[1];
		targetB.addEventListener('targetFound', () => {
			isTargetBVisible = true;
			clearTimeout(timerB);
			indexB = 0;
			showExclusiveBubble(bubbleB, bubbleA, timerA);
			ensureAudioContextReady();
			startSilenceLoop(); // BT経路を即座に維持開始
			updateBubbleText(bubbleB, MESSAGES['2'], indexB);
			// 毎回自動再生：初回はBT安定まで3秒待機、2回目以降はAudioContext済みなので短縮
			const delay = hasAutoPlayedB ? 800 : 3000;
			setTimeout(() => {
				playMessageAudio('2', indexB).then((played) => {
					if (played) hasAutoPlayedB = true;
				});
			}, delay);
		});
		targetB.addEventListener('targetLost', () => {
			isTargetBVisible = false;
		});
});