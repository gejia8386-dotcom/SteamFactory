import type { InteractionDeviceId } from '../interaction/interactionTypes';

/**
 * 五站导览的静态数据。
 * 站点只引用既有设备 ID 与区域，不新增 3D 对象，也不替观众标记已读。
 */
export type TourStepId = 'observe' | 'coal' | 'boiler' | 'engine' | 'history';

export interface TourStepDefinition {
  readonly id: TourStepId;
  readonly no: string;
  readonly title: string;
  readonly action: string;
  readonly condition: string;
  readonly devices?: readonly InteractionDeviceId[];
}

export const TOUR_STEPS: readonly TourStepDefinition[] = [
  {
    id: 'observe',
    no: '01',
    title: '先看这座工厂',
    action: '在出生点附近观察空间，向前移动几步。',
    condition: '移动累计 ≥ 6 米',
  },
  {
    id: 'coal',
    no: '02',
    title: '煤从哪里来',
    action: '前往西侧煤炭运输区，打开传送带面板。',
    condition: '传送带面板打开；带式输送机为展陈辅助装置',
    devices: ['conveyor'],
  },
  {
    id: 'boiler',
    no: '03',
    title: '水怎样变成蒸汽',
    action: '前往锅炉，打开面板并观察压力与安全阀。',
    condition: '锅炉面板打开',
    devices: ['boiler'],
  },
  {
    id: 'engine',
    no: '04',
    title: '蒸汽怎样变成运动',
    action: '前往蒸汽机或主齿轮，打开面板；可尝试启停一次。',
    condition: '蒸汽机或主齿轮面板打开；启停为加分，不强制',
    devices: ['steam-engine', 'main-gear'],
  },
  {
    id: 'history',
    no: '05',
    title: '技术怎样被记住',
    action: '按 H 打开历史，读一条详情并手动“标记已读”。',
    condition: '阅读进度较导览开始时增加；导览不会替你标记',
  },
];
