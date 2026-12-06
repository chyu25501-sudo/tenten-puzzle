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
import { isValidLineSum } from './sumRule';
import type {
  LineEvaluation,
  TilePlacementMap,
  ValidationResult,
} from './types';

/**
 * 配置されたタイル群が、指定されたタイルリストの所持枚数以内に収まっているか判定する。
 * リストの枚数が空きマスより多い場合（タイルが余る場合）も、使った分がすべてリスト内であれば true を返す。
 */
export function validateTileUsage(
  availableTiles: readonly TileInput[],
  placedTiles: readonly TileInput[],
): boolean {
  if (placedTiles.length > availableTiles.length) {
    return false;
  }

  const counts = new Map<string, number>();
  for (const tile of availableTiles) {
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

  return true;
}

/**
 * 盤面と現在の配置状態から、壁で区切られた長さ2以上の全縦・横ラインの合計を評価する。
 */
export function evaluateLines(
  grid: readonly (readonly CellInput[])[],
  placements: TilePlacementMap,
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
      isValid: isComplete && isValidLineSum(sum),
    };
  });
}

/**
 * パズルの正誤判定を行う。
 * - 壁（'.'）で区切られた長さ2以上の縦・横ラインの算術和が、すべて下2桁「10」（例: 10, 110, -10, -110）を満たすこと
 * - 盤面上の空きマスがすべて埋まり、不正な位置への配置がないこと
 * - 配置したタイルがすべて数字タイルリストの所持枚数以内に収まっていること（全空きマスが埋まったうえでリストが余るのは許容）
 */
export function checkSolution(
  grid: readonly (readonly CellInput[])[],
  tiles: readonly TileInput[],
  placements: TilePlacementMap,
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
  const tilesValid = !hasInvalidPlacement && validateTileUsage(tiles, placedTiles);
  const lineEvaluations = evaluateLines(grid, placements);
  const allLinesValid = lineEvaluations.every((line) => line.isValid);

  const isCorrect =
    !hasInvalidPlacement &&
    allEmptyCellsFilled &&
    tilesValid &&
    allLinesValid;

  return {
    isCorrect,
    allEmptyCellsFilled,
    hasInvalidPlacement,
    tilesValid,
    allLinesValid,
    lineEvaluations,
  };
}
