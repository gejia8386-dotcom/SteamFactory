import {
  HISTORY_TIMELINE,
  INVENTION_ENTRIES,
  PROCESS_STEPS,
  SOCIAL_ENTRIES,
} from '../history/historyData';
import { getHistorySources } from '../history/historySources';
import { HistoryLightbox } from './historyLightbox';
import type { HistoryProgress } from '../history/historyProgress';
import type {
  HistoryCategory,
  HistoryDetailKind,
  HistoryImage,
  HistoryTab,
  ProcessStep,
} from '../history/historyTypes';
import {
  HISTORY_READ_TOTAL,
  PROCESS_TOTAL,
  TIMELINE_TOTAL,
} from '../history/historyTypes';

export interface HistoryDrawerOptions {
  readonly progress: HistoryProgress;
  readonly onRequestClose: () => void;
  readonly onSceneView: (step: ProcessStep) => void;
}

const TAB_LABELS: Record<HistoryTab, string> = {
  overview: '序厅',
  timeline: '时间轴',
  catalog: '图鉴',
  society: '社会',
  process: '流程',
};

const CATEGORY_LABELS: Record<HistoryCategory, string> = {
  condition: '条件',
  invention: '发明',
  patent: '专利',
  improvement: '改进',
  commercial: '商业化',
  diffusion: '普及',
  social: '社会',
};

const CERTAINTY_LABELS = {
  exact: '明确年份',
  approximate: '约年',
  disputed: '年代有争议',
  period: '时期/过程',
} as const;

const CATEGORY_FILTERS: readonly { id: HistoryCategory | 'all'; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'condition', label: '条件' },
  { id: 'invention', label: '发明' },
  { id: 'patent', label: '专利' },
  { id: 'improvement', label: '改进' },
  { id: 'commercial', label: '商业化' },
  { id: 'diffusion', label: '普及' },
  { id: 'social', label: '社会' },
];

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function button(className: string, text: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = text;
  return element;
}

/**
 * 左侧档案抽屉。
 *
 * 只处理历史内容的 DOM 与阅读状态，不监听全局键盘；H/E/Esc 由 PlayerInput +
 * UiModeController + ExhibitionManager 统一路由。图片灯箱也是本类的内部层。
 */
export class HistoryDrawer {
  private readonly root: HTMLElement;
  private readonly body: HTMLElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly footerCloseButton: HTMLButtonElement;
  private readonly resetButton: HTMLButtonElement;
  private readonly progressRead: HTMLElement;
  private readonly progressTimeline: HTMLElement;
  private readonly progressProcess: HTMLElement;
  private readonly status: HTMLElement;
  private readonly tabButtons: readonly HTMLButtonElement[];
  private readonly lightbox = new HistoryLightbox();
  private readonly progress: HistoryProgress;
  private readonly options: HistoryDrawerOptions;

  private activeTab: HistoryTab = 'overview';
  private timelineFilter: HistoryCategory | 'all' = 'all';
  private detailKind: HistoryDetailKind | null = null;
  private detailId: string | null = null;
  private activeProcessId = PROCESS_STEPS[0]?.id ?? '';
  private readReady = false;
  private readTimer: number | null = null;
  private readGateToken = 0;
  private open = false;

  constructor(options: HistoryDrawerOptions) {
    const root = document.querySelector<HTMLElement>('#history-drawer');
    const body = document.querySelector<HTMLElement>('#history-body');
    const closeButton = document.querySelector<HTMLButtonElement>('#history-close');
    const footerCloseButton = document.querySelector<HTMLButtonElement>('#history-footer-close');
    const resetButton = document.querySelector<HTMLButtonElement>('#history-reset');
    const progressRead = document.querySelector<HTMLElement>('#history-progress-read');
    const progressTimeline = document.querySelector<HTMLElement>('#history-progress-timeline');
    const progressProcess = document.querySelector<HTMLElement>('#history-progress-process');
    const status = document.querySelector<HTMLElement>('#history-status');
    const tabButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>('[data-history-tab]'),
    );

