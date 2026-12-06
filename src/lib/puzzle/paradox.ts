import type { CellInput, TileInput } from '@/types/puzzle';
import {
  getFixedCellNumber,
  getTileNumber,
  isEmptyCell,
  isWallCell,
  toCellKey,
} from './cells';
import { extractSegments } from './segments';
import type { LineSegment, TilePlacementMap } from './types';
import { evaluateLines } from './validator';

/** 盤面圧縮処理で扱うセル＋任意メタデータ（配置タイルIDや元座標キーなど） */
export interface TrackedBoardCell<TMeta = undefined> {
  readonly cell: CellInput;
  readonly meta: TMeta;
}

/**
 * 現在の盤面と配置状態から、パラドックス発生条件
 * （壁で区切られた長さ2以上の縦・横ラインの全マスが埋まり、合計がちょうど 0）
 * を満たすセグメント一覧を抽出する。
 */
export function findParadoxSegments(
  grid: readonly (readonly CellInput[])[],
  placements: TilePlacementMap,
): LineSegment[] {
  const evaluations = evaluateLines(grid, placements);
  return evaluations
    .filter((line) => line.isComplete && line.sum === 0)
    .map((line) => line.segment);
}

/** セグメント群に含まれるすべてのセル座標キーを一意に抽出する */
export function collectSegmentCellKeys(
  segments: readonly LineSegment[],
): string[] {
  const keys = new Set<string>();
  for (const segment of segments) {
    for (const { row, col } of segment.cells) {
      keys.add(toCellKey(row, col));
    }
  }
  return Array.from(keys);
}

/** 盤面内に壁（'.'）以外の有効セルが何個あるか数える */
export function countNonWallCells(
  grid: readonly (readonly CellInput[])[],
): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (!isWallCell(cell)) {
        count += 1;
      }
    }
  }
  return count;
}

/** 全セルが壁（'.'）のみの行・列を取り除き、盤面を最小の矩形にトリミングする */
function trimEmptyRowsAndCols<TMeta>(
  matrix: readonly (readonly TrackedBoardCell<TMeta>[])[],
): TrackedBoardCell<TMeta>[][] {
  if (matrix.length === 0) {
    return [];
  }

  const nonEmptyRows = matrix.filter((row) =>
    row.some((entry) => !isWallCell(entry.cell)),
  );
  if (nonEmptyRows.length === 0) {
    return [];
  }

  const colCount = nonEmptyRows.reduce((max, row) => Math.max(max, row.length), 0);
  const keptCols: number[] = [];

  for (let col = 0; col < colCount; col++) {
    const hasNonWall = nonEmptyRows.some(
      (row) => col < row.length && !isWallCell(row[col].cell),
    );
    if (hasNonWall) {
      keptCols.push(col);
    }
  }

  if (keptCols.length === 0) {
    return [];
  }

  return nonEmptyRows.map((row) => keptCols.map((col) => row[col]));
}

export interface CollapseResult<TMeta> {
  readonly board: TrackedBoardCell<TMeta>[][];
  readonly removedMetas: readonly TMeta[];
}

/**
 * パラドックスが発生したラインを盤面から消し、
 * 横ライン消滅時は上下の行をくっつけ（対象列を上に詰める）、
 * 縦ライン消滅時は左右の列をくっつける（対象行を左に詰める）。
 * 壁のみになった空行・空列は自動で取り除く。
 */
export function collapseParadoxBoard<TMeta>(
  board: readonly (readonly TrackedBoardCell<TMeta>[])[],
  paradoxSegments: readonly LineSegment[],
  createWallMeta: () => TMeta,
): CollapseResult<TMeta> {
  if (board.length === 0 || paradoxSegments.length === 0) {
    return {
      board: board.map((row) => [...row]),
      removedMetas: [],
    };
  }

  const rowCount = board.length;
  const colCount = board.reduce((max, row) => Math.max(max, row.length), 0);

  const horizontalRemoved = new Set<string>();
  const verticalRemoved = new Set<string>();

  for (const segment of paradoxSegments) {
    const targetSet =
      segment.direction === 'horizontal' ? horizontalRemoved : verticalRemoved;
    for (const { row, col } of segment.cells) {
      targetSet.add(toCellKey(row, col));
    }
  }

  const removedMetas: TMeta[] = [];
  const recordedKeys = new Set<string>();

  interface TaggedCell {
    readonly entry: TrackedBoardCell<TMeta>;
    readonly removeHorizontal: boolean;
    readonly removeVertical: boolean;
  }

  const makeWallTagged = (): TaggedCell => ({
    entry: { cell: '.', meta: createWallMeta() },
    removeHorizontal: false,
    removeVertical: false,
  });

  const tagged: TaggedCell[][] = Array.from({ length: rowCount }, (_, r) =>
    Array.from({ length: colCount }, (_, c) => {
      const key = toCellKey(r, c);
      const entry =
        c < board[r].length
          ? board[r][c]
          : { cell: '.' as CellInput, meta: createWallMeta() };
      const removeHorizontal = horizontalRemoved.has(key);
      const removeVertical = verticalRemoved.has(key);

      if ((removeHorizontal || removeVertical) && !recordedKeys.has(key)) {
        recordedKeys.add(key);
        removedMetas.push(entry.meta);
      }

      return { entry, removeHorizontal, removeVertical };
    }),
  );

  // ステップ1: 横ライン消滅 — 該当セルを各列から抜き、上下の行をくっつける
  const afterHorizontal: TaggedCell[][] = Array.from(
    { length: rowCount },
    () => new Array<TaggedCell>(colCount),
  );

  for (let col = 0; col < colCount; col++) {
    let writeRow = 0;
    for (let row = 0; row < rowCount; row++) {
      const item = tagged[row][col];
      if (!item.removeHorizontal) {
        afterHorizontal[writeRow][col] = item;
        writeRow += 1;
      }
    }
    while (writeRow < rowCount) {
      afterHorizontal[writeRow][col] = makeWallTagged();
      writeRow += 1;
    }
  }

  // ステップ2: 縦ライン消滅 — 該当セルを各行から抜き、左右の列をくっつける
  const afterVertical: TrackedBoardCell<TMeta>[][] = Array.from(
    { length: rowCount },
    (_, row) => {
      const nextRow: TrackedBoardCell<TMeta>[] = [];
      for (let col = 0; col < colCount; col++) {
        const item = afterHorizontal[row][col];
        if (!item.removeVertical) {
          nextRow.push(item.entry);
        }
      }
      while (nextRow.length < colCount) {
        nextRow.push({ cell: '.', meta: createWallMeta() });
      }
      return nextRow;
    },
  );

  const trimmed = trimEmptyRowsAndCols(afterVertical);

  return {
    board: trimmed,
    removedMetas,
  };
}

