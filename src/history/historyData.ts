import type {
  HistoryImage,
  HistorySource,
  InventionEntry,
  ProcessStep,
  SocialEntry,
  TimelineEvent,
} from './historyTypes';

const IMAGE_BASE = './assets/history';

function image(
  id: string,
  file: string,
  alt: string,
  caption: string,
): HistoryImage {
  return {
    id,
    src: `${IMAGE_BASE}/${file}`,
    alt,
    caption,
    credit: 'SteamFactory 项目自绘示意图',
    license: 'original',
  };
}

const images = {
  flyingShuttle: image(
    'img-flying-shuttle',
    'object-flying-shuttle.svg',
    '飞梭与织机示意图：梭子沿经线之间往返，拉绳控制投梭。',
    '飞梭示意图：梭子、经线、纬线与拉绳。',
  ),
  spinningJenny: image(
    'img-spinning-jenny',
    'object-spinning-jenny.svg',
    '珍妮纺纱机示意图：手轮、多枚锭子与滑架。',
    '珍妮纺纱机示意图：一次多锭。',
  ),
  waterFrame: image(
    'img-water-frame',
    'object-water-frame.svg',
    '水力纺纱机示意图：水轮、递进罗拉与翼锭。',
    '水力纺纱机示意图：水轮驱动罗拉牵伸。',
  ),
  spinningMule: image(
    'img-spinning-mule',
    'object-spinning-mule.svg',
    '骡机示意图：罗拉牵伸与往复滑架结合。',
    '骡机示意图：罗拉与往复滑架。',
  ),
  powerLoom: image(
    'img-power-loom',
    'object-power-loom.svg',
    '动力织机示意图：天轴、皮带与综框。',
    '动力织机示意图：天轴与皮带驱动。',
  ),
  wattEngine: image(
    'img-watt-engine',
    'object-watt-engine.svg',
    '瓦特蒸汽机示意图：汽缸、分离冷凝器、飞轮与传动轴。',
    '瓦特蒸汽机示意图：分离冷凝器与旋转输出。',
  ),
  steamApplications: image(
    'img-steam-applications',
    'object-steam-applications.svg',
    '矿山与工厂蒸汽动力示意图：井口泵、锅炉与天轴。',
    '蒸汽机在矿山与工厂的应用示意图。',
  ),
  coalIron: image(
    'img-coal-iron',
    'object-coal-iron.svg',
    '煤铁工业示意图：高炉、焦炭、铁轨与蒸汽机。',
    '煤炭与铁工业示意图：高炉、焦炭和运输。',
  ),
  factory: image(
    'img-context-factory',
    'context-factory.svg',
    '19 世纪工厂内部示意图：工人、机器、天轴与蒸汽机。',
    '工厂内部语境图：机器、工人和传动天轴。',
  ),
  childLabour: image(
    'img-context-child-labour',
    'context-child-labour.svg',
    '工厂童工语境示意图：儿童在机器间接断线。',
    '工人劳动语境图：儿童在机器间工作。',
  ),
  railway: image(
    'img-context-railway',
    'context-railway.svg',
    '1830 年铁路语境示意图：蒸汽机车、车厢与货栈。',
    '铁路语境图：蒸汽机车与客货运输。',
  ),
  manchester: image(
    'img-context-manchester',
    'context-manchester.svg',
    '工业城市语境示意图：烟囱、排屋与煤烟。',
    '工业城市语境图：烟囱、排屋与煤烟。',
  ),
  processCoal: image(
    'img-process-coal',
    'process-coal.svg',
    '煤炭供应流程图：矿场、堆场、运河与锅炉房。',
    '流程 1：煤炭供应。',
  ),
  processBoiler: image(
    'img-process-boiler',
    'process-boiler.svg',
    '锅炉燃烧流程图：炉膛、锅壳、烟道与安全阀。',
    '流程 2：锅炉燃烧。',
  ),
  processSteam: image(
    'img-process-steam',
    'process-steam.svg',
    '蒸汽产生流程图：锅炉、主汽管与汽缸。',
    '流程 3：产生蒸汽。',
  ),
  processEngine: image(
    'img-process-engine',
    'process-engine.svg',
    '蒸汽机输出流程图：活塞、连杆、曲柄与飞轮。',
    '流程 4：蒸汽机输出动力。',
  ),
  processGears: image(
    'img-process-gears',
    'process-gears.svg',
    '齿轮与传动轴流程图：飞轮、主齿轮、24 齿齿轮与天轴。',
    '流程 5：齿轮与传动轴传递动力。',
  ),
  processMachines: image(
    'img-process-machines',
    'process-machines.svg',
    '机械设备运行流程图：天轴、皮带、织机与输送带。',
    '流程 6：机械设备运行。',
  ),
  processFactory: image(
    'img-process-factory',
    'process-factory.svg',
    '工厂生产流程图：原料、工序、工人、仓储与市场。',
    '流程 7：工厂生产。',
  ),
} as const;

