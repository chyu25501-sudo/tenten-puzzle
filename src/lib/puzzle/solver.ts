import type { CellInput, StageDefinition, TileInput } from '@/types/puzzle';
import {
  getFixedCellNumber,
  getTileNumber,
  isEmptyCell,
  toCellKey,
} from './cells';
import {
  collapseParadoxBoard,
  countNonWallCells,
  findParadoxSegments,
  type TrackedBoardCell,
} from './paradox';
import { extractSegments } from './segments';
import { hasValidLineSumInRange, isValidLineSum } from './sumRule';
import type {
  LineSegment,
  NumericPlacementMap,
  SolutionDetail,
  SolveOptions,
  SolveResult,
} from './types';

interface SegmentState {
  sum: number;
  remainingEmpty: number;
}

interface EmptyCellInfo {
  readonly key: string;
  readonly originKey: string;
  readonly segmentIndices: number[];
}

function emptyResult(truncated = false): SolveResult {
  return {
    hasSolution: false,
    solutionCount: 0,
    isUnique: false,
    solutions: [],
    solutionDetails: [],
    hasParadoxSolution: false,
    requiresParadox: false,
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

function toGrid(board: readonly (readonly TrackedBoardCell<string | null>[])[]): CellInput[][] {
  return board.map((row) => row.map((item) => item.cell));
}

function serializePlacementSignature(placements: NumericPlacementMap): string {
  return Object.keys(placements)
    .sort()
    .map((key) => `${key}=${placements[key]}`)
    .join('|');
}

function resolveCascadeParadox(
  board: TrackedBoardCell<string | null>[][],
): {
  readonly board: TrackedBoardCell<string | null>[][];
  readonly paradoxOriginKeys: string[];
  readonly triggered: boolean;
} {
  let current = board;
  const paradoxOriginKeys = new Set<string>();
  let triggered = false;

  while (current.length > 0) {
    const segments = findParadoxSegments(toGrid(current), {});
    if (segments.length === 0) {
      break;
    }
    triggered = true;
    const { board: collapsed, removedMetas } = collapseParadoxBoard(
      current,
      segments,
      () => null,
    );
    for (const originKey of removedMetas) {
      if (originKey !== null) {
        paradoxOriginKeys.add(originKey);
      }
    }
    current = collapsed;
  }

  return {
    board: current,
    paradoxOriginKeys: Array.from(paradoxOriginKeys),
    triggered,
  };
}

/**
 * 盤面と数字タイルリストから全通りの配置を探索し、
 * 「解が存在するか」「解が何通りあるか」「パラドックスが必要か」および配置解の一覧を返す。
 *
 * - 各対象ラインの合計が下2桁「10」（10, 110, -10, -110 等）を満たす通常解に加え、
 *   合計「0」でラインが消滅・結合するパラドックス解（連鎖・全消滅クリア含む）も探索する。
 * - 空きマスよりタイル数が多い（余剰タイルあり）ケースや、重複タイルも正確に扱う。
 */
export function solvePuzzle(
  grid: readonly (readonly CellInput[])[],
  tiles: readonly TileInput[],
  options: SolveOptions = {},
): SolveResult {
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

  // 初期盤面を元座標キー付きセルへ変換
  const initialBoard: TrackedBoardCell<string | null>[][] = grid.map(
    (row, r) =>
      row.map((cell, c) => ({
        cell,
        meta: cell === '.' ? null : toCellKey(r, c),
      })),
  );

  let solutionCount = 0;
  let normalSolutionCount = 0;
  let paradoxSolutionCount = 0;
  let truncated = false;
  const solutions: NumericPlacementMap[] = [];
  const solutionDetails: SolutionDetail[] = [];
  const seenSignatures = new Set<string>();

  const recordSolution = (
    placements: NumericPlacementMap,
    usesParadox: boolean,
    paradoxCellKeys: readonly string[],
    isVanishClear: boolean,
  ): void => {
    const signature = serializePlacementSignature(placements);
    if (seenSignatures.has(signature)) {
      return;
    }

    if (solutionCount >= maxSolutions) {
      truncated = true;
      return;
    }

    seenSignatures.add(signature);
    solutionCount += 1;
    if (usesParadox) {
      paradoxSolutionCount += 1;
    } else {
      normalSolutionCount += 1;
    }

    if (solutions.length < collectLimit) {
      solutions.push(placements);
      solutionDetails.push({
        placements,
        usesParadox,
        paradoxCellKeys: [...paradoxCellKeys].sort(),
        isVanishClear,
      });
    }
  };

  /**
   * 現在の盤面から追加のパラドックスを起こさずにクリアする配置を全探索する。
   */
  const searchDirectClear = (
    board: readonly (readonly TrackedBoardCell<string | null>[])[],
    basePlacements: NumericPlacementMap,
    usedParadox: boolean,
    paradoxOriginKeys: ReadonlySet<string>,
    totalRemainingTiles: number,
  ): void => {
    if (truncated) {
      return;
    }

    const currentGrid = toGrid(board);
    const emptyCells: EmptyCellInfo[] = [];
    const keyToEmptyIndex = new Map<string, number>();

    for (let row = 0; row < board.length; row++) {
      const rowCells = board[row];
      for (let col = 0; col < rowCells.length; col++) {
        const entry = rowCells[col];
        if (isEmptyCell(entry.cell)) {
          const key = toCellKey(row, col);
          keyToEmptyIndex.set(key, emptyCells.length);
          emptyCells.push({
            key,
            originKey: entry.meta ?? key,
            segmentIndices: [],
          });
        }
      }
    }

    if (totalRemainingTiles < emptyCells.length) {
      return;
    }

    const segments = extractSegments(currentGrid);
    const segmentStates: SegmentState[] = [];
    const segmentEmptyCells: number[][] = [];

    for (const segment of segments) {
      let fixedSum = 0;
      const cellIndices: number[] = [];

      for (const { row, col } of segment.cells) {
        const cell = currentGrid[row][col];
        if (isEmptyCell(cell)) {
          const emptyIdx = keyToEmptyIndex.get(toCellKey(row, col));
          if (emptyIdx === undefined) {
            return;
          }
          cellIndices.push(emptyIdx);
        } else {
          const fixedValue = getFixedCellNumber(cell);
          if (fixedValue === null) {
            return;
          }
          fixedSum += fixedValue;
        }
      }

      if (cellIndices.length === 0) {
        if (!isValidLineSum(fixedSum)) {
          return;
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

    if (emptyCells.length === 0) {
      recordSolution(
        { ...basePlacements },
        usedParadox,
        Array.from(paradoxOriginKeys),
        false,
      );
      return;
    }

    for (const state of segmentStates) {
      const minPossible =
        state.sum +
        calcMinRemainingSum(uniqueValues, remainingCounts, state.remainingEmpty);
      const maxPossible =
        state.sum +
        calcMaxRemainingSum(uniqueValues, remainingCounts, state.remainingEmpty);
      if (!hasValidLineSumInRange(minPossible, maxPossible)) {
        return;
      }
    }

    const searchOrder = buildSearchOrder(emptyCells.length, segmentEmptyCells);
    const assignedValues = new Array<number>(emptyCells.length).fill(0);

    const backtrack = (depth: number): void => {
      if (truncated) {
        return;
      }

      if (depth === searchOrder.length) {
        const placement: Record<string, number> = { ...basePlacements };
        for (let i = 0; i < emptyCells.length; i++) {
          placement[emptyCells[i].originKey] = assignedValues[i];
        }
        recordSolution(
          placement,
          usedParadox,
          Array.from(paradoxOriginKeys),
          false,
        );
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
            if (!isValidLineSum(seg.sum)) {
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
            const maxBound =
              seg.sum +
              calcMaxRemainingSum(
                uniqueValues,
                remainingCounts,
                seg.remainingEmpty,
              );
            if (!hasValidLineSumInRange(minBound, maxBound)) {
              feasible = false;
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
  };

  /**
   * パラドックス（合計 0 ラインの消滅・圧縮）を含む全解を再帰的に探索する。
   */
  const searchWithParadox = (
    board: TrackedBoardCell<string | null>[][],
    basePlacements: NumericPlacementMap,
    usedParadox: boolean,
    paradoxOriginKeys: ReadonlySet<string>,
    totalRemainingTiles: number,
  ): void => {
    if (truncated) {
      return;
    }

    const currentGrid = toGrid(board);

    // 盤面全消滅による特殊クリア
    if (usedParadox && countNonWallCells(currentGrid) === 0) {
      recordSolution(
        { ...basePlacements },
        true,
        Array.from(paradoxOriginKeys),
        true,
      );
      return;
    }

    // 1. まず追加パラドックスなしでクリアできる通常／終端解を探索
    searchDirectClear(
      board,
      basePlacements,
      usedParadox,
      paradoxOriginKeys,
      totalRemainingTiles,
    );
    if (truncated) {
      return;
    }

    // 2. この盤面のいずれかの対象ラインを合計 0 にしてパラドックスを起こす分岐を探索
    const segments: LineSegment[] = extractSegments(currentGrid);

    for (const segment of segments) {
      if (truncated) {
        return;
      }

      let fixedSum = 0;
      const segEmptyCoords: {
        readonly row: number;
        readonly col: number;
        readonly originKey: string;
      }[] = [];
      let validSegment = true;

      for (const { row, col } of segment.cells) {
        const entry = board[row][col];
        if (isEmptyCell(entry.cell)) {
          segEmptyCoords.push({
            row,
            col,
            originKey: entry.meta ?? toCellKey(row, col),
          });
        } else {
          const fixedValue = getFixedCellNumber(entry.cell);
          if (fixedValue === null) {
            validSegment = false;
            break;
          }
          fixedSum += fixedValue;
        }
      }

      if (!validSegment || segEmptyCoords.length === 0) {
        continue;
      }
      if (segEmptyCoords.length > totalRemainingTiles) {
        continue;
      }

      // このラインで合計 0 に到達可能か O(uniqueValues) で事前枝刈り
      const minZeroCheck =
        fixedSum +
        calcMinRemainingSum(
          uniqueValues,
          remainingCounts,
          segEmptyCoords.length,
        );
      const maxZeroCheck =
        fixedSum +
        calcMaxRemainingSum(
          uniqueValues,
          remainingCounts,
          segEmptyCoords.length,
        );
      if (0 < minZeroCheck || 0 > maxZeroCheck) {
        continue;
      }

      const assigned = new Array<number>(segEmptyCoords.length).fill(0);

      const fillZeroSegment = (idx: number, currentSum: number): void => {
        if (truncated) {
          return;
        }

        const remainingNeed = segEmptyCoords.length - idx;
        if (remainingNeed === 0) {
          if (currentSum !== 0) {
            return;
          }

          // 割り当てた値を盤面へ仮固定し、同時・連鎖パラドックスを含めて圧縮する
          const nextBoard: TrackedBoardCell<string | null>[][] = board.map(
            (rowCells) => rowCells.map((item) => ({ ...item })),
          );
          const nextPlacements: Record<string, number> = { ...basePlacements };

          for (let i = 0; i < segEmptyCoords.length; i++) {
            const coord = segEmptyCoords[i];
            nextBoard[coord.row][coord.col] = {
              cell: assigned[i],
              meta: coord.originKey,
            };
            nextPlacements[coord.originKey] = assigned[i];
          }

          const cascaded = resolveCascadeParadox(nextBoard);
          if (!cascaded.triggered) {
            return;
          }

          const nextParadoxKeys = new Set(paradoxOriginKeys);
          for (const key of cascaded.paradoxOriginKeys) {
            nextParadoxKeys.add(key);
          }

          searchWithParadox(
            cascaded.board,
            nextPlacements,
            true,
            nextParadoxKeys,
            totalRemainingTiles - segEmptyCoords.length,
          );
          return;
        }

        for (let u = 0; u < uniqueValues.length; u++) {
          if (remainingCounts[u] === 0) {
            continue;
          }
          const value = uniqueValues[u];
          remainingCounts[u] -= 1;
          assigned[idx] = value;

          const nextSum = currentSum + value;
          const nextNeed = remainingNeed - 1;
          const minPossible =
            nextNeed === 0
              ? nextSum
              : nextSum +
                calcMinRemainingSum(uniqueValues, remainingCounts, nextNeed);
          const maxPossible =
            nextNeed === 0
              ? nextSum
              : nextSum +
                calcMaxRemainingSum(uniqueValues, remainingCounts, nextNeed);

          if (minPossible <= 0 && maxPossible >= 0) {
            fillZeroSegment(idx + 1, nextSum);
          }

          remainingCounts[u] += 1;

          if (truncated) {
            return;
          }
        }
      };

      fillZeroSegment(0, fixedSum);
    }
  };

  // 初期盤面自体に固定数字のみの合計 0 ラインがある場合は先に処理
  const initialCascade = resolveCascadeParadox(initialBoard);
  const initialParadoxKeys = new Set(initialCascade.paradoxOriginKeys);

  searchWithParadox(
    initialCascade.board,
    {},
    initialCascade.triggered,
    initialParadoxKeys,
    numericTiles.length,
  );

  return {
    hasSolution: solutionCount > 0,
    solutionCount,
    isUnique: solutionCount === 1 && !truncated,
    solutions,
    solutionDetails,
    hasParadoxSolution: paradoxSolutionCount > 0,
    requiresParadox: solutionCount > 0 && normalSolutionCount === 0,
    truncated,
  };
}

/** StageDefinition をそのまま自動ソルバーで解く便利関数 */
export function solveStage(
  stage: StageDefinition,
  options: SolveOptions = {},
): SolveResult {
  return solvePuzzle(stage.grid, stage.tiles, options);
}
