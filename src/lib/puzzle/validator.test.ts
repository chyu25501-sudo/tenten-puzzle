import { describe, expect, it } from 'vitest';
import type { CellInput, TileInput } from '@/types/puzzle';
import { toCellKey } from './cells';
import { checkSolution, evaluateLines, validateTileUsage } from './validator';

describe('validateTileUsage', () => {
  it('正の数・負の数・2桁以上の整数・重複を含むリストの完全一致を判定する', () => {
    expect(validateTileUsage([1, 2, 2, -5, 11], [11, 2, -5, 1, 2])).toBe(true);
    expect(validateTileUsage([2, 2, 6], [2, 6, 6])).toBe(false);
    expect(validateTileUsage([1, 2], [1])).toBe(false);
    expect(validateTileUsage([0], [-0])).toBe(true);
  });
});

describe('checkSolution', () => {
  it('基本の交差盤面で全ライン合計10かつタイル全消費なら正解とする', () => {
    const grid: CellInput[][] = [
      ['.', 4, '.'],
      [2, '_', '_'],
      ['.', '_', '.'],
    ];
    const tiles: TileInput[] = [1, 3, 5];

    const result = checkSolution(grid, tiles, {
      [toCellKey(1, 1)]: 5,
      [toCellKey(1, 2)]: 3,
      [toCellKey(2, 1)]: 1,
    });

    expect(result.isCorrect).toBe(true);
    expect(result.allEmptyCellsFilled).toBe(true);
    expect(result.hasInvalidPlacement).toBe(false);
    expect(result.tilesUsedExactly).toBe(true);
    expect(result.allLinesValid).toBe(true);
    expect(result.lineEvaluations).toHaveLength(2);
    expect(result.lineEvaluations.every((line) => line.sum === 10 && line.isValid)).toBe(
      true,
    );
  });

  it('2桁以上の整数・負の数・0を含む算術和で正しく正誤判定する', () => {
    const grid: CellInput[][] = [
      [12, '_', '.'],
      ['.', '_', 15],
      ['.', '_', '.'],
    ];
    const tiles: TileInput[] = [-5, -2, 17];

    const correctResult = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: -2,
      [toCellKey(1, 1)]: -5,
      [toCellKey(2, 1)]: 17,
    });
    expect(correctResult.isCorrect).toBe(true);

    const wrongOrderResult = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: -5,
      [toCellKey(1, 1)]: -2,
      [toCellKey(2, 1)]: 17,
    });
    expect(wrongOrderResult.isCorrect).toBe(false);
    expect(wrongOrderResult.tilesUsedExactly).toBe(true);
    expect(wrongOrderResult.allLinesValid).toBe(false);
  });

  it('複数解がある盤面ではいずれの解でも正解とする', () => {
    const grid: CellInput[][] = [['_', '_', 4]];
    const tiles: TileInput[] = [2, 4];

    const resA = checkSolution(grid, tiles, {
      [toCellKey(0, 0)]: 2,
      [toCellKey(0, 1)]: 4,
    });
    const resB = checkSolution(grid, tiles, {
      [toCellKey(0, 0)]: 4,
      [toCellKey(0, 1)]: 2,
    });

    expect(resA.isCorrect).toBe(true);
    expect(resB.isCorrect).toBe(true);
  });

  it('飛び地（単発の1マス）は合計判定の対象外だが、タイルを使い切る必要がある', () => {
    const grid: CellInput[][] = [
      [6, '_', '.'],
      ['.', '.', '_'],
    ];
    const tiles: TileInput[] = [4, 99];

    const solved = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: 4,
      [toCellKey(1, 2)]: 99,
    });
    expect(solved.isCorrect).toBe(true);
    expect(solved.lineEvaluations).toHaveLength(1);
    expect(solved.lineEvaluations[0].sum).toBe(10);

    const missingIsolated = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: 4,
    });
    expect(missingIsolated.isCorrect).toBe(false);
    expect(missingIsolated.allEmptyCellsFilled).toBe(false);
    expect(missingIsolated.tilesUsedExactly).toBe(false);
  });

  it('リスト外の数字使用・重複枚数不一致・不正マス配置・空き残りを正しく不正解とする', () => {
    const grid: CellInput[][] = [[3, '_', '_']];
    const tiles: TileInput[] = [2, 5];

    // 合計は10だがリスト外の数字を使用
    const wrongTile = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: 3,
      [toCellKey(0, 2)]: 4,
    });
    expect(wrongTile.isCorrect).toBe(false);
    expect(wrongTile.allLinesValid).toBe(true);
    expect(wrongTile.tilesUsedExactly).toBe(false);

    // 固定数字マスに不正配置
    const invalidCell = checkSolution(grid, tiles, {
      [toCellKey(0, 0)]: 2,
      [toCellKey(0, 1)]: 5,
    });
    expect(invalidCell.isCorrect).toBe(false);
    expect(invalidCell.hasInvalidPlacement).toBe(true);

    // 未配置（undefined）あり
    const incomplete = checkSolution(grid, tiles, {
      [toCellKey(0, 1)]: 2,
      [toCellKey(0, 2)]: undefined,
    });
    expect(incomplete.isCorrect).toBe(false);
    expect(incomplete.allEmptyCellsFilled).toBe(false);
  });

  it('targetSum を 10 以外に指定した場合も正しく評価できる', () => {
    const grid: CellInput[][] = [[-10, '_', '_']];
    const tiles: TileInput[] = [3, 2];

    const result = checkSolution(
      grid,
      tiles,
      {
        [toCellKey(0, 1)]: 3,
        [toCellKey(0, 2)]: 2,
      },
      -5,
    );
    expect(result.isCorrect).toBe(true);
    expect(result.targetSum).toBe(-5);

    const evals = evaluateLines(grid, { [toCellKey(0, 1)]: 3 }, -5);
    expect(evals[0].isComplete).toBe(false);
    expect(evals[0].sum).toBe(-7);
    expect(evals[0].isValid).toBe(false);
  });
});
