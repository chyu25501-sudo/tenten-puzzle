'use client';

import { useState, type DragEvent } from 'react';
import type { TileInstance } from '@/lib/puzzle/gameState';
import {
  formatTileLabel,
  getValueFontClass,
  readDragPayload,
  writeDragPayload,
} from './dragPayload';

interface TileTrayProps {
  readonly tiles: readonly TileInstance[];
  readonly usedTileIds: ReadonlySet<string>;
  readonly selectedTileId: string | null;
  readonly onSelectTile: (tileId: string) => void;
  readonly onDropCellTileToTray: (fromCellKey: string) => void;
}

export function TileTray({
  tiles,
  usedTileIds,
  selectedTileId,
  onSelectTile,
  onDropCellTileToTray,
}: TileTrayProps) {
  const [isTrayDragOver, setIsTrayDragOver] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!isTrayDragOver) {
      setIsTrayDragOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsTrayDragOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsTrayDragOver(false);

    const payload = readDragPayload(event.dataTransfer);
    if (payload?.source === 'cell') {
      onDropCellTileToTray(payload.cellKey);
    }
  };

  return (
    <section
      aria-label="数字タイル一覧"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full rounded-xl px-4 py-5 transition-all duration-200 sm:px-6 sm:py-6 ${
        isTrayDragOver
          ? 'bg-[#d6bc84]/8 ring-1 ring-[#d6bc84]/45'
          : 'bg-transparent'
      }`}
    >
      <div className="hairline-divider mb-6 w-full" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
        {tiles.map((tile) => {
          const isUsed = usedTileIds.has(tile.id);
          const isSelected = selectedTileId === tile.id;
          const label = formatTileLabel(tile.value);

          if (isUsed) {
            return (
              <div
                key={tile.id}
                aria-hidden="true"
                className={`slot-recessed font-display flex h-14 w-14 select-none items-center justify-center rounded-lg border border-[#e2dfd5]/10 tabular-nums text-[#8a94a6]/25 sm:h-16 sm:w-16 ${getValueFontClass(label)}`}
              >
                {label}
              </div>
            );
          }

          return (
            <button
              key={tile.id}
              type="button"
              draggable
              aria-pressed={isSelected}
              aria-label={`数字タイル ${label}`}
              onClick={() => onSelectTile(tile.id)}
              onDragStart={(event) => {
                writeDragPayload(event.dataTransfer, {
                  source: 'tray',
                  tileId: tile.id,
                });
              }}
              className={`font-display flex h-14 w-14 cursor-grab select-none items-center justify-center rounded-lg border font-semibold tabular-nums tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1d38] active:cursor-grabbing sm:h-16 sm:w-16 ${getValueFontClass(label)} ${
                isSelected
                  ? 'ivory-tile-selected -translate-y-1.5 border-[#d6bc84]'
                  : 'ivory-tile border-[#f5f0e4]/55 hover:-translate-y-0.5'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
