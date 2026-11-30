import type { DeviceId } from '../interaction/interactionTypes';

/** 时间轴节点的主分类；次分类用 secondaryTags 显示，不参与主筛选。 */
export type HistoryCategory =
  | 'condition'
  | 'invention'
  | 'patent'
  | 'improvement'
  | 'commercial'
  | 'diffusion'
  | 'social';

export type DateCertainty = 'exact' | 'approximate' | 'disputed' | 'period';

export type HistoryTab =
  | 'overview'
  | 'timeline'
  | 'catalog'
  | 'society'
  | 'process';

export type HistoryDetailKind = 'timeline' | 'invention' | 'social';

export type HistoryImageLicense =
  | 'PD'
  | 'CC0'
  | 'CC BY'
  | 'CC BY-SA'
  | 'original';

export interface HistoryImage {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  readonly credit: string;
  readonly license: HistoryImageLicense;
}

export interface HistorySource {
  readonly id: string;
  readonly shortTitle: string;
  readonly title: string;
  readonly institution: string;
  readonly url: string;
  readonly accessed: string;
  readonly note: string;
}

export interface TimelineEvent {
  readonly id: string;
  readonly yearLabel: string;
  readonly sortYear: number;
  readonly title: string;
  readonly category: HistoryCategory;
  readonly secondaryTags: readonly string[];
  readonly summary: string;
  readonly boundary: string;
  readonly certainty: DateCertainty;
  readonly sourceIds: readonly string[];
  readonly topicIds: readonly string[];
}

export interface InventionMilestone {
  readonly label: string;
  readonly yearLabel: string;
}

export interface InventionEntry {
  readonly id: string;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly periodLabel: string;
  readonly people: readonly string[];
  readonly principle: string;
  readonly role: string;
  readonly factoryLink: string;
  readonly image: HistoryImage;
  readonly milestones: readonly InventionMilestone[];
  readonly sourceIds: readonly string[];
  readonly deviceIds: readonly DeviceId[];
  readonly timelineIds: readonly string[];
}

export interface SocialEntry {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly evidence: string;
  readonly sourceIds: readonly string[];
  readonly image?: HistoryImage;
  readonly timelineIds: readonly string[];
}

export interface ProcessAnchor {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ProcessStep {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly text: string;
  readonly boundary: string;
  readonly sourceIds: readonly string[];
  readonly image: HistoryImage;
  readonly anchor?: ProcessAnchor;
}

export interface HistoryProgressState {
  readonly version: 1;
  readonly readTopicIds: readonly string[];
  readonly visitedTimelineIds: readonly string[];
  readonly completedProcessIds: readonly string[];
}

export interface HistoryProgressSnapshot {
  readonly readTopicIds: readonly string[];
  readonly visitedTimelineIds: readonly string[];
  readonly completedProcessIds: readonly string[];
}

export type TopicId = InventionEntry['id'] | SocialEntry['id'];

export const HISTORY_READ_TOTAL = 14;
export const TIMELINE_TOTAL = 16;
export const PROCESS_TOTAL = 7;
