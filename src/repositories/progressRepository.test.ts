import { describe, expect, it } from 'vitest';
import {
  createProgressRepository,
  type KeyValueStorage,
} from './progressRepository';

function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('progressRepository', () => {
  it('クリア済みステージID配列を保存・読み込みでき、重複を自動的に排除する', async () => {
    const storage = createMemoryStorage();
    const repo = createProgressRepository(() => storage);

    expect(await repo.loadClearedStageIds()).toEqual([]);

    const afterFirst = await repo.markStageCleared('w1-1');
    expect(afterFirst).toEqual(['w1-1']);

    const afterDup = await repo.markStageCleared('w1-1');
    expect(afterDup).toEqual(['w1-1']);

    const afterSecond = await repo.markStageCleared('w1-2');
    expect(afterSecond).toEqual(['w1-1', 'w1-2']);
    expect(await repo.loadClearedStageIds()).toEqual(['w1-1', 'w1-2']);
  });

  it('進行データのリセットと壊れたJSONへの安全なフォールバックが行える', async () => {
    const storage = createMemoryStorage({
      'test-key': '{invalid-json',
    });
    const repo = createProgressRepository(() => storage, 'test-key');

    expect(await repo.loadClearedStageIds()).toEqual([]);

    await repo.saveClearedStageIds(['w1-1', 'w1-3']);
    expect(await repo.loadClearedStageIds()).toEqual(['w1-1', 'w1-3']);

    await repo.clearProgress();
    expect(await repo.loadClearedStageIds()).toEqual([]);
  });

  it('ストレージが利用できない環境（SSR等）でも例外を投げない', async () => {
    const repo = createProgressRepository(() => null);

    expect(await repo.loadClearedStageIds()).toEqual([]);
    expect(await repo.markStageCleared('w1-1')).toEqual(['w1-1']);
    await expect(repo.clearProgress()).resolves.toBeUndefined();
  });
});
