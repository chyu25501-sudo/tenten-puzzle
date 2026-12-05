'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { progressRepository } from '@/repositories/progressRepository';

export function useProgress() {
  const [clearedList, setClearedList] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    void progressRepository.loadClearedStageIds().then((ids) => {
      if (!active) {
        return;
      }
      setClearedList(ids);
      setIsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const clearedStageIds = useMemo(() => new Set(clearedList), [clearedList]);

  const markCleared = useCallback(async (stageId: string) => {
    setClearedList((prev) =>
      prev.includes(stageId) ? prev : [...prev, stageId],
    );
    const updated = await progressRepository.markStageCleared(stageId);
    setClearedList(updated);
  }, []);

  const resetProgress = useCallback(async () => {
    await progressRepository.clearProgress();
    setClearedList([]);
  }, []);

  return {
    clearedStageIds,
    clearedCount: clearedList.length,
    isLoaded,
    markCleared,
    resetProgress,
  };
}
