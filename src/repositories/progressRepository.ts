/** ストレージの最小インターフェース（テスト容易性と将来差し替えのため分離） */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** 進行データ（クリア状況）の永続化インターフェース */
export interface ProgressRepository {
  loadClearedStageIds(): Promise<string[]>;
  saveClearedStageIds(stageIds: readonly string[]): Promise<void>;
  markStageCleared(stageId: string): Promise<string[]>;
  clearProgress(): Promise<void>;
}

export const PROGRESS_STORAGE_KEY = 'tenten-puzzle:cleared-stages:v1';

function normalizeStageIds(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const id of ids) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id);
      normalized.push(id);
    }
  }

  return normalized;
}

function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * localStorage（または注入されたストレージ）をラップする非同期進行リポジトリを作成する。
 * コンポーネントから localStorage へ直接アクセスせず、必ず本リポジトリ経由で扱う。
 */
export function createProgressRepository(
  resolveStorage: () => KeyValueStorage | null = getBrowserStorage,
  storageKey: string = PROGRESS_STORAGE_KEY,
): ProgressRepository {
  const loadClearedStageIds = async (): Promise<string[]> => {
    const storage = resolveStorage();
    if (!storage) {
      return [];
    }

    try {
      const raw = storage.getItem(storageKey);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      const stringItems = parsed.filter(
        (item): item is string => typeof item === 'string',
      );
      return normalizeStageIds(stringItems);
    } catch {
      return [];
    }
  };

  const saveClearedStageIds = async (
    stageIds: readonly string[],
  ): Promise<void> => {
    const storage = resolveStorage();
    if (!storage) {
      return;
    }

    try {
      const normalized = normalizeStageIds(stageIds);
      storage.setItem(storageKey, JSON.stringify(normalized));
    } catch {
      // ストレージ容量超過・プライベートモード制限時はアプリを落とさない
    }
  };

  const markStageCleared = async (stageId: string): Promise<string[]> => {
    const current = await loadClearedStageIds();
    const next = normalizeStageIds([...current, stageId]);
    await saveClearedStageIds(next);
    return next;
  };

  const clearProgress = async (): Promise<void> => {
    const storage = resolveStorage();
    if (!storage) {
      return;
    }
    try {
      storage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  };

  return {
    loadClearedStageIds,
    saveClearedStageIds,
    markStageCleared,
    clearProgress,
  };
}

/** アプリ全体で利用するデフォルトの進行リポジトリ */
export const progressRepository: ProgressRepository = createProgressRepository();
