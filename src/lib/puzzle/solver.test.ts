import { describe, expect, it } from 'vitest';
import { STAGES } from '@/data/stages';
import type { CellInput, TileInput } from '@/types/puzzle';
import { toCellKey } from './cells';
import { solvePuzzle, solveStage } from './solver';
import { checkSolution } from './validator';

describe('solvePuzzle', () => {
  it('唯一解のパズルで解の存在と1通りであることを正しく返す', () => {
    const grid: CellInput[][] = [
      [4, '_', '.', '_', 7],
      ['.', '_', '.', '_', '.'],
    ];
    const tiles: TileInput[] = [3, 4, 6, 7];

    const result = solvePuzzle(grid, tiles);

    expect(result.hasSolution).toBe(true);
    expect(result.solutionCount).toBe(1);
    expect(result.isUnique).toBe(true);
    expect(result.truncated).toBe(false);
    expect(result.solutions).toEqual([
      {
        [toCellKey(0, 1)]: 6,
        [toCellKey(0, 3)]: 3,
        [toCellKey(1, 1)]: 4,
        [toCellKey(1, 3)]: 7,
      },
    ]);

    expect(checkSolution(grid, tiles, result.solutions[0]).isCorrect).toBe(true);
  });

  it('複数解があるパズルで全通りの解の個数を正確に数え上げる', () => {
    const grid: CellInput[][] = [
      ['_', '_', 4],
    ];
    const tiles: TileInput[] = [2, 4];

    const result = solvePuzzle(grid, tiles);

    expect(result.hasSolution).toBe(true);
    expect(result.solutionCount).toBe(2);
    expect(result.isUnique).toBe(false);
    expect(result.solutions).toHaveLength(2);

    for (const solution of result.solutions) {
      expect(checkSolution(grid, tiles, solution).isCorrect).toBe(true);
    }
  });

  it('重複する数字タイルを含む場合、同一の盤面配置を二重カウントしない', () => {
    const twoSame = solvePuzzle([['_', '_']], [5, 5]);
    expect(twoSame.hasSolution).toBe(true);
    expect(twoSame.solutionCount).toBe(1);
    expect(twoSame.isUnique).toBe(true);

    const threeWithDup = solvePuzzle([['_', '_', '_']], [2, 2, 6]);
    expect(threeWithDup.hasSolution).toBe(true);
    expect(threeWithDup.solutionCount).toBe(3);
    expect(threeWithDup.isUnique).toBe(false);
    for (const solution of threeWithDup.solutions) {
      expect(checkSolution([['_', '_', '_']], [2, 2, 6], solution).isCorrect).toBe(
        true,
      );
    }
  });

  it('2桁以上の整数・負の数・0を含むパズルで枝刈りによる取りこぼしなく全解を探索する', () => {
    // 途中で合計が 25 (> 10) になるが、後続の負の数で 10 に戻るケース
    const cancelOutGrid: CellInput[][] = [['_', '_', '_']];
    const cancelOutTiles: TileInput[] = [25, -10, -5];

    const cancelOutResult = solvePuzzle(cancelOutGrid, cancelOutTiles);
    expect(cancelOutResult.hasSolution).toBe(true);
    expect(cancelOutResult.solutionCount).toBe(6);
    for (const solution of cancelOutResult.solutions) {
      expect(
        checkSolution(cancelOutGrid, cancelOutTiles, solution).isCorrect,
      ).toBe(true);
    }

    // 交差盤面で 2桁・負の数・0 が絡む唯一解
    const crossGrid: CellInput[][] = [
      ['.', 12, '.'],
      [-5, '_', '_'],
      ['.', '_', '.'],
    ];
    const crossTiles: TileInput[] = [-15, 13, 2];

    const crossResult = solvePuzzle(crossGrid, crossTiles);
    expect(crossResult.hasSolution).toBe(true);
    expect(crossResult.solutionCount).toBe(1);
    expect(crossResult.isUnique).toBe(true);
    expect(crossResult.solutions[0]).toEqual({
      [toCellKey(1, 1)]: 13,
      [toCellKey(1, 2)]: 2,
      [toCellKey(2, 1)]: -15,
    });
    expect(checkSolution(crossGrid, crossTiles, crossResult.solutions[0]).isCorrect).toBe(
      true,
    );

    // 0 と負の数を含む順列
    const zeroResult = solvePuzzle([['_', '_', '_']], [-5, 0, 15]);
    expect(zeroResult.solutionCount).toBe(6);
  });

  it('解が存在しないケースを正確に 0 通りと判定する', () => {
    // 合計が10にならない
    expect(solvePuzzle([[4, '_']], [5])).toEqual({
      hasSolution: false,
      solutionCount: 0,
      isUnique: false,
      solutions: [],
      truncated: false,
    });

    // 空きマス数とタイル数が不一致
    expect(solvePuzzle([['_', '_']], [10]).hasSolution).toBe(false);

    // 固定数字だけのラインが既に10と不一致
    const brokenFixedGrid: CellInput[][] = [
      [3, 4, '.'],
      ['.', '_', '_'],
    ];
    expect(solvePuzzle(brokenFixedGrid, [4, 6]).hasSolution).toBe(false);
  });

  it('飛び地（単発の1マス）を含む盤面でも全通りを正しく探索する', () => {
    const grid: CellInput[][] = [
      [6, '_', '.'],
      ['.', '.', '_'],
    ];
    const tiles: TileInput[] = [4, 99];

    const result = solvePuzzle(grid, tiles);
    expect(result.hasSolution).toBe(true);
    expect(result.solutionCount).toBe(1);
    expect(result.solutions[0]).toEqual({
      [toCellKey(0, 1)]: 4,
      [toCellKey(1, 2)]: 99,
    });
    expect(checkSolution(grid, tiles, result.solutions[0]).isCorrect).toBe(true);
  });

  it('maxSolutions 指定時に上限超過で探索を打ち切り truncated を返す', () => {
    const grid: CellInput[][] = [['_', '_', '_']];
    const tiles: TileInput[] = [1, 2, 7]; // 全 6 通り

    const limited = solvePuzzle(grid, tiles, { maxSolutions: 2 });
    expect(limited.hasSolution).toBe(true);
    expect(limited.solutionCount).toBe(2);
    expect(limited.isUnique).toBe(false);
    expect(limited.truncated).toBe(true);

    // ちょうど上限と同数の解しかない場合は truncated = false
    const exact = solvePuzzle([['_', '_', 4]], [2, 4], { maxSolutions: 2 });
    expect(exact.solutionCount).toBe(2);
    expect(exact.truncated).toBe(false);
  });

  it('src/data/stages.ts の全ステージに解が存在し、返された解が正誤判定を通過する', () => {
    for (const stage of STAGES) {
      const result = solveStage(stage);
      expect(result.hasSolution).toBe(true);
      expect(result.solutionCount).toBeGreaterThanOrEqual(1);
      for (const solution of result.solutions) {
        expect(
          checkSolution(stage.grid, stage.tiles, solution, stage.targetSum).isCorrect,
        ).toBe(true);
      }
    }
  });
});
