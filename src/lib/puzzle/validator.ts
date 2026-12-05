import type { CellInput, TileInput } from '@/types/puzzle';
import {
  getFixedCellNumber,
  getTileNumber,
  isEmptyCell,
  parseCellKey,
  serializeTileKey,
  toCellKey,
} from './cells';
import { extractSegments } from './segments';
import {
  DEFAULT_TARGET_SUM,
  type LineEvaluation,
  type TilePlacementMap,
  type ValidationResult,
} from './types';

/**
 * 配置されたタイル群が、指定されたタイルリストと過不足なく一致するか判定する（重複枚数を含むマルチセット一致）。
 */
export function validateTileUsage(
  expectedTiles: readonly TileInput[],
  placedTiles: readonly TileInput[],
): boolean {
  if (expectedTiles.length !== placedTiles.length) {
    return false;
  }

  const counts = new Map<string, number>();
  for (const tile of expectedTiles) {
    const key = serializeTileKey(tile);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  for (const tile of placedTiles) {
    const key = serializeTileKey(tile);
    const remaining = counts.get(key) ?? 0;
    if (remaining === 0) {
      return false;
    }
    if (remaining === 1) {
      counts.delete(key);
    } else {
      counts.set(key, remaining - 1);
    }
  }

  return counts.size === 0;
}

/**
 * 盤面と現在の配置状態から、壁で区切られた長さ2以上の全縦・横ラインの合計を評価する。
 */
export function evaluateLines(
  grid: readonly (readonly CellInput[])[],
  placements: TilePlacementMap,
  targetSum: number = DEFAULT_TARGET_SUM,
): LineEvaluation[] {
  const segments = extractSegments(grid);

  return segments.map((segment) => {
    let sum = 0;
    let isComplete = true;

    for (const { row, col } of segment.cells) {
      const cell = grid[row][col];
      let numericValue: number | null;

      if (isEmptyCell(cell)) {
        const placed = placements[toCellKey(row, col)];
        numericValue = placed === undefined ? null : getTileNumber(placed);
      } else {
        numericValue = getFixedCellNumber(cell);
      }

      if (numericValue === null) {
        isComplete = false;
      } else {
        sum += numericValue;
      }
    }

    return {
      segment,
      sum,
      isComplete,
      isValid: isComplete && sum === targetSum,
    };
  });
}

/**
 * パズルの正誤判定を行う。
 * - 壁（'.'）で区切られた長さ2以上の縦・横ラインの算術和がすべて targetSum（デフォルト 10）と一致すること
 * - すべての空きマスが埋まり、不正な位置への配置がないこと
 * - 与えられた数字タイルリストを過不足なく使い切っていること
 */
export function checkSolution(
  grid: readonly (readonly CellInput[])[],
  tiles: readonly TileInput[],
  placements: TilePlacementMap,
  targetSum: number = DEFAULT_TARGET_SUM,
): ValidationResult {
  const emptyKeys = new Set<string>();

  for (let row = 0; row < grid.length; row++) {
    const rowCells = grid[row];
    for (let col = 0; col < rowCells.length; col++) {
      if (isEmptyCell(rowCells[col])) {
        emptyKeys.add(toCellKey(row, col));
      }
    }
  }

  let hasInvalidPlacement = false;
  const placedTiles: TileInput[] = [];
  let filledEmptyCount = 0;

  for (const [key, placedTile] of Object.entries(placements)) {
    if (placedTile === undefined) {
      continue;
    }

    const coord = parseCellKey(key);
    if (
      coord === null ||
      coord.row >= grid.length ||
      coord.col >= grid[coord.row].length ||
      !emptyKeys.has(key)
    ) {
      hasInvalidPlacement = true;
      continue;
    }

    filledEmptyCount += 1;
    placedTiles.push(placedTile);
  }

  const allEmptyCellsFilled = filledEmptyCount === emptyKeys.size;
  const tilesUsedExactly = !hasInvalidPlacement && validateTileUsage(tiles, placedTiles);
  const lineEvaluations = evaluateLines(grid, placements, targetSum);
  const allLinesValid = lineEvaluations.every((line) => line.isValid);

  const isCorrect =
    !hasInvalidPlacement &&
    allEmptyCellsFilled &&
    tilesUsedExactly &&
    allLinesValid;

  return {
    isCorrect,
    targetSum,
    allEmptyCellsFilled,
    hasInvalidPlacement,
    tilesUsedExactly,
    allLinesValid,
    lineEvaluations,
  };
}
