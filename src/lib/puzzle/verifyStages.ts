import type { StageDefinition } from '@/types/puzzle';
import { solveStage } from './solver';

export interface StageVerificationReport {
  readonly stageId: string;
  readonly title: string;
  readonly hasSolution: boolean;
  readonly solutionCount: number;
  readonly truncated: boolean;
}

export interface StagesVerificationSummary {
  readonly isValid: boolean;
  readonly reports: readonly StageVerificationReport[];
  readonly unsolvableStages: readonly StageVerificationReport[];
}

/**
 * 登録されている全ステージを自動ソルバーで検証し、解が存在しない問題がないかチェックする。
 */
export function verifyAllStages(
  stages: readonly StageDefinition[],
  maxSolutions = 2,
): StagesVerificationSummary {
  const reports: StageVerificationReport[] = stages.map((stage) => {
    const result = solveStage(stage, {
      maxSolutions,
      collectSolutionsLimit: 1,
    });
    return {
      stageId: stage.id,
      title: stage.title,
      hasSolution: result.hasSolution,
      solutionCount: result.solutionCount,
      truncated: result.truncated,
    };
  });

  const unsolvableStages = reports.filter((report) => !report.hasSolution);

  return {
    isValid: unsolvableStages.length === 0,
    reports,
    unsolvableStages,
  };
}

/** 解なしステージが見つかった際のエラーメッセージを生成する */
export function formatUnsolvableStagesMessage(
  unsolvableStages: readonly StageVerificationReport[],
): string {
  const details = unsolvableStages
    .map((stage) => `- ${stage.stageId} (${stage.title})`)
    .join('\n');
  return `解が存在しないステージが ${unsolvableStages.length} 件検出されました:\n${details}`;
}
