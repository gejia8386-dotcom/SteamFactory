import { DEVICE_DEFINITIONS } from '../interaction/deviceCatalog';
import { HALL_BOUNDS, ZONES } from '../scene/layout';
import { TOUR_STEPS, type TourStepId } from '../experience/tourData';

export interface TourStepViewState {
  readonly id: TourStepId;
  readonly done: boolean;
  readonly current: boolean;
}

export interface TourPanelSnapshot {
  readonly steps: readonly TourStepViewState[];
  readonly currentIndex: number;
  readonly completedCount: number;
}

export interface TourPanelOptions {
  readonly onStepSelect: (id: TourStepId) => void;
  readonly onSkip: () => void;
  readonly onEnd: () => void;
}

export interface TourPanelHandle {
  readonly isOpen: boolean;
  show(): void;
  hide(): void;
  toggle(): boolean;
  update(snapshot: TourPanelSnapshot): void;
  dispose(): void;
}

const ZONE_LABELS: Record<string, string> = {
  coal: '煤炭运输',
  boiler: '锅炉动力',
  mechanical: '机械传动',
  storage: '仓储',
  maintenance: '仪表检修',
};

const ZONE_COLORS: Record<string, string> = {
  coal: '#111313',
  boiler: '#75462e',
  mechanical: '#3c434b',
  storage: '#66492e',
  maintenance: '#454b4e',
};

function mapX(x: number, pad: number, width: number): number {
  return pad + ((x - HALL_BOUNDS.minX) / (HALL_BOUNDS.maxX - HALL_BOUNDS.minX)) * width;
}

function mapY(z: number, pad: number, height: number): number {
  return pad + ((z - HALL_BOUNDS.minZ) / (HALL_BOUNDS.maxZ - HALL_BOUNDS.minZ)) * height;
}

function rectForZone(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  pad: number,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } {
  const x = mapX(bounds.minX, pad, width);
  const y = mapY(bounds.minZ, pad, height);
  return {
    x,
    y,
    width: mapX(bounds.maxX, pad, width) - x,
    height: mapY(bounds.maxZ, pad, height) - y,
  };
}

/**
 * 用现有 ZONES 与 DEVICE_DEFINITIONS 的真实坐标生成静态分区图。
 * P0 不绘制每帧更新的玩家点，避免 UI 每帧计算。
 */
function createTourMapSvg(): string {
  const width = 320;
  const height = 180;
  const pad = 10;

  const zoneRects = ZONES.map((zone) => {
    const main = rectForZone(zone.bounds, pad, width, height);
    const extra = zone.extraBounds
      ? rectForZone(zone.extraBounds, pad, width, height)
      : null;
    const fill = ZONE_COLORS[zone.id] ?? '#333';
    const labelX = main.x + main.width / 2;
    const labelY = main.y + main.height / 2;
    const label = ZONE_LABELS[zone.id] ?? zone.label;

    return `
      <rect x="${main.x.toFixed(1)}" y="${main.y.toFixed(1)}" width="${main.width.toFixed(1)}" height="${main.height.toFixed(1)}" fill="${fill}" fill-opacity="0.34" stroke="${fill}" stroke-opacity="0.72" stroke-width="0.8" />
      ${extra ? `<rect x="${extra.x.toFixed(1)}" y="${extra.y.toFixed(1)}" width="${extra.width.toFixed(1)}" height="${extra.height.toFixed(1)}" fill="${fill}" fill-opacity="0.22" stroke="${fill}" stroke-opacity="0.5" stroke-width="0.6" />` : ''}
      <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" fill="#c9b28a" fill-opacity="0.76" font-size="7.4" font-family="Helvetica Neue, Arial, PingFang SC, sans-serif" text-anchor="middle" dominant-baseline="middle">${label}</text>
    `;
  }).join('');

  const devicePoints = DEVICE_DEFINITIONS.map((device) => {
    const x = mapX(device.anchor.x, pad, width);
    const y = mapY(device.anchor.z, pad, height);
    const short = device.shortName === 'BOILER'
      ? '锅炉'
      : device.shortName === 'ENGINE'
        ? '蒸汽机'
        : device.shortName === 'CONVEYOR'
          ? '传送带'
          : '主齿轮';
    const labelY = y > height * 0.7 ? y - 5 : y + 8;
    return `
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#d8a35b" stroke="#20170d" stroke-width="0.7" />
      <text x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" fill="#e7c08a" font-size="6.4" font-family="Helvetica Neue, Arial, PingFang SC, sans-serif" text-anchor="middle">${short}</text>
    `;
  }).join('');

  const spawnX = mapX(7.6, pad, width);
  const spawnY = mapY(10.8, pad, height);

  return `
    <svg viewBox="0 0 ${width + pad * 2} ${height + pad * 2}" role="img" aria-label="工厂分区图：煤炭运输、锅炉动力、机械传动、仓储与仪表检修五个区域，以及四台设备点位">
      <rect x="${pad}" y="${pad}" width="${width}" height="${height}" fill="#070808" stroke="#6d5a3c" stroke-opacity="0.7" stroke-width="1" />
      ${zoneRects}
      <line x1="${pad}" y1="${height + pad + 3}" x2="${width + pad}" y2="${height + pad + 3}" stroke="#6d5a3c" stroke-opacity="0.38" stroke-width="0.7" />
      ${devicePoints}
      <circle cx="${spawnX.toFixed(1)}" cy="${spawnY.toFixed(1)}" r="2.4" fill="none" stroke="#f0d9b2" stroke-width="0.9" />
      <text x="${spawnX.toFixed(1)}" y="${(spawnY + 9).toFixed(1)}" fill="#d8c4a2" font-size="6.2" font-family="Helvetica Neue, Arial, PingFang SC, sans-serif" text-anchor="middle">入口</text>
      <text x="${pad + 2}" y="${pad + 9}" fill="#8c7b62" font-size="6" font-family="Helvetica Neue, Arial, sans-serif">WEST / COAL</text>
      <text x="${width + pad - 2}" y="${pad + 9}" fill="#8c7b62" font-size="6" font-family="Helvetica Neue, Arial, sans-serif" text-anchor="end">EAST / DRIVE</text>
    </svg>
  `;
}

