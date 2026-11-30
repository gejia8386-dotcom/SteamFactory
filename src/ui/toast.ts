/**
 * 展览轻提示：只做 1.6 秒左右的状态反馈，不申请 UI 模态、不抢焦点。
 * 同一时间只保留一条消息，后续消息覆盖前一条。
 */
export interface ToastHandle {
  show(message: string, duration?: number): void;
  hide(): void;
  dispose(): void;
}

export function createToast(): ToastHandle {
  const element = document.querySelector<HTMLDivElement>('#sf-toast');
  let timer = 0;
  let disposed = false;

  const hide = (): void => {
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
    if (!element) {
      return;
    }
    element.classList.remove('sf-toast--visible');
    element.setAttribute('aria-hidden', 'true');
  };

  const show = (message: string, duration = 1600): void => {
    if (disposed || !element) {
      return;
    }
    if (timer) {
      window.clearTimeout(timer);
    }
    element.textContent = message;
    element.classList.add('sf-toast--visible');
    element.setAttribute('aria-hidden', 'false');
    timer = window.setTimeout(() => {
      timer = 0;
      element.classList.remove('sf-toast--visible');
      element.setAttribute('aria-hidden', 'true');
    }, duration);
  };

  return {
    show,
    hide,
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      hide();
    },
  };
}
