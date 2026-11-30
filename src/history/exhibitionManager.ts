import * as THREE from 'three';
import { getHistoryTopicLabel } from '../history/historyData';
import type { HistoryProgress } from '../history/historyProgress';
import type { ProcessStep } from '../history/historyTypes';
import type { UiModeController } from '../ui/uiMode';
import { HistoryDrawer } from '../ui/historyDrawer';
import { HistoryMarkers } from '../scene/historyMarkers';
import type { InteractionInputCommand } from '../interaction/interactionTypes';

export interface ExhibitionManagerOptions {
  readonly scene: THREE.Scene;
  readonly progress: HistoryProgress;
  readonly uiMode: UiModeController;
}

export interface ExhibitionManagerHandle {
  update(delta: number, command: InteractionInputCommand): void;
  open(): void;
  openTopic(topicId: string): void;
  close(): void;
  startSceneView(step: ProcessStep): void;
  dispose(): void;
  readonly isOpen: boolean;
}

/**
 * 历史展陈的总控：模态申请、抽屉开关、流程地面环与命令路由。
 * 不直接修改人物、相机或设备状态；所有输入来自 main.ts 的统一命令对象。
 */
export class ExhibitionManager {
  private readonly uiMode: UiModeController;
  private readonly drawer: HistoryDrawer;
  private readonly markers: HistoryMarkers;
  private readonly entry: HTMLButtonElement | null;
  private disposed = false;

  constructor(options: ExhibitionManagerOptions) {
    this.uiMode = options.uiMode;
    this.markers = new HistoryMarkers(options.scene);

    this.drawer = new HistoryDrawer({
      progress: options.progress,
      onRequestClose: () => this.close(),
      onSceneView: (step) => this.startSceneView(step),
    });

    this.entry = document.querySelector<HTMLButtonElement>('#history-entry');
    this.entry?.addEventListener('click', this.handleEntryClick);
  }

  get isOpen(): boolean {
    return this.uiMode.isActive('history') && this.drawer.isOpen;
  }

  update(delta: number, command: InteractionInputCommand): void {
    if (this.disposed) {
      return;
    }

    this.markers.update(delta);

    // 序厅/结束页是更高层模态：不响应 H，也不在背景里显示历史流程环。
    if (this.uiMode.isActive('intro') || this.uiMode.isActive('ending')) {
      this.markers.hide();
      this.entry?.classList.remove('history-entry--compact');
      return;
    }

    if (this.uiMode.isActive('device')) {
      this.markers.hide();
      this.entry?.classList.remove('history-entry--compact');
      return;
    }

    if (command.cancel && this.uiMode.isActive('history')) {
      const handled = this.drawer.handleCancel();
      if (!handled) {
        this.close();
      }
      return;
    }

    if (command.history) {
      if (this.uiMode.isActive('device')) {
        return;
      }
      if (this.uiMode.isActive('history')) {
        this.close();
      } else {
        this.open();
      }
    }
  }

  open(): void {
    if (this.uiMode.isActive('device')) {
      return;
    }
    if (!this.uiMode.isActive('history') && !this.uiMode.claim('history')) {
      return;
    }

    this.markers.hide();
    this.entry?.classList.remove('history-entry--compact');
    this.drawer.show('overview');
  }

  openTopic(topicId: string): void {
    if (this.uiMode.isActive('device')) {
      return;
    }

    if (!this.uiMode.isActive('history') && !this.uiMode.claim('history')) {
      return;
    }

    this.markers.hide();
    this.entry?.classList.remove('history-entry--compact');
    this.drawer.show('catalog');
    this.drawer.openTopic(topicId);
  }

  close(): void {
    this.drawer.hide();
    this.markers.hide();
    this.entry?.classList.remove('history-entry--compact');
    this.uiMode.release('history');
  }

  startSceneView(step: ProcessStep): void {
    if (!step.anchor) {
      return;
    }

    this.drawer.hide();
    this.uiMode.release('history');
    this.markers.show(step.anchor);
    this.entry?.classList.add('history-entry--compact');
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.entry?.removeEventListener('click', this.handleEntryClick);
    this.drawer.dispose();
    this.markers.dispose();
    this.uiMode.release('history');
  }

  private handleEntryClick = (): void => {
    if (this.uiMode.mode !== 'none') {
      return;
    }
    this.open();
  };
}

export { getHistoryTopicLabel };
