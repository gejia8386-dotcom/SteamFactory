/**
 * 序厅与结束页的 DOM 控制器。
 *
 * 只负责文案、显隐和按钮回调，不申请 UI 模态、不操作 Three.js；
 * 模态与状态机由 VisitorFlow 统一协调。
 */
export interface EndingStats {
  devices: number;
  deviceTotal: number;
  read: number;
  readTotal: number;
  timeline: number;
  timelineTotal: number;
  process: number;
  processTotal: number;
  durationMs: number;
}

export interface ExhibitionIntroOptions {
  onStartTour: () => void;
  onFreeExplore: () => void;
  onFullscreen: () => void;
  onEndingContinue: () => void;
  onEndingIntro: () => void;
  onEndingRestart: () => void;
  onNextVisitor: () => void;
}

export interface ExhibitionIntroHandle {
  readonly isIntroOpen: boolean;
  readonly isEndingOpen: boolean;
  showIntro(): void;
  hideIntro(): void;
  showEnding(stats: EndingStats): void;
  hideEnding(): void;
  updateEnding(stats: EndingStats): void;
  setFullscreenNote(message: string | null): void;
  setNextVisitorConfirming(confirming: boolean): void;
  populateQuickHelp(container: HTMLElement): void;
  dispose(): void;
}

