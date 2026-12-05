'use client';

import { useState, type DragEvent } from 'react';
import { isEmptyCell, isWallCell, toCellKey } from '@/lib/puzzle/cells';
import type { PlacedTileIdMap, TileInstance } from '@/lib/puzzle/gameState';
import type { CellInput } from '@/types/puzzle';
import {
  formatFixedCellLabel,
  formatTileLabel,
  getValueFontClass,
  readDragPayload,
  writeDragPayload,
} from './dragPayload';

interface PuzzleBoardProps {
  readonly grid: readonly (readonly CellInput[])[];
  readonly placedTileIds: PlacedTileIdMap;
  readonly tileById: ReadonlyMap<string, TileInstance>;
  readonly selectedTileId: string | null;
  readonly isCleared: boolean;
  readonly isAllFilledIncorrect: boolean;
  readonly onTapCell: (cellKey: string) => void;
  readonly onDropTrayTile: (cellKey: string, tileId: string) => void;
  readonly onMoveCellTile: (fromCellKey: string, toCellKey: string) => void;
}

export function PuzzleBoard({
  grid,
  placedTileIds,
  tileById,
  selectedTileId,
  isCleared,
  isAllFilledIncorrect,
  onTapCell,
  onDropTrayTile,
  onMoveCellTile,
}: PuzzleBoardProps) {
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const rowCount = grid.length;
  const colCount = grid.reduce((max, row) => Math.max(max, row.length), 0);
  const isCompactBoard = Math.max(rowCount, colCount) >= 5;
  const cellSizeClass = isCompactBoard
    ? 'h-13 w-13 sm:h-16 sm:w-16'
    : 'h-16 w-16 sm:h-[4.75rem] sm:w-[4.75rem]';

  const handleDragOver = (event: DragEvent<HTMLButtonElement>, cellKey: string) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverKey !== cellKey) {
      setDragOverKey(cellKey);
    }
  };

  const handleDragLeave = (cellKey: string) => {
    if (dragOverKey === cellKey) {
      setDragOverKey(null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLButtonElement>, targetCellKey: string) => {
    event.preventDefault();
    setDragOverKey(null);

    const payload = readDragPayload(event.dataTransfer);
    if (!payload) {
      return;
    }

    if (payload.source === 'tray') {
      onDropTrayTile(targetCellKey, payload.tileId);
      return;
    }

    if (payload.source === 'cell') {
      onMoveCellTile(payload.cellKey, targetCellKey);
    }
  };

  const cornerColorClass = isCleared
    ? 'border-[#d6bc84]/80'
    : isAllFilledIncorrect
      ? 'border-[#c48d72]/65'
      : 'border-[#e2dfd5]/20';

  return (
    <div
      className={`relative px-7 py-7 transition-all duration-300 sm:px-9 sm:py-9 ${
        isAllFilledIncorrect ? 'animate-gentle-mismatch' : ''
      }`}
    >
      {/* 四隅の繊細な観測フレーム装飾 */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 h-4 w-4 border-l border-t transition-colors duration-300 ${cornerColorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 top-0 h-4 w-4 border-r border-t transition-colors duration-300 ${cornerColorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b border-l transition-colors duration-300 ${cornerColorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b border-r transition-colors duration-300 ${cornerColorClass}`}
      />

      <div
        className="grid gap-3 sm:gap-3.5"
        style={{
          gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
        }}
        role="grid"
        aria-label="パズル盤面"
      >
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const cellKey = toCellKey(rowIndex, colIndex);

            if (isWallCell(cell)) {
              return (
                <div
                  key={cellKey}
                  className={cellSizeClass}
                  aria-hidden="true"
                />
              );
            }

            if (!isEmptyCell(cell)) {
              const label = formatFixedCellLabel(cell);
              const clearDelayStyle = isCleared
                ? { animationDelay: `${(rowIndex + colIndex) * 90}ms` }
                : undefined;
              return (
                <div
                  key={cellKey}
                  role="gridcell"
                  aria-label={`固定数字 ${label}`}
                  style={clearDelayStyle}
                  className={`font-display flex select-none items-center justify-center rounded-lg border font-normal tabular-nums tracking-wide transition-colors duration-500 ${cellSizeClass} ${
                    isCleared
                      ? 'stone-cell-cleared border-[#e2cb96]/65 text-[#fbf4e2]'
                      : 'stone-cell border-[#e6e0d2]/24 text-[#f0ece2]'
                  } ${getValueFontClass(label)}`}
                >
                  {label}
                </div>
              );
            }

            const placedTileId = placedTileIds[cellKey];
            const placedTile =
              placedTileId !== undefined ? tileById.get(placedTileId) : undefined;
            const placedLabel =
              placedTile !== undefined ? formatTileLabel(placedTile.value) : null;

            const isDragOver = dragOverKey === cellKey;
            const isTargetHint = selectedTileId !== null;

            const baseCellClass = `font-display relative flex select-none items-center justify-center rounded-lg tabular-nums tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1d38] ${cellSizeClass}`;

            let stateClass: string;
            if (placedLabel !== null) {
              if (isCleared) {
                stateClass =
                  'ivory-tile-cleared cursor-pointer border border-[#d6bc84]/80 font-semibold';
              } else if (isDragOver) {
                stateClass =
                  'ivory-tile-selected scale-[1.04] cursor-grabbing border border-[#d6bc84] font-semibold';
              } else {
                stateClass =
                  'ivory-tile cursor-grab border border-[#f5f0e4]/60 font-semibold hover:-translate-y-0.5 active:translate-y-0 active:cursor-grabbing';
              }
            } else if (isDragOver) {
              stateClass =
                'slot-empty-active scale-[1.03] border border-[#e5cd95]';
            } else if (isTargetHint) {
              stateClass =
                'slot-empty cursor-pointer border border-[#d6bc84]/75 hover:border-[#e5cd95] hover:bg-[#d6bc84]/20';
            } else {
              stateClass =
                'slot-empty cursor-default border border-[#d5e0f2]/40';
            }

            const ariaLabel =
              placedLabel !== null
                ? `配置済みマス ${placedLabel}（タップで回収）`
                : '空きマス';

            const clearDelayStyle =
              isCleared && placedLabel !== null
                ? { animationDelay: `${(rowIndex + colIndex) * 90}ms` }
                : undefined;

            return (
              <button
                key={cellKey}
                type="button"
                role="gridcell"
                aria-label={ariaLabel}
                style={clearDelayStyle}
                draggable={placedTileId !== undefined}
                onClick={() => onTapCell(cellKey)}
                onDragStart={(event) => {
                  if (placedTileId === undefined) {
                    event.preventDefault();
                    return;
                  }
                  writeDragPayload(event.dataTransfer, {
                    source: 'cell',
                    cellKey,
                    tileId: placedTileId,
                  });
                }}
                onDragOver={(event) => handleDragOver(event, cellKey)}
                onDragLeave={() => handleDragLeave(cellKey)}
                onDrop={(event) => handleDrop(event, cellKey)}
                className={`${baseCellClass} ${stateClass} ${
                  placedLabel !== null ? getValueFontClass(placedLabel) : ''
                }`}
              >
                {placedLabel !== null ? (
                  placedLabel
                ) : (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rotate-45 transition-all duration-200 ${
                      isDragOver || isTargetHint
                        ? 'scale-125 bg-[#e5cd95]'
                        : 'bg-[#d5e0f2]/50'
                    }`}
                  />
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
