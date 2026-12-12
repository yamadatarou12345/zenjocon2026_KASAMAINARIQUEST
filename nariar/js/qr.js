// ============================================================
//  QR対応 (qr.js)
//   1) URLの ?id=xxx で開いたら、そのスポットの説明文・音声を表示
//   2) AR画面のカメラ映像から別のQRを読み取ったら、そのスポットに切り替え
//  ※ ar.js (bubbleA, playMessageAudio など) と spots.js の後に読み込むこと
// ============================================================
(function () {
	const bubble = document.getElementById('bubble-qr');
	if (!bubble || typeof SPOTS === 'undefined') return;

	let currentId = null;
	let index = 0;

	// QRの中身(URL or ID)からスポットIDを取り出す。未登録なら null
	function parseId(text) {
		if (!text) return null;
		let id = String(text).trim();
		try { id = new URL(id).searchParams.get('id') || ''; } catch (_) {}
		return Object.prototype.hasOwnProperty.call(SPOTS, id) ? id : null;
	}

	function showSpot(id) {
		currentId = id;
		index = 0;
		// 画像認識側の吹き出しは隠す
		if (typeof hideBubble === 'function') { hideBubble(bubbleA); hideBubble(bubbleB); }
		updateBubbleText(bubble, SPOTS[id].messages, 0);
		if (typeof showBubble === 'function') showBubble(bubble);
		else bubble.classList.add('visible');
		playMessageAudio(id, 0, 0); // 音声オフ時は何もしない
		console.log('[qr] spot:', id);
	}

	// 吹き出しタップで次の文章へ
	bubble.addEventListener('click', (e) => {
		e.stopPropagation();
		if (!currentId) return;
		if (typeof ensureAudioContextReady === 'function') ensureAudioContextReady();
		const spot = SPOTS[currentId];
		index = (index + 1) % spot.messages.length;
		updateBubbleText(bubble, spot.messages, index);
		playMessageAudio(currentId, index, 0);
	});

	document.addEventListener('DOMContentLoaded', () => {
		// 音声をオンにした瞬間、表示中の説明を再生する
		const audioBtn = document.getElementById('audio-toggle-btn');
		if (audioBtn) audioBtn.addEventListener('click', () => {
			if (audioEnabled && currentId) playMessageAudio(currentId, index, 0);
		});

		// 画像認識(A/B)が見つかったらQR側の吹き出しは隠す
		document.querySelectorAll('[mindar-image-target]').forEach((t) => {
			t.addEventListener('targetFound', () => {
				if (typeof hideBubble === 'function') hideBubble(bubble);
				else bubble.classList.remove('visible');
				currentId = null;
			});
		});

		document.addEventListener('bubbleDismissed', () => {
			currentId = null;
		});

		// 1) URLの ?id=xxx
		const initial = parseId(new URLSearchParams(location.search).get('id'));
		if (initial) showSpot(initial);
	});

	// ---------------- 2) カメラ映像からQR読み取り ----------------
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	let detector = null;
	try {
		if ('BarcodeDetector' in window) detector = new BarcodeDetector({ formats: ['qr_code'] });
	} catch (_) { detector = null; }

	function findVideo() {
		for (const v of document.querySelectorAll('video')) {
			if (v.srcObject && v.readyState >= 2 && v.videoWidth > 0) return v;
		}
		return null;
	}

	function decodeWithJsQR(v) {
		if (typeof window.jsQR !== 'function') return null;
		const scale = Math.min(1, 640 / v.videoWidth);
		canvas.width  = Math.round(v.videoWidth  * scale);
		canvas.height = Math.round(v.videoHeight * scale);
		ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
		const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
		const code = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
		return code ? code.data : null;
	}

	let busy = false;
	async function scanOnce() {
		// 省電力・撮影モード・非表示中は読まない
		if (busy || document.hidden || window.isCaptureModeActive || window.powerSaveActive) return;
		const v = findVideo();
		if (!v) return;
		busy = true;
		try {
			let text = null;
			if (detector) {
				try {
					const r = await detector.detect(v);
					if (r.length) text = r[0].rawValue;
				} catch (_) { detector = null; } // 非対応なら jsQR に切替
			}
			if (!detector && !text) text = decodeWithJsQR(v);

			const id = parseId(text);
			if (id && id !== currentId) showSpot(id);
		} catch (e) {
			console.log('[qr] scan error:', e);
		} finally {
			busy = false;
		}
	}
	setInterval(scanOnce, 400);
})();
