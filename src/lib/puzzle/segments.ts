import type { CellInput } from '@/types/puzzle';
import { isWallCell } from './cells';
import type { CellCoord, LineSegment } from './types';

/**
 * 盤面から「壁（'.'）で区切られた長さ2以上の連続する縦・横のライン」を自動抽出する。
 * 単発の1マスや飛び地は対象外とする。
 */
export function extractSegments(
  grid: readonly (readonly CellInput[])[],
): LineSegment[] {
  const segments: LineSegment[] = [];
  const rowCount = grid.length;
  if (rowCount === 0) {
    return segments;
  }

  let maxColCount = 0;
  for (const row of grid) {
    if (row.length > maxColCount) {
      maxColCount = row.length;
    }
  }
  if (maxColCount === 0) {
    return segments;
  }

  // 横方向の連続ラインを抽出
  for (let row = 0; row < rowCount; row++) {
    const rowCells = grid[row];
    let current: CellCoord[] = [];

    for (let col = 0; col < rowCells.length; col++) {
      if (isWallCell(rowCells[col])) {
        if (current.length >= 2) {
          segments.push({ direction: 'horizontal', cells: current });
        }
        current = [];
      } else {
        current.push({ row, col });
      }
    }

    if (current.length >= 2) {
      segments.push({ direction: 'horizontal', cells: current });
    }
  }

  // 縦方向の連続ラインを抽出
  for (let col = 0; col < maxColCount; col++) {
    let current: CellCoord[] = [];

    for (let row = 0; row < rowCount; row++) {
      const rowCells = grid[row];
      const cell: CellInput = col < rowCells.length ? rowCells[col] : '.';

      if (isWallCell(cell)) {
        if (current.length >= 2) {
          segments.push({ direction: 'vertical', cells: current });
        }
        current = [];
      } else {
        current.push({ row, col });
      }
    }

    if (current.length >= 2) {
      segments.push({ direction: 'vertical', cells: current });
    }
  }

  return segments;
}
