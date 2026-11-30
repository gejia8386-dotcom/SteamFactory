/** 第五阶段：离设备较近时可交互的 E 提示。 */
export class InteractionPrompt {
  private readonly root: HTMLDivElement;
  private readonly label: HTMLSpanElement;
  private currentText = '';
  private visible = false;

  constructor() {
    const root = document.querySelector<HTMLDivElement>('#interaction-prompt');
    const label = document.querySelector<HTMLSpanElement>('#interaction-prompt-label');
    if (!root || !label) {
      throw new Error('未找到交互提示 DOM。');
    }

    this.root = root;
    this.label = label;
    this.hide();
  }

  get isVisible(): boolean {
    return this.visible;
  }

  show(text: string): void {
    if (this.currentText !== text) {
      this.currentText = text;
      this.label.textContent = text;
    }

    if (!this.visible) {
      this.visible = true;
      this.root.classList.add('interaction-prompt--visible');
      this.root.setAttribute('aria-hidden', 'false');
    }
  }

  hide(): void {
    if (this.visible || this.currentText !== '') {
      this.visible = false;
      this.currentText = '';
      this.label.textContent = '';
      this.root.classList.remove('interaction-prompt--visible');
      this.root.setAttribute('aria-hidden', 'true');
    }
  }

  dispose(): void {
    this.hide();
  }
}