function formatDuration(durationMs: number): string {
  const minutes = Math.max(0, Math.round(durationMs / 60000));
  if (minutes < 1) {
    return '不到 1 分钟';
  }
  if (minutes < 60) {
    return `${minutes} 分钟`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`;
}

export function createExhibitionIntro(
  options: ExhibitionIntroOptions,
): ExhibitionIntroHandle {
  const intro = document.querySelector<HTMLElement>('#exhibition-intro');
  const ending = document.querySelector<HTMLElement>('#visitor-ending');
  const startButton = document.querySelector<HTMLButtonElement>('#intro-start');
  const freeButton = document.querySelector<HTMLButtonElement>('#intro-free');
  const fullscreenButton = document.querySelector<HTMLButtonElement>('#intro-fullscreen');
  const fullscreenNote = document.querySelector<HTMLParagraphElement>('#intro-fullscreen-note');
  const endingContinue = document.querySelector<HTMLButtonElement>('#ending-continue');
  const endingIntro = document.querySelector<HTMLButtonElement>('#ending-intro');
  const endingRestart = document.querySelector<HTMLButtonElement>('#ending-restart');
  const endingNext = document.querySelector<HTMLButtonElement>('#ending-next');
  const endingDevices = document.querySelector<HTMLElement>('#ending-devices');
  const endingRead = document.querySelector<HTMLElement>('#ending-read');
  const endingTimeline = document.querySelector<HTMLElement>('#ending-timeline');
  const endingProcess = document.querySelector<HTMLElement>('#ending-process');
  const endingDuration = document.querySelector<HTMLElement>('#ending-duration');
  const endingLead = document.querySelector<HTMLElement>('#ending-lead');
  const helpGrid = document.querySelector<HTMLElement>('#intro-help .intro-help__grid');
  const introFrame = document.querySelector<HTMLElement>('.exhibition-intro__frame');
  const nextVisitorDefault = '下一位观众 · 清空记录';
  const endingNote = document.querySelector<HTMLElement>('#ending-note');
  let lastStats: EndingStats | null = null;
  let nextVisitorConfirming = false;
  let disposed = false;

  const updateEnding = (stats: EndingStats): void => {
    lastStats = stats;
    if (endingDevices) {
      endingDevices.textContent = `${stats.devices} / ${stats.deviceTotal}`;
    }
    if (endingRead) {
      endingRead.textContent = `${stats.read} / ${stats.readTotal}`;
    }
    if (endingTimeline) {
      endingTimeline.textContent = `${stats.timeline} / ${stats.timelineTotal}`;
    }
    if (endingProcess) {
      endingProcess.textContent = `${stats.process} / ${stats.processTotal}`;
    }
    if (endingDuration) {
      endingDuration.textContent = formatDuration(stats.durationMs);
    }
    if (endingNote) {
      endingNote.textContent = `${stats.read} / ${stats.timeline} / ${stats.process} 阅读记录会保留，除非明确选择“下一位观众”。`;
    }
    if (endingLead) {
      const complete = stats.devices >= stats.deviceTotal && stats.read >= stats.readTotal;
      endingLead.textContent = complete
        ? '设备与展陈都已走过一遍。蒸汽不是单一发明，而是一整套条件、劳动与代价。'
        : '不必走完所有站点。你看到的技术，始终与煤、铁、劳动和城市连在一起。';
    }
  };

  const setNextVisitorConfirming = (confirming: boolean): void => {
    nextVisitorConfirming = confirming;
    if (!endingNext) {
      return;
    }
    const recordSummary = lastStats
      ? `${lastStats.read} / ${lastStats.timeline} / ${lastStats.process}`
      : '14 / 16 / 7';
    endingNext.textContent = confirming ? `确认清空 ${recordSummary} 记录？` : nextVisitorDefault;
    endingNext.classList.toggle('sf-button--danger', true);
  };

  const showIntro = (): void => {
    if (disposed || !intro) {
      return;
    }
    intro.classList.add('exhibition-intro--open');
    intro.setAttribute('aria-hidden', 'false');
    if (introFrame) {
      introFrame.scrollTop = 0;
    }
  };

  const hideIntro = (): void => {
    if (!intro) {
      return;
    }
    intro.classList.remove('exhibition-intro--open');
    intro.setAttribute('aria-hidden', 'true');
  };

  const showEnding = (stats: EndingStats): void => {
    if (disposed || !ending) {
      return;
    }
    updateEnding(stats);
    setNextVisitorConfirming(false);
    ending.classList.add('visitor-ending--open');
    ending.setAttribute('aria-hidden', 'false');
  };

  const hideEnding = (): void => {
    if (!ending) {
      return;
    }
    ending.classList.remove('visitor-ending--open');
    ending.setAttribute('aria-hidden', 'true');
    setNextVisitorConfirming(false);
  };

  const setFullscreenNote = (message: string | null): void => {
    if (!fullscreenNote) {
      return;
    }
    fullscreenNote.textContent = message ?? '';
    fullscreenNote.hidden = !message;
  };

  const populateQuickHelp = (container: HTMLElement): void => {
    if (!helpGrid) {
      return;
    }
    container.innerHTML = `<div class="intro-help__grid">${helpGrid.innerHTML}</div>`;
  };

  const handleStart = (): void => {
    options.onStartTour();
  };
  const handleFree = (): void => {
    options.onFreeExplore();
  };
  const handleFullscreen = (): void => {
    options.onFullscreen();
  };
  const handleContinue = (): void => {
    options.onEndingContinue();
  };
  const handleIntro = (): void => {
    options.onEndingIntro();
  };
  const handleRestart = (): void => {
    options.onEndingRestart();
  };
  const handleNext = (): void => {
    if (!nextVisitorConfirming) {
      setNextVisitorConfirming(true);
      return;
    }
    setNextVisitorConfirming(false);
    options.onNextVisitor();
  };

  startButton?.addEventListener('click', handleStart);
  freeButton?.addEventListener('click', handleFree);
  fullscreenButton?.addEventListener('click', handleFullscreen);
  endingContinue?.addEventListener('click', handleContinue);
  endingIntro?.addEventListener('click', handleIntro);
  endingRestart?.addEventListener('click', handleRestart);
  endingNext?.addEventListener('click', handleNext);

  return {
    get isIntroOpen(): boolean {
      return intro?.classList.contains('exhibition-intro--open') ?? false;
    },
    get isEndingOpen(): boolean {
      return ending?.classList.contains('visitor-ending--open') ?? false;
    },
    showIntro,
    hideIntro,
    showEnding,
    hideEnding,
    updateEnding,
    setFullscreenNote,
    setNextVisitorConfirming,
    populateQuickHelp,
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      startButton?.removeEventListener('click', handleStart);
      freeButton?.removeEventListener('click', handleFree);
      fullscreenButton?.removeEventListener('click', handleFullscreen);
      endingContinue?.removeEventListener('click', handleContinue);
      endingIntro?.removeEventListener('click', handleIntro);
      endingRestart?.removeEventListener('click', handleRestart);
      endingNext?.removeEventListener('click', handleNext);
    },
  };
}