export function createTourPanel(options: TourPanelOptions): TourPanelHandle {
  const panel = document.querySelector<HTMLElement>('#tour-panel');
  const list = document.querySelector<HTMLOListElement>('#tour-steps');
  const currentNo = document.querySelector<HTMLElement>('#tour-current-no');
  const currentTitle = document.querySelector<HTMLElement>('#tour-current-title');
  const currentAction = document.querySelector<HTMLElement>('#tour-current-action');
  const progress = document.querySelector<HTMLElement>('#tour-progress');
  const map = document.querySelector<HTMLElement>('#tour-map');
  const collapse = document.querySelector<HTMLButtonElement>('#tour-collapse');
  const skip = document.querySelector<HTMLButtonElement>('#tour-skip');
  const end = document.querySelector<HTMLButtonElement>('#tour-end');
  const mapDetails = document.querySelector<HTMLDetailsElement>('#tour-map-details');
  const buttons = new Map<TourStepId, HTMLButtonElement>();
  let disposed = false;

  if (map) {
    map.innerHTML = createTourMapSvg();
  }
  if (mapDetails && window.matchMedia('(pointer: coarse)').matches) {
    mapDetails.open = false;
  }

  if (list) {
    for (const step of TOUR_STEPS) {
      const item = document.createElement('li');
      item.className = 'tour-step';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tour-step__button';
      button.dataset.tourStep = step.id;
      button.innerHTML = `
        <span class="tour-step__check" aria-hidden="true">✓</span>
        <span class="tour-step__no">${step.no}</span>
        <span class="tour-step__text"><strong>${step.title}</strong><small>${step.condition}</small></span>
      `;
      button.addEventListener('click', () => options.onStepSelect(step.id));
      buttons.set(step.id, button);
      item.append(button);
      list.append(item);
    }
  }

  collapse?.addEventListener('click', () => {
    options.onSkip();
  });
  skip?.addEventListener('click', () => {
    options.onSkip();
  });
  end?.addEventListener('click', () => {
    options.onEnd();
  });

  const show = (): void => {
    if (!panel) {
      return;
    }
    panel.classList.add('tour-panel--open');
    panel.setAttribute('aria-hidden', 'false');
  };

  const hide = (): void => {
    if (!panel) {
      return;
    }
    panel.classList.remove('tour-panel--open');
    panel.setAttribute('aria-hidden', 'true');
  };

  return {
    get isOpen(): boolean {
      return panel?.classList.contains('tour-panel--open') ?? false;
    },
    show,
    hide,
    toggle(): boolean {
      if (panel?.classList.contains('tour-panel--open')) {
        hide();
        return false;
      }
      show();
      return true;
    },
    update(snapshot: TourPanelSnapshot): void {
      if (disposed) {
        return;
      }
      const current = TOUR_STEPS[snapshot.currentIndex] ?? TOUR_STEPS[0];
      if (currentNo) {
        currentNo.textContent = current.no;
      }
      if (currentTitle) {
        currentTitle.textContent = current.title;
      }
      if (currentAction) {
        currentAction.textContent = current.action;
      }
      if (progress) {
        progress.textContent = `${snapshot.completedCount} / ${TOUR_STEPS.length} 已记录`;
      }

      for (const step of snapshot.steps) {
        const button = buttons.get(step.id);
        if (!button) {
          continue;
        }
        button.setAttribute('aria-current', step.current ? 'step' : 'false');
        button.closest('.tour-step')?.classList.toggle('tour-step--done', step.done);
      }
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      hide();
      buttons.clear();
    },
  };
}
