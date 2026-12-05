import type { CellInput, TileInput } from '@/types/puzzle';
import { isSpecialCell, isSpecialTile } from '@/lib/puzzle/cells';

export const DRAG_MIME_TYPE = 'application/x-tenten-tile';

export type TileDragPayload =
  | { readonly source: 'tray'; readonly tileId: string }
  | { readonly source: 'cell'; readonly cellKey: string; readonly tileId: string };

export function writeDragPayload(
  dataTransfer: DataTransfer,
  payload: TileDragPayload,
): void {
  const serialized = JSON.stringify(payload);
  dataTransfer.setData(DRAG_MIME_TYPE, serialized);
  dataTransfer.setData('text/plain', serialized);
  dataTransfer.effectAllowed = 'move';
}

export function readDragPayload(
  dataTransfer: DataTransfer,
): TileDragPayload | null {
  const raw =
    dataTransfer.getData(DRAG_MIME_TYPE) || dataTransfer.getData('text/plain');
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if (record.source === 'tray' && typeof record.tileId === 'string') {
      return { source: 'tray', tileId: record.tileId };
    }
    if (
      record.source === 'cell' &&
      typeof record.cellKey === 'string' &&
      typeof record.tileId === 'string'
    ) {
      return {
        source: 'cell',
        cellKey: record.cellKey,
        tileId: record.tileId,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function formatTileLabel(tile: TileInput): string {
  if (typeof tile === 'number') {
    return String(tile === 0 ? 0 : tile);
  }
  if (isSpecialTile(tile)) {
    if (tile.label !== undefined) {
      return tile.label;
    }
    if (tile.value !== undefined) {
      return String(tile.value);
    }
  }
  return '?';
}

export function formatFixedCellLabel(cell: CellInput): string {
  if (typeof cell === 'number') {
    return String(cell === 0 ? 0 : cell);
  }
  if (isSpecialCell(cell) && cell.value !== undefined) {
    return String(cell.value);
  }
  return '';
}

export function getValueFontClass(text: string): string {
  if (text.length >= 4) {
    return 'text-base sm:text-lg';
  }
  if (text.length === 3) {
    return 'text-xl sm:text-2xl';
  }
  return 'text-2xl sm:text-[1.75rem]';
}
