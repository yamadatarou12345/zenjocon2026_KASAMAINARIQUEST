// ============================================================
//  バックグラウンド/復帰対応 (lifecycle.js)  ※ qr.js の後に読み込む
//
//  ・非表示(アプリ切替・画面ロック・別タブ)になったら
//      音声停止 + カメラ/画像認識を停止（省電力モードと同じ処理を再利用）
//  ・表示に戻ったら カメラ/MindAR を再起動し、音声を復帰
//  ・iOSのbfcache復帰(pageshow)、OSにカメラを奪われた場合(監視)にも対応
//  ・同じサイトを別タブで開いたら、裏に回った古いタブの音声・カメラを止める
//  ・ユーザーが省電力ボタンで止めている間は勝手に再開しない
// ============================================================
(function () {
	let autoPaused   = false;   // このファイルが止めた状態
	let hadLiveVideo = false;   // 一度でもカメラ映像が生きていたか
	let lastRestart  = 0;
	let resumeTimer  = null;

	const tabId = Math.random().toString(36).slice(2);
	let channel = null;
	try {
		if ('BroadcastChannel' in window) channel = new BroadcastChannel('ar-spot-tabs');
	} catch (_) { channel = null; }

	function notifyActive() {
		try { if (channel) channel.postMessage({ id: tabId }); } catch (_) {}
	}

	function liveVideo() {
		for (const v of document.querySelectorAll('video')) {
			if (!v.srcObject || !v.srcObject.getVideoTracks) continue;
			const t = v.srcObject.getVideoTracks()[0];
			if (t && t.readyState === 'live') return v;
		}
		return null;
	}

	function pause() {
		clearTimeout(resumeTimer);
		if (typeof stopCurrentAudio === 'function') stopCurrentAudio();
		if (autoPaused) return;
		if (window.powerSaveActive) return; // ユーザー操作で既に停止中
		if (typeof window.applyCameraPowerSave !== 'function') return;
		autoPaused = true;
		window.applyCameraPowerSave(true);
		console.log('[lifecycle] paused (hidden)');
	}

	function resume() {
		if (!autoPaused) return;
		autoPaused = false;
		lastRestart = Date.now();
		hadLiveVideo = false;
		window.applyCameraPowerSave(false);
		try {
			if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') {
				audioCtx.resume().catch(() => {});
			}
		} catch (_) {}
		console.log('[lifecycle] resumed (visible)');
	}

	// 復帰直後の一瞬の切替ではカメラを再起動しないよう少し待つ
	function onVisible() {
		clearTimeout(resumeTimer);
		notifyActive();
		resumeTimer = setTimeout(() => { if (!document.hidden) resume(); }, 300);
	}

	document.addEventListener('visibilitychange', () => {
		if (document.hidden) pause(); else onVisible();
	});
	// ページ離脱 / iOS の bfcache 復帰
	window.addEventListener('pagehide', pause);
	window.addEventListener('pageshow', () => { if (!document.hidden) onVisible(); });

	// 別タブで開かれたら、裏に回った側は止める
	if (channel) {
		channel.onmessage = (e) => {
			if (e.data && e.data.id !== tabId && document.hidden) pause();
		};
	}
	notifyActive();

	// カメラが勝手に止まった(OSに奪われた等)場合の自動復旧
	setInterval(() => {
		if (document.hidden || autoPaused || window.powerSaveActive) return;
		if (Date.now() - lastRestart < 8000) return;
		if (liveVideo()) { hadLiveVideo = true; return; }
		if (!hadLiveVideo || typeof window.applyCameraPowerSave !== 'function') return;
		console.log('[lifecycle] camera lost -> restarting');
		hadLiveVideo = false;
		lastRestart = Date.now();
		window.applyCameraPowerSave(true);
		setTimeout(() => { if (!document.hidden && !window.powerSaveActive) window.applyCameraPowerSave(false); }, 500);
	}, 2000);
})();
