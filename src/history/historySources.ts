import type { HistorySource } from './historyTypes';

const ACCESSED = '2026-11-27';

/**
 * 第六阶段核心史实来源。
 *
 * 只保存元数据与 URL，不在运行时联网抓取；展厅断网时仍可阅读。
 * 图片授权另见 public/assets/history/licenses.md，不与史实来源混为一谈。
 */
export const HISTORY_SOURCES: readonly HistorySource[] = [
  {
    id: 'S01',
    shortTitle: 'John Kay',
    title: 'John Kay',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/people/cp12807/john-kay',
    accessed: ACCESSED,
    note: 'John Kay 1704–1781；1733 年飞梭与专利；Colchester 织工请愿。',
  },
  {
    id: 'S02',
    shortTitle: 'Spinning Jenny replica',
    title: "Replica of Hargreaves' Spinning Jenny",
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co44544/replica-of-hargreaves-spinning-jenny-with-spare-wooden-spindles-original-and-spare-drive-cords-replicas',
    accessed: ACCESSED,
    note: '1770 年专利；复制品说明提到研制期存在 1750s 的说法。',
  },
  {
    id: 'S03',
    shortTitle: 'Spinning Jenny reproduction',
    title: "Reproduction of Hargreaves's original Spinning Jenny",
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co44855/reproduction-of-hargreavess-original-spinning-jenny-spinning-jennies-spinning-wheels',
    accessed: ACCESSED,
    note: '藏品标注 c.1766；用于交叉核对“约 1764–1766”的年代。',
  },
  {
    id: 'S04',
    shortTitle: 'Richard Arkwright',
    title: 'Richard Arkwright',
    institution: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/richard-arkwright',
    accessed: ACCESSED,
    note: '1769 专利；Cromford 水力工厂；非熟练工操作与工厂制度。',
  },
  {
    id: 'S05',
    shortTitle: "Arkwright's Water Frame",
    title: "Arkwright's Water Frame, 1775",
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co44832/arkwrights-water-frame-1775',
    accessed: ACCESSED,
    note: '罗拉牵伸、翼锭、水轮驱动。',
  },
  {
    id: 'S06',
    shortTitle: 'Derwent Valley Mills',
    title: 'Derwent Valley Mills',
    institution: 'UNESCO World Heritage Centre',
    url: 'https://whc.unesco.org/en/list/1030/',
    accessed: ACCESSED,
    note: 'Cromford 1771；1776–77 第二座工厂；工人住区；现代工厂制度。',
  },
  {
    id: 'S07',
    shortTitle: "Watt's separate condenser",
    title: "Watt's second separate condenser, 1765",
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co50928/watts-second-separate-condenser-1765-condensers',
    accessed: ACCESSED,
    note: '1765 模型；分离冷凝器让汽缸保持高温并减少燃料浪费。',
  },
  {
    id: 'S08',
    shortTitle: 'James Watt',
    title: 'James Watt',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/people/ap24508/watt-james',
    accessed: ACCESSED,
    note: '1765 实验；1769 专利；1776 首批商业发动机；1781/1782 专利；1784 平行运动。',
  },
  {
    id: 'S09',
    shortTitle: 'Boulton & Watt rotative engine',
    title: 'Rotative Steam Engine by Boulton and Watt, 1788',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co50948/rotative-steam-engine-by-boulton-and-watt-1788',
    accessed: ACCESSED,
    note: '1788 Lap engine；双作用、太阳-行星齿轮、离心调速；1800 年前发动机统计。',
  },
  {
    id: 'S10',
    shortTitle: 'Sun and planet gearing',
    title: 'Model of Sun and Planet Gearing',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co51167/model-of-sun-and-planet-gearing',
    accessed: ACCESSED,
    note: '1781 专利；1782–84 模型；解释往复运动变旋转。',
  },
  {
    id: 'S11',
    shortTitle: "Crompton's mule",
    title: "Replica of Crompton's Mule spinning frame",
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co44837/replica-of-cromptons-mule-spinning-frame',
    accessed: ACCESSED,
    note: '1772–1779 研制；1778–79 原型；罗拉加往复滑架；未获专利。',
  },
  {
    id: 'S12',
    shortTitle: 'Edmund Cartwright',
    title: 'Edmund Cartwright',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/people/ap13666/cartwright-edmund',
    accessed: ACCESSED,
    note: '1785 专利；商业失败；1806 年动力织机已在曼彻斯特广泛使用。',
  },
  {
    id: 'S13',
    shortTitle: 'Power loom, 1842–1858',
    title: 'Power loom, 1842–1858',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co44881/power-loom-manufactured-by-j-harrison-and-son-power-loom',
    accessed: ACCESSED,
    note: '手织机与动力织机产量对比；工厂天轴/皮带驱动。',
  },
  {
    id: 'S14',
    shortTitle: 'Newcomen atmospheric engine',
    title: 'Newcomen Atmospheric Engine',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co50900/newcomen-atmospheric-engine',
    accessed: ACCESSED,
    note: '1712 年第一台在 Dudley 附近；矿山排水；大气压驱动活塞。',
  },
  {
    id: 'S15',
    shortTitle: 'Haydock Colliery steam engine',
    title: 'Haydock Colliery Steam Engine',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co8404624/haydock-colliery-steam-engine',
    accessed: ACCESSED,
    note: '1781 年旋转改进；1783 年 Arkwright 曼彻斯特蒸汽纺织厂；1790–1860 梁式机。',
  },
  {
    id: 'S16',
    shortTitle: 'History of the Iron Bridge',
    title: 'The History of the Iron Bridge',
    institution: 'Ironbridge Gorge Museum Trust',
    url: 'https://www.ironbridge.org.uk/about-us/the-history-of-the-iron-bridge/',
    accessed: ACCESSED,
    note: '1709 年 Coalbrookdale 焦炭冶铁；1779 年 Iron Bridge；煤、铁矿与运输。',
  },
  {
    id: 'S17',
    shortTitle: 'Ironbridge Gorge',
    title: 'Ironbridge Gorge',
    institution: 'UNESCO World Heritage Centre',
    url: 'https://whc.unesco.org/en/list/371/',
    accessed: ACCESSED,
    note: 'Coalbrookdale 1709 焦炭冶铁；矿业、工厂、工人住区与运输网络。',
  },
  {
    id: 'S18',
    shortTitle: 'Puddled iron anchor chain',
    title: 'Puddled iron anchor chain',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co19863',
    accessed: ACCESSED,
    note: 'Henry Cort 1784 搅拌炼铁；氧化脱碳、锤打与轧制成材。',
  },
  {
    id: 'S19',
    shortTitle: 'Liverpool & Manchester Railway',
    title: 'Making the Liverpool and Manchester Railway',
    institution: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/making-the-liverpool-and-manchester-railway',
    accessed: ACCESSED,
    note: '1830 年开通；蒸汽牵引的城际客货铁路；棉花与全球市场。',
  },
  {
    id: 'S20',
    shortTitle: 'Liverpool Road Station',
    title: 'Introducing Liverpool Road Station',
    institution: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/introducing-liverpool-road-station',
    accessed: ACCESSED,
    note: '1830 年 Liverpool Road 站；乘客、货物、棉花与纺织品。',
  },
  {
    id: 'S21',
    shortTitle: '19th century key dates',
    title: 'Key dates, 19th century',
    institution: 'UK Parliament',
    url: 'https://www.parliament.uk/about/living-heritage/transformingsociety/livinglearning/19thcentury/keydates/',
    accessed: ACCESSED,
    note: '1833 工厂法、1842 矿法、1847 十小时法。',
  },
  {
    id: 'S22',
    shortTitle: '1833 Factory Act',
    title: '1833 Factory Act',
    institution: 'The National Archives',
    url: 'https://www.nationalarchives.gov.uk/education/resources/1833-factory-act/',
    accessed: ACCESSED,
    note: '9 岁以下不得雇用；9–13 岁每日 9 小时；13–18 岁每日 12 小时；4 名检查员。',
  },
  {
    id: 'S23',
    shortTitle: 'New Lanark',
    title: 'New Lanark',
    institution: 'UNESCO World Heritage Centre',
    url: 'https://whc.unesco.org/en/list/429/',
    accessed: ACCESSED,
    note: '1785 年建立；1786 年水轮棉纺厂；Robert Owen 的模范工业社区。',
  },
  {
    id: 'S24',
    shortTitle: "'Nation of makers'",
    title: "'Nation of makers': industrial Britain",
    institution: 'University of Cambridge',
    url: 'https://www.cam.ac.uk/stories/nation-of-makers-industrial-britain',
    accessed: ACCESSED,
    note: '17 世纪制造业就业；煤、技术与帝国；1851 年 Bradford 童工数据。',
  },
  {
    id: 'S25',
    shortTitle: 'Reassessing the Industrial Revolution',
    title: 'Reassessing the Industrial Revolution',
    institution: 'University of Cambridge',
    url: 'https://www.cam.ac.uk/research/news/reassessing-the-industrial-revolution',
    accessed: ACCESSED,
    note: '煤与化石能源突破有机经济限制；长期资源与环境代价。',
  },
  {
    id: 'S26',
    shortTitle: "Manchester's smoke nuisance",
    title: "Manchester's smoke nuisance",
    institution: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/air-pollution',
    accessed: ACCESSED,
    note: '19 世纪曼彻斯特煤烟污染与健康问题；煤是主要燃料。',
  },
  {
    id: 'S27',
    shortTitle: 'Global living conditions',
    title: 'The short history of global living conditions',
    institution: 'Our World in Data',
    url: 'https://ourworldindata.org/a-history-of-global-living-conditions',
    accessed: ACCESSED,
    note: '长期贫困率下降与生活条件改善的大尺度数据；不证明早期工人立即受益。',
  },
  {
    id: 'S28',
    shortTitle: 'Stockton and Darlington Railway',
    title: 'The Stockton and Darlington Railway',
    institution: 'National Railway Museum',
    url: 'https://blog.railwaymuseum.org.uk/85/',
    accessed: ACCESSED,
    note: '1825 年 9 月 27 日开通；公共客运铁路；Locomotion No.1。',
  },
  {
    id: 'S29',
    shortTitle: 'Spinning Mule, 1927',
    title: 'Spinning Mule, 1927',
    institution: 'Science Museum Group',
    url: 'https://collection.sciencemuseumgroup.org.uk/objects/co8405253/spinning-mule-spinning-mule',
    accessed: ACCESSED,
    note: '骡机车间高温、潮湿、嘈杂；儿童穿行接断线；1927 年机器不作 18 世纪实物。',
  },
] as const;

export const HISTORY_SOURCE_BY_ID = new Map(
  HISTORY_SOURCES.map((source) => [source.id, source] as const),
);

export function getHistorySource(id: string): HistorySource | undefined {
  return HISTORY_SOURCE_BY_ID.get(id);
}

export function getHistorySources(ids: readonly string[]): readonly HistorySource[] {
  const result: HistorySource[] = [];
  for (const id of ids) {
    const source = HISTORY_SOURCE_BY_ID.get(id);
    if (source) {
      result.push(source);
    }
  }
  return result;
}