    if (
      !root ||
      !body ||
      !closeButton ||
      !footerCloseButton ||
      !resetButton ||
      !progressRead ||
      !progressTimeline ||
      !progressProcess ||
      !status ||
      tabButtons.length === 0
    ) {
      throw new Error('历史展陈抽屉 DOM 不完整。');
    }

    this.root = root;
    this.body = body;
    this.closeButton = closeButton;
    this.footerCloseButton = footerCloseButton;
    this.resetButton = resetButton;
    this.progressRead = progressRead;
    this.progressTimeline = progressTimeline;
    this.progressProcess = progressProcess;
    this.status = status;
    this.tabButtons = tabButtons;
    this.progress = options.progress;
    this.options = options;

    this.closeButton.addEventListener('click', this.handleClose);
    this.footerCloseButton.addEventListener('click', this.handleClose);
    this.resetButton.addEventListener('click', this.handleReset);
    for (const tab of this.tabButtons) {
      tab.addEventListener('click', this.handleTabClick);
    }

    this.updateProgress();
    this.renderTab('overview');
    this.hide();
  }

  get isOpen(): boolean {
    return this.open;
  }

  get isLightboxOpen(): boolean {
    return this.lightbox.isOpen;
  }

  show(tab: HistoryTab = 'overview'): void {
    this.open = true;
    this.root.classList.add('history-drawer--open');
    this.root.setAttribute('aria-hidden', 'false');
    this.renderTab(tab);
    this.closeButton.focus({ preventScroll: true });
  }

  hide(): void {
    this.clearReadGate();
    this.lightbox.hide();
    if (!this.open) {
      return;
    }

    this.open = false;
    this.root.classList.remove('history-drawer--open');
    this.root.setAttribute('aria-hidden', 'true');
  }

  openTopic(topicId: string): void {
    const invention = INVENTION_ENTRIES.find((entry) => entry.id === topicId);
    if (invention) {
      this.open = true;
      this.root.classList.add('history-drawer--open');
      this.root.setAttribute('aria-hidden', 'false');
      this.activeTab = 'catalog';
      this.detailKind = 'invention';
      this.detailId = topicId;
      this.beginReadGate();
      this.syncTabs();
      this.renderDetail();
      return;
    }

    const social = SOCIAL_ENTRIES.find((entry) => entry.id === topicId);
    if (social) {
      this.open = true;
      this.root.classList.add('history-drawer--open');
      this.root.setAttribute('aria-hidden', 'false');
      this.activeTab = 'society';
      this.detailKind = 'social';
      this.detailId = topicId;
      this.beginReadGate();
      this.syncTabs();
      this.renderDetail();
    }
  }

  /** 返回 true 表示灯箱或详情已被关闭；返回 false 表示当前层已到抽屉列表。 */
  handleCancel(): boolean {
    if (this.lightbox.handleCancel()) {
      return true;
    }

    if (this.detailKind) {
      this.detailKind = null;
      this.detailId = null;
      this.clearReadGate();
      this.renderTab(this.activeTab);
      return true;
    }

    return false;
  }

  dispose(): void {
    this.closeButton.removeEventListener('click', this.handleClose);
    this.footerCloseButton.removeEventListener('click', this.handleClose);
    this.resetButton.removeEventListener('click', this.handleReset);
    for (const tab of this.tabButtons) {
      tab.removeEventListener('click', this.handleTabClick);
    }
    this.clearReadGate();
    this.lightbox.dispose();
    this.hide();
  }

  private handleClose = (): void => {
    this.options.onRequestClose();
  };

  private handleTabClick = (event: Event): void => {
    const target = event.currentTarget;
    if (!(target instanceof HTMLButtonElement)) {
      return;
    }
    const tab = target.dataset.historyTab;
    if (isHistoryTab(tab)) {
      this.renderTab(tab);
    }
  };

  private handleReset = (): void => {
    const confirmed = window.confirm('清除本机的历史展陈阅读记录？此操作只影响已读/已浏览状态。');
    if (!confirmed) {
      return;
    }

    this.progress.reset();
    this.updateProgress();
    this.detailKind = null;
    this.detailId = null;
    this.clearReadGate();
    this.renderTab(this.activeTab);
  };

  private renderTab(tab: HistoryTab): void {
    this.activeTab = tab;
    this.detailKind = null;
    this.detailId = null;
    this.clearReadGate();
    this.lightbox.hide();
    this.syncTabs();
    this.updateProgress();

    switch (tab) {
      case 'overview':
        this.renderOverview();
        break;
      case 'timeline':
        this.renderTimeline();
        break;
      case 'catalog':
        this.renderCatalog();
        break;
      case 'society':
        this.renderSociety();
        break;
      case 'process':
        this.renderProcess();
        break;
      default:
        break;
    }

    this.body.scrollTop = 0;
  }

  private syncTabs(): void {
    for (const tab of this.tabButtons) {
      const isActive = tab.dataset.historyTab === this.activeTab;
      tab.classList.toggle('history-tab--active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
  }

  private updateProgress(): void {
    const snapshot = this.progress.getSnapshot();
    this.progressRead.textContent = `已读 ${snapshot.readTopicIds.length} / ${HISTORY_READ_TOTAL}`;
    this.progressTimeline.textContent =
      `时间轴 ${snapshot.visitedTimelineIds.length} / ${TIMELINE_TOTAL}`;
    this.progressProcess.textContent =
      `流程 ${snapshot.completedProcessIds.length} / ${PROCESS_TOTAL}`;
    this.status.textContent =
      snapshot.readTopicIds.length >= HISTORY_READ_TOTAL
        ? '十四项展读已完成 · 可继续回看时间轴与流程'
        : '阅读详情并确认后，才会计入已读';
  }

  private renderOverview(): void {
    const through = node('article', 'history-overview');
    const hero = node('div', 'history-hero');
    hero.append(node('p', 'history-hero__eyebrow', 'THE FIRST INDUSTRIAL REVOLUTION: THE STEAM AGE'));
    hero.append(node('h2', 'history-hero__title', '第一次工业革命：蒸汽时代'));
    hero.append(node('p', 'history-hero__subtitle', '第一次工业革命 · 1760–1870'));
    hero.append(
      node(
        'p',
        'history-hero__intro',
        '你所在的工厂是 19 世纪蒸汽工厂的展陈化截面，不是某一座 18 世纪工厂的考古复原。锅炉、蒸汽机、齿轮和输送带用于解释动力与生产；带式输送机是展陈辅助装置。',
      ),
    );
    through.append(hero);

    const cards = node('div', 'history-overview__grid');
    cards.append(
      this.overviewCard(
        'timeline',
        '01 / TIME',
        '沿时间轴看条件、发明与扩散',
        '把发明、专利、改进、商业化和普及分开。',
        `${this.progress.getSnapshot().visitedTimelineIds.length} / ${TIMELINE_TOTAL} 已浏览`,
      ),
      this.overviewCard(
        'catalog',
        '02 / OBJECTS',
        '八件改变生产节奏的机器',
        '飞梭、珍妮机、水力纺纱机、骡机、动力织机与蒸汽动力。',
        `${this.progress.getSnapshot().readTopicIds.length} / ${HISTORY_READ_TOTAL} 已读`,
      ),
      this.overviewCard(
        'society',
        '03 / PEOPLE',
        '技术进步也有社会代价',
        '工厂制度、分工、城市、劳动、交通与长期影响。',
        '六张社会影响卡',
      ),
      this.overviewCard(
        'process',
        '04 / FLOW',
        '煤—蒸汽—机械—工厂',
        '七步看懂本展陈装置的动力链，同时保留历史边界。',
        `${this.progress.getSnapshot().completedProcessIds.length} / ${PROCESS_TOTAL} 已完成`,
      ),
    );
    through.append(cards);

    const note = node('div', 'history-overview__note');
    note.append(node('p', 'history-overview__note-title', '阅读方式'));
    note.append(
      node(
        'p',
        'history-overview__note-copy',
        '点击任意卡片进入详情；点击“在场景中查看”会把抽屉收成 56px 书脊并显示地面环，不移动人物或相机。按 Esc 逐层返回，按 H 关闭抽屉。',
      ),
    );
    through.append(note);

    this.body.replaceChildren(through);
  }

  private overviewCard(
    tab: HistoryTab,
    eyebrow: string,
    title: string,
    copy: string,
    meta: string,
  ): HTMLButtonElement {
    const card = button('history-overview-card', '');
    card.dataset.historyTabTarget = tab;
    card.setAttribute('aria-label', `打开${TAB_LABELS[tab]}`);
    card.append(
      node('span', 'history-overview-card__eyebrow', eyebrow),
      node('strong', 'history-overview-card__title', title),
      node('span', 'history-overview-card__copy', copy),
      node('span', 'history-overview-card__meta', meta),
    );
    card.addEventListener('click', () => this.renderTab(tab));
    return card;
  }

  private renderTimeline(): void {
    const wrap = node('div', 'history-view history-view--timeline');
    const head = node('header', 'history-view__head');
    head.append(node('p', 'history-view__eyebrow', 'TIMELINE / 1700–1870'));
    head.append(node('h2', 'history-view__title', '历史时间轴'));
    head.append(
      node(
        'p',
        'history-view__intro',
        '时间轴不是“伟人年表”。每个节点先说明它属于条件、发明、专利、改进、商业化还是普及，再给出边界。',
      ),
    );
    wrap.append(head);

    const filters = node('div', 'history-filters');
    for (const filter of CATEGORY_FILTERS) {
      const chip = button('history-filter', filter.label);
      chip.setAttribute('aria-pressed', String(this.timelineFilter === filter.id));
      chip.classList.toggle('history-filter--active', this.timelineFilter === filter.id);
      chip.addEventListener('click', () => {
        this.timelineFilter = filter.id;
        this.renderTimeline();
      });
      filters.append(chip);
    }
    wrap.append(filters);

    const list = node('div', 'history-timeline');
    const events = this.timelineFilter === 'all'
      ? HISTORY_TIMELINE
      : HISTORY_TIMELINE.filter((event) => event.category === this.timelineFilter);

    if (events.length === 0) {
      list.append(node('p', 'history-empty', '此分类暂无节点。'));
    }

    for (const event of events) {
      const visited = this.progress.isTimelineVisited(event.id);
      const item = button('history-timeline__item', '');
      item.classList.toggle('history-timeline__item--visited', visited);
      item.setAttribute(
        'aria-label',
        `${event.yearLabel} ${event.title}${visited ? '，已浏览' : ''}`,
      );
      item.append(
        node('span', 'history-timeline__year', event.yearLabel),
        node('span', 'history-timeline__line'),
      );
      const content = node('span', 'history-timeline__content');
      content.append(node('strong', 'history-timeline__title', event.title));
      const meta = node('span', 'history-timeline__meta');
      meta.append(
        node('span', `history-badge history-badge--${event.category}`, CATEGORY_LABELS[event.category]),
        node('span', 'history-timeline__certainty', CERTAINTY_LABELS[event.certainty]),
      );
      if (visited) {
        meta.append(node('span', 'history-timeline__visited', '已浏览'));
      }
      content.append(meta);
      item.append(content);
      item.addEventListener('click', () => {
        this.progress.markTimelineVisited(event.id);
        this.updateProgress();
        this.detailKind = 'timeline';
        this.detailId = event.id;
        this.renderDetail();
      });
      list.append(item);
    }

    wrap.append(list);
    this.body.replaceChildren(wrap);
  }

  private renderCatalog(): void {
    const wrap = node('div', 'history-view history-view--catalog');
    const head = node('header', 'history-view__head');
    head.append(node('p', 'history-view__eyebrow', 'CATALOGUE / 8 OBJECTS'));
    head.append(node('h2', 'history-view__title', '工业革命知识图鉴'));
    head.append(
      node(
        'p',
        'history-view__intro',
        '每件图鉴都区分研制、专利、商业化、改进和扩散；打开详情后停留阅读，才可确认“已读”。',
      ),
    );
    wrap.append(head);

    const grid = node('div', 'history-catalog-grid');
    for (const entry of INVENTION_ENTRIES) {
      const card = button('history-catalog-card', '');
      const thumb = node('span', 'history-catalog-card__thumb');
      const img = node('img', 'history-catalog-card__image');
      img.src = entry.image.src;
      img.alt = entry.image.alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      thumb.append(img);
      if (this.progress.isRead(entry.id)) {
        thumb.append(node('span', 'history-read-mark', '已读'));
      }

      const content = node('span', 'history-catalog-card__content');
      content.append(node('span', 'history-catalog-card__eyebrow', entry.nameEn));
      content.append(node('strong', 'history-catalog-card__title', entry.nameZh));
      content.append(node('span', 'history-catalog-card__period', entry.periodLabel));
      content.append(node('span', 'history-catalog-card__copy', entry.role));
      card.append(thumb, content);
      card.setAttribute('aria-label', `打开图鉴：${entry.nameZh}`);
      card.addEventListener('click', () => {
        this.detailKind = 'invention';
        this.detailId = entry.id;
        this.beginReadGate();
        this.renderDetail();
      });
      grid.append(card);
    }

    wrap.append(grid);
    this.body.replaceChildren(wrap);
  }

  private renderSociety(): void {
    const wrap = node('div', 'history-view history-view--society');
    const head = node('header', 'history-view__head');
    head.append(node('p', 'history-view__eyebrow', 'SOCIETY / 6 THEMES'));
    head.append(node('h2', 'history-view__title', '社会影响展陈'));
    head.append(
      node(
        'p',
        'history-view__intro',
        '技术不是唯一叙事。每张卡同时写收益与代价，避免把工业化写成单纯的技术胜利。',
      ),
    );
    wrap.append(head);

    const grid = node('div', 'history-society-grid');
    for (const entry of SOCIAL_ENTRIES) {
      const card = button('history-society-card', '');
      if (entry.image) {
        const image = node('img', 'history-society-card__image');
        image.src = entry.image.src;
        image.alt = entry.image.alt;
        image.loading = 'lazy';
        image.decoding = 'async';
        card.append(image);
      }
      const content = node('span', 'history-society-card__content');
      const top = node('span', 'history-society-card__top');
      top.append(node('span', 'history-society-card__title', entry.title));
      if (this.progress.isRead(entry.id)) {
        top.append(node('span', 'history-read-mark', '已读'));
      }
      content.append(top);
      content.append(node('span', 'history-society-card__copy', entry.text));
      card.append(content);
      card.setAttribute('aria-label', `打开社会影响：${entry.title}`);
      card.addEventListener('click', () => {
        this.detailKind = 'social';
        this.detailId = entry.id;
        this.beginReadGate();
        this.renderDetail();
      });
      grid.append(card);
    }

    wrap.append(grid);
    this.body.replaceChildren(wrap);
  }

  private renderProcess(): void {
    const wrap = node('div', 'history-view history-view--process');
    const head = node('header', 'history-view__head');
    head.append(node('p', 'history-view__eyebrow', 'PROCESS / 7 STEPS'));
    head.append(node('h2', 'history-view__title', '工厂生产流程'));
    head.append(
      node(
        'p',
        'history-view__intro',
        '这是一条用于理解本展陈装置的“煤—蒸汽—机械—工厂”简化动力链，不是所有历史工厂的统一流程。',
      ),
    );
    wrap.append(head);

    const current = PROCESS_STEPS.find((step) => step.id === this.activeProcessId) ?? PROCESS_STEPS[0];
    if (!current) {
      wrap.append(node('p', 'history-empty', '流程数据缺失。'));
      this.body.replaceChildren(wrap);
      return;
    }

    const layout = node('div', 'history-process__layout');
    const list = node('div', 'history-process__list');
    for (const step of PROCESS_STEPS) {
      const item = button('history-process__step', '');
      item.classList.toggle('history-process__step--active', step.id === current.id);
      item.classList.toggle(
        'history-process__step--done',
        this.progress.isProcessCompleted(step.id),
      );
      item.append(
        node('span', 'history-process__number', String(step.order).padStart(2, '0')),
        node('span', 'history-process__step-title', step.title),
      );
      if (this.progress.isProcessCompleted(step.id)) {
        item.append(node('span', 'history-process__done-mark', '✓'));
      }
      item.setAttribute('aria-label', `查看流程第 ${step.order} 步：${step.title}`);
      item.addEventListener('click', () => {
        this.activeProcessId = step.id;
        this.renderProcess();
      });
      list.append(item);
    }

    const detail = node('article', 'history-process__detail');
    detail.append(node('p', 'history-process__eyebrow', `STEP ${String(current.order).padStart(2, '0')} / 07`));
    detail.append(node('h3', 'history-process__title', current.title));
    detail.append(node('p', 'history-process__copy', current.text));
    detail.append(node('p', 'history-process__boundary', `边界：${current.boundary}`));

    const figure = node('figure', 'history-figure');
    const image = node('img', 'history-figure__image');
    image.src = current.image.src;
    image.alt = current.image.alt;
    image.loading = 'eager';
    figure.append(image);
    figure.append(node('figcaption', 'history-figure__caption', current.image.caption));
    detail.append(figure);

    detail.append(this.sourceBlock(current.sourceIds));

    const actions = node('div', 'history-process__actions');
    const prev = button('history-button history-button--quiet', '上一步');
    const next = button('history-button history-button--quiet', '下一步');
    prev.disabled = current.order <= 1;
    next.disabled = current.order >= PROCESS_STEPS.length;
    prev.addEventListener('click', () => {
      const previous = PROCESS_STEPS[current.order - 2];
      if (previous) {
        this.activeProcessId = previous.id;
        this.renderProcess();
      }
    });
    next.addEventListener('click', () => {
      const following = PROCESS_STEPS[current.order];
      if (following) {
        this.activeProcessId = following.id;
        this.renderProcess();
      }
    });

    const complete = button(
      'history-button history-button--brass',
      this.progress.isProcessCompleted(current.id) ? '本步已完成' : '标记本步完成',
    );
    complete.disabled = this.progress.isProcessCompleted(current.id);
    complete.addEventListener('click', () => {
      this.progress.markProcessCompleted(current.id);
      this.updateProgress();
      this.renderProcess();
    });

    actions.append(prev, complete, next);
    detail.append(actions);

    if (current.anchor) {
      const scene = button('history-button history-button--scene', '在场景中查看');
      scene.addEventListener('click', () => this.options.onSceneView(current));
      detail.append(scene);
    } else {
      detail.append(node('p', 'history-process__no-scene', '本步没有场景标记，可在抽屉内总结。'));
    }

    layout.append(list, detail);
    wrap.append(layout);
    this.body.replaceChildren(wrap);
  }

  private beginReadGate(): void {
    this.clearReadGate();
    this.readReady = false;
    const token = ++this.readGateToken;
    this.readTimer = window.setTimeout(() => {
      if (token !== this.readGateToken) {
        return;
      }
      this.readReady = true;
      this.readTimer = null;
      if (this.detailKind && this.detailId) {
        this.renderDetail();
      }
    }, 2200);
  }

  private clearReadGate(): void {
    this.readGateToken += 1;
    if (this.readTimer !== null) {
      window.clearTimeout(this.readTimer);
      this.readTimer = null;
    }
    this.readReady = false;
  }

  private renderDetail(): void {
    if (!this.detailKind || !this.detailId) {
      this.renderTab(this.activeTab);
      return;
    }

    switch (this.detailKind) {
      case 'timeline':
        this.renderTimelineDetail(this.detailId);
        break;
      case 'invention':
        this.renderInventionDetail(this.detailId);
        break;
      case 'social':
        this.renderSocialDetail(this.detailId);
        break;
      default:
        break;
    }
  }

  private renderTimelineDetail(id: string): void {
    const event = HISTORY_TIMELINE.find((item) => item.id === id);
    if (!event) {
      this.renderTab('timeline');
      return;
    }

    const wrap = this.detailShell(
      `TIMELINE / ${event.yearLabel}`,
      event.title,
      `${CATEGORY_LABELS[event.category]} · ${CERTAINTY_LABELS[event.certainty]}`,
    );
    const meta = node('div', 'history-detail__meta');
    meta.append(node('span', `history-badge history-badge--${event.category}`, CATEGORY_LABELS[event.category]));
    meta.append(node('span', 'history-detail__meta-copy', `确定性：${CERTAINTY_LABELS[event.certainty]}`));
    wrap.append(meta);

    wrap.append(node('p', 'history-detail__copy', event.summary));
    const boundary = node('aside', 'history-boundary');
    boundary.append(node('strong', 'history-boundary__title', '别误读'));
    boundary.append(node('p', '', event.boundary));
    wrap.append(boundary);
    wrap.append(this.sourceBlock(event.sourceIds));

    const actions = node('div', 'history-detail__actions');
    const back = button('history-button history-button--quiet', '返回时间轴');
    back.addEventListener('click', () => this.renderTab('timeline'));
    actions.append(back);
    wrap.append(actions);
    this.body.replaceChildren(wrap);
  }

  private renderInventionDetail(id: string): void {
    const entry = INVENTION_ENTRIES.find((item) => item.id === id);
    if (!entry) {
      this.renderTab('catalog');
      return;
    }

    const wrap = this.detailShell(
      entry.nameEn.toUpperCase(),
      entry.nameZh,
      entry.periodLabel,
    );

    wrap.append(this.imageFigure(entry.image));
    const people = node('p', 'history-detail__people', `人物：${entry.people.join('；')}`);
    wrap.append(people);

    wrap.append(this.detailBlock('工作原理', entry.principle));
    wrap.append(this.detailBlock('历史作用', entry.role));
    wrap.append(this.detailBlock('与当前场景的关联', entry.factoryLink));

    const milestones = node('section', 'history-milestones');
    milestones.append(node('p', 'history-section__eyebrow', 'TIME SLICES'));
    milestones.append(node('h3', 'history-section__title', '时间切片'));
    for (const milestone of entry.milestones) {
      const row = node('div', 'history-milestones__row');
      row.append(node('span', 'history-milestones__label', milestone.label));
      row.append(node('span', 'history-milestones__year', milestone.yearLabel));
      milestones.append(row);
    }
    wrap.append(milestones);

    wrap.append(this.sourceBlock(entry.sourceIds));
    wrap.append(this.readControl(entry.id));

    const actions = node('div', 'history-detail__actions');
    const back = button('history-button history-button--quiet', '返回图鉴');
    back.addEventListener('click', () => this.renderTab('catalog'));
    actions.append(back);
    wrap.append(actions);
    this.body.replaceChildren(wrap);
    this.body.scrollTop = 0;
  }

  private renderSocialDetail(id: string): void {
    const entry = SOCIAL_ENTRIES.find((item) => item.id === id);
    if (!entry) {
      this.renderTab('society');
      return;
    }

    const wrap = this.detailShell('SOCIETY / THEME', entry.title, '社会影响 · 收益与代价');
    if (entry.image) {
      wrap.append(this.imageFigure(entry.image));
    }
    wrap.append(node('p', 'history-detail__copy', entry.text));
    wrap.append(this.detailBlock('史实锚点', entry.evidence));
    wrap.append(this.sourceBlock(entry.sourceIds));
    wrap.append(this.readControl(entry.id));

    const actions = node('div', 'history-detail__actions');
    const back = button('history-button history-button--quiet', '返回社会展陈');
    back.addEventListener('click', () => this.renderTab('society'));
    actions.append(back);
    wrap.append(actions);
    this.body.replaceChildren(wrap);
    this.body.scrollTop = 0;
  }

  private detailShell(kicker: string, title: string, meta: string): HTMLElement {
    const wrap = node('article', 'history-detail');
    const head = node('header', 'history-detail__head');
    head.append(node('p', 'history-detail__kicker', kicker));
    head.append(node('h2', 'history-detail__title', title));
    head.append(node('p', 'history-detail__meta-copy', meta));
    wrap.append(head);
    return wrap;
  }

  private detailBlock(titleText: string, copy: string): HTMLElement {
    const block = node('section', 'history-detail-block');
    block.append(node('h3', 'history-detail-block__title', titleText));
    block.append(node('p', 'history-detail-block__copy', copy));
    return block;
  }

  private imageFigure(image: HistoryImage): HTMLElement {
    const figure = node('figure', 'history-figure');
    const trigger = button('history-figure__trigger', '');
    trigger.setAttribute('aria-label', `查看图片：${image.caption}`);
    const img = node('img', 'history-figure__image');
    img.src = image.src;
    img.alt = image.alt;
    img.loading = 'eager';
    trigger.append(img);
    trigger.addEventListener('click', () => this.lightbox.show(image));
    figure.append(trigger);
    figure.append(node('figcaption', 'history-figure__caption', image.caption));
    figure.append(node('p', 'history-figure__credit', `${image.credit} · ${image.license}`));
    return figure;
  }

  private sourceBlock(sourceIds: readonly string[]): HTMLElement {
    const section = node('section', 'history-sources');
    section.append(node('p', 'history-section__eyebrow', 'SOURCES'));
    section.append(node('h3', 'history-section__title', '资料来源'));
    const sources = getHistorySources(sourceIds);
    if (sources.length === 0) {
      section.append(node('p', 'history-empty', '未登记来源。'));
      return section;
    }

    const list = node('div', 'history-sources__list');
    for (const source of sources) {
      const item = node('article', 'history-source');
      item.append(node('strong', 'history-source__title', `${source.id} · ${source.shortTitle}`));
      item.append(node('span', 'history-source__institution', source.institution));
      item.append(node('span', 'history-source__url', source.url));
      item.append(node('span', 'history-source__accessed', `访问：${source.accessed}`));
      list.append(item);
    }
    section.append(list);
    return section;
  }

  private readControl(topicId: string): HTMLElement {
    const section = node('section', 'history-read-control');
    if (this.progress.isRead(topicId)) {
      section.append(node('span', 'history-read-control__state', '已读 · 已记录在本机'));
      return section;
    }

    const state = node('p', 'history-read-control__hint');
    if (this.readReady) {
      state.textContent = '你已打开并停留阅读，可以确认本条。';
    } else {
      state.textContent = '阅读约 2 秒后可确认；仅打开列表不会自动标记。';
    }

    const confirm = button(
      'history-button history-button--brass',
      this.readReady ? '标记已读' : '阅读中…',
    );
    confirm.disabled = !this.readReady;
    confirm.addEventListener('click', () => {
      this.progress.markRead(topicId);
      this.updateProgress();
      this.renderDetail();
    });

    section.append(state, confirm);
    return section;
  }
}

function isHistoryTab(value: string | undefined): value is HistoryTab {
  return value === 'overview' ||
    value === 'timeline' ||
    value === 'catalog' ||
    value === 'society' ||
    value === 'process';
}