export const HISTORY_TIMELINE: readonly TimelineEvent[] = [
  {
    id: 'conditions',
    yearLabel: '1700–1730',
    sortYear: 1700,
    title: '英国工业化的条件',
    category: 'condition',
    secondaryTags: ['长期结构'],
    summary:
      '煤、铁矿、河流与港口提供能源和运输；农业、商业、殖民贸易、工匠技能与市场需求积累资本。工业化没有单一原因。',
    boundary: '这是历史解释，不是某一年的事件；不能把工业化归因于某一位发明家。',
    certainty: 'period',
    sourceIds: ['S16', 'S24'],
    topicIds: ['coal-iron'],
  },
  {
    id: 'coalbrookdale-newcomen',
    yearLabel: '1709 / 1712',
    sortYear: 1709,
    title: '焦炭冶铁与纽科门蒸汽机',
    category: 'invention',
    secondaryTags: ['应用'],
    summary:
      '1709 年 Coalbrookdale 用焦炭炼铁，缓解木炭短缺；1712 年纽科门蒸汽机在煤矿排水，让深井开采成为可能。',
    boundary: '两项技术都不是当年普及；纽科门机不是瓦特机。',
    certainty: 'exact',
    sourceIds: ['S14', 'S16', 'S17'],
    topicIds: ['coal-iron', 'steam-applications'],
  },
  {
    id: 'derby-silk-mill',
    yearLabel: '1721',
    sortYear: 1721,
    title: '德比丝绸厂',
    category: 'commercial',
    secondaryTags: ['工厂化'],
    summary:
      'Lombe 兄弟在德比建成多层丝绸厂，把机器、工序和工人集中在一座建筑里，常被视为工厂制度的先声。',
    boundary: '不宜写成“第一家工厂”的绝对结论；“集中生产”不等于现代工厂制度已经完成。',
    certainty: 'exact',
    sourceIds: ['S06'],
    topicIds: ['factory-system'],
  },
  {
    id: 'flying-shuttle-patent',
    yearLabel: '1733',
    sortYear: 1733,
    title: '飞梭获得专利',
    category: 'patent',
    secondaryTags: ['纺织'],
    summary:
      'John Kay 的飞梭让织工用拉绳投梭，织得更快、更宽；但专利争议与织工抵制使普及拖到 18 世纪中后期。',
    boundary: '专利 1733 ≠ 当年普及；飞梭不是蒸汽机。',
    certainty: 'exact',
    sourceIds: ['S01'],
    topicIds: ['flying-shuttle'],
  },
  {
    id: 'spinning-jenny',
    yearLabel: '约 1764–1766',
    sortYear: 1764,
    title: '珍妮纺纱机',
    category: 'invention',
    secondaryTags: ['纺织', '年代有争议'],
    summary:
      'Hargreaves 的手摇多锭纺纱机让一人同时纺多根线；1770 年才获专利，早期锭数有限，后来逐步增多。',
    boundary: '年代有争议，不能写成绝对 1764；也不是一开始就有数十上百锭。',
    certainty: 'disputed',
    sourceIds: ['S02', 'S03'],
    topicIds: ['spinning-jenny'],
  },
  {
    id: 'water-frame-patent',
    yearLabel: '1769',
    sortYear: 1769,
    title: '水力纺纱机专利',
    category: 'patent',
    secondaryTags: ['纺织', '水力'],
    summary:
      'Arkwright 用递进罗拉牵伸和翼锭加捻，以水力驱动；1771 年 Cromford 工厂把这项技术推上工业规模。',
    boundary: '专利 1769；工厂 1771；商业化更晚，不能压成一个年份。',
    certainty: 'exact',
    sourceIds: ['S04', 'S05', 'S06'],
    topicIds: ['water-frame'],
  },
  {
    id: 'watt-condenser-patent',
    yearLabel: '1769',
    sortYear: 1769,
    title: '瓦特分离冷凝器专利',
    category: 'patent',
    secondaryTags: ['蒸汽', '改进'],
    summary:
      'Watt 让蒸汽在独立冷凝室凝结，汽缸保持高温，燃料效率大幅提高；他不是“发明蒸汽机”，而是改良纽科门机。',
    boundary: '1765 实验，1769 专利，1776 商业化；1769 不是“瓦特发明蒸汽机”。',
    certainty: 'exact',
    sourceIds: ['S07', 'S08', 'S09'],
    topicIds: ['watt-engine'],
  },
  {
    id: 'cromford-mill',
    yearLabel: '1771',
    sortYear: 1771,
    title: 'Cromford 水力工厂',
    category: 'commercial',
    secondaryTags: ['工厂化', '工人住区'],
    summary:
      'Arkwright 在 Derwent 河畔建立水轮驱动的纺纱厂和工人住区，成为现代工厂制度的重要原型。',
    boundary: '工厂制度不等于单座建筑；Cromford 也不是所有工厂的共同模板。',
    certainty: 'exact',
    sourceIds: ['S04', 'S06'],
    topicIds: ['water-frame', 'factory-system'],
  },
  {
    id: 'watt-commercial',
    yearLabel: '1776',
    sortYear: 1776,
    title: '瓦特蒸汽机进入商业使用',
    category: 'commercial',
    secondaryTags: ['蒸汽'],
    summary:
      'Boulton & Watt 的第一批蒸汽机进入商业企业，早期主要用于泵水；1780s 才逐步转向工厂旋转动力。',
    boundary: '1776 ≠ 已普及到所有工厂；早期用途仍以泵水为主。',
    certainty: 'exact',
    sourceIds: ['S08'],
    topicIds: ['watt-engine', 'steam-applications'],
  },
  {
    id: 'spinning-mule',
    yearLabel: '约 1779',
    sortYear: 1779,
    title: '骡机',
    category: 'invention',
    secondaryTags: ['纺织', '年代有争议'],
    summary:
      'Crompton 把罗拉牵伸与珍妮机滑架结合，纺出更细更均匀的纱；未申请专利，19 世纪成为棉纺主力。',
    boundary: '1778–80 有不同说法；原型不等于 19 世纪广泛使用的机型。',
    certainty: 'disputed',
    sourceIds: ['S11'],
    topicIds: ['spinning-mule'],
  },
  {
    id: 'watt-rotative',
    yearLabel: '1781–1784',
    sortYear: 1781,
    title: '瓦特旋转与双作用改进',
    category: 'improvement',
    secondaryTags: ['蒸汽', '旋转动力'],
    summary:
      '太阳-行星齿轮、双作用汽缸、平行运动，让蒸汽机稳定驱动飞轮和机械，而不只是泵水。',
    boundary: '改进不是单一年份；离心调速器在 1788 年发动机上成为标志性配置。',
    certainty: 'period',
    sourceIds: ['S08', 'S09', 'S10'],
    topicIds: ['watt-engine'],
  },
  {
    id: 'steam-mill',
    yearLabel: '1783',
    sortYear: 1783,
    title: '蒸汽驱动纺织厂',
    category: 'commercial',
    secondaryTags: ['应用', '工厂化'],
    summary:
      'Arkwright 在曼彻斯特 Miller Street 工厂安装蒸汽机，纺织厂开始摆脱对水力的绝对依赖。',
    boundary: '不是所有工厂立刻改蒸汽；早期蒸汽机仍受燃料、维护和资本限制。',
    certainty: 'exact',
    sourceIds: ['S15'],
    topicIds: ['steam-applications', 'factory-system'],
  },
  {
    id: 'power-loom-patent',
    yearLabel: '1785',
    sortYear: 1785,
    title: '动力织机专利',
    category: 'patent',
    secondaryTags: ['纺织', '动力'],
    summary:
      'Cartwright 的自动织机证明“用动力织布”可行；早期机器笨重、商业失败，19 世纪上半叶才逐步普及。',
    boundary: '专利 1785 ≠ 普及 1785；不能把 1806 年的扩散写成 1785。',
    certainty: 'exact',
    sourceIds: ['S12', 'S13'],
    topicIds: ['power-loom'],
  },
  {
    id: 'liverpool-manchester',
    yearLabel: '1830',
    sortYear: 1830,
    title: '利物浦—曼彻斯特铁路',
    category: 'commercial',
    secondaryTags: ['交通', '网络'],
    summary:
      '世界首条蒸汽牵引的城际客货铁路开通；1825 年 Stockton–Darlington 已先行，铁路时代由此加速，网络普及则是随后数十年的事。',
    boundary: '1830 是样板，不是当年全网普及；1825 与 1830 不可混写。',
    certainty: 'exact',
    sourceIds: ['S19', 'S20', 'S28'],
    topicIds: ['transport'],
  },
  {
    id: 'factory-legislation',
    yearLabel: '1833–1847',
    sortYear: 1833,
    title: '工厂立法',
    category: 'social',
    secondaryTags: ['劳动', '制度'],
    summary:
      '1833 工厂法限制童工并设检查员，1842 矿法禁止妇女和幼童下井，1847 十小时法限制妇女与少年工时。',
    boundary: '立法不等于立即改善；执法、地方差异与工人抗争同样重要。',
    certainty: 'period',
    sourceIds: ['S21', 'S22'],
    topicIds: ['factory-system', 'labour-conditions'],
  },
  {
    id: 'steam-rail-city',
    yearLabel: '1850s–1870s',
    sortYear: 1850,
    title: '蒸汽、铁路与工业城市',
    category: 'diffusion',
    secondaryTags: ['普及', '城市'],
    summary:
      '蒸汽成为工业与交通的主要动力，铁路网络和工业城市扩张；污染、住房与劳动问题同时加剧。',
    boundary: '“普及”是逐步过程；不同地区、行业与工厂并不同步。',
    certainty: 'period',
    sourceIds: ['S19', 'S25', 'S26'],
    topicIds: ['transport', 'urbanisation', 'long-term'],
  },
];

