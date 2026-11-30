import type { VisitorFlowHandle } from './visitorFlow';
import type { ToastHandle } from '../ui/toast';

export interface KioskModeOptions {
  readonly visitorFlow: VisitorFlowHandle;
  readonly toast: ToastHandle;
  readonly setFullscreenNote: (message: string | null) => void;
  readonly isTouchInteracting: () => boolean;
  readonly idleTimeoutMs?: number;
  readonly warningLeadMs?: number;
}

export interface KioskModeHandle {
  requestFullscreen(): Promise<void>;
  resetIdle(): void;
  dispose(): void;
}

/**
 * 大屏展示模式：只负责 fullscreen 与闲置计时。
 * 不重载页面、不清空阅读记录；设备/历史/灯箱/触摸操作进行中暂停计时。
 */
export function createKioskMode(options: KioskModeOptions): KioskModeHandle {
  const idleTimeoutMs = options.idleTimeoutMs ?? 300000;
  const warningLeadMs = options.warningLeadMs ?? 30000;
  const warningAtMs = Math.max(0, idleTimeoutMs - warningLeadMs);

  let disposed = false;
  let lastActivity = Date.now();
  let warningShown = false;
  let timer = 0;
  let pointerMoveAt = 0;

  const isBlocked = (): boolean => {
    if (options.isTouchInteracting()) {
      return true;
    }
    const lightbox = document.querySelector('#history-lightbox');
    if (lightbox?.classList.contains('history-lightbox--open')) {
      return true;
    }
    const mode = document.querySelector('body')?.className ?? '';
    // 序厅本身不再计时；设备/历史面板和灯箱都算“正在进行中的操作”。
    return mode.includes('is-device-panel-open')
      || mode.includes('is-history-open')
      || mode.includes('is-exhibition-intro');
  };

  const resetIdle = (): void => {
    lastActivity = Date.now();
    warningShown = false;
  };

  const tick = (): void => {
    if (disposed || isBlocked()) {
      // 面板打开期间冻结计时；关闭后重新给完整 5 分钟。
      lastActivity = Date.now();
      warningShown = false;
      return;
    }

    const elapsed = Date.now() - lastActivity;
    if (!warningShown && elapsed >= warningAtMs && elapsed < idleTimeoutMs) {
      warningShown = true;
      options.toast.show('展示即将返回序厅；移动鼠标、触摸或按键可继续。', 4200);
    }
    if (elapsed >= idleTimeoutMs) {
      resetIdle();
      options.visitorFlow.openIntro();
      options.toast.show('已回到序厅。阅读记录保留，可重新开始参观。', 3200);
    }
  };

  const handleUserActivity = (): void => {
    resetIdle();
  };

  const handlePointerMove = (): void => {
    const now = Date.now();
    if (now - pointerMoveAt < 500) {
      return;
    }
    pointerMoveAt = now;
    resetIdle();
  };

  const requestFullscreen = async (): Promise<void> => {
    if (disposed) {
      return;
    }
    if (document.fullscreenElement) {
      return;
    }
    const element = document.documentElement;
    if (!element.requestFullscreen) {
      options.setFullscreenNote('当前浏览器不支持全屏接口；请按 F11 或使用浏览器全屏。');
      return;
    }
    try {
      await element.requestFullscreen();
      options.setFullscreenNote(null);
    } catch {
      options.setFullscreenNote('已进入展示布局；浏览器未允许自动全屏，请按 F11 或使用浏览器全屏继续。');
    }
  };

  window.addEventListener('pointerdown', handleUserActivity, { passive: true });
  window.addEventListener('keydown', handleUserActivity, { passive: true });
  window.addEventListener('wheel', handleUserActivity, { passive: true });
  window.addEventListener('touchstart', handleUserActivity, { passive: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true });

  timer = window.setInterval(tick, 1000);

  return {
    requestFullscreen,
    resetIdle,
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('wheel', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('pointermove', handlePointerMove);
    },
  };
}
