import type { HistoryProgressSnapshot } from './historyTypes';

const STORAGE_KEY = 'steamfactory.exhibition.read.v1';

interface StoredProgress {
  version: 1;
  readTopicIds: string[];
  visitedTimelineIds: string[];
  completedProcessIds: string[];
}

function emptySnapshot(): HistoryProgressSnapshot {
  return {
    readTopicIds: [],
    visitedTimelineIds: [],
    completedProcessIds: [],
  };
}

function readStorage(): HistoryProgressSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptySnapshot();
    }

    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    if (parsed.version !== 1) {
      return emptySnapshot();
    }

    return {
      readTopicIds: Array.isArray(parsed.readTopicIds)
        ? parsed.readTopicIds.filter((id): id is string => typeof id === 'string')
        : [],
      visitedTimelineIds: Array.isArray(parsed.visitedTimelineIds)
        ? parsed.visitedTimelineIds.filter((id): id is string => typeof id === 'string')
        : [],
      completedProcessIds: Array.isArray(parsed.completedProcessIds)
        ? parsed.completedProcessIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    // 隐私模式、存储禁用或损坏数据都不应阻止展览浏览。
    return emptySnapshot();
  }
}

function writeStorage(snapshot: HistoryProgressSnapshot): void {
  try {
    const data: StoredProgress = {
      version: 1,
      readTopicIds: [...snapshot.readTopicIds],
      visitedTimelineIds: [...snapshot.visitedTimelineIds],
      completedProcessIds: [...snapshot.completedProcessIds],
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 内存状态仍有效，下次访问重新读取失败时静默降级。
  }
}

/**
 * 阅读进度只记录“用户主动确认”的已读，以及展开过的时间轴节点和看过/完成的流程。
 * 不在打开面板时自动把全部内容标为已读。
 */
export class HistoryProgress {
  private readTopicIds = new Set<string>();
  private visitedTimelineIds = new Set<string>();
  private completedProcessIds = new Set<string>();
  private readonly listeners = new Set<(snapshot: HistoryProgressSnapshot) => void>();

  constructor() {
    const snapshot = readStorage();
    this.readTopicIds = new Set(snapshot.readTopicIds);
    this.visitedTimelineIds = new Set(snapshot.visitedTimelineIds);
    this.completedProcessIds = new Set(snapshot.completedProcessIds);
  }

  getSnapshot(): HistoryProgressSnapshot {
    return {
      readTopicIds: [...this.readTopicIds],
      visitedTimelineIds: [...this.visitedTimelineIds],
      completedProcessIds: [...this.completedProcessIds],
    };
  }

  isRead(topicId: string): boolean {
    return this.readTopicIds.has(topicId);
  }

  markRead(topicId: string): boolean {
    if (this.readTopicIds.has(topicId)) {
      return false;
    }
    this.readTopicIds.add(topicId);
    this.commit();
    return true;
  }

  isTimelineVisited(id: string): boolean {
    return this.visitedTimelineIds.has(id);
  }

  markTimelineVisited(id: string): boolean {
    if (this.visitedTimelineIds.has(id)) {
      return false;
    }
    this.visitedTimelineIds.add(id);
    this.commit();
    return true;
  }

  isProcessCompleted(id: string): boolean {
    return this.completedProcessIds.has(id);
  }

  markProcessCompleted(id: string): boolean {
    if (this.completedProcessIds.has(id)) {
      return false;
    }
    this.completedProcessIds.add(id);
    this.commit();
    return true;
  }

  reset(): void {
    this.readTopicIds.clear();
    this.visitedTimelineIds.clear();
    this.completedProcessIds.clear();
    this.commit();
  }

  subscribe(listener: (snapshot: HistoryProgressSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    this.listeners.clear();
  }

  private commit(): void {
    const snapshot = this.getSnapshot();
    writeStorage(snapshot);
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export { STORAGE_KEY };
