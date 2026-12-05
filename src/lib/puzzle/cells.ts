import type { CellInput, SpecialCell, SpecialTile, TileInput } from '@/types/puzzle';
import type { CellCoord } from './types';

/** 座標からマップ用キー文字列を生成する */
export function toCellKey(row: number, col: number): string {
  return `${row},${col}`;
}

/** キー文字列から座標を復元する（不正な形式の場合は null） */
export function parseCellKey(key: string): CellCoord | null {
  const parts = key.split(',');
  if (parts.length !== 2) {
    return null;
  }
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || col < 0) {
    return null;
  }
  if (toCellKey(row, col) !== key) {
    return null;
  }
  return { row, col };
}

/** 壁マス（'.'）かどうか */
export function isWallCell(cell: CellInput): boolean {
  return cell === '.';
}

/** プレイヤーがタイルを配置できる空きマス（'_'）かどうか */
export function isEmptyCell(cell: CellInput): boolean {
  return cell === '_';
}

/** 特殊マスオブジェクトかどうか */
export function isSpecialCell(cell: CellInput): cell is SpecialCell {
  return typeof cell === 'object' && cell !== null;
}

/** 特殊タイルオブジェクトかどうか */
export function isSpecialTile(tile: TileInput): tile is SpecialTile {
  return typeof tile === 'object' && tile !== null;
}

/** -0 を 0 に正規化する */
export function normalizeNumber(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * 盤面セル自体が持つ固定数値を取得する
 * 壁・空きマス・数値を持たない特殊マスの場合は null を返す。
 */
export function getFixedCellNumber(cell: CellInput): number | null {
  if (typeof cell === 'number') {
    return normalizeNumber(cell);
  }
  if (isSpecialCell(cell) && typeof cell.value === 'number') {
    return normalizeNumber(cell.value);
  }
  return null;
}

/**
 * タイルが持つ数値を取得する
 * 数値を持たない特殊タイルの場合は null を返す。
 */
export function getTileNumber(tile: TileInput): number | null {
  if (typeof tile === 'number') {
    return normalizeNumber(tile);
  }
  if (isSpecialTile(tile) && typeof tile.value === 'number') {
    return normalizeNumber(tile.value);
  }
  return null;
}

/** タイルを等価比較用の正規化キーに変換する */
export function serializeTileKey(tile: TileInput): string {
  if (typeof tile === 'number') {
    return `n:${normalizeNumber(tile)}`;
  }
  const sortedParams = tile.params
    ? Object.keys(tile.params)
        .sort()
        .map((k) => `${k}=${String(tile.params?.[k])}`)
        .join('&')
    : '';
  const val = typeof tile.value === 'number' ? String(normalizeNumber(tile.value)) : '';
  return `s:${tile.kind}:${val}:${tile.label ?? ''}:${sortedParams}`;
}
