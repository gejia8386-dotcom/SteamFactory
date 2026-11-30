import type { HistoryProgress } from '../history/historyProgress';
import type { UiModeController } from '../ui/uiMode';
import type { ExhibitionIntroHandle } from '../ui/exhibitionIntro';
import type { TourPanelHandle } from '../ui/tourPanel';
import type { TourStepId } from './tourData';
import { TOUR_STEPS } from './tourData';
import type { InteractionDeviceId } from '../interaction/interactionTypes';
import type { ToastHandle } from '../ui/toast';
import {
  HISTORY_TIMELINE,
  PROCESS_STEPS,
  READABLE_TOPIC_IDS,
} from '../history/historyData';

export interface VisitorFlowOptions {
  readonly uiMode: UiModeController;
  readonly progress: HistoryProgress;
  readonly intro: ExhibitionIntroHandle;
  readonly tour: TourPanelHandle;
  readonly toast: ToastHandle;
  readonly getPosition: () => { x: number; z: number };
  readonly resetPlayer: () => void;
  readonly requestPointerLock: () => void;
  readonly closeDevicePanel: () => void;
  readonly closeHistory: () => void;
  readonly isKiosk: boolean;
  readonly skipIntro: boolean;
}

export interface VisitorFlowDebugState {
  tourActive: boolean;
  tourVisible: boolean;
  completedSteps: number;
  currentIndex: number;
  visitedDevices: number;
  sessionDurationMs: number;
  uiMode: string;
}

export interface VisitorFlowHandle {
  start(): void;
  startVisit(withTour: boolean): void;
  update(delta: number): void;
  openIntro(): void;
  openEnding(): void;
  startTour(): void;
  toggleTour(): boolean;
  selectTourStep(id: TourStepId): void;
  skipTour(): void;
  handlePanelChange(deviceId: InteractionDeviceId | null): void;
  continueVisit(): void;
  restartVisit(): void;
  nextVisitor(): void;
  getDebugState(): VisitorFlowDebugState;
  dispose(): void;
}

const MOVE_STEP_DISTANCE = 6;
const MAX_TRACKED_DELTA = 3;

function formatSeconds(durationMs: number): string {
  const minutes = Math.max(0, Math.round(durationMs / 60000));
  return minutes < 1 ? '不到 1 分钟' : `${minutes} 分钟`;
}

