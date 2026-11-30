export type Vec3Tuple = [number, number, number];

/**
 * 第三阶段空间数据。
 * 所有坐标均为世界坐标，单位与 Three.js 场景一致。
 * 这份数据同时供场景搭建和下一阶段角色/碰撞系统复用。
 */

export interface Bounds2 {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Bounds3 extends Bounds2 {
  minY: number;
  maxY: number;
}

export interface DeviceSpace {
  id: string;
  label: string;
  position: Vec3Tuple;
  bounds: Bounds3;
  /** 角色阶段是否需要按实体碰撞处理 */
  collision: boolean;
  note?: string;
}

export interface WalkableArea {
  id: string;
  label: string;
  bounds: Bounds2;
}

export interface ZoneSpace {
  id: string;
  label: string;
  bounds: Bounds2;
  /** 除主矩形外的附加地面块，例如后场煤棚 */
  extraBounds?: Bounds2;
  tint: number;
  tintOpacity: number;
  note?: string;
}

/** 视觉地面为 240 × 240；这里是厂房核心可用范围 */
export const FLOOR_SIZE = 240;

export const HALL_BOUNDS: Bounds2 = {
  minX: -32,
  maxX: 30,
  minZ: -28,
  maxZ: 16,
};

// ---------------------------------------------------------------------------
// 新增设备的定位常量
// ---------------------------------------------------------------------------

export const ENGINE_POSITION: Vec3Tuple = [16.6, 0, 3.2];
export const ENGINE_FLYWHEEL_CENTER: Vec3Tuple = [16.6, 5.0, 3.2];
export const ENGINE_FLYWHEEL_RADIUS = 2.8;
export const ENGINE_CRANK_RADIUS = 0.9;
export const ENGINE_ROD_LENGTH = 3.9;
export const ENGINE_FLYWHEEL_SPEED = 1.1;

export const MEDIUM_GEAR_POSITION: Vec3Tuple = [1.8, 5.6, 0.2];
export const MEDIUM_GEAR_TEETH = 24;
export const MEDIUM_GEAR_ROOT_RADIUS = 2.35;
export const MEDIUM_GEAR_TIP_RADIUS = 2.75;
export const MEDIUM_GEAR_THICKNESS = 0.64;

export const LINE_SHAFT = {
  center: [12.5, 8.5, -6.2] as Vec3Tuple,
  startX: 1,
  endX: 24,
  radius: 0.18,
  speed: 0.8,
};

export const CONVEYOR = {
  startX: -28,
  endX: -14,
  centerZ: 9.2,
  beltY: 1.4,
  beltWidth: 1.5,
  frameWidth: 1.9,
  drumRadius: 0.55,
  drumLength: 1.7,
  speed: 1,
};

export const COAL_PILE = {
  center: [-29.5, 0, 10] as Vec3Tuple,
  radius: 2.4,
  height: 1.7,
};

export const STORAGE = {
  center: [15.5, 0, 9.4] as Vec3Tuple,
  crates: [
    [12.2, 0, 8.2],
    [13.7, 0, 9.4],
    [16.1, 0, 8.0],
    [12.8, 0, 10.7],
  ] as Vec3Tuple[],
  barrels: [
    [18.4, 0, 8.4],
    [19.3, 0, 9.8],
    [17.9, 0, 11.0],
  ] as Vec3Tuple[],
};

export const MAINTENANCE = {
  center: [-0.5, 0, 10.4] as Vec3Tuple,
  deckHeight: 0.9,
  width: 6,
  depth: 3,
};

export const COAL_SHED = {
  center: [-28.5, 0, -8.5] as Vec3Tuple,
  width: 4.6,
  depth: 3.2,
};

export const HIGH_CATWALK = {
  centerZ: -20,
  startX: -16,
  endX: 16,
  y: 8.8,
  width: 1.5,
  ladderX: 16,
};

export const PIPE_SUPPORT = {
  x: 13.6,
  z: -4.4,
  height: 9.6,
};

// ---------------------------------------------------------------------------
// 空间分区
// ---------------------------------------------------------------------------

export const ZONES: ZoneSpace[] = [
  {
    id: 'boiler',
    label: '锅炉动力区',
    bounds: { minX: -18, maxX: -1, minZ: -5, maxZ: 7 },
    tint: 0x3a2416,
    tintOpacity: 0.2,
    note: '卧式锅炉、炉口、压力表、安全阀',
  },
  {
    id: 'mechanical',
    label: '机械传动区',
    bounds: { minX: -1, maxX: 25, minZ: -7, maxZ: 6.5 },
    tint: 0x2b2f34,
    tintOpacity: 0.22,
    note: '主齿轮、啮合齿轮、蒸汽机、高位传动轴',
  },
  {
    id: 'coal',
    label: '煤炭运输区',
    bounds: { minX: -31, maxX: -13, minZ: 5, maxZ: 13.5 },
    extraBounds: { minX: -31, maxX: -24, minZ: -13, maxZ: -4.5 },
    tint: 0x070707,
    tintOpacity: 0.42,
    note: '传送带、煤堆、装煤斗、后场煤棚',
  },
  {
    id: 'storage',
    label: '工业仓储区',
    bounds: { minX: 11.5, maxX: 20, minZ: 6.5, maxZ: 12.5 },
    tint: 0x3b2a19,
    tintOpacity: 0.24,
    note: '木箱、油桶、工具箱、维修工具',
  },
  {
    id: 'maintenance',
    label: '仪表与检修区',
    bounds: { minX: -5, maxX: 4, minZ: 7.5, maxZ: 13 },
    tint: 0x262a2c,
    tintOpacity: 0.24,
    note: '检修平台、仪表板、台钳、工具柜',
  },
];

// ---------------------------------------------------------------------------
// 设备包围盒（含第一阶段与第二阶段设备）
// ---------------------------------------------------------------------------

export const DEVICE_SPACES: DeviceSpace[] = [
  {
    id: 'boiler',
    label: '卧式锅炉',
    position: [-9, 0, 1.2],
    bounds: { minX: -16.5, maxX: -1.5, minY: 0, maxY: 8.9, minZ: -3.1, maxZ: 5.5 },
    collision: true,
  },
  {
    id: 'chimney',
    label: '砖砌大烟囱',
    position: [-23, 0, -18],
    bounds: { minX: -25.5, maxX: -20.5, minY: 0, maxY: 22.7, minZ: -20.5, maxZ: -15.5 },
    collision: true,
  },
  {
    id: 'main-gear',
    label: '36 齿主传动齿轮及机架',
    position: [8.6, 5.6, 0.2],
    bounds: { minX: 3.8, maxX: 13.4, minY: 0.8, maxY: 10.6, minZ: -2.9, maxZ: 1.6 },
    collision: true,
    note: '齿轮轮缘本体下沿约 y=0.85，机架从地面起',
  },
  {
    id: 'medium-gear',
    label: '24 齿啮合齿轮',
    position: [1.8, 5.6, 0.2],
    bounds: { minX: -1.15, maxX: 4.75, minY: 2.45, maxY: 8.75, minZ: -1.55, maxZ: 0.7 },
    collision: false,
    note: '轮体悬空，可低头通过；后方轴承架需要碰撞',
  },
  {
    id: 'medium-gear-frame',
    label: '24 齿齿轮轴承架',
    position: [1.8, 0, -2.7],
    bounds: { minX: 0.6, maxX: 3.0, minY: 0, maxY: 5.7, minZ: -3.6, maxZ: -1.8 },
    collision: true,
  },
  {
    id: 'steam-engine',
    label: '蒸汽动力传动机组',
    position: ENGINE_POSITION,
    bounds: { minX: 13.7, maxX: 25.0, minY: 0, maxY: 8.9, minZ: 1.1, maxZ: 4.7 },
    collision: true,
  },
  {
    id: 'line-shaft',
    label: '高位横向传动轴',
    position: LINE_SHAFT.center,
    bounds: { minX: 0.9, maxX: 24.1, minY: 7.6, maxY: 9.4, minZ: -7.1, maxZ: -5.3 },
    collision: false,
    note: '高位设备，角色可从下方通过',
  },
  {
    id: 'conveyor',
    label: '煤炭传送带',
    position: [-21, 0, CONVEYOR.centerZ],
    bounds: { minX: -28.4, maxX: -13.6, minY: 0, maxY: 2.9, minZ: 8.15, maxZ: 10.25 },
    collision: true,
  },
  {
    id: 'coal-pile',
    label: '前场煤堆',
    position: COAL_PILE.center,
    bounds: { minX: -32.0, maxX: -27.0, minY: 0, maxY: 1.9, minZ: 7.6, maxZ: 12.4 },
    collision: true,
  },
  {
    id: 'coal-bin',
    label: '煤箱与下料斗',
    position: [-13.2, 0, 7.2],
    bounds: { minX: -15.2, maxX: -12.0, minY: 0, maxY: 3.0, minZ: 6.5, maxZ: 10.6 },
    collision: true,
  },
  {
    id: 'coal-cart',
    label: '运煤手车',
    position: [-11.8, 0, 6.4],
    bounds: { minX: -12.9, maxX: -10.2, minY: 0, maxY: 1.4, minZ: 5.7, maxZ: 7.1 },
    collision: true,
  },
  {
    id: 'coal-shed',
    label: '后场煤棚',
    position: COAL_SHED.center,
    bounds: { minX: -30.8, maxX: -26.2, minY: 0, maxY: 2.6, minZ: -10.2, maxZ: -6.8 },
    collision: true,
  },
  {
    id: 'storage',
    label: '工业仓储区（木箱/油桶）',
    position: STORAGE.center,
    bounds: { minX: 11.0, maxX: 20.6, minY: 0, maxY: 2.3, minZ: 6.8, maxZ: 12.7 },
    collision: true,
  },
  {
    id: 'maintenance-platform',
    label: '仪表与检修平台',
    position: [-0.5, 0, 10.4],
    bounds: { minX: -4.9, maxX: 3.0, minY: 0, maxY: 2.6, minZ: 8.9, maxZ: 12.1 },
    collision: true,
  },
  {
    id: 'pipe-support',
    label: '高位排汽管支架',
    position: [PIPE_SUPPORT.x, 0, PIPE_SUPPORT.z],
    bounds: { minX: 13.1, maxX: 14.1, minY: 0, maxY: 9.6, minZ: -4.9, maxZ: -3.9 },
    collision: true,
  },
  {
    id: 'catwalk-stairs',
    label: '后场检修走道钢梯',
    position: [16, 0, -15.7],
    bounds: { minX: 15.3, maxX: 16.7, minY: 0, maxY: 9.8, minZ: -19.7, maxZ: -11.9 },
    collision: true,
    note: '钢梯，未来角色阶段需要按台阶高度单独处理',
  },
  {
    id: 'high-catwalk',
    label: '后场高位检修走道',
    position: [0, HIGH_CATWALK.y, HIGH_CATWALK.centerZ],
    bounds: {
      minX: HIGH_CATWALK.startX,
      maxX: HIGH_CATWALK.endX,
      minY: 8.6,
      maxY: 9.9,
      minZ: -20.9,
      maxZ: -19.1,
    },
    collision: false,
    note: '高位走道，角色阶段需要按楼层/台阶另行处理',
  },
  {
    id: 'ground-pipe',
    label: '地面长输汽管',
    position: [3.75, 0, 6],
    bounds: { minX: -5, maxX: 12.5, minY: 0.6, maxY: 1.3, minZ: 5.7, maxZ: 6.3 },
    collision: true,
  },
];

// ---------------------------------------------------------------------------
// 未来角色可行走区域（尚未实现碰撞）
// ---------------------------------------------------------------------------

export const WALKABLE_AREAS: WalkableArea[] = [
  {
    id: 'front-west-aisle',
    label: '前场西侧通道',
    bounds: { minX: -11.5, maxX: -5.2, minZ: 7.5, maxZ: 12 },
  },
  {
    id: 'front-center-aisle',
    label: '检修平台前通道',
    bounds: { minX: -4, maxX: 4, minZ: 13.4, maxZ: 16 },
  },
  {
    id: 'front-east-aisle',
    label: '前场东侧通道',
    bounds: { minX: 3.0, maxX: 10.8, minZ: 6.8, maxZ: 12 },
  },
  {
    id: 'back-service-aisle',
    label: '锅炉与齿轮后方检修通道',
    bounds: { minX: -12, maxX: 4, minZ: -7.0, maxZ: -5.0 },
  },
  {
    id: 'west-yard',
    label: '西侧通道',
    bounds: { minX: -31.5, maxX: -25, minZ: -3.5, maxZ: 4.5 },
  },
  {
    id: 'east-yard',
    label: '东侧通道（蒸汽机北侧）',
    bounds: { minX: 25.2, maxX: 29, minZ: -6.6, maxZ: 6.4 },
  },
  {
    id: 'east-yard-front',
    label: '东侧通道（立柱前侧）',
    bounds: { minX: 26.4, maxX: 29, minZ: 9.6, maxZ: 12 },
  },
];

export const WALL_AND_COLUMN_COLLIDERS: DeviceSpace[] = [
  {
    id: 'back-wall',
    label: '后砖墙',
    position: [0, 14, -31],
    bounds: { minX: -55, maxX: 55, minY: 0, maxY: 28, minZ: -32, maxZ: -30 },
    collision: true,
  },
  {
    id: 'column-nw',
    label: '西北铸铁立柱',
    position: [-25, 0, -8],
    bounds: { minX: -26.2, maxX: -23.8, minY: 0, maxY: 11.4, minZ: -9.2, maxZ: -6.8 },
    collision: true,
  },
  {
    id: 'column-ne',
    label: '东北铸铁立柱',
    position: [25, 0, -8],
    bounds: { minX: 23.8, maxX: 26.2, minY: 0, maxY: 11.4, minZ: -9.2, maxZ: -6.8 },
    collision: true,
  },
  {
    id: 'column-sw',
    label: '西南铸铁立柱',
    position: [-25, 0, 8],
    bounds: { minX: -26.2, maxX: -23.8, minY: 0, maxY: 11.4, minZ: 6.8, maxZ: 9.2 },
    collision: true,
  },
  {
    id: 'column-se',
    label: '东南铸铁立柱',
    position: [25, 0, 8],
    bounds: { minX: 23.8, maxX: 26.2, minY: 0, maxY: 11.4, minZ: 6.8, maxZ: 9.2 },
    collision: true,
  },
];

/** 下一阶段碰撞系统可直接遍历的实体集合 */
export const COLLISION_DEVICES = [
  ...DEVICE_SPACES.filter((device) => device.collision),
  ...WALL_AND_COLUMN_COLLIDERS,
];

/**
 * 角色出生点候选（仅数据，不参与当前场景渲染）。
 * 选择在宽敞通道内，避开锅炉、平台、传送带和仓储货箱。
 */
export const PLAYER_SPAWN_CANDIDATES: Array<{
  id: string;
  label: string;
  position: Vec3Tuple;
  heading: number;
}> = [
  {
    id: 'front-center',
    label: '检修平台前通道',
    position: [0, 0, 14.6],
    heading: Math.PI,
  },
  {
    id: 'front-east',
    label: '前场东侧通道',
    position: [7.6, 0, 10.8],
    heading: Math.PI,
  },
  {
    id: 'front-west',
    label: '前场西侧通道',
    position: [-8.5, 0, 10.0],
    heading: Math.PI * 0.75,
  },
  {
    id: 'back-service',
    label: '锅炉后方检修通道',
    position: [2.0, 0, -6.0],
    heading: -Math.PI / 2,
  },
];
