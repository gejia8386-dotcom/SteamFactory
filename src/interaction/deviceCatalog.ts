import type { DeviceDefinition } from './interactionTypes';

/**
 * Interaction anchors sit on the accessible faces of the existing machinery.
 * Radii stay inside 2.5–3.0 m; they are deliberately tied to an operator point,
 * not to the geometric centre of the whole device.
 */
export const DEVICE_DEFINITIONS: readonly DeviceDefinition[] = [
  {
    id: 'boiler',
    anchor: { x: -5.6, y: 1.15, z: 5.48 },
    triggerRadius: 2.8,
    verticalTolerance: 1.4,
    priority: 1,
    promptLabel: '操作锅炉',
    dossierNo: '01 / HEAT',
    name: '卧式火管锅炉',
    shortName: 'BOILER',
    typeLabel: '热力动力设备 · 蒸汽发生',
    history:
      '19 世纪工厂的动力心脏。燃煤在炉膛中加热锅壳内的水，产生的蒸汽经主汽管送往蒸汽机；安全阀是防止锅壳超压的最后一道机械防线。',
    principle:
      '火管穿过水层传热，水受热汽化形成饱和蒸汽。压力随蒸发累积而上升；开启安全阀后，蒸汽从阀口高速泄放，压力下降。锅壳与管道始终承受同一套压力状态。',
    historyTopicIds: ['coal-iron', 'steam-applications'],
  },
  {
    id: 'steam-engine',
    anchor: { x: 17.1, y: 1.15, z: 4.66 },
    triggerRadius: 2.8,
    verticalTolerance: 1.4,
    priority: 2,
    promptLabel: '操作蒸汽机',
    dossierNo: '02 / POWER',
    name: '单缸蒸汽动力机组',
    shortName: 'ENGINE',
    typeLabel: '动力机械 · 往复式蒸汽机',
    history:
      '蒸汽机把锅炉的静压转化为可用的旋转动力，是早期工厂从水力走向集中动力的关键设备。飞轮以自身惯量削平往复运动带来的扭矩波动。',
    principle:
      '配汽机构把高压蒸汽送入汽缸，推动活塞往复；十字头、连杆和曲柄把直线运动转为飞轮旋转。飞轮通过总轴驱动主齿轮、24 齿齿轮与高位传动轴。',
    historyTopicIds: ['watt-engine', 'steam-applications'],
  },
  {
    id: 'conveyor',
    anchor: { x: -17.2, y: 1.1, z: 10.2 },
    triggerRadius: 2.8,
    verticalTolerance: 1.4,
    priority: 3,
    promptLabel: '操作传送带',
    dossierNo: '03 / FEED',
    name: '煤炭皮带输送机',
    shortName: 'CONVEYOR',
    typeLabel: '物料输送 · 连续皮带机',
    history:
      '连续输送设备让煤堆与锅炉房之间的供料不再完全依赖人力搬运。皮带机适合煤块这类散料的中短距离、大流量输送。',
    principle:
      '驱动滚筒依靠摩擦带动柔性皮带连续运行，皮带上的煤块随带面同步前进。停机时滚筒、带面纹理和煤块位移必须一起停止。',
    historyTopicIds: ['coal-iron', 'steam-applications'],
  },
  {
    id: 'main-gear',
    anchor: { x: 8.6, y: 1.15, z: 1.56 },
    triggerRadius: 2.8,
    verticalTolerance: 1.4,
    priority: 4,
    promptLabel: '查看齿轮组',
    dossierNo: '04 / DRIVE',
    name: '36 齿主齿轮组',
    shortName: 'GEARS',
    typeLabel: '传动机构 · 开式齿轮组',
    history:
      '大型开式齿轮用于把蒸汽机的动力传递到更高的总轴。大齿轮提供低速高扭矩，小齿轮提高转速，齿数比决定两级转速关系。',
    principle:
      '36 齿主齿轮与 24 齿从动齿轮直接啮合，传动比为 3:2，转向相反。主齿轮本身没有独立动力，转速完全跟随蒸汽机总轴驱动值。',
    historyTopicIds: ['steam-applications', 'power-loom'],
  },
];
