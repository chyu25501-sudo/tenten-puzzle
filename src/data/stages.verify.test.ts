import { describe, expect, it } from 'vitest';
import { STAGES } from '@/data/stages';
import {
  formatUnsolvableStagesMessage,
  verifyAllStages,
} from '@/lib/puzzle/verifyStages';

describe('ビルド前ステージ自動検証', () => {
  it('登録されているすべてのステージに解が存在する', () => {
    const summary = verifyAllStages(STAGES);

    if (!summary.isValid) {
      throw new Error(formatUnsolvableStagesMessage(summary.unsolvableStages));
    }

    expect(summary.isValid).toBe(true);
    expect(summary.reports).toHaveLength(STAGES.length);
  });
});
