// ============================================================
//  3D モデルオーバーレイ (Three.js)
// ============================================================

let scene, camera, renderer, model, modelGroup, animationMixer, animationActions = [];
let animationClock, animationPlaying = false, isAnimating = true;
const INITIAL_POSE_TIME = 0.01;

// iOS Safari のページピンチズームで固定オーバーレイの座標がずれるのを防ぐ。
function preventPageZoom(e) {
	e.preventDefault();
}

document.addEventListener('gesturestart', preventPageZoom, { passive: false });
document.addEventListener('gesturechange', preventPageZoom, { passive: false });
document.addEventListener('gestureend', preventPageZoom, { passive: false });
document.addEventListener('touchmove', (e) => {
	if (e.touches.length > 1) e.preventDefault();
}, { passive: false });

// ============================================================
//  ★ 調整用パラメータ ★
//  MODEL_SCALE : モデルの大きさ（大きいほど巨大）
//  MODEL_X / MODEL_Y の入力仕様:
//   -1..1      : 画面端基準（-1 = 左/下端, 0 = 中央, 1 = 右/上端）
//   -100..100  : 画面比率[%]（-100 = 左/下端, 100 = 右/上端）
//   それ以外   : 画面ピクセル(px)として扱う（0 = 中央, 右/上が正）
// ============================================================
const MODEL_SCALE = 1.25;
const MODEL_X     = -0.5;
const MODEL_Y     = 40.0;
const MODEL_ROTATION_Y = Math.PI;

function toWorldOffset(value, halfWorldSpan, halfPixelSpan) {
	const abs = Math.abs(value);

	if (abs <= 1) {
		return value * halfWorldSpan;
	}

	if (abs <= 100) {
		return (value / 100) * halfWorldSpan;
	}

	// px -> world へ変換（半画面ピクセル比率で線形変換）
	if (halfPixelSpan <= 0) return 0;
	return (value / halfPixelSpan) * halfWorldSpan;
}

function applyModelOffset() {
	if (!camera || !modelGroup) return;

	// カメラからモデルまでの距離で可視範囲を計算し、
	// -1..1 の値を画面座標に線形マッピングする。
	const distance = camera.position.z - modelGroup.position.z;
	const vFov = THREE.MathUtils.degToRad(camera.fov);
	const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
	const visibleWidth = visibleHeight * camera.aspect;

	const halfW = visibleWidth / 2;
	const halfH = visibleHeight / 2;
	const halfPixelW = window.innerWidth / 2;
	const halfPixelH = window.innerHeight / 2;

	// ピクセル→ワールド変換係数を更新（ドラッグ計算に使用）
	if (halfPixelW > 0) _drag.pixelToWorldX = halfW / halfPixelW;
	if (halfPixelH > 0) _drag.pixelToWorldY = halfH / halfPixelH;

	// ドラッグ中は位置を上書きしない
	if (_drag.active) return;

	modelGroup.position.x = toWorldOffset(MODEL_X, halfW, halfPixelW) + _drag.offsetX;
	modelGroup.position.y = toWorldOffset(MODEL_Y, halfH, halfPixelH) + _drag.offsetY;
}

function faceCamera() {
	if (!camera || !modelGroup) return;

	modelGroup.lookAt(camera.position);
	modelGroup.rotateY(MODEL_ROTATION_Y);
}

function isBubbleVisible() {
	return Boolean(document.querySelector('.bubble.visible'));
}

function setInitialAnimationPose() {
	if (!animationMixer) return;

	animationActions.forEach((action) => action.reset().play());
	animationMixer.setTime(INITIAL_POSE_TIME);
	animationActions.forEach((action) => { action.paused = true; });
}

function updateModelAnimation() {
	if (!animationMixer) return;

	const shouldPlay = isBubbleVisible();
	if (shouldPlay === animationPlaying) return;

	if (shouldPlay) {
		animationActions.forEach((action) => {
			action.paused = false;
			action.reset().play();
		});
		animationPlaying = true;
	} else {
		setInitialAnimationPose();
		animationPlaying = false;
	}
}

