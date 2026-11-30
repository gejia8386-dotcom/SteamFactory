import type { Player } from '../player/player';
import { DevicePanel } from '../ui/devicePanel';
import { InteractionPrompt } from '../ui/interactionPrompt';
import type { UiModeController } from '../ui/uiMode';
import { DEVICE_DEFINITIONS } from './deviceCatalog';
import type { DeviceStateStore } from './deviceState';
import type {
  DeviceDefinition,
  DeviceTelemetry,
  InteractionDeviceId,
  InteractionInputCommand,
} from './interactionTypes';

export interface InteractionSelection {
  readonly definition: DeviceDefinition;
  readonly horizontalDistance: number;
  readonly verticalDelta: number;
  readonly distance: number;
}

export interface InteractionManagerOptions {
  readonly player: Player;
  readonly state: DeviceStateStore;
  readonly getTelemetry: () => DeviceTelemetry;
  readonly uiMode: UiModeController;
  readonly openHistoryTopic?: (topicId: string) => void;
  readonly getHistoryTopicLabel?: (topicId: string) => string;
  /** 只读通知：设备面板打开/关闭，不改变交互逻辑。 */
  readonly onPanelChange?: (deviceId: InteractionDeviceId | null) => void;
  /** 只读通知：当前可交互设备变化，供触摸 E 按钮显示文案。 */
  readonly onTargetChange?: (label: string | null) => void;
}

export interface InteractionDebugState {
  panelOpen: boolean;
  promptVisible: boolean;
  activeDeviceId: InteractionDeviceId | null;
  targetDeviceId: InteractionDeviceId | null;
  targetDistance: number | null;
}

export interface InteractionManagerHandle {
  update(delta: number, command: InteractionInputCommand): void;
  readonly isPanelOpen: boolean;
  closePanel(): void;
  dispose(): void;
  getDebugState(): InteractionDebugState;
}

const PLAYER_CHEST_HEIGHT = 0.95;
const PANEL_REFRESH_INTERVAL = 0.06;

/**
 * 交互总控：只判断距离、挑最近设备、开关面板和协调 UI 模态。
 * 它不直接修改任何网格、粒子或 Three.js 动画。
 */