export const INVENTION_ENTRIES: readonly InventionEntry[] = [
  {
    id: 'flying-shuttle',
    nameZh: '飞梭',
    nameEn: 'Flying Shuttle',
    periodLabel: '1733 年专利；18 世纪中后期逐步使用',
    people: ['John Kay（约翰·凯，1704–1781）'],
    principle:
      '织工拉动绳索，使装有轮子的梭子沿经线之间快速往返，把纬线带过布面，代替双手抛接；布幅可以加宽，织速提高。',
    role:
      '织布环节提速，扩大了对纱线的需求，反过来刺激纺纱机械；但早期遭到手工织工抵制，专利诉讼也不断。',
    factoryLink:
      '本场景不复原织机，用“齿轮与传动轴驱动机械”的关系，表达同一类问题：工具速度改变生产节奏。',
    image: images.flyingShuttle,
    milestones: [
      { label: '发明/原型', yearLabel: '1733 前' },
      { label: '专利', yearLabel: '1733' },
      { label: '扩散', yearLabel: '18 世纪中后期' },
    ],
    sourceIds: ['S01'],
    deviceIds: ['main-gear'],
    timelineIds: ['flying-shuttle-patent'],
  },
  {
    id: 'spinning-jenny',
    nameZh: '珍妮纺纱机',
    nameEn: 'Spinning Jenny',
    periodLabel: '约 1764–1766 研制；1770 年专利',
    people: ['James Hargreaves（詹姆斯·哈格里夫斯，约 1720–1778）'],
    principle:
      '手轮带动多枚锭子；滑架夹住粗纱并向外拉伸，一次纺多根线。早期机型锭数较少，后来逐步增加到数十甚至上百锭。',
    role:
      '在工厂化之前显著提高纺纱产量；仍靠人力、间歇操作，纱线质量不如后续骡机；手工纺纱者曾破坏机器。',
    factoryLink:
      '它代表“机器取代手工、生产开始集中”的前史；本场景的蒸汽动力是更晚的集中动力阶段。',
    image: images.spinningJenny,
    milestones: [
      { label: '研制', yearLabel: '约 1764–1766' },
      { label: '专利', yearLabel: '1770' },
      { label: '扩散', yearLabel: '18 世纪末' },
    ],
    sourceIds: ['S02', 'S03'],
    deviceIds: ['main-gear'],
    timelineIds: ['spinning-jenny'],
  },
  {
    id: 'water-frame',
    nameZh: '水力纺纱机',
    nameEn: 'Water Frame',
    periodLabel: '1769 年专利；1771 年 Cromford 工厂',
    people: [
      'Richard Arkwright（理查德·阿克莱特，1732–1792）',
      'John Kay（钟表匠，与飞梭的 John Kay 同名不同人）',
    ],
    principle:
      '多对转速递进的罗拉把棉纤维逐步牵伸，翼锭加捻并卷绕；由水轮驱动，可同时纺多根较结实的经纱。',
    role:
      '使纺纱从家庭手工转向工厂集中生产；水轮选址依赖河流，工厂开始沿谷地形成聚落。',
    factoryLink:
      '本场景用锅炉、蒸汽机和天轴解释“集中动力”；水力纺纱机是这条集中化道路的水力前身。',
    image: images.waterFrame,
    milestones: [
      { label: '专利', yearLabel: '1769' },
      { label: '工厂', yearLabel: '1771 Cromford' },
      { label: '商业化', yearLabel: '1770s' },
      { label: '扩散', yearLabel: '18 世纪末—19 世纪初' },
    ],
    sourceIds: ['S04', 'S05', 'S06'],
    deviceIds: ['main-gear'],
    timelineIds: ['water-frame-patent', 'cromford-mill'],
  },
  {
    id: 'spinning-mule',
    nameZh: '骡机',
    nameEn: 'Spinning Mule',
    periodLabel: '约 1779 原型；19 世纪成为棉纺主力',
    people: ['Samuel Crompton（塞缪尔·克朗普顿，1753–1827）'],
    principle:
      '把罗拉牵伸与珍妮机的往复滑架结合：罗拉控制牵伸，滑架在拉出时加捻，能纺出更细、更均匀的纱。',
    role:
      '兼顾细纱质量与产量，19 世纪成为棉纺业主力；机器体积和能耗上升，进一步推动工厂化。',
    factoryLink:
      '对应场景中的“齿轮—天轴—多机台”动力分配；骡机车间的高温、潮湿与噪音也提示技术效率之外的工作环境。',
    image: images.spinningMule,
    milestones: [
      { label: '研制', yearLabel: '1770s' },
      { label: '原型', yearLabel: '约 1778–79' },
      { label: '普及', yearLabel: '19 世纪' },
    ],
    sourceIds: ['S11'],
    deviceIds: ['main-gear'],
    timelineIds: ['spinning-mule'],
  },
  {
    id: 'power-loom',
    nameZh: '动力织机',
    nameEn: 'Power Loom',
    periodLabel: '1785 年专利；19 世纪上半叶扩散',
    people: ['Edmund Cartwright（埃德蒙·卡特赖特，1743–1823）'],
    principle:
      '用凸轮、连杆和综框把旋转动力转成开口、投梭、打纬等织布动作；早期机器笨重，需要稳定动力和工厂维修体系。',
    role:
      '让织布从手织机走向工厂动力织机；产量提高，但也压低手织工收入，引发卢德运动等冲突。',
    factoryLink:
      '当前主齿轮组与天轴展示了“一台动力机驱动多台机械”的逻辑；动力织机是这种逻辑在织布环节的典型应用。',
    image: images.powerLoom,
    milestones: [
      { label: '专利', yearLabel: '1785' },
      { label: '商业尝试', yearLabel: '1780s–90s，失败' },
      { label: '扩散', yearLabel: '19 世纪上半叶' },
    ],
    sourceIds: ['S12', 'S13'],
    deviceIds: ['main-gear'],
    timelineIds: ['power-loom-patent'],
  },
  {
    id: 'watt-engine',
    nameZh: '瓦特改良蒸汽机',
    nameEn: 'Watt Steam Engine',
    periodLabel: '1765 实验；1769 专利；1776 商业化；1781–1784 旋转改进',
    people: [
      'James Watt（詹姆斯·瓦特，1736–1819）',
      'Matthew Boulton（马修·博尔顿，1728–1809）',
    ],
    principle:
      '分离冷凝器让蒸汽在独立冷凝室凝结，汽缸保持高温，减少反复加热；双作用、平行运动、太阳-行星齿轮把往复运动转为稳定旋转；1788 年的发动机上可见离心调速器。',
    role:
      '大幅降低耗煤，使蒸汽机可能进入工厂驱动旋转机械；他不是“从零发明蒸汽机”，而是在纽科门机基础上改良。',
    factoryLink:
      '本场景的蒸汽机是单缸立式示意模型：飞轮、活塞、连杆与主齿轮都读取同一个驱动值，用来解释“往复变旋转”。',
    image: images.wattEngine,
    milestones: [
      { label: '实验', yearLabel: '1765' },
      { label: '专利', yearLabel: '1769' },
      { label: '商业化', yearLabel: '1776' },
      { label: '旋转改进', yearLabel: '1781–1784' },
      { label: '调速器', yearLabel: '1788 发动机' },
    ],
    sourceIds: ['S07', 'S08', 'S09', 'S10'],
    deviceIds: ['boiler', 'steam-engine', 'main-gear'],
    timelineIds: ['watt-condenser-patent', 'watt-commercial', 'watt-rotative'],
  },
  {
    id: 'steam-applications',
    nameZh: '蒸汽机在矿山和工厂的应用',
    nameEn: 'Steam Power in Mines and Factories',
    periodLabel: '1712 矿山排水；1780s–90s 工厂旋转动力；19 世纪扩散',
    people: ['Thomas Newcomen（托马斯·纽科门，1664–1729）', 'James Watt', '工厂主与司炉工'],
    principle:
      '早期纽科门机用大气压推动活塞，主要把矿井水抽出；瓦特机改进后，旋转式发动机通过飞轮、天轴和皮带驱动工厂机械。',
    role:
      '矿山可以采得更深，工厂可以摆脱水力选址；同时提高煤耗、锅炉风险、资本门槛与污染。',
    factoryLink:
      '对应“煤 → 锅炉 → 蒸汽机 → 齿轮/天轴 → 机械”的完整链；但历史上并非所有工厂都采用这条链。',
    image: images.steamApplications,
    milestones: [
      { label: '矿山应用', yearLabel: '1712' },
      { label: '旋转输出', yearLabel: '1781–1784' },
      { label: '工厂扩散', yearLabel: '1780s–90s 起' },
      { label: '普及', yearLabel: '19 世纪' },
    ],
    sourceIds: ['S14', 'S15', 'S19'],
    deviceIds: ['boiler', 'steam-engine', 'conveyor'],
    timelineIds: ['coalbrookdale-newcomen', 'watt-commercial', 'steam-mill'],
  },
  {
    id: 'coal-iron',
    nameZh: '煤炭与铁工业',
    nameEn: 'Coal and Iron Industry',
    periodLabel: '1709 焦炭冶铁；1784 搅拌炼铁；18–19 世纪煤铁扩张',
    people: [
      'Abraham Darby I（亚伯拉罕·达比一世，1678–1717）',
      'Henry Cort（亨利·科特，1740–1800）',
      '铁厂主与矿工',
    ],
    principle:
      '焦炭代替木炭炼铁，降低燃料约束；搅拌炉把生铁氧化脱碳，轧机把熟铁成材；煤同时作为燃料和蒸汽动力来源。',
    role:
      '为锅炉、机器、铁轨和建筑提供材料与能源；煤铁产区成为工业中心；采矿与冶铁劳动艰苦、污染重。',
    factoryLink:
      '对应煤车/输送带 → 锅炉 → 蒸汽，以及铁制管道、齿轮与机器；带式输送机是展陈辅助，不是 18 世纪普遍设备。',
    image: images.coalIron,
    milestones: [
      { label: '焦炭冶铁', yearLabel: '1709' },
      { label: '搅拌炼铁', yearLabel: '1784' },
      { label: '煤铁扩张', yearLabel: '18–19 世纪' },
    ],
    sourceIds: ['S16', 'S17', 'S18', 'S15'],
    deviceIds: ['boiler', 'conveyor', 'main-gear'],
    timelineIds: ['conditions', 'coalbrookdale-newcomen'],
  },
];

