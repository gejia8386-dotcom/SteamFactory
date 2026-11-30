import type {
  DeviceDefinition,
  DevicePanelActions,
  DevicePanelMetric,
  DeviceStateSnapshot,
  DeviceStatusTone,
  DeviceTelemetry,
} from '../interaction/interactionTypes';

interface PanelView {
  status: string;
  tone: DeviceStatusTone;
  metrics: DevicePanelMetric[];
  primaryLabel?: string;
  actionHint: string;
  liveNote: string;
}

/**
 * 统一设备信息面板：只读 DeviceTelemetry 与 DeviceStateSnapshot，不接触 Three.js。
 * 所有按钮只调用 InteractionManager 注入的回调。
 */
export class DevicePanel {
  private readonly root: HTMLElement;
  private readonly frame: HTMLElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly footerCloseButton: HTMLButtonElement;
  private readonly primaryButton: HTMLButtonElement;
  private readonly dossierNo: HTMLElement;
  private readonly name: HTMLElement;
  private readonly type: HTMLElement;
  private readonly status: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly history: HTMLElement;
  private readonly related: HTMLElement;
  private readonly principle: HTMLElement;
  private readonly metrics: HTMLElement;
  private readonly actionHint: HTMLElement;
  private readonly liveNote: HTMLElement;
  private readonly deviceCaption: HTMLElement;

  private currentDefinition: DeviceDefinition | null = null;
  private currentActions: DevicePanelActions | null = null;
  private open = false;

