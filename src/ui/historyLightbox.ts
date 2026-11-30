import type { HistoryImage } from '../history/historyTypes';

/**
 * 图片查看层：只显示本地图片、caption 和 credit，不打开外部网页。
 * 灯箱是历史抽屉内部的唯一全屏层，Esc 由 ExhibitionManager 统一路由。
 */
export class HistoryLightbox {
  private readonly root: HTMLElement;
  private readonly imageElement: HTMLImageElement;
  private readonly caption: HTMLElement;
  private readonly credit: HTMLElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly zoomButton: HTMLButtonElement;
  private readonly backdrop: HTMLElement;
  private open = false;

  constructor() {
    const root = document.querySelector<HTMLElement>('#history-lightbox');
    const imageElement = document.querySelector<HTMLImageElement>('#history-lightbox-image');
    const caption = document.querySelector<HTMLElement>('#history-lightbox-caption');
    const credit = document.querySelector<HTMLElement>('#history-lightbox-credit');
    const closeButton = document.querySelector<HTMLButtonElement>('#history-lightbox-close');
    const zoomButton = document.querySelector<HTMLButtonElement>('#history-lightbox-zoom');
    const backdrop = document.querySelector<HTMLElement>('#history-lightbox-backdrop');

    if (!root || !imageElement || !caption || !credit || !closeButton || !zoomButton || !backdrop) {
      throw new Error('历史图片灯箱 DOM 不完整。');
    }

    this.root = root;
    this.imageElement = imageElement;
    this.caption = caption;
    this.credit = credit;
    this.closeButton = closeButton;
    this.zoomButton = zoomButton;
    this.backdrop = backdrop;

    this.closeButton.addEventListener('click', this.handleClose);
    this.backdrop.addEventListener('click', this.handleClose);
    this.imageElement.addEventListener('click', this.handleZoom);
    this.zoomButton.addEventListener('click', this.handleZoom);

    this.hide();
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(image: HistoryImage): void {
    this.imageElement.src = image.src;
    this.imageElement.alt = image.alt;
    this.caption.textContent = image.caption;
    this.credit.textContent = `${image.credit} · ${image.license}`;
    this.root.classList.remove('history-lightbox--zoomed');
    this.open = true;
    this.root.classList.add('history-lightbox--open');
    this.root.setAttribute('aria-hidden', 'false');
    this.closeButton.focus({ preventScroll: true });
  }

  hide(): void {
    if (!this.open) {
      return;
    }

    this.open = false;
    this.root.classList.remove('history-lightbox--open', 'history-lightbox--zoomed');
    this.root.setAttribute('aria-hidden', 'true');
    this.imageElement.removeAttribute('src');
  }

  handleCancel(): boolean {
    if (!this.open) {
      return false;
    }
    this.hide();
    return true;
  }

  dispose(): void {
    this.closeButton.removeEventListener('click', this.handleClose);
    this.backdrop.removeEventListener('click', this.handleClose);
    this.imageElement.removeEventListener('click', this.handleZoom);
    this.zoomButton.removeEventListener('click', this.handleZoom);
    this.hide();
  }

  private handleClose = (): void => {
    this.hide();
  };

  private handleZoom = (): void => {
    if (!this.open) {
      return;
    }
    this.root.classList.toggle('history-lightbox--zoomed');
  };
}
