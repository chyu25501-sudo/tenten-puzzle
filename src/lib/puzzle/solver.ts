import type { CellInput, StageDefinition, TileInput } from '@/types/puzzle';
import {
  getFixedCellNumber,
  getTileNumber,
  isEmptyCell,
  toCellKey,
} from './cells';
import { extractSegments } from './segments';
import {
  DEFAULT_TARGET_SUM,
  type NumericPlacementMap,
  type SolveOptions,
  type SolveResult,
} from './types';

interface SegmentState {
  sum: number;
  remainingEmpty: number;
}

interface EmptyCellInfo {
  readonly key: string;
  readonly segmentIndices: number[];
}

function emptyResult(truncated = false): SolveResult {
  return {
    hasSolution: false,
    solutionCount: 0,
    isUnique: false,
    solutions: [],
    truncated,
  };
}

/**
 * 残っているユニークタイル群から、小さい順に k 個選んだときの最小和を返す。
 * 負の数・0・2桁以上の整数すべてに対して厳密な下界を与える。
 */
function calcMinRemainingSum(
  uniqueValues: readonly number[],
  remainingCounts: readonly number[],
  k: number,
): number {
  let need = k;
  let total = 0;
  for (let i = 0; i < uniqueValues.length && need > 0; i++) {
    const count = remainingCounts[i];
    if (count === 0) {
      continue;
    }
    const take = count < need ? count : need;
    total += uniqueValues[i] * take;
    need -= take;
  }
  return total;
}

/**
 * 残っているユニークタイル群から、大きい順に k 個選んだときの最大和を返す。
 * 負の数・0・2桁以上の整数すべてに対して厳密な上界を与える。
 */
function calcMaxRemainingSum(
  uniqueValues: readonly number[],
  remainingCounts: readonly number[],
  k: number,
): number {
  let need = k;
  let total = 0;
  for (let i = uniqueValues.length - 1; i >= 0 && need > 0; i--) {
    const count = remainingCounts[i];
    if (count === 0) {
      continue;
    }
    const take = count < need ? count : need;
    total += uniqueValues[i] * take;
    need -= take;
  }
  return total;
}

/**
 * ラインが早期に確定しやすい順序で空きマスを並べ替える。
 * 残り空きマス数が最も少ないセグメントに属する空きマスから順に選択し、
 * どのセグメントにも属さない飛び地空きマスを末尾に配置する。
 */
function buildSearchOrder(
  emptyCount: number,
  segmentEmptyCells: readonly (readonly number[])[],
): number[] {
  const ordered: number[] = [];
  const placed = new Array<boolean>(emptyCount).fill(false);

  while (ordered.length < emptyCount) {
    let bestSegmentIndex = -1;
    let bestUnplacedCount = Number.POSITIVE_INFINITY;

    for (let s = 0; s < segmentEmptyCells.length; s++) {
      let unplacedCount = 0;
      for (const cellIdx of segmentEmptyCells[s]) {
        if (!placed[cellIdx]) {
          unplacedCount += 1;
        }
      }
      if (unplacedCount > 0 && unplacedCount < bestUnplacedCount) {
        bestUnplacedCount = unplacedCount;
        bestSegmentIndex = s;
      }
    }

    if (bestSegmentIndex === -1) {
      for (let cellIdx = 0; cellIdx < emptyCount; cellIdx++) {
        if (!placed[cellIdx]) {
          placed[cellIdx] = true;
          ordered.push(cellIdx);
        }
      }
      break;
    }

    for (const cellIdx of segmentEmptyCells[bestSegmentIndex]) {
      if (!placed[cellIdx]) {
        placed[cellIdx] = true;
        ordered.push(cellIdx);
      }
    }
  }

  return ordered;
}

/**
 * 盤面と数字タイルリストから全通りの配置を探索し、
 * 「解が存在するか」「解が何通りあるか」および配置解の一覧を返す。
 *
 * - 同じ数値のタイルが複数含まれる場合、同一の盤面配置は1通りとして数える。
 * - 負の数・0・2桁以上の整数を含む場合も、上下界による厳密な枝刈りで取りこぼしなく探索する。
 */