export const SOCIAL_ENTRIES: readonly SocialEntry[] = [
  {
    id: 'factory-system',
    title: '工厂制度形成',
    text:
      '机器、资本与工人集中到同一屋檐下；班次、打卡、监工和纪律把时间变成管理对象。工厂不只是机器房，也是一套管理人的制度。',
    evidence: 'Arkwright 的 Cromford 工厂与工人住区；工厂法随后介入工时与童工。',
    sourceIds: ['S04', 'S06', 'S23'],
    image: images.factory,
    timelineIds: ['derby-silk-mill', 'cromford-mill', 'steam-mill', 'factory-legislation'],
  },
  {
    id: 'division-labour',
    title: '劳动分工与生产效率',
    text:
      '工序被拆成重复动作，产量与一致性提高；工人对完整产品的控制减弱，技能结构被重新分层。',
    evidence: '工厂内“非熟练工/熟练工”的分化；机器节拍决定工序衔接。',
    sourceIds: ['S04', 'S06'],
    timelineIds: ['cromford-mill', 'steam-mill'],
  },
  {
    id: 'urbanisation',
    title: '城市化',
    text:
      '工厂靠近煤、水与交通，工人聚居形成新城镇；住房、供水、排污常常跟不上人口增长。',
    evidence: '工厂住区、工业城市公共卫生问题；曼彻斯特的煤烟与健康问题。',
    sourceIds: ['S23', 'S26'],
    image: images.manchester,
    timelineIds: ['cromford-mill', 'steam-rail-city'],
  },
  {
    id: 'labour-conditions',
    title: '工人劳动与工作环境',
    text:
      '长工时、噪音、粉尘、高温和机械伤害；妇女与儿童大量进入工厂，1833/1842/1847 立法逐步限制。',
    evidence: '1833 工厂法、1842 矿法、1847 十小时法；骡机车间的高温、潮湿与噪音。',
    sourceIds: ['S21', 'S22', 'S29'],
    image: images.childLabour,
    timelineIds: ['factory-legislation'],
  },
  {
    id: 'transport',
    title: '交通运输变化',
    text:
      '运河、铁路与轮船缩短运输时间，扩大市场；1830 利物浦—曼彻斯特铁路成为城际客货运输样板。',
    evidence: '1825/1830 铁路、Liverpool Road 车站；棉花、纺织品与全球市场。',
    sourceIds: ['S19', 'S20', 'S28'],
    image: images.railway,
    timelineIds: ['liverpool-manchester', 'steam-rail-city'],
  },
  {
    id: 'long-term',
    title: '长期影响与历史局限',
    text:
      '生产力、人口与寿命长期改善；但收益分配不均，早期工人付出代价，煤烟污染、资源依赖与殖民贸易延续。',
    evidence: '煤烟与健康、化石能源依赖、棉花与奴隶劳动；长期贫困率下降不等于早期工人立即受益。',
    sourceIds: ['S20', 'S25', 'S26', 'S27'],
    timelineIds: ['steam-rail-city'],
  },
];

