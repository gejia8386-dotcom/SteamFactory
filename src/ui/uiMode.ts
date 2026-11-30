/**
 * 统一 UI 模态仲裁。
 *
 * 设备面板、历史展陈、展览序厅、结束页都只能通过 claim/release 取得输入模态；
 * body class 与 playerController.setModalActive() 也只在这一处同步，
 * 避免多个面板各自冻结/恢复人物输入，或快捷键相互穿透。
 */
export type UiMode = 'none' | 'device' | 'history' | 'intro' | 'ending';
export type UiPanelMode = Exclude<UiMode, 'none'>;

export interface UiModeController {
  readonly mode: UiMode;
  claim(mode: UiPanelMode): boolean;
  release(mode: UiPanelMode): void;
  isActive(mode: UiPanelMode): boolean;
  subscribe(listener: (mode: UiMode) => void): () => void;
  dispose(): void;
}

export interface UiModeOptions {
  readonly setModalActive: (active: boolean) => void;
}

const BODY_CLASSES: Record<UiPanelMode, string> = {
  device: 'is-device-panel-open',
  history: 'is-history-open',
  intro: 'is-exhibition-intro',
  ending: 'is-ending',
};

export function createUiModeController(options: UiModeOptions): UiModeController {
  let mode: UiMode = 'none';
  let disposed = false;
  const listeners = new Set<(mode: UiMode) => void>();

  const applyMode = (next: UiMode): void => {
    mode = next;
    for (const [panel, className] of Object.entries(BODY_CLASSES)) {
      document.body.classList.toggle(className, next === panel);
    }
    options.setModalActive(next !== 'none');
    for (const listener of listeners) {
      listener(next);
    }
  };

  return {
    get mode(): UiMode {
      return mode;
    },
    claim(next: UiPanelMode): boolean {
      if (disposed || mode !== 'none') {
        return false;
      }
      applyMode(next);
      return true;
    },
    release(current: UiPanelMode): void {
      if (disposed || mode !== current) {
        return;
      }
      applyMode('none');
    },
    isActive(current: UiPanelMode): boolean {
      return mode === current;
    },
    subscribe(listener: (mode: UiMode) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      listeners.clear();
      applyMode('none');
    },
  };
}
