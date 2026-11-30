import './style.css';
import * as THREE from 'three';
import { buildFactory } from './scene/factory';
import { createPlayerController } from './player/playerController';
import { DeviceStateStore } from './interaction/deviceState';
import { createInteractionManager } from './interaction/interactionManager';
import { HistoryProgress } from './history/historyProgress';
import { getHistoryTopicLabel } from './history/historyData';
import { ExhibitionManager, type ExhibitionManagerHandle } from './history/exhibitionManager';
import { createUiModeController } from './ui/uiMode';
import { createExhibitionIntro } from './ui/exhibitionIntro';
import { createTourPanel } from './ui/tourPanel';
import { createToast } from './ui/toast';
import { createVisitorFlow, type VisitorFlowHandle } from './experience/visitorFlow';
import { createTouchControls, type TouchControlsHandle } from './ui/touchControls';
import { createKioskMode, type KioskModeHandle } from './experience/kioskMode';
import { createRenderQuality } from './experience/renderQuality';

const searchParams = new URLSearchParams(window.location.search);
const isKiosk = searchParams.get('kiosk') === '1';
const skipIntro = searchParams.get('skipIntro') === '1';
const inputOverride = searchParams.get('input');
const coarsePointer = window.matchMedia('(pointer: coarse) and (hover: none)').matches;
const isTouch = inputOverride === 'touch'
  || (inputOverride !== 'mouse'
    && navigator.maxTouchPoints > 0
    && coarsePointer);
const lowQuality = searchParams.get('quality') === 'low';
const renderQuality = createRenderQuality({ isKiosk, isTouch, lowQuality });

document.body.classList.toggle('is-kiosk', isKiosk);
document.body.classList.toggle('is-touch', isTouch);

const container = document.querySelector<HTMLDivElement>('#app');
if (!container) {
  throw new Error('未找到 #app 容器，页面无法初始化。');
}

// ---------------------------------------------------------------
// 渲染器
// ---------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(renderQuality.pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
container.appendChild(renderer.domElement);

// ---------------------------------------------------------------
// 场景与相机
// ---------------------------------------------------------------
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  400,
);
// ---------------------------------------------------------------
// 场景内容（地面、锅炉、管道、齿轮、蒸汽机、煤运、仓储、厂房骨架、灯光、雾效、蒸汽）
// ---------------------------------------------------------------
const bufferSize = new THREE.Vector2();
const deviceState = new DeviceStateStore();
const factory = buildFactory(scene, renderer, deviceState);

// 第四阶段：第三人称角色、碰撞和相机跟随。
// OrbitControls 已移除，鼠标输入只交给角色相机，避免两套控制器争夺指针。
const playerController = createPlayerController(
  scene,
  camera,
  renderer.domElement,
  { touchMode: isTouch },
);

// 第五阶段：距离判定、最近设备、统一面板与设备状态。
// 第六阶段：UiModeController 统一仲裁设备/历史两种 UI 模态。
const uiMode = createUiModeController({
  setModalActive: (active) => playerController.setModalActive(active),
});

const historyProgress = new HistoryProgress();
let exhibition: ExhibitionManagerHandle | null = null;
let visitorFlow: VisitorFlowHandle | null = null;
let touchControls: TouchControlsHandle | null = null;
let kioskMode: KioskModeHandle | null = null;

const interaction = createInteractionManager({
  player: playerController.player,
  state: deviceState,
  getTelemetry: () => factory.getDeviceTelemetry(),
  uiMode,
  openHistoryTopic: (topicId) => exhibition?.openTopic(topicId),
  getHistoryTopicLabel,
  onPanelChange: (deviceId) => visitorFlow?.handlePanelChange(deviceId),
  onTargetChange: (label) => touchControls?.setTarget(label),
});

exhibition = new ExhibitionManager({
  scene,
  progress: historyProgress,
  uiMode,
});
const exhibitionManager = exhibition;

// 第七阶段：序厅、五站导览、结束页与会话状态。
const toast = createToast();
const intro = createExhibitionIntro({
  onStartTour: () => visitorFlow?.startVisit(true),
  onFreeExplore: () => visitorFlow?.startVisit(false),
  onFullscreen: () => {
    void kioskMode?.requestFullscreen();
  },
  onEndingContinue: () => visitorFlow?.continueVisit(),
  onEndingIntro: () => visitorFlow?.openIntro(),
  onEndingRestart: () => visitorFlow?.restartVisit(),
  onNextVisitor: () => visitorFlow?.nextVisitor(),
});
const tour = createTourPanel({
  onStepSelect: (id) => visitorFlow?.selectTourStep(id),
  onSkip: () => visitorFlow?.skipTour(),
  onEnd: () => visitorFlow?.openEnding(),
});

