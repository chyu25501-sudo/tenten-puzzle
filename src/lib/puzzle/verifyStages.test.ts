import { describe, expect, it } from 'vitest';
import type { StageDefinition } from '@/types/puzzle';
import {
  formatUnsolvableStagesMessage,
  verifyAllStages,
} from './verifyStages';

describe('verifyAllStages', () => {
  it('すべてのステージに解が存在する場合は isValid: true を返す', () => {
    const stages: StageDefinition[] = [
      {
        id: 'ok-1',
        worldId: 'world-1',
        stageNumber: 1,
        title: '可解ステージ',
        targetSum: 10,
        grid: [[12, '_', '.'], ['.', '_', 15], ['.', '_', '.']],
        tiles: [-5, -2, 17],
      },
    ];

    const summary = verifyAllStages(stages);
    expect(summary.isValid).toBe(true);
    expect(summary.unsolvableStages).toEqual([]);
    expect(summary.reports[0]).toMatchObject({
      stageId: 'ok-1',
      hasSolution: true,
      solutionCount: 1,
    });
  });

  it('解が存在しないステージが含まれる場合は isValid: false と該当ステージ情報を返す', () => {
    const stages: StageDefinition[] = [
      {
        id: 'ok-1',
        worldId: 'world-1',
        stageNumber: 1,
        title: '可解ステージ',
        targetSum: 10,
        grid: [[4, '_']],
        tiles: [6],
      },
      {
        id: 'ng-1',
        worldId: 'world-1',
        stageNumber: 2,
        title: '解なしステージ',
        targetSum: 10,
        grid: [[4, '_']],
        tiles: [5],
      },
    ];

    const summary = verifyAllStages(stages);
    expect(summary.isValid).toBe(false);
    expect(summary.unsolvableStages).toHaveLength(1);
    expect(summary.unsolvableStages[0].stageId).toBe('ng-1');

    const message = formatUnsolvableStagesMessage(summary.unsolvableStages);
    expect(message).toContain('ng-1');
    expect(message).toContain('解なしステージ');
  });
});