  constructor() {
    const root = document.querySelector<HTMLElement>('#device-panel');
    const frame = document.querySelector<HTMLElement>('#device-panel-frame');
    const closeButton = document.querySelector<HTMLButtonElement>('#device-panel-close');
    const footerCloseButton = document.querySelector<HTMLButtonElement>(
      '#device-panel-footer-close',
    );
    const primaryButton = document.querySelector<HTMLButtonElement>('#device-panel-primary');
    const dossierNo = document.querySelector<HTMLElement>('#device-panel-no');
    const name = document.querySelector<HTMLElement>('#device-panel-name');
    const type = document.querySelector<HTMLElement>('#device-panel-type');
    const status = document.querySelector<HTMLElement>('#device-panel-status');
    const statusText = document.querySelector<HTMLElement>('#device-panel-status-text');
    const history = document.querySelector<HTMLElement>('#device-panel-history');
    const related = document.querySelector<HTMLElement>('#device-panel-related');
    const principle = document.querySelector<HTMLElement>('#device-panel-principle');
    const metrics = document.querySelector<HTMLElement>('#device-panel-metrics');
    const actionHint = document.querySelector<HTMLElement>('#device-panel-action-hint');
    const liveNote = document.querySelector<HTMLElement>('#device-panel-live-note');
    const deviceCaption = document.querySelector<HTMLElement>('#device-panel-caption');

    if (
      !root ||
      !frame ||
      !closeButton ||
      !footerCloseButton ||
      !primaryButton ||
      !dossierNo ||
      !name ||
      !type ||
      !status ||
      !statusText ||
      !history ||
      !related ||
      !principle ||
      !metrics ||
      !actionHint ||
      !liveNote ||
      !deviceCaption
    ) {
      throw new Error('设备面板 DOM 不完整。');
    }

    this.root = root;
    this.frame = frame;
    this.closeButton = closeButton;
    this.footerCloseButton = footerCloseButton;
    this.primaryButton = primaryButton;
    this.dossierNo = dossierNo;
    this.name = name;
    this.type = type;
    this.status = status;
    this.statusText = statusText;
    this.history = history;
    this.related = related;
    this.principle = principle;
    this.metrics = metrics;
    this.actionHint = actionHint;
    this.liveNote = liveNote;
    this.deviceCaption = deviceCaption;

    this.closeButton.addEventListener('click', this.handleClose);
    this.footerCloseButton.addEventListener('click', this.handleClose);
    this.primaryButton.addEventListener('click', this.handlePrimary);

    this.hide();
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(
    definition: DeviceDefinition,
    snapshot: DeviceStateSnapshot,
    telemetry: DeviceTelemetry,
    actions: DevicePanelActions,
  ): void {
    this.currentDefinition = definition;
    this.currentActions = actions;
    this.open = true;

    this.root.classList.add('device-panel--open');
    this.root.setAttribute('aria-hidden', 'false');
    this.root.dataset.device = definition.id;

    this.dossierNo.textContent = definition.dossierNo;
    this.name.textContent = definition.name;
    this.type.textContent = definition.typeLabel;
    this.history.textContent = definition.history;
    this.principle.textContent = definition.principle;
    this.deviceCaption.textContent = `${definition.shortName} / INTERACTION`;

    this.renderRelated(definition, actions);
    this.update(snapshot, telemetry);
    this.closeButton.focus({ preventScroll: true });
  }

  update(snapshot: DeviceStateSnapshot, telemetry: DeviceTelemetry): void {
    if (!this.open || !this.currentDefinition) {
      return;
    }

    const view = createPanelView(this.currentDefinition.id, snapshot, telemetry);

    this.statusText.textContent = view.status;
    this.status.dataset.tone = view.tone;
    this.status.setAttribute('aria-label', `当前状态：${view.status}`);

    this.metrics.replaceChildren(
      ...view.metrics.map((metric) => createMetricNode(metric)),
    );

    this.actionHint.textContent = view.actionHint;
    this.liveNote.textContent = view.liveNote;

    if (view.primaryLabel) {
      this.primaryButton.hidden = false;
      this.primaryButton.textContent = view.primaryLabel;
      this.primaryButton.disabled = this.currentActions?.primary === undefined;
    } else {
      this.primaryButton.hidden = true;
      this.primaryButton.disabled = true;
      this.primaryButton.textContent = '';
    }

    this.frame.dataset.tone = view.tone;
  }

  hide(): void {
    if (!this.open && !this.root.classList.contains('device-panel--open')) {
      return;
    }

    this.open = false;
    this.currentDefinition = null;
    this.currentActions = null;
    this.root.classList.remove('device-panel--open');
    this.root.setAttribute('aria-hidden', 'true');
  }

  dispose(): void {
    this.closeButton.removeEventListener('click', this.handleClose);
    this.footerCloseButton.removeEventListener('click', this.handleClose);
    this.primaryButton.removeEventListener('click', this.handlePrimary);
    this.hide();
  }

  private renderRelated(definition: DeviceDefinition, actions: DevicePanelActions): void {
    this.related.replaceChildren();

    if (!actions.openTopic || definition.historyTopicIds.length === 0) {
      this.related.hidden = true;
      return;
    }

    const label = document.createElement('span');
    label.className = 'device-panel__related-label';
    label.textContent = '相关展品';
    this.related.append(label);

    for (const topicId of definition.historyTopicIds.slice(0, 2)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'device-panel__related-link';
      const topicLabel = actions.getTopicLabel?.(topicId) ?? topicId;
      button.textContent = topicLabel;
      button.setAttribute('aria-label', `在历史展陈中打开${topicLabel}`);
      button.addEventListener('click', () => {
        actions.openTopic?.(topicId);
      });
      this.related.append(button);
    }

    this.related.hidden = false;
  }

  private handleClose = (): void => {
    this.currentActions?.close();
  };

  private handlePrimary = (): void => {
    if (this.primaryButton.disabled) {
      return;
    }
    this.currentActions?.primary?.();
  };
}

const MOTION_EPSILON = 0.005;

function createPanelView(
  id: DeviceDefinition['id'],
  snapshot: DeviceStateSnapshot,
  telemetry: DeviceTelemetry,
): PanelView {
  switch (id) {
    case 'boiler':
      return createBoilerView(snapshot, telemetry);
    case 'steam-engine':
      return createEngineView(snapshot, telemetry);
    case 'conveyor':
      return createConveyorView(snapshot, telemetry);
    case 'main-gear':
      return createGearView(snapshot, telemetry);
    default:
      return {
        status: '未知状态',
        tone: 'stopped',
        metrics: [],
        actionHint: '无可用操作。',
        liveNote: '—',
      };
  }
}

function createBoilerView(
  snapshot: DeviceStateSnapshot,
  telemetry: DeviceTelemetry,
): PanelView {
  const { boiler } = telemetry;
  let status = '锅炉运行 · 安全阀关闭';
  let tone: DeviceStatusTone = 'running';

  if (boiler.autoReliefActive) {
    status = '压力过高 · 自动泄压';
    tone = 'danger';
  } else if (boiler.manualValveOpen) {
    status = '安全阀开启 · 手动泄压';
    tone = 'relief';
  } else if (boiler.overPressure) {
    status = '压力过高 · 安全阀关闭';
    tone = 'warning';
  }

  return {
    status,
    tone,
    metrics: [
      {
        label: '蒸汽压力',
        value: `${boiler.pressureMPa.toFixed(2)} MPa`,
        detail: '量程 0–1.2 MPa · 保护阈值 1.05 MPa',
        ratio: boiler.pressureRatio,
        tone:
          boiler.autoReliefActive || boiler.overPressure
            ? 'danger'
            : boiler.manualValveOpen
              ? 'relief'
              : 'running',
      },
      {
        label: '手动安全阀',
        value: boiler.manualValveOpen ? '开启' : '关闭',
        detail: boiler.manualValveOpen ? '蒸汽正向大气排放' : '压力由炉膛持续积累',
        tone: boiler.manualValveOpen ? 'relief' : 'running',
      },
      {
        label: '自动保护',
        value: boiler.autoReliefActive ? '已介入' : '待命',
        detail: '压力到上限自动泄压，不会无限增长',
        tone: boiler.autoReliefActive ? 'danger' : 'stopped',
      },
    ],
    primaryLabel: snapshot.boilerValveOpen ? '手动关闭安全阀' : '手动开启安全阀',
    actionHint: snapshot.boilerValveOpen
      ? '关闭后停止直接排汽，压力将平滑回升。'
      : '开启后蒸汽喷射增强，压力将平滑下降。',
    liveNote: boiler.effectiveReliefOpen
      ? '安全阀正在泄放 · 压力与粒子共用同一状态'
      : '封闭蓄压 · 压力表与面板读数同步',
  };
}

function createEngineView(
  snapshot: DeviceStateSnapshot,
  telemetry: DeviceTelemetry,
): PanelView {
  const { engine } = telemetry;
  const drivePercent = Math.round(engine.drive * 100);

  let status = '已停机';
  let tone: DeviceStatusTone = 'stopped';
  if (engine.running && engine.drive < 0.96) {
    status = '升速中';
    tone = 'transition';
  } else if (engine.running) {
    status = '额定运行';
    tone = 'running';
  } else if (engine.drive > MOTION_EPSILON) {
    status = '减速停机';
    tone = 'transition';
  }

  return {
    status,
    tone,
    metrics: [
      {
        label: '飞轮转速',
        value: `${engine.rpm.toFixed(1)} rpm`,
        detail: '额定约 10.5 rpm',
        ratio: engine.drive,
        tone: engine.running ? 'running' : engine.drive > MOTION_EPSILON ? 'transition' : 'stopped',
      },
      {
        label: '驱动输出',
        value: `${drivePercent}%`,
        detail: '飞轮、活塞、连杆共用同一驱动值',
        ratio: engine.drive,
        tone: engine.running
          ? 'running'
          : engine.drive > MOTION_EPSILON
            ? 'transition'
            : 'stopped',
      },
      {
        label: '机械联动',
        value: engine.drive > MOTION_EPSILON ? '飞轮 / 活塞 / 连杆' : '全部静止',
        detail: '主齿轮与 24 齿齿轮同步随动',
        tone: engine.running
          ? 'running'
          : engine.drive > MOTION_EPSILON
            ? 'transition'
            : 'stopped',
      },
    ],
    primaryLabel: snapshot.engineRunning ? '停止机组' : '启动机组',
    actionHint: snapshot.engineRunning
      ? '按下停止后约 1–2 秒平滑减速，所有机械同步停止。'
      : '启动后从当前相位继续，飞轮与下游齿轮同步加速。',
    liveNote:
      engine.drive > MOTION_EPSILON
        ? `总轴输出 ${engine.rpm.toFixed(1)} rpm · 机械相位连续`
        : '总轴静止 · 下游传动无残余转动',
  };
}

function createConveyorView(
  snapshot: DeviceStateSnapshot,
  telemetry: DeviceTelemetry,
): PanelView {
  const { conveyor } = telemetry;
  const drivePercent = Math.round(conveyor.drive * 100);

  let status = '已停机';
  let tone: DeviceStatusTone = 'stopped';
  if (conveyor.running && conveyor.drive < 0.96) {
    status = '升速中';
    tone = 'transition';
  } else if (conveyor.running) {
    status = '运行中';
    tone = 'running';
  } else if (conveyor.drive > MOTION_EPSILON) {
    status = '减速停机';
    tone = 'transition';
  }

  return {
    status,
    tone,
    metrics: [
      {
        label: '皮带线速度',
        value: `${conveyor.beltSpeed.toFixed(2)} m/s`,
        detail: '额定 1.00 m/s',
        ratio: conveyor.drive,
        tone: conveyor.running ? 'running' : conveyor.drive > MOTION_EPSILON ? 'transition' : 'stopped',
      },
      {
        label: '辅机驱动',
        value: `${drivePercent}%`,
        detail: '独立辅机 · 不随蒸汽机停机',
        ratio: conveyor.drive,
        tone: conveyor.running
          ? 'running'
          : conveyor.drive > MOTION_EPSILON
            ? 'transition'
            : 'stopped',
      },
      {
        label: '皮带与煤块',
        value: conveyor.drive > MOTION_EPSILON ? '同步运行' : '全部冻结',
        detail: '贴图、滚筒、煤块位移与翻转共用驱动值',
        tone: conveyor.running
          ? 'running'
          : conveyor.drive > MOTION_EPSILON
            ? 'transition'
            : 'stopped',
      },
    ],
    primaryLabel: snapshot.conveyorRunning ? '停止传送带' : '启动传送带',
    actionHint: snapshot.conveyorRunning
      ? '停止后皮带纹理、滚筒和煤块一起冻结。'
      : '启动后皮带、滚筒和煤块同步从当前位置继续。',
    liveNote:
      conveyor.drive > MOTION_EPSILON
        ? `带面 ${conveyor.beltSpeed.toFixed(2)} m/s · 煤块随带前进`
        : '带面静止 · 煤块保持当前位置',
  };
}

function createGearView(
  snapshot: DeviceStateSnapshot,
  telemetry: DeviceTelemetry,
): PanelView {
  const { gear } = telemetry;
  const drivePercent = Math.round(gear.engineDrive * 100);

  let status = '动力停止';
  let tone: DeviceStatusTone = 'stopped';
  if (snapshot.engineRunning && gear.engineDrive < 0.96) {
    status = '联动升速';
    tone = 'transition';
  } else if (snapshot.engineRunning) {
    status = '联动运行';
    tone = 'running';
  } else if (gear.engineDrive > MOTION_EPSILON) {
    status = '联动减速';
    tone = 'transition';
  }

  return {
    status,
    tone,
    metrics: [
      {
        label: '36 齿主齿轮',
        value: `${gear.mainRpm.toFixed(1)} rpm`,
        detail: '低速高扭矩输出',
        ratio: gear.engineDrive,
        tone: snapshot.engineRunning ? 'running' : gear.engineDrive > MOTION_EPSILON ? 'transition' : 'stopped',
      },
      {
        label: '24 齿从动齿轮',
        value: `${gear.mediumRpm.toFixed(1)} rpm`,
        detail: '与主齿轮反向啮合',
        ratio: gear.engineDrive,
        tone: snapshot.engineRunning ? 'running' : gear.engineDrive > MOTION_EPSILON ? 'transition' : 'stopped',
      },
      {
        label: '传动比 / 驱动',
        value: `${gear.ratio.toFixed(1)} : 1 · ${drivePercent}%`,
        detail: '36 / 24 = 3:2，随蒸汽机总轴联动',
        tone: snapshot.engineRunning ? 'running' : gear.engineDrive > MOTION_EPSILON ? 'transition' : 'stopped',
      },
    ],
    actionHint:
      '主齿轮没有独立启停控制。蒸汽机停止时，36 齿与 24 齿齿轮同步减速并停止。',
    liveNote:
      gear.engineDrive > MOTION_EPSILON
        ? `总轴联动 ${gear.mainRpm.toFixed(1)} rpm · 无独立动力`
        : '总轴无输出 · 主齿轮与 24 齿齿轮均静止',
  };
}

function createMetricNode(metric: DevicePanelMetric): HTMLElement {
  const row = document.createElement('div');
  row.className = 'device-metric';
  if (metric.tone) {
    row.dataset.tone = metric.tone;
  }

  const head = document.createElement('div');
  head.className = 'device-metric__head';

  const label = document.createElement('span');
  label.className = 'device-metric__label';
  label.textContent = metric.label;

  const value = document.createElement('strong');
  value.className = 'device-metric__value';
  value.textContent = metric.value;

  head.append(label, value);
  row.append(head);

  if (metric.ratio !== undefined) {
    const track = document.createElement('div');
    track.className = 'device-metric__track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(metric.ratio * 100)));
    track.setAttribute('aria-label', `${metric.label}相对读数`);

    const fill = document.createElement('span');
    fill.className = 'device-metric__fill';
    fill.style.width = `${Math.max(2, metric.ratio * 100).toFixed(1)}%`;
    track.append(fill);
    row.append(track);
  }

  if (metric.detail) {
    const detail = document.createElement('p');
    detail.className = 'device-metric__detail';
    detail.textContent = metric.detail;
    row.append(detail);
  }

  return row;
}