function calcSubMinSum(
  uniqueValues: readonly number[],
  counts: readonly number[],
  startIndex: number,
  k: number,
): number {
  let need = k;
  let total = 0;
  for (let i = startIndex; i < uniqueValues.length && need > 0; i++) {
    const take = counts[i] < need ? counts[i] : need;
    total += uniqueValues[i] * take;
    need -= take;
  }
  return total;
}

function calcSubMaxSum(
  uniqueValues: readonly number[],
  counts: readonly number[],
  startIndex: number,
  k: number,
): number {
  let need = k;
  let total = 0;
  for (let i = uniqueValues.length - 1; i >= startIndex && need > 0; i--) {
    const take = counts[i] < need ? counts[i] : need;
    total += uniqueValues[i] * take;
    need -= take;
  }
  return total;
}

function canChooseExactSum(
  uniqueValues: readonly number[],
  counts: readonly number[],
  suffixTotals: readonly number[],
  index: number,
  remainingNeed: number,
  targetSum: number,
): boolean {
  if (remainingNeed === 0) {
    return targetSum === 0;
  }
  if (index >= uniqueValues.length || suffixTotals[index] < remainingNeed) {
    return false;
  }

  const minSum = calcSubMinSum(uniqueValues, counts, index, remainingNeed);
  if (targetSum < minSum) {
    return false;
  }
  const maxSum = calcSubMaxSum(uniqueValues, counts, index, remainingNeed);
  if (targetSum > maxSum) {
    return false;
  }

  const maxTake = Math.min(counts[index], remainingNeed);
  const value = uniqueValues[index];

  for (let take = maxTake; take >= 0; take--) {
    if (
      canChooseExactSum(
        uniqueValues,
        counts,
        suffixTotals,
        index + 1,
        remainingNeed - take,
        targetSum - value * take,
      )
    ) {
      return true;
    }
  }

  return false;
}

/**
 * 解で使用するかどうかに関わらず、与えられた盤面とタイルリストの組み合わせで
 * 理論上パラドックス（いずれかの対象ラインの合計をちょうど 0 にすること）を
 * 起こすことが可能かどうかを判定する。
 */
export function canTriggerParadox(
  grid: readonly (readonly CellInput[])[],
  tiles: readonly TileInput[],
): boolean {
  const segments = extractSegments(grid);
  if (segments.length === 0) {
    return false;
  }

  const numericTiles: number[] = [];
  for (const tile of tiles) {
    const value = getTileNumber(tile);
    if (value !== null) {
      numericTiles.push(value);
    }
  }

  numericTiles.sort((a, b) => a - b);
  const uniqueValues: number[] = [];
  const counts: number[] = [];

  for (const value of numericTiles) {
    if (
      uniqueValues.length > 0 &&
      uniqueValues[uniqueValues.length - 1] === value
    ) {
      counts[counts.length - 1] += 1;
    } else {
      uniqueValues.push(value);
      counts.push(1);
    }
  }

  const suffixTotals = new Array<number>(uniqueValues.length + 1).fill(0);
  for (let i = uniqueValues.length - 1; i >= 0; i--) {
    suffixTotals[i] = suffixTotals[i + 1] + counts[i];
  }

  for (const segment of segments) {
    let fixedSum = 0;
    let emptyCount = 0;
    let hasUnknownCell = false;

    for (const { row, col } of segment.cells) {
      const cell = grid[row][col];
      if (isEmptyCell(cell)) {
        emptyCount += 1;
      } else {
        const fixedValue = getFixedCellNumber(cell);
        if (fixedValue === null) {
          hasUnknownCell = true;
          break;
        }
        fixedSum += fixedValue;
      }
    }

    if (hasUnknownCell) {
      continue;
    }

    if (emptyCount === 0) {
      if (fixedSum === 0) {
        return true;
      }
      continue;
    }

    if (emptyCount > numericTiles.length) {
      continue;
    }

    if (
      canChooseExactSum(uniqueValues, counts, suffixTotals, 0, emptyCount, -fixedSum)
    ) {
      return true;
    }
  }

  return false;
}
