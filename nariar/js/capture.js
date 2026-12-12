// ============================================================
//  撮影モード (capture.js)
//
//  【高解像度化の仕組み】
//  優先順位:
//   1. ImageCapture.takePhoto()
//      MindAR が既に使っているトラックから静止画を直接取得する。
//      ストリームを2本目に開く必要がないため、内カメ切替や
//      解像度ロックの問題が起きない。端末の最大解像度が得られる。
//   2. 高解像度ストリーム (getUserMedia + 同一deviceId)
//      ImageCapture 非対応環境向けのフォールバック。
//      撮影モード突入時に非同期で先読みしておく。
//   3. MindAR video そのまま (480×640)
//      上記がすべて失敗した場合の最終フォールバック。
// ============================================================

(function () {

	// Firefox 判定 — capture.js 全体で使用
	// InstallTrigger は Firefox 137 以降廃止されたため userAgent で判定する
	const _isFirefox = navigator.userAgent.indexOf('Firefox') !== -1;
	console.log('[capture] _isFirefox:', _isFirefox, navigator.userAgent);

	// ---- 参照要素 ----
	const captureModeBtn  = document.getElementById('capture-mode-btn');
	const captureUI       = document.getElementById('capture-ui');
	const shutterBtn      = document.getElementById('shutter-btn');
	const exitBtn         = document.getElementById('exit-capture-btn');
	const flash           = document.getElementById('capture-flash');
	const captureMsg      = document.getElementById('capture-msg');
	const bubbleOverlay   = document.getElementById('bubble-overlay');
	const guide           = document.getElementById('guide');
	const audioToggleBtn  = document.getElementById('audio-toggle-btn');
	const powerSaveBtn    = document.getElementById('power-save-btn');
	const modelToggleBtn  = document.getElementById('model-toggle-btn');
	const voicevoxCredit  = document.getElementById('voicevox-credit');

	// ---- フレーム関連 ----
	const frameOverlay    = document.getElementById('frame-overlay');
	const framePanel      = document.getElementById('frame-panel');
	const frameToggleBtn  = document.getElementById('frame-toggle-btn');
	let currentFrame      = '';   // 選択中のフレームキー（'' = なし）
	let framePanelOpen    = false;

	// フレーム定義（src は実際のパスに合わせる）
	const FRAME_DEFS = {
		frame1: './frames/frame1.png',
		frame2: './frames/frame2.png',
		frame3: './frames/frame3.png',
		frame4: './frames/frame4.png',
	};

	// プリロード用 Image キャッシュ
	const frameImageCache = {};
	Object.entries(FRAME_DEFS).forEach(([key, src]) => {
		const img = new Image();
		img.src = src;
		frameImageCache[key] = img;
	});

	function applyFrame(frameKey) {
		currentFrame = frameKey;
		if (frameOverlay) {
			if (frameKey && FRAME_DEFS[frameKey]) {
				frameOverlay.style.backgroundImage = `url('${FRAME_DEFS[frameKey]}')`;
				frameOverlay.classList.add('active');
			} else {
				frameOverlay.style.backgroundImage = '';
				frameOverlay.classList.remove('active');
			}
		}
		// ボタンの選択状態を更新
		if (frameToggleBtn) {
			frameToggleBtn.classList.toggle('frame-active', !!frameKey);
		}
		// オプションボタンのハイライト
		document.querySelectorAll('.frame-option').forEach(btn => {
			btn.classList.toggle('selected', btn.dataset.frame === frameKey);
		});
	}

	function toggleFramePanel() {
		framePanelOpen = !framePanelOpen;
		if (framePanel) framePanel.classList.toggle('hidden', !framePanelOpen);
	}

	function closeFramePanel() {
		framePanelOpen = false;
		if (framePanel) framePanel.classList.add('hidden');
	}

	// フレームオプションのクリック
	document.querySelectorAll('.frame-option').forEach(btn => {
		btn.addEventListener('click', () => {
			applyFrame(btn.dataset.frame);
			closeFramePanel();
		});
		btn.addEventListener('touchstart', (e) => {
			e.preventDefault();
			applyFrame(btn.dataset.frame);
			closeFramePanel();
		}, { passive: false });
	});

	if (frameToggleBtn) {
		frameToggleBtn.addEventListener('click', toggleFramePanel);
		frameToggleBtn.addEventListener('touchstart', (e) => {
			e.preventDefault();
			toggleFramePanel();
		}, { passive: false });
	}

	let isCaptureMode = false;
	// 撮影モード中の3Dモデル表示フラグ（true = 表示）
	let modelVisibleInCapture = true;
	let lastPhotoTime = 0;       // 最後に撮影完了した時刻 (ms)
	const PHOTO_COOLDOWN = 1500; // 連打防止クールダウン (ms)
	let msgTimer = null;

	// ---- 高解像度ストリームのキャッシュ (フォールバック用) ----
	let hiResStream  = null;
	let hiResVideo   = null;
	let hiResLoading = false;

	// ---- 音声ミュート/アンミュート ----
	function muteAll() {
		if (typeof stopCurrentAudio === 'function') stopCurrentAudio();
		document.querySelectorAll('audio').forEach(a => { a.pause(); });
		if (window.audioCtx && window.audioCtx.state === 'running') {
			window.audioCtx.suspend().catch(() => {});
		}
	}

	function unmuteAll() {
		document.querySelectorAll('audio').forEach(a => {
			if (a.loop) a.play().catch(() => {});
		});
		if (window.audioCtx && window.audioCtx.state === 'suspended') {
			window.audioCtx.resume().catch(() => {});
		}
	}

	// ============================================================
	//  【優先手段1】ImageCapture.grabFrame()
	//
	//  grabFrame() は MindAR video と完全に同じ画角・解像度のフレームを返す。
	//  MindAR の videoSettings で解像度を上げれば grabFrame も同解像度になる。
	//  takePhoto() は端末によって画角がずれるため使用しない。
	// ============================================================

	// Firefox 専用: 撮影直前に MindAR の既存トラックへ applyConstraints で
	// 最大解像度を要求し、grabFrame 後に元の制約へ戻す。
	// 2本目のストリームを開かないのでカメラモードの切り替えが起きない。
	let _ffOrigConstraints = null;

	async function grabFirefoxHiResFrame(track) {
		if (!track || typeof window.ImageCapture === 'undefined') return null;
		try {
			// 現在の制約を退避
			_ffOrigConstraints = track.getConstraints ? track.getConstraints() : null;

			// カメラが対応している最大解像度を取得して applyConstraints
			let caps = null;
			try { caps = typeof track.getCapabilities === 'function' ? track.getCapabilities() : null; } catch (_) {}
			const maxW = (caps && caps.width  && caps.width.max)  ? caps.width.max  : 1920;
			const maxH = (caps && caps.height && caps.height.max) ? caps.height.max : 1080;
			console.log('[capture/FF] caps:', caps ? (caps.width && caps.width.max) + 'x' + (caps.height && caps.height.max) : 'unavailable', '-> requesting', maxW, 'x', maxH);
			try {
				await track.applyConstraints({ width: { ideal: maxW }, height: { ideal: maxH } });
			} catch (e) {
				console.warn('[capture/FF] applyConstraints failed:', e);
			}
			// 解像度変更が反映されるまで少し待つ
			await new Promise(r => setTimeout(r, 400));
			const afterSettings = track.getSettings ? track.getSettings() : {};
			console.log('[capture/FF] track after applyConstraints:', afterSettings.width, 'x', afterSettings.height);

			const ic = new ImageCapture(track);
			const frame = await ic.grabFrame();
			if (!frame || frame.width === 0) throw new Error('grabFrame returned empty frame');
			console.log(`[capture/FF] hi-res grabFrame: ${frame.width}x${frame.height}`);
			const bitmap = await createImageBitmap(frame);
			frame.close && frame.close();
			return { bitmap };
		} catch (e) {
			console.warn('[capture/FF] hi-res grabFrame failed:', e);
			return null;
		} finally {
			// 元の制約に戻す（失敗しても無視）
			if (_ffOrigConstraints && track.applyConstraints) {
				track.applyConstraints(_ffOrigConstraints).catch(() => {});
			}
			_ffOrigConstraints = null;
		}
	}

	async function tryImageCapture(track) {
		if (!track) return null;
		if (typeof window.ImageCapture === 'undefined') {
			console.warn('[capture] ImageCapture API not supported');
			return null;
		}
		try {
			const ic = new ImageCapture(track);
			const frame = await ic.grabFrame();
			if (!frame || frame.width === 0) return null;
			console.log(`[capture] grabFrame: ${frame.width}x${frame.height}`);
			const bitmap = await createImageBitmap(frame);
			frame.close && frame.close();
			return { bitmap };
		} catch (e) {
			console.warn('[capture] grabFrame failed:', e);
			return null;
		}
	}

	// ============================================================
	//  【優先手段2】高解像度ストリーム先読み (フォールバック)
	//  撮影モード突入と同時に非同期で先読みを開始する。
	//  ImageCapture が使えない環境向け。
	// ============================================================
	async function prepareHiResStream() {
		if (hiResStream || hiResLoading) return;
		hiResLoading = true;

		try {
			const mindARVideo = findCameraVideo();
			let preferredDeviceId = null;
			if (mindARVideo && mindARVideo.srcObject) {
				const track = mindARVideo.srcObject.getVideoTracks()[0];
				if (track) {
					const settings = track.getSettings();
					if (settings.deviceId) preferredDeviceId = settings.deviceId;
				}
			}

			if (!preferredDeviceId) {
				console.warn('[capture] no deviceId from AR stream; skip hi-res prefetch to avoid camera switching');
				hiResStream = null;
				hiResVideo  = null;
				return;
			}

			const constraintCandidates = [
				{ deviceId: { exact: preferredDeviceId }, width: { ideal: 4096 }, height: { ideal: 2160 }, frameRate: { ideal: 30 } },
				{ deviceId: { exact: preferredDeviceId }, width: { ideal: 2560 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } },
				{ deviceId: { exact: preferredDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
			];

			let bestStream = null;
			let bestArea   = 0;

			for (const videoConstraints of constraintCandidates) {
				try {
					const trial = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
					const trialTrack = trial.getVideoTracks()[0];
					if (trialTrack) {
						await maximizeTrackResolution(trialTrack);
						const s = trialTrack.getSettings();

						if (s.deviceId && s.deviceId !== preferredDeviceId) {
							console.warn('[capture] reject non-matching camera deviceId:', s.deviceId);
							trial.getTracks().forEach(t => t.stop());
							continue;
						}

						const area = (s.width || 0) * (s.height || 0);
						console.log(`[capture] trial stream: ${s.width || '?'}x${s.height || '?'} (${area})`);

						if (area > bestArea) {
							if (bestStream) bestStream.getTracks().forEach(t => t.stop());
							bestStream = trial;
							bestArea   = area;
						} else {
							trial.getTracks().forEach(t => t.stop());
						}

						if ((s.width || 0) >= 1280 && (s.height || 0) >= 720) break;
					}
				} catch (e) {
					console.warn('[capture] trial getUserMedia failed:', e);
				}
			}

			if (!bestStream) throw new Error('Unable to acquire capture stream');

			const vid = document.createElement('video');
			vid.srcObject  = bestStream;
			vid.muted      = true;
			vid.playsInline = true;

			await new Promise((resolve, reject) => {
				vid.onloadedmetadata = resolve;
				vid.onerror = reject;
				vid.play().catch(() => {});
			});

			await waitForFirstFrame(vid);

			hiResStream = bestStream;
			hiResVideo  = vid;

			const track = bestStream.getVideoTracks()[0];
			const s = track ? track.getSettings() : {};
			console.log(`[capture] hi-res stream ready (fallback): ${s.width}x${s.height}`);
		} catch (e) {
			console.warn('[capture] hi-res stream unavailable:', e);
			hiResStream = null;
			hiResVideo  = null;
		} finally {
			hiResLoading = false;
		}
	}

	async function maximizeTrackResolution(track) {
		if (!track || typeof track.applyConstraints !== 'function') return;
		let caps = null;
		try {
			caps = typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
		} catch (_) { caps = null; }

		if (!caps) return;
		const maxW = caps.width  && typeof caps.width.max  === 'number' ? caps.width.max  : null;
		const maxH = caps.height && typeof caps.height.max === 'number' ? caps.height.max : null;

		try {
			const constraints = {};
			if (maxW) constraints.width  = { ideal: maxW };
			if (maxH) constraints.height = { ideal: maxH };
			if (Object.keys(constraints).length > 0) {
				await track.applyConstraints(constraints);
			}
		} catch (e) {
			console.warn('[capture] applyConstraints failed:', e);
		}
	}

	function waitForFirstFrame(videoEl) {
		return new Promise(resolve => {
			const start = Date.now();
			function check() {
				if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
					resolve();
				} else if (Date.now() - start > 3000) {
					resolve();
				} else {
					requestAnimationFrame(check);
				}
			}
			check();
		});
	}

	function releaseHiResStream() {
		if (hiResStream) {
			hiResStream.getTracks().forEach(t => t.stop());
			hiResStream = null;
		}
		if (hiResVideo) {
			hiResVideo.srcObject = null;
			hiResVideo = null;
		}
		hiResLoading = false;
	}

	// ---- 撮影モード ON ----
	function enterCaptureMode() {
		isCaptureMode = true;

		// 省電力モード中でもカメラ映像が必要なので一時的に有効化
		if (window.powerSaveActive) {
			window.applyCameraPowerSave(false);
		}

		if (bubbleOverlay) bubbleOverlay.style.visibility = 'hidden';
		if (guide)         guide.style.display = 'none';

		hideMindARUI(true);
		muteAll();
		window.isCaptureModeActive = true;

		captureModeBtn.style.display = 'none';
		if (audioToggleBtn) audioToggleBtn.style.display = 'none';
		if (powerSaveBtn)   powerSaveBtn.style.display   = 'none';
		if (voicevoxCredit) voicevoxCredit.style.display = 'none';
		captureUI.classList.remove('hidden');
		setMsg('');

		// 撮影モード開始時はモデルを表示状態にリセット
		modelVisibleInCapture = true;
		applyModelVisibility();

		// フレームをリセット
		applyFrame('');
		closeFramePanel();

		// 撮影モード中のみ 3D モデルをドラッグ移動できるようにする
		if (typeof window.enableModelDrag === 'function') window.enableModelDrag();

		// ImageCapture が使えない場合のフォールバック先読み（バックグラウンド）
		prepareHiResStream();
	}

	// ---- 撮影モード OFF ----
	function exitCaptureMode() {
		isCaptureMode = false;

		releaseHiResStream();

		if (bubbleOverlay) bubbleOverlay.style.visibility = '';
		if (guide)         guide.style.display = '';

		hideMindARUI(false);
		unmuteAll();
		window.isCaptureModeActive = false;

		captureModeBtn.style.display = '';
		if (audioToggleBtn) audioToggleBtn.style.display = '';
		if (powerSaveBtn)   powerSaveBtn.style.display   = '';
		if (voicevoxCredit) voicevoxCredit.style.display = '';
		captureUI.classList.add('hidden');

		// 撮影モード終了時はモデルを必ず再表示する
		modelVisibleInCapture = true;
		applyModelVisibility();

		// フレームを非表示
		applyFrame('');
		closeFramePanel();

		// ドラッグ機能を無効化してモデルを元の位置に戻す
		if (typeof window.disableModelDrag === 'function') window.disableModelDrag();

		// 撮影モード終了後、省電力モードが有効なら再度カメラを停止
		if (window.powerSaveActive) {
			window.applyCameraPowerSave(true);
		}
	}

	// ---- MindAR 独自UIの表示/非表示 ----
	function hideMindARUI(hide) {
		document.querySelectorAll('.mindar-ui-overlay, [class*="mindar-ui"]').forEach(el => {
			el.style.visibility = hide ? 'hidden' : '';
		});
	}

	// ---- シャッター処理 ----
	async function takePhoto() {
		const now = Date.now();
		if (now - lastPhotoTime < PHOTO_COOLDOWN) return;
		// 撮影開始時点で時刻を記録することで、async の完了を待たずに連打を防止する
		lastPhotoTime = now;

		if (shutterBtn) {
			shutterBtn.disabled = true;
			shutterBtn.classList.add('capturing');
		}

		flash.classList.add('flash-on');
		await wait(80);
		flash.classList.remove('flash-on');

		// フォールバックストリームがロード中なら最大3秒待つ
		if (hiResLoading) {
			setMsg('📡 カメラ準備中...');
			const deadline = Date.now() + 3000;
			while (hiResLoading && Date.now() < deadline) {
				await wait(100);
			}
		}

		try {
			const blob = await compositeFrame();
			saveBlob(blob);
			setMsg('📷 保存しました！');
		} catch (e) {
			console.error('capture error:', e);
			setMsg('⚠ 保存に失敗しました');
		} finally {
			// クールダウン残り時間だけ待ってからボタンを再有効化
			const elapsed = Date.now() - lastPhotoTime;
			const remaining = Math.max(0, PHOTO_COOLDOWN - elapsed);
			await wait(remaining);
			if (shutterBtn) {
				shutterBtn.disabled = false;
				shutterBtn.classList.remove('capturing');
			}
		}
	}

	// ---- ARフレーム + 3Dモデルを合成して Blob を返す ----
	async function compositeFrame() {
		const mindARVideo = findCameraVideo();
		const mindTrack   = (mindARVideo && mindARVideo.srcObject && mindARVideo.srcObject.getVideoTracks)
			? mindARVideo.srcObject.getVideoTracks()[0]
			: null;

		// ============================================================
		// ① カメラ映像の取得（優先順位順）
		// ============================================================

		// 手段1: ImageCapture.grabFrame() — 既存トラックから現在解像度のフレームを取得
		const icResult = await tryImageCapture(mindTrack);

		// 手段2: 先読みした高解像度ストリーム (フォールバック)
		const hiResOk = !icResult && hiResVideo && hiResVideo.videoWidth > 0;

		// ソース解像度の確定
		const dpr = window.devicePixelRatio || 1;
		let srcW, srcH, camSrc;
		if (icResult) {
			srcW   = icResult.bitmap.width;
			srcH   = icResult.bitmap.height;
			camSrc = icResult.bitmap;
		} else if (hiResOk) {
			srcW   = hiResVideo.videoWidth;
			srcH   = hiResVideo.videoHeight;
			camSrc = hiResVideo;
		} else if (mindARVideo) {
			srcW   = mindARVideo.videoWidth;
			srcH   = mindARVideo.videoHeight;
			camSrc = mindARVideo;
		} else {
			srcW   = Math.round(window.innerWidth  * dpr);
			srcH   = Math.round(window.innerHeight * dpr);
			camSrc = null;
		}

		// ============================================================
		// ② クロップ計算
		//
		//  icResult（takePhoto + FOV補正済み）の場合:
		//    既にAR画角に揃えてあるので、画面アスペクト比のcoverクロップのみ。
		//    visibleRatio（videoの何割が見えるか）は不要。
		//
		//  hiResStream / MindAR video の場合:
		//    videoベースの画像なので visibleRatio クロップが必要。
		// ============================================================
		const screenW = window.innerWidth;
		const screenH = window.innerHeight;
		const screenRatio = screenW / screenH;

		const arW = mindARVideo ? mindARVideo.videoWidth  : screenW;
		const arH = mindARVideo ? mindARVideo.videoHeight : screenH;

		let cropW, cropH, cropX, cropY;

		// grabFrame は MindAR video と同じ画角なので、
		// video を画面に cover 表示したときの visiFbleRatio をそのまま適用する。
		const arCoverScale    = Math.max(screenW / arW, screenH / arH);
		const arVisibleRatioW = screenW / (arW * arCoverScale);
		const arVisibleRatioH = screenH / (arH * arCoverScale);

		cropW = Math.round(srcW * arVisibleRatioW);
		cropH = Math.round(srcH * arVisibleRatioH);
		cropX = Math.round((srcW - cropW) / 2);
		cropY = Math.round((srcH - cropH) / 2);

		const outW = cropW;
		const outH = cropH;

		console.log(`[capture] screen ${screenW}x${screenH} | AR video ${arW}x${arH}`);
		console.log(`[capture] visibleRatio W=${arVisibleRatioW.toFixed(3)} H=${arVisibleRatioH.toFixed(3)}`);
		console.log(`[capture] src ${srcW}x${srcH} → crop (${cropX},${cropY}) ${cropW}x${cropH}`);

		// ============================================================
		// ③ 合成キャンバスを作成してカメラ映像を描画
		//    ソースから cropX/Y 起点で cropW×cropH を切り出し、
		//    outW×outH キャンバス全体に描画する（= AR画面と同じ画角）
		// ============================================================
		const out = document.createElement('canvas');
		out.width  = outW;
		out.height = outH;
		const ctx = out.getContext('2d');

		if (camSrc) {
			ctx.drawImage(camSrc, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
			const label = icResult ? 'ImageCapture' : hiResOk ? 'hi-res stream' : 'MindAR video';
			console.log(`[capture] camera drawn via ${label}`);
		}

		// ============================================================
		// ④ A-Frame / MindAR の canvas (AR 3Dオブジェクト) を cover 合成
		// ============================================================
		await drawARLayerCover(ctx, outW, outH);

		// ============================================================
		// ⑤ 3Dモデル canvas (model-canvas) を cover 合成
		//    撮影モード中にモデル非表示が選択されている場合はスキップ
		// ============================================================
		const modelCanvas = document.getElementById('model-canvas');
		if (modelCanvas && modelCanvas.width > 0 && modelVisibleInCapture) {
			drawCover(ctx, modelCanvas, outW, outH);
		}

		// ============================================================
		// ⑥ フレームオーバーレイを合成
		//    contain スケール（左右・上方向にはみ出さない）で下揃え
		// ============================================================
		if (currentFrame && frameImageCache[currentFrame]) {
			const frameImg = frameImageCache[currentFrame];
			if (frameImg.complete && frameImg.naturalWidth > 0) {
				const fw = frameImg.naturalWidth;
				const fh = frameImg.naturalHeight;
				const scale = Math.min(outW / fw, outH / fh);
				const dw = fw * scale;
				const dh = fh * scale;
				const dx = (outW - dw) / 2;   // 水平中央
				const dy = 0;          // 上揃え
				ctx.drawImage(frameImg, dx, dy, dw, dh);
			}
		}

		// ビットマップを解放
		if (icResult && icResult.bitmap && typeof icResult.bitmap.close === 'function') {
			icResult.bitmap.close();
		}

		return new Promise((resolve, reject) => {
			out.toBlob(blob => blob ? resolve(blob) : reject(new Error('toBlob failed')), 'image/jpeg', 0.95);
		});
	}

	// ---- cover スケールで ImageBitmap/Canvas/Video を描画 ----
	function drawCover(ctx, src, dw, dh) {
		const sw = src.videoWidth  || src.width;
		const sh = src.videoHeight || src.height;
		if (!sw || !sh) return;
		const scale  = Math.max(dw / sw, dh / sh);
		const scaledW = sw * scale;
		const scaledH = sh * scale;
		const ox = (dw - scaledW) / 2;
		const oy = (dh - scaledH) / 2;
		ctx.drawImage(src, ox, oy, scaledW, scaledH);
	}

	// ---- AR レイヤー描画 (cover スケール) ----
	async function drawARLayerCover(ctx, w, h) {
		const aScene = document.querySelector('a-scene');
		if (aScene) {
			const aCanvas = aScene.querySelector('canvas') || aScene.canvas;
			if (aCanvas && aCanvas.width > 0) {
				drawCover(ctx, aCanvas, w, h);
				return true;
			}
		}
		if (window.arRenderer && window.arRenderer.domElement) {
			drawCover(ctx, window.arRenderer.domElement, w, h);
			return true;
		}
		return false;
	}

	// ---- MindAR のカメラ映像 <video> を探す ----
	function findCameraVideo() {
		const videos = document.querySelectorAll('video');
		let bestVideo = null;
		let bestScore = -1;
		for (const v of videos) {
			if (v.srcObject && v.readyState >= 2 && v.videoWidth > 0) {
				const track = v.srcObject.getVideoTracks ? v.srcObject.getVideoTracks()[0] : null;
				let score = 0;
				if (track) {
					const s = track.getSettings ? track.getSettings() : {};
					if (s.facingMode === 'environment') score += 1000;
					if (typeof s.width === 'number' && typeof s.height === 'number') score += s.width * s.height;
				}
				if (score > bestScore) {
					bestScore = score;
					bestVideo = v;
				}
			}
		}
		return bestVideo;
	}

	// ---- Blob を <a download> で保存 ----
	function saveBlob(blob) {
		const url  = URL.createObjectURL(blob);
		const link = document.createElement('a');
		const ts   = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
		link.href     = url;
		link.download = `ar-photo-${ts}.jpg`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		setTimeout(() => URL.revokeObjectURL(url), 5000);
	}

	// ---- メッセージ表示 ----
	function setMsg(text) {
		clearTimeout(msgTimer);
		captureMsg.textContent = text;
		if (text) {
			captureMsg.classList.add('visible');
			msgTimer = setTimeout(() => captureMsg.classList.remove('visible'), 2500);
		} else {
			captureMsg.classList.remove('visible');
		}
	}

	function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

	// ---- 省電力モードトグル ----
	//
	// 【戦略】
	//  オン:
	//   ① MindAR システムを stop() → 画像認識ループ停止＋カメラ解放
	//   ② a-scene.pause() → A-Frame レンダリングループ停止
	//   ③ 残存 video の srcObject を null にしてトラックを stop()
	//      → カメラハードウェアを完全にオフにする
	//   ④ 音声 keepAlive 停止
	//   ※ model-canvas は表示したまま（Three.js は独立して動き続ける）
	//
	//  オフ:
	//   ① a-scene.play() → A-Frame 再開
	//   ② MindAR システムを start() → カメラ再取得＋画像認識再開
	//   ③ 音声 keepAlive 再開
	// --------------------------------------------------------
	window.powerSaveActive = false;

	window.applyCameraPowerSave = function(enable) {
		const sceneEl = document.querySelector('a-scene');

		if (enable) {
			// ===== 省電力 ON =====

			// ① MindAR の画像認識ループを停止（内部でカメラトラックも解放される）
			const mindARSystem = sceneEl && sceneEl.systems && sceneEl.systems['mindar-image-system'];
			if (mindARSystem && typeof mindARSystem.stop === 'function') {
				try { mindARSystem.stop(); } catch (e) { console.warn('[powerSave] mindar stop:', e); }
			}

			// ② A-Frame レンダリングループを停止
			if (sceneEl && typeof sceneEl.pause === 'function') {
				sceneEl.pause();
			}

			// ③ MindAR が解放しきれていない video トラックを念のため完全停止
			document.querySelectorAll('video').forEach(v => {
				if (v.srcObject) {
					v.srcObject.getVideoTracks().forEach(t => t.stop());
					v.srcObject = null;
				}
			});

			// ④ 音声 keepAlive を停止
			if (typeof window.stopAudioKeepalive === 'function') {
				window.stopAudioKeepalive();
			}

			console.log('[powerSave] ON — camera hardware stopped');

		} else {
			// ===== 省電力 OFF =====

			// ① A-Frame レンダリングループを再開
			if (sceneEl && typeof sceneEl.play === 'function') {
				sceneEl.play();
			}

			// ② MindAR を再起動（内部でカメラを新規取得する）
			const mindARSystem = sceneEl && sceneEl.systems && sceneEl.systems['mindar-image-system'];
			if (mindARSystem && typeof mindARSystem.start === 'function') {
				try { mindARSystem.start(); } catch (e) { console.warn('[powerSave] mindar start:', e); }
			}

			// ③ 音声 keepAlive を再開
			if (typeof window.startAudioKeepalive === 'function') {
				window.startAudioKeepalive();
			}

			console.log('[powerSave] OFF — camera restarted');
		}
	};

	if (powerSaveBtn) {
		powerSaveBtn.addEventListener('click', () => {
			if (isCaptureMode) return;
			window.powerSaveActive = !window.powerSaveActive;
			powerSaveBtn.classList.toggle('active', window.powerSaveActive);
			window.applyCameraPowerSave(window.powerSaveActive);
		});
	}

	// ---- 3Dモデル表示/非表示を適用 ----
	function applyModelVisibility() {
		const modelCanvas = document.getElementById('model-canvas');
		if (modelCanvas) {
			modelCanvas.style.opacity = modelVisibleInCapture ? '' : '0';
		}
		const iconVisible = document.getElementById('model-icon-visible');
		const iconHidden  = document.getElementById('model-icon-hidden');
		if (iconVisible) iconVisible.style.display = modelVisibleInCapture ? ''     : 'none';
		if (iconHidden)  iconHidden.style.display  = modelVisibleInCapture ? 'none' : '';
		if (modelToggleBtn) {
			modelToggleBtn.classList.toggle('model-hidden', !modelVisibleInCapture);
		}
	}

	// ---- イベント ----
	if (captureModeBtn) captureModeBtn.addEventListener('click', enterCaptureMode);
	if (exitBtn)        exitBtn.addEventListener('click', exitCaptureMode);

	if (modelToggleBtn) {
		modelToggleBtn.addEventListener('click', () => {
			modelVisibleInCapture = !modelVisibleInCapture;
			applyModelVisibility();
		});
	}

	// シャッターはタッチ端末では touchstart、非タッチ端末では click のみ登録する。
	// 両方登録すると touchstart 後に click も発火して二重発火になるため、
	// ontouchstart の有無でタッチ対応を判定し排他的に登録する。
	if (shutterBtn) {
		if ('ontouchstart' in window) {
			shutterBtn.addEventListener('touchstart', (e) => {
				e.preventDefault(); // スクロール等のデフォルト動作を抑制
				takePhoto();
			}, { passive: false });
		} else {
			shutterBtn.addEventListener('click', takePhoto);
		}
	}

})();