// ライトの影響を受けない MeshBasicMaterial に置き換えて、影・陰影をなくす
function removeModelShading(root) {
	root.traverse((obj) => {
		if (!obj.isMesh) return;
		obj.castShadow = false;
		obj.receiveShadow = false;

		const convert = (m) => {
			const basic = new THREE.MeshBasicMaterial({
				map: m.map || null,
				color: m.color ? m.color.clone() : 0xffffff,
				transparent: m.transparent,
				opacity: m.opacity,
				alphaTest: m.alphaTest,
				side: m.side,
				vertexColors: m.vertexColors,
			});
			m.dispose();
			return basic;
		};
		obj.material = Array.isArray(obj.material)
			? obj.material.map(convert)
			: convert(obj.material);
	});
}

function initModel() {
	const canvas = document.getElementById('model-canvas');
	if (!canvas) return;

	const width  = window.innerWidth;
	const height = window.innerHeight;

	scene = new THREE.Scene();
	scene.background = null;
	scene.fog = null;

	camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
	camera.position.z = 5;

	renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
	renderer.setPixelRatio(window.devicePixelRatio);
	renderer.setSize(width, height);
	animationClock = new THREE.Clock();

	// テクスチャの色が暗くならないよう出力色空間を指定 (three.js のバージョン差に対応)
	if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
	else renderer.outputEncoding = THREE.sRGBEncoding;

	// ※ モデルは MeshBasicMaterial に置き換えるためライトは不要

	// ダミーグループでモデルを包む
	// → グループの position でオフセット、子モデルで中心補正
	modelGroup = new THREE.Group();
	modelGroup.rotation.y = MODEL_ROTATION_Y;
	scene.add(modelGroup);

	const loader = new THREE.GLTFLoader();
	loader.load('./fox.glb', (gltf) => {
		model = gltf.scene;
		modelGroup.add(model);
		if (gltf.animations.length > 0) {
			animationMixer = new THREE.AnimationMixer(model);
			animationActions = gltf.animations.map((clip) => animationMixer.clipAction(clip));
			setInitialAnimationPose();
			console.log('model animations:', gltf.animations.map((clip) => clip.name || '(unnamed)'));
		} else {
			console.warn('The loaded model does not contain animations.');
		}

		// 影・陰影を消す
		removeModelShading(model);

		// ① スケール適用
		model.updateMatrixWorld(true);
		const box    = new THREE.Box3().setFromObject(model);
		const size   = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		const maxDim = Math.max(size.x, size.y, size.z);
		const s      = MODEL_SCALE / maxDim;
		model.scale.set(s, s, s);

		// ② 子モデルの中心を補正（グループ原点 = モデル中心）
		model.position.set(
			-(center.x * s),
			-(center.y * s),
			-(center.z * s)
		);

		// ③ グループごとオフセット移動（ここが純粋な位置指定）
		applyModelOffset();

		console.log('group pos:', modelGroup.position.x, modelGroup.position.y);
		animate();
	}, undefined, (error) => {
		console.error('Error loading model:', error);
	});

	window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
	const width  = window.innerWidth;
	const height = window.innerHeight;
	camera.aspect = width / height;
	camera.updateProjectionMatrix();
	renderer.setSize(width, height);
	applyModelOffset();
}

function animate() {
	if (!isAnimating) return;
	requestAnimationFrame(animate);
	applyModelOffset();
	updateModelAnimation();
	const delta = animationClock.getDelta();
	if (animationPlaying) animationMixer.update(delta);

	// 省電力モード中（かつ撮影モードでない）は黒背景、それ以外は透明
	if (window.powerSaveActive && !window.isCaptureModeActive) {
		renderer.setClearColor(0x000000, 1);
	} else {
		renderer.setClearColor(0x000000, 0);
	}

	faceCamera();
	renderer.render(scene, camera);
}

// 省電力モードから呼ばれる: canvas は常に表示したまま背景色だけ切り替える
window.setModelOverlayPowerSave = function(enable) {
	// canvas は hide しない — animate ループが黒背景 or 透明を切り替える
	// (window.powerSaveActive は capture.js 側で先にセットされる)
};