export function createVisitorFlow(options: VisitorFlowOptions): VisitorFlowHandle {
  const {
    uiMode,
    progress,
    intro,
    tour,
    toast,
    isKiosk,
  } = options;

  const stepsDone: Record<TourStepId, boolean> = {
    observe: false,
    coal: false,
    boiler: false,
    engine: false,
    history: false,
  };
  const visitedDevices = new Set<InteractionDeviceId>();
  let tourInitialized = false;
  let tourActive = false;
  let currentIndex = 0;
  let completedSteps = 0;
  let sessionStart = 0;
  let lastPosition = { ...options.getPosition() };
  let movedDistance = 0;
  let readBaseline = new Set<string>();
  let disposed = false;

  const experienceTour = document.querySelector<HTMLButtonElement>('#experience-tour');
  const experienceEnd = document.querySelector<HTMLButtonElement>('#experience-end');
  const experienceHelp = document.querySelector<HTMLButtonElement>('#experience-help');
  const quickHelp = document.querySelector<HTMLElement>('#quick-help');
  const tourCount = document.querySelector<HTMLElement>('#experience-tour-count');
  const touchTour = document.querySelector<HTMLButtonElement>('#touch-tour');

  const renderTour = (): void => {
    const steps = TOUR_STEPS.map((step, index) => ({
      id: step.id,
      done: stepsDone[step.id],
      current: index === currentIndex,
    }));
    tour.update({
      steps,
      currentIndex,
      completedCount: completedSteps,
    });
    if (tourCount) {
      tourCount.textContent = `${completedSteps}/5`;
    }
  };

  const firstIncompleteIndex = (): number => {
    const index = TOUR_STEPS.findIndex((step) => !stepsDone[step.id]);
    return index >= 0 ? index : TOUR_STEPS.length - 1;
  };

  const completeStep = (id: TourStepId): void => {
    if (!tourActive || stepsDone[id]) {
      return;
    }
    stepsDone[id] = true;
    completedSteps += 1;
    const definition = TOUR_STEPS.find((step) => step.id === id);
    toast.show(`${definition?.no ?? ''} / 05 已记录：${definition?.title ?? ''}`);
    currentIndex = firstIncompleteIndex();
    renderTour();

    if (completedSteps >= TOUR_STEPS.length) {
      toast.show('五站参观完成。你已从煤与铁走到蒸汽、运动与档案。', 2600);
    }
  };

  const getStats = () => {
    const snapshot = progress.getSnapshot();
    return {
      devices: visitedDevices.size,
      deviceTotal: 4,
      read: snapshot.readTopicIds.length,
      readTotal: READABLE_TOPIC_IDS.length,
      timeline: snapshot.visitedTimelineIds.length,
      timelineTotal: HISTORY_TIMELINE.length,
      process: snapshot.completedProcessIds.length,
      processTotal: PROCESS_STEPS.length,
      durationMs: sessionStart > 0 ? Date.now() - sessionStart : 0,
    };
  };

  const resetTourSession = (): void => {
    for (const step of TOUR_STEPS) {
      stepsDone[step.id] = false;
    }
    tourInitialized = false;
    tourActive = false;
    completedSteps = 0;
    currentIndex = 0;
    movedDistance = 0;
    readBaseline = new Set(progress.getSnapshot().readTopicIds);
  };

  const startVisit = (withTour: boolean): void => {
    if (disposed) {
      return;
    }
    if (uiMode.isActive('intro')) {
      uiMode.release('intro');
    }
    intro.hideIntro();
    sessionStart = Date.now();
    visitedDevices.clear();
    resetTourSession();
    lastPosition = { ...options.getPosition() };
    if (withTour) {
      startTour();
    } else {
      tour.hide();
    }
    // 开始导览时先把鼠标留给导览清单；点击画面后再锁定。自由探索可直接锁定。
    if (!withTour) {
      options.requestPointerLock();
    }
  };

  const startTour = (): void => {
    if (disposed || uiMode.mode !== 'none') {
      return;
    }
    if (!tourInitialized) {
      tourInitialized = true;
      readBaseline = new Set(progress.getSnapshot().readTopicIds);
      movedDistance = 0;
      lastPosition = { ...options.getPosition() };
      if (readBaseline.size >= READABLE_TOPIC_IDS.length) {
        stepsDone.history = true;
        completedSteps = Math.max(completedSteps, 1);
      }
    }
    tourActive = true;
    currentIndex = firstIncompleteIndex();
    renderTour();
    tour.show();
  };

  const openIntro = (): void => {
    if (disposed) {
      return;
    }
    if (uiMode.isActive('device')) {
      options.closeDevicePanel();
    }
    if (uiMode.isActive('history')) {
      options.closeHistory();
    }
    if (uiMode.isActive('ending')) {
      intro.hideEnding();
      uiMode.release('ending');
    }
    if (uiMode.mode !== 'none') {
      return;
    }
    tour.hide();
    intro.showIntro();
    uiMode.claim('intro');
  };

  const openEnding = (): void => {
    if (disposed || uiMode.mode !== 'none') {
      return;
    }
    tour.hide();
    const stats = getStats();
    intro.showEnding(stats);
    uiMode.claim('ending');
  };

  const continueVisit = (): void => {
    if (!uiMode.isActive('ending')) {
      return;
    }
    intro.hideEnding();
    uiMode.release('ending');
    toast.show('继续参观。已读记录与设备状态保持不变。');
  };

  const restartVisit = (): void => {
    if (!uiMode.isActive('ending')) {
      return;
    }
    intro.hideEnding();
    uiMode.release('ending');
    options.resetPlayer();
    sessionStart = Date.now();
    visitedDevices.clear();
    resetTourSession();
    lastPosition = { ...options.getPosition() };
    startTour();
  };

  const nextVisitor = (): void => {
    if (!isKiosk || !uiMode.isActive('ending')) {
      return;
    }
    intro.hideEnding();
    uiMode.release('ending');
    progress.reset();
    options.resetPlayer();
    sessionStart = 0;
    visitedDevices.clear();
    resetTourSession();
    lastPosition = { ...options.getPosition() };
    openIntro();
    toast.show('已为本位观众清空 14 / 16 / 7 记录。');
  };

  const toggleTour = (): boolean => {
    if (uiMode.mode !== 'none') {
      return false;
    }
    if (tour.isOpen) {
      tour.hide();
      return false;
    }
    if (!tourActive) {
      startTour();
      return true;
    }
    tour.show();
    return true;
  };

  const handlePanelChange = (deviceId: InteractionDeviceId | null): void => {
    if (!deviceId) {
      return;
    }
    visitedDevices.add(deviceId);
    if (!tourActive) {
      return;
    }
    if (deviceId === 'conveyor') {
      completeStep('coal');
    } else if (deviceId === 'boiler') {
      completeStep('boiler');
    } else if (deviceId === 'steam-engine' || deviceId === 'main-gear') {
      completeStep('engine');
    }
  };

  const update = (delta: number): void => {
    if (disposed || !tourActive || stepsDone.observe || uiMode.mode !== 'none') {
      return;
    }
    const position = options.getPosition();
    const dx = position.x - lastPosition.x;
    const dz = position.z - lastPosition.z;
    const distance = Math.hypot(dx, dz);
    lastPosition = { x: position.x, z: position.z };
    if (distance <= 0.0001 || distance > MAX_TRACKED_DELTA) {
      return;
    }
    movedDistance += distance;
    if (movedDistance >= MOVE_STEP_DISTANCE) {
      completeStep('observe');
    }
    // delta 只用于保持调用约定；位移按位置差累计，避免掉帧时重复计算。
    void delta;
  };

  const handleTourStepSelect = (id: TourStepId): void => {
    const index = TOUR_STEPS.findIndex((step) => step.id === id);
    if (index < 0) {
      return;
    }
    currentIndex = index;
    renderTour();
  };

  const handleSkip = (): void => {
    tour.hide();
    toast.show('导览已收起。可从右上角“导览”继续未完成项。');
  };

  const closeQuickHelp = (): void => {
    if (!quickHelp || quickHelp.hidden) {
      return;
    }
    quickHelp.hidden = true;
    experienceHelp?.setAttribute('aria-expanded', 'false');
  };

  const toggleQuickHelp = (): void => {
    if (!quickHelp) {
      return;
    }
    const nextOpen = quickHelp.hidden;
    if (nextOpen) {
      intro.populateQuickHelp(quickHelp);
    }
    quickHelp.hidden = !nextOpen;
    experienceHelp?.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  };

  const handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!quickHelp || quickHelp.hidden) {
      return;
    }
    const target = event.target as Node | null;
    if (target && (quickHelp.contains(target) || experienceHelp?.contains(target))) {
      return;
    }
    closeQuickHelp();
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') {
      closeQuickHelp();
    }
  };

  const unsubscribeProgress = progress.subscribe((snapshot) => {
    if (!tourActive || stepsDone.history) {
      return;
    }
    const hasNewRead = snapshot.readTopicIds.some((id) => !readBaseline.has(id));
    if (hasNewRead) {
      completeStep('history');
    }
  });

  const unsubscribeMode = uiMode.subscribe((mode) => {
    if (mode !== 'none') {
      closeQuickHelp();
    }
  });

  const handleExperienceTour = (): void => {
    toggleTour();
  };

  experienceTour?.addEventListener('click', handleExperienceTour);
  experienceEnd?.addEventListener('click', openEnding);
  const handleToggleQuickHelp = (): void => {
    toggleQuickHelp();
  };

  experienceHelp?.addEventListener('click', handleToggleQuickHelp);
  touchTour?.addEventListener('click', () => {
    toggleTour();
  });
  document.addEventListener('pointerdown', handleDocumentPointerDown);
  window.addEventListener('keydown', handleKeyDown);

  renderTour();

  return {
    start(): void {
      if (!options.skipIntro) {
        openIntro();
      } else {
        sessionStart = Date.now();
      }
    },
    startVisit,
    update,
    openIntro,
    openEnding,
    startTour,
    toggleTour,
    selectTourStep: handleTourStepSelect,
    skipTour: handleSkip,
    handlePanelChange,
    continueVisit,
    restartVisit,
    nextVisitor,
    getDebugState(): VisitorFlowDebugState {
      return {
        tourActive,
        tourVisible: tour.isOpen,
        completedSteps,
        currentIndex,
        visitedDevices: visitedDevices.size,
        sessionDurationMs: sessionStart > 0 ? Date.now() - sessionStart : 0,
        uiMode: uiMode.mode,
      };
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      unsubscribeProgress();
      unsubscribeMode();
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      experienceTour?.removeEventListener('click', handleExperienceTour);
      experienceEnd?.removeEventListener('click', openEnding);
      experienceHelp?.removeEventListener('click', handleToggleQuickHelp);
      tour.hide();
      intro.hideIntro();
      intro.hideEnding();
    },
  };
}

export { formatSeconds as formatSessionDuration };