export const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    id: 'coal-supply',
    order: 1,
    title: '煤炭供应',
    text:
      '煤从矿场或堆场进入锅炉房。早期工厂多靠人力、马车和运河；这里的带式输送机是展陈辅助。',
    boundary: '不代表 18 世纪工厂普遍设备；运输方式因地区和工厂而异。',
    sourceIds: ['S16', 'S17'],
    image: images.processCoal,
    anchor: { x: -17.2, y: 1.1, z: 10.2 },
  },
  {
    id: 'boiler-combustion',
    order: 2,
    title: '锅炉燃烧',
    text:
      '煤在炉膛燃烧，把水加热成蒸汽；锅炉、烟道和安全阀共同维持压力。',
    boundary: '锅炉形式为 19 世纪式示意，不是某一座历史锅炉的考古复原。',
    sourceIds: ['S14', 'S15'],
    image: images.processBoiler,
    anchor: { x: -5.6, y: 1.15, z: 5.48 },
  },
  {
    id: 'steam-generation',
    order: 3,
    title: '产生蒸汽',
    text:
      '蒸汽经管道进入汽缸；压力不是装饰数字，而是推动活塞的能量来源。',
    boundary: '面板压力为模拟值；历史锅炉的压力、温度和阀门形式并不相同。',
    sourceIds: ['S14', 'S15'],
    image: images.processSteam,
    anchor: { x: -5.6, y: 1.15, z: 5.48 },
  },
  {
    id: 'engine-output',
    order: 4,
    title: '蒸汽机输出动力',
    text:
      '活塞往复运动，经连杆与飞轮转为旋转动力；早期泵水机与后期旋转式发动机不是同一种机器。',
    boundary: '单缸立式示意，不是瓦特梁式机复原；不同机的配汽与传动各异。',
    sourceIds: ['S14', 'S15'],
    image: images.processEngine,
    anchor: { x: 17.1, y: 1.15, z: 4.66 },
  },
  {
    id: 'gear-transmission',
    order: 5,
    title: '齿轮与传动轴传递动力',
    text:
      '飞轮带动主齿轮和传动轴，把动力分配给不同机台；天轴传动是 19 世纪工厂的典型方式之一。',
    boundary: '不是唯一传动方式；皮带、齿轮、连杆与直接驱动都可能出现。',
    sourceIds: ['S15'],
    image: images.processGears,
    anchor: { x: 8.6, y: 1.15, z: 1.56 },
  },
  {
    id: 'machine-operation',
    order: 6,
    title: '机械设备运行',
    text:
      '皮带、齿轮或连杆驱动纺织、输送等机械；速度受传动比和动力影响。',
    boundary: '本场景没有纺织机；传送带是展陈辅助装置，不代表所有工厂。',
    sourceIds: ['S13', 'S29'],
    image: images.processMachines,
    anchor: { x: 8.6, y: 1.15, z: 1.56 },
  },
  {
    id: 'factory-production',
    order: 7,
    title: '工厂生产',
    text:
      '原料经多道工序变成产品，还依赖工人、管理、运输与市场；动力只是生产系统的一部分。',
    boundary: '不能写成纯技术过程；劳动、资本、殖民贸易与市场同样塑造生产。',
    sourceIds: ['S04', 'S06', 'S23'],
    image: images.processFactory,
  },
];