// ============================================================
//  ドラッグ機能
// ============================================================
const _drag = {
	enabled: false,
	active: false,
	startX: 0, startY: 0,
	offsetX: 0, offsetY: 0,
	baseX: 0, baseY: 0,
	pixelToWorldX: 1, pixelToWorldY: 1,
};

function _dragStart(e) {
	if (!_drag.enabled || !modelGroup) return;
	// 非表示中はドラッグしない
	const cv = document.getElementById('model-canvas');
	if (cv && cv.style.opacity === '0') return;
	e.preventDefault();
	_drag.active = true;
	const t = e.touches ? e.touches[0] : e;
	_drag.startX = t.clientX;
	_drag.startY = t.clientY;
	_drag.baseX  = modelGroup.position.x;
	_drag.baseY  = modelGroup.position.y;
	if (cv) cv.style.cursor = 'grabbing';
}

function _dragMove(e) {
	if (!_drag.active || !modelGroup) return;
	e.preventDefault();
	const t = e.touches ? e.touches[0] : e;
	const dx =   (t.clientX - _drag.startX) * _drag.pixelToWorldX;
	const dy =  -(t.clientY - _drag.startY) * _drag.pixelToWorldY;
	modelGroup.position.x = _drag.baseX + dx;
	modelGroup.position.y = _drag.baseY + dy;
	_drag.offsetX = dx;
	_drag.offsetY = dy;
}

function _dragEnd() {
	if (!_drag.active) return;
	// 手を離した位置から offsetX/Y を逆算して確定
	if (camera && modelGroup) {
		const dist = camera.position.z - modelGroup.position.z;
		const vFov = THREE.MathUtils.degToRad(camera.fov);
		const vh = 2 * Math.tan(vFov / 2) * dist;
		const vw = vh * camera.aspect;
		const hW = vw / 2, hH = vh / 2;
		const hPW = window.innerWidth / 2, hPH = window.innerHeight / 2;
		_drag.offsetX = modelGroup.position.x - toWorldOffset(MODEL_X, hW, hPW);
		_drag.offsetY = modelGroup.position.y - toWorldOffset(MODEL_Y, hH, hPH);
	}
	_drag.active = false;
	const cv = document.getElementById('model-canvas');
	if (cv) cv.style.cursor = _drag.enabled ? 'grab' : '';
}

window.enableModelDrag = function () {
	_drag.enabled = true;
	_drag.offsetX = 0;
	_drag.offsetY = 0;
	const cv = document.getElementById('model-canvas');
	if (!cv) return;
	cv.style.pointerEvents = 'auto';
	cv.style.cursor = 'grab';
	cv.addEventListener('mousedown',   _dragStart, { passive: false });
	cv.addEventListener('touchstart',  _dragStart, { passive: false });
	window.addEventListener('mousemove',  _dragMove, { passive: false });
	window.addEventListener('touchmove',  _dragMove, { passive: false });
	window.addEventListener('mouseup',    _dragEnd);
	window.addEventListener('touchend',   _dragEnd);
	window.addEventListener('touchcancel',_dragEnd);
};

window.disableModelDrag = function () {
	_drag.enabled = false;
	_drag.active  = false;
	_drag.offsetX = 0;
	_drag.offsetY = 0;
	const cv = document.getElementById('model-canvas');
	if (!cv) return;
	cv.style.pointerEvents = 'none';
	cv.style.cursor = '';
	cv.removeEventListener('mousedown',   _dragStart);
	cv.removeEventListener('touchstart',  _dragStart);
	window.removeEventListener('mousemove',  _dragMove);
	window.removeEventListener('touchmove',  _dragMove);
	window.removeEventListener('mouseup',    _dragEnd);
	window.removeEventListener('touchend',   _dragEnd);
	window.removeEventListener('touchcancel',_dragEnd);
};

document.addEventListener('DOMContentLoaded', () => {
	setTimeout(initModel, 500);
});