export function solvePuzzle(
  grid: readonly (readonly CellInput[])[],
  tiles: readonly TileInput[],
  options: SolveOptions = {},
): SolveResult {
  const targetSum = options.targetSum ?? DEFAULT_TARGET_SUM;
  const maxSolutions =
    options.maxSolutions === undefined
      ? Number.POSITIVE_INFINITY
      : Math.max(0, options.maxSolutions);
  const collectLimit =
    options.collectSolutionsLimit === undefined
      ? Number.POSITIVE_INFINITY
      : Math.max(0, options.collectSolutionsLimit);

  // タイルを数値配列へ正規化（未対応の特殊タイルが含まれる場合は探索不可）
  const numericTiles: number[] = [];
  for (const tile of tiles) {
    const value = getTileNumber(tile);
    if (value === null) {
      return emptyResult();
    }
    numericTiles.push(value);
  }

  // 空きマス一覧を収集
  const emptyCells: EmptyCellInfo[] = [];
  const keyToEmptyIndex = new Map<string, number>();

  for (let row = 0; row < grid.length; row++) {
    const rowCells = grid[row];
    for (let col = 0; col < rowCells.length; col++) {
      if (isEmptyCell(rowCells[col])) {
        const key = toCellKey(row, col);
        keyToEmptyIndex.set(key, emptyCells.length);
        emptyCells.push({ key, segmentIndices: [] });
      }
    }
  }

  if (emptyCells.length !== numericTiles.length) {
    return emptyResult();
  }

  // セグメントを抽出し、初期合計と空きマス対応を構築
  const segments = extractSegments(grid);
  const segmentStates: SegmentState[] = [];
  const segmentEmptyCells: number[][] = [];

  for (const segment of segments) {
    let fixedSum = 0;
    const cellIndices: number[] = [];

    for (const { row, col } of segment.cells) {
      const cell = grid[row][col];
      if (isEmptyCell(cell)) {
        const emptyIdx = keyToEmptyIndex.get(toCellKey(row, col));
        if (emptyIdx === undefined) {
          return emptyResult();
        }
        cellIndices.push(emptyIdx);
      } else {
        const fixedValue = getFixedCellNumber(cell);
        if (fixedValue === null) {
          return emptyResult();
        }
        fixedSum += fixedValue;
      }
    }

    if (cellIndices.length === 0) {
      if (fixedSum !== targetSum) {
        return emptyResult();
      }
      continue;
    }

    const segIdx = segmentStates.length;
    segmentStates.push({
      sum: fixedSum,
      remainingEmpty: cellIndices.length,
    });
    segmentEmptyCells.push(cellIndices);

    for (const emptyIdx of cellIndices) {
      emptyCells[emptyIdx].segmentIndices.push(segIdx);
    }
  }

  // 空きマス0・タイル0のケース
  if (emptyCells.length === 0) {
    if (maxSolutions === 0) {
      return emptyResult(true);
    }
    return {
      hasSolution: true,
      solutionCount: 1,
      isUnique: true,
      solutions: collectLimit > 0 ? [{}] : [],
      truncated: false,
    };
  }

  // ユニーク数値と枚数（昇順ソート済み）
  const sortedTiles = [...numericTiles].sort((a, b) => a - b);
  const uniqueValues: number[] = [];
  const remainingCounts: number[] = [];

  for (const value of sortedTiles) {
    if (
      uniqueValues.length > 0 &&
      uniqueValues[uniqueValues.length - 1] === value
    ) {
      remainingCounts[remainingCounts.length - 1] += 1;
    } else {
      uniqueValues.push(value);
      remainingCounts.push(1);
    }
  }

  // 初期状態での上下界チェック
  for (const state of segmentStates) {
    const minPossible =
      state.sum +
      calcMinRemainingSum(uniqueValues, remainingCounts, state.remainingEmpty);
    const maxPossible =
      state.sum +
      calcMaxRemainingSum(uniqueValues, remainingCounts, state.remainingEmpty);
    if (targetSum < minPossible || targetSum > maxPossible) {
      return emptyResult();
    }
  }

  const searchOrder = buildSearchOrder(emptyCells.length, segmentEmptyCells);
  const assignedValues = new Array<number>(emptyCells.length).fill(0);

  let solutionCount = 0;
  let truncated = false;
  const solutions: NumericPlacementMap[] = [];

  const backtrack = (depth: number): void => {
    if (truncated) {
      return;
    }

    if (depth === searchOrder.length) {
      if (solutionCount >= maxSolutions) {
        truncated = true;
        return;
      }

      solutionCount += 1;
      if (solutions.length < collectLimit) {
        const placement: Record<string, number> = {};
        for (let i = 0; i < emptyCells.length; i++) {
          placement[emptyCells[i].key] = assignedValues[i];
        }
        solutions.push(placement);
      }
      return;
    }

    const emptyIdx = searchOrder[depth];
    const affectedSegments = emptyCells[emptyIdx].segmentIndices;

    for (let u = 0; u < uniqueValues.length; u++) {
      if (remainingCounts[u] === 0) {
        continue;
      }

      const value = uniqueValues[u];
      remainingCounts[u] -= 1;
      assignedValues[emptyIdx] = value;

      let feasible = true;
      for (let i = 0; i < affectedSegments.length; i++) {
        const seg = segmentStates[affectedSegments[i]];
        seg.sum += value;
        seg.remainingEmpty -= 1;

        if (seg.remainingEmpty === 0) {
          if (seg.sum !== targetSum) {
            feasible = false;
          }
        } else if (feasible) {
          const minBound =
            seg.sum +
            calcMinRemainingSum(
              uniqueValues,
              remainingCounts,
              seg.remainingEmpty,
            );
          if (minBound > targetSum) {
            feasible = false;
          } else {
            const maxBound =
              seg.sum +
              calcMaxRemainingSum(
                uniqueValues,
                remainingCounts,
                seg.remainingEmpty,
              );
            if (maxBound < targetSum) {
              feasible = false;
            }
          }
        }
      }

      if (feasible) {
        backtrack(depth + 1);
      }

      for (let i = 0; i < affectedSegments.length; i++) {
        const seg = segmentStates[affectedSegments[i]];
        seg.sum -= value;
        seg.remainingEmpty += 1;
      }
      remainingCounts[u] += 1;

      if (truncated) {
        return;
      }
    }
  };

  backtrack(0);

  return {
    hasSolution: solutionCount > 0,
    solutionCount,
    isUnique: solutionCount === 1 && !truncated,
    solutions,
    truncated,
  };
}

/** StageDefinition をそのまま自動ソルバーで解く便利関数 */
export function solveStage(
  stage: StageDefinition,
  options: Omit<SolveOptions, 'targetSum'> = {},
): SolveResult {
  return solvePuzzle(stage.grid, stage.tiles, {
    ...options,
    targetSum: stage.targetSum,
  });
}