export function createInteractionManager(
  options: InteractionManagerOptions,
): InteractionManagerHandle {
  const panel = new DevicePanel();
  const prompt = new InteractionPrompt();
  const { player, state, getTelemetry, uiMode } = options;

  let activeDeviceId: InteractionDeviceId | null = null;
  let targetSelection: InteractionSelection | null = null;
  let promptShown = false;
  let refreshTimer = 0;
  let disposed = false;
  let lastTargetLabel: string | null = null;

  const notifyTarget = (label: string | null): void => {
    if (lastTargetLabel === label) {
      return;
    }
    lastTargetLabel = label;
    options.onTargetChange?.(label);
  };

  const updatePrompt = (): void => {
    if (panel.isOpen || uiMode.isActive('history')) {
      prompt.hide();
      promptShown = false;
      notifyTarget(null);
      return;
    }

    if (!targetSelection) {
      prompt.hide();
      promptShown = false;
      notifyTarget(null);
      return;
    }

    prompt.show(targetSelection.definition.promptLabel);
    promptShown = true;
    notifyTarget(targetSelection.definition.promptLabel);
  };

  const refreshPanel = (): void => {
    if (!panel.isOpen || !activeDeviceId) {
      return;
    }

    panel.update(state.snapshot, getTelemetry());
    refreshTimer = 0;
  };

  const closePanel = (): void => {
    if (!panel.isOpen && activeDeviceId === null) {
      return;
    }

    panel.hide();
    activeDeviceId = null;
    options.onPanelChange?.(null);
    uiMode.release('device');
    refreshTimer = 0;
    updatePrompt();
  };

  const openPanel = (selection: InteractionSelection): void => {
    if (panel.isOpen || !uiMode.claim('device')) {
      return;
    }

    const definition = selection.definition;
    activeDeviceId = definition.id;
    targetSelection = selection;

    prompt.hide();
    promptShown = false;

    const actions = {
      primary: createPrimaryAction(definition.id, state, refreshPanel),
      close: closePanel,
      openTopic: options.openHistoryTopic
        ? (topicId: string) => {
            closePanel();
            options.openHistoryTopic?.(topicId);
          }
        : undefined,
      getTopicLabel: options.getHistoryTopicLabel,
    };

    panel.show(definition, state.snapshot, getTelemetry(), actions);
    options.onPanelChange?.(definition.id);
    refreshTimer = 0;
  };

  const update = (delta: number, command: InteractionInputCommand): void => {
    if (disposed) {
      return;
    }

    if (command.cancel && panel.isOpen) {
      closePanel();
    }

    if (uiMode.isActive('history')) {
      prompt.hide();
      promptShown = false;
      notifyTarget(null);
      return;
    }

    if (panel.isOpen) {
      prompt.hide();
      promptShown = false;
      refreshTimer += delta;
      if (refreshTimer >= PANEL_REFRESH_INTERVAL) {
        refreshPanel();
      }
      return;
    }

    const position = player.state.position;
    const selection = selectClosestDevice(
      DEVICE_DEFINITIONS,
      position.x,
      position.y + PLAYER_CHEST_HEIGHT,
      position.z,
    );

    targetSelection = selection;
    updatePrompt();

    if (command.interact && selection) {
      openPanel(selection);
    }
  };

  return {
    update,
    get isPanelOpen(): boolean {
      return panel.isOpen;
    },
    closePanel,
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      options.onPanelChange?.(null);
      notifyTarget(null);
      uiMode.release('device');
      panel.dispose();
      prompt.dispose();
      activeDeviceId = null;
      targetSelection = null;
      promptShown = false;
    },
    getDebugState(): InteractionDebugState {
      return {
        panelOpen: panel.isOpen,
        promptVisible: promptShown && prompt.isVisible,
        activeDeviceId,
        targetDeviceId: targetSelection?.definition.id ?? null,
        targetDistance: targetSelection?.distance ?? null,
      };
    },
  };
}

/** 纯距离选择函数，便于独立验证“最近且可交互”的排序规则。 */
export function selectClosestDevice(
  definitions: readonly DeviceDefinition[],
  playerX: number,
  playerChestY: number,
  playerZ: number,
): InteractionSelection | null {
  let best: InteractionSelection | null = null;

  for (const definition of definitions) {
    const horizontalDistance = Math.hypot(
      playerX - definition.anchor.x,
      playerZ - definition.anchor.z,
    );
    const verticalDelta = Math.abs(playerChestY - definition.anchor.y);

    if (
      horizontalDistance > definition.triggerRadius ||
      verticalDelta > definition.verticalTolerance
    ) {
      continue;
    }

    const distance = Math.hypot(horizontalDistance, verticalDelta);
    if (
      !best ||
      distance < best.distance - 0.0001 ||
      (Math.abs(distance - best.distance) <= 0.0001 &&
        definition.priority < best.definition.priority)
    ) {
      best = {
        definition,
        horizontalDistance,
        verticalDelta,
        distance,
      };
    }
  }

  return best;
}

function createPrimaryAction(
  deviceId: InteractionDeviceId,
  state: DeviceStateStore,
  refreshPanel: () => void,
): (() => void) | undefined {
  switch (deviceId) {
    case 'boiler':
      return () => {
        state.toggleBoilerValve('ui');
        refreshPanel();
      };
    case 'steam-engine':
      return () => {
        state.toggleEngineRunning('ui');
        refreshPanel();
      };
    case 'conveyor':
      return () => {
        state.toggleConveyorRunning('ui');
        refreshPanel();
      };
    case 'main-gear':
      return undefined;
    default:
      return undefined;
  }
}