visitorFlow = createVisitorFlow({
  uiMode,
  progress: historyProgress,
  intro,
  tour,
  toast,
  getPosition: () => ({
    x: playerController.player.state.position.x,
    z: playerController.player.state.position.z,
  }),
  resetPlayer: () => playerController.reset(),
  requestPointerLock: () => playerController.requestPointerLock(),
  closeDevicePanel: () => interaction.closePanel(),
  closeHistory: () => exhibitionManager.close(),
  isKiosk,
  skipIntro,
});

// 只读诊断接口，供自动验收与现场排查读取状态；不提供任何写操作。
(window as unknown as { __sfDebug?: () => unknown }).__sfDebug = () => ({
  player: playerController.getDebugState(),
  visit: visitorFlow?.getDebugState() ?? null,
  uiMode: uiMode.mode,
  quality: renderQuality.profile,
});

// 粒子点尺寸需要与实际绘制缓冲区分辨率、相机视场角同步
function syncViewport(): void {
  renderer.getDrawingBufferSize(bufferSize);
  factory.resize(bufferSize.y, camera.fov);
}

syncViewport();

// ---------------------------------------------------------------
// 渲染循环
// ---------------------------------------------------------------
let lastFrameTime = performance.now();
let simulationTime = 0;

function animate(): void {
  const now = performance.now();
  const delta = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  // 使用只在实际渲染时累加的时间，避免切回页面后动画相位突跳
  simulationTime += delta;

  factory.update(delta, simulationTime);
  playerController.update(delta);

  const command = playerController.consumeInteractionCommand();
  // H 优先于 E：同一帧同时按下时，历史入口先取得模态，设备面板不再抢开。
  const interactionCommand = command.history || command.cancel
    ? { ...command, interact: false }
    : command;

  interaction.update(delta, interactionCommand);
  exhibitionManager.update(delta, command);
  visitorFlow?.update(delta);
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

// ---------------------------------------------------------------
// 窗口尺寸响应
// ---------------------------------------------------------------
function handleResize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(renderQuality.pixelRatio);
  renderer.setSize(width, height);
  syncViewport();
}

window.addEventListener('resize', handleResize);

// 切到后台时暂停渲染，回到页面后恢复，避免无意义的 GPU 占用。
function handleVisibilityChange(): void {
  if (document.hidden) {
    renderer.setAnimationLoop(null);
  } else {
    lastFrameTime = performance.now();
    renderer.setAnimationLoop(animate);
  }
}

document.addEventListener('visibilitychange', handleVisibilityChange);

// ---------------------------------------------------------------
// 页面卸载时释放蒸汽纹理、几何体、材质与渲染器资源
// ---------------------------------------------------------------
let disposed = false;

function handlePageHide(): void {
  if (disposed) {
    return;
  }
  disposed = true;

  renderer.setAnimationLoop(null);
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('visibilitychange', handleVisibilityChange);

  visitorFlow?.dispose();
  intro.dispose();
  tour.dispose();
  toast.dispose();
  kioskMode?.dispose();
  touchControls?.dispose();
  interaction.dispose();
  exhibitionManager.dispose();
  uiMode.dispose();
  historyProgress.dispose();
  playerController.dispose();
  factory.dispose();
  deviceState.dispose();
  renderer.dispose();
}

window.addEventListener('pagehide', handlePageHide);

// 序厅在初始化末尾才接管，确保场景和 HUD 已经就绪。
if (isKiosk) {
  kioskMode = createKioskMode({
    visitorFlow,
    toast,
    setFullscreenNote: (message) => intro.setFullscreenNote(message),
    isTouchInteracting: () => touchControls?.isInteracting() ?? false,
  });
  document.querySelector<HTMLButtonElement>('#experience-fullscreen')?.addEventListener('click', () => {
    void kioskMode?.requestFullscreen();
  });
}

if (isTouch) {
  const touchRoot = document.querySelector<HTMLElement>('#touch-controls');
  if (touchRoot) {
    touchControls = createTouchControls({
      root: touchRoot,
      input: playerController.touch,
      uiMode,
    });
  }
}

visitorFlow.start();