export const HISTORY_TOPIC_LABELS: Readonly<Record<string, string>> = {
  'flying-shuttle': '飞梭',
  'spinning-jenny': '珍妮纺纱机',
  'water-frame': '水力纺纱机',
  'spinning-mule': '骡机',
  'power-loom': '动力织机',
  'watt-engine': '瓦特改良蒸汽机',
  'steam-applications': '蒸汽机应用',
  'coal-iron': '煤炭与铁工业',
  'factory-system': '工厂制度',
  'division-labour': '劳动分工',
  urbanisation: '城市化',
  'labour-conditions': '工人劳动',
  transport: '交通运输',
  'long-term': '长期影响',
};

export const READABLE_TOPIC_IDS: readonly string[] = [
  ...INVENTION_ENTRIES.map((entry) => entry.id),
  ...SOCIAL_ENTRIES.map((entry) => entry.id),
];

export function getHistoryTimelineEvent(id: string): TimelineEvent | undefined {
  return HISTORY_TIMELINE.find((event) => event.id === id);
}

export function getInventionEntry(id: string): InventionEntry | undefined {
  return INVENTION_ENTRIES.find((entry) => entry.id === id);
}

export function getSocialEntry(id: string): SocialEntry | undefined {
  return SOCIAL_ENTRIES.find((entry) => entry.id === id);
}

export function getProcessStep(id: string): ProcessStep | undefined {
  return PROCESS_STEPS.find((step) => step.id === id);
}

export function getHistoryTopicLabel(id: string): string {
  return HISTORY_TOPIC_LABELS[id] ?? id;
}

export function getHistoryImage(id: string): HistoryImage | undefined {
  return Object.values(images).find((item) => item.id === id);
}

export function getHistorySourceTitle(source: HistorySource): string {
  return `${source.id} · ${source.shortTitle}`;
}
