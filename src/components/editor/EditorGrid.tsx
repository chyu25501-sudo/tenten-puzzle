'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { isEmptyCell, isWallCell, toCellKey } from '@/lib/puzzle/cells';
import type { NumericPlacementMap } from '@/lib/puzzle/types';
import type { CellInput } from '@/types/puzzle';

export type EditorTool = 'empty' | 'wall' | 'number';

interface EditorGridProps {
  readonly grid: CellInput[][];
  readonly activeTool: EditorTool;
  readonly previewSolution: NumericPlacementMap | null;
  readonly previewParadoxCellKeySet: ReadonlySet<string>;
  readonly onChangeTool: (tool: EditorTool) => void;
  readonly onResize: (nextRows: number, nextCols: number) => void;
  readonly onUpdateCell: (row: number, col: number, nextCell: CellInput) => void;
}

const MIN_GRID_SIZE = 1;
const MAX_GRID_SIZE = 8;

export function EditorGrid({
  grid,
  activeTool,
  previewSolution,
  previewParadoxCellKeySet,
  onChangeTool,
  onResize,
  onUpdateCell,
}: EditorGridProps) {
  const [draftInputs, setDraftInputs] = useState<Readonly<Record<string, string>>>({});
  const rowCount = grid.length;
  const colCount = grid[0]?.length ?? 0;

  const clearDraft = (key: string) => {
    setDraftInputs((prev) => {
      if (!(key in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleCellClick = (row: number, col: number) => {
    const key = toCellKey(row, col);
    if (activeTool === 'wall') {
      clearDraft(key);
      onUpdateCell(row, col, '.');
      return;
    }
    if (activeTool === 'empty') {
      clearDraft(key);
      onUpdateCell(row, col, '_');
    }
  };

  const handleNumberInputChange = (row: number, col: number, raw: string) => {
    const key = toCellKey(row, col);
    setDraftInputs((prev) => ({ ...prev, [key]: raw }));

    const trimmed = raw.trim();
    if (trimmed === '') {
      onUpdateCell(row, col, '_');
      return;
    }
    if (trimmed === '.') {
      clearDraft(key);
      onUpdateCell(row, col, '.');
      return;
    }
    if (/^[+-]?\d+$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (Number.isSafeInteger(parsed)) {
        onUpdateCell(row, col, parsed === 0 ? 0 : parsed);
      }
    }
  };

  const handleNumberInputBlur = (row: number, col: number) => {
    clearDraft(toCellKey(row, col));
  };

  const toolItems: readonly { readonly id: EditorTool; readonly label: string }[] = [
    { id: 'empty', label: '空きマス (_)' },
    { id: 'wall', label: '壁 (.)' },
    { id: 'number', label: '固定数字' },
  ];

  return (
    <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="編集ツール">
          {toolItems.map((tool) => {
            const isSelected = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onChangeTool(tool.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium tracking-wider transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] ${
                  isSelected
                    ? 'ivory-tile border border-[#f5f0e4]/60'
                    : 'border border-[#e2dfd5]/16 bg-white/[0.03] text-[#c4cfdf] hover:bg-white/[0.08]'
                }`}
              >
                {tool.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs text-[#b8c4d9]">
          <div className="flex items-center gap-1.5">
            <span>行</span>
            <button
              type="button"
              onClick={() => onResize(Math.max(MIN_GRID_SIZE, rowCount - 1), colCount)}
              disabled={rowCount <= MIN_GRID_SIZE}
              aria-label="行を減らす"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e2dfd5]/16 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-30"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-5 text-center font-display text-sm tabular-nums text-[#f0ede4]">
              {rowCount}
            </span>
            <button
              type="button"
              onClick={() => onResize(Math.min(MAX_GRID_SIZE, rowCount + 1), colCount)}
              disabled={rowCount >= MAX_GRID_SIZE}
              aria-label="行を増やす"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e2dfd5]/16 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-30"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span>列</span>
            <button
              type="button"
              onClick={() => onResize(rowCount, Math.max(MIN_GRID_SIZE, colCount - 1))}
              disabled={colCount <= MIN_GRID_SIZE}
              aria-label="列を減らす"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e2dfd5]/16 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-30"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-5 text-center font-display text-sm tabular-nums text-[#f0ede4]">
              {colCount}
            </span>
            <button
              type="button"
              onClick={() => onResize(rowCount, Math.min(MAX_GRID_SIZE, colCount + 1))}
              disabled={colCount >= MAX_GRID_SIZE}
              aria-label="列を増やす"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e2dfd5]/16 bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-30"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-5 flex justify-center overflow-x-auto py-2">
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
          }}
        >
          {grid.map((row, rowIndex) =>
            row.map((cell, colIndex) => {
              const key = toCellKey(rowIndex, colIndex);
              const isWall = isWallCell(cell);
              const isEmpty = isEmptyCell(cell);
              const previewVal =
                isEmpty && previewSolution !== null
                  ? previewSolution[key]
                  : undefined;
              const isParadoxPreviewCell =
                previewSolution !== null && previewParadoxCellKeySet.has(key);

              if (activeTool === 'number') {
                const displayValue =
                  key in draftInputs
                    ? draftInputs[key]
                    : typeof cell === 'number'
                      ? String(cell)
                      : '';

                return (
                  <input
                    key={key}
                    type="text"
                    inputMode="numeric"
                    value={displayValue}
                    placeholder={
                      isWall
                        ? '.'
                        : previewVal !== undefined
                          ? String(previewVal)
                          : '_'
                    }
                    aria-label={`マス (${rowIndex + 1}行 ${colIndex + 1}列)`}
                    onChange={(event) =>
                      handleNumberInputChange(rowIndex, colIndex, event.target.value)
                    }
                    onBlur={() => handleNumberInputBlur(rowIndex, colIndex)}
                    className={`font-display h-14 w-14 rounded-lg border text-center text-xl tabular-nums transition-colors focus:border-[#d6bc84] focus:outline-none focus:ring-1 focus:ring-[#d6bc84] sm:h-16 sm:w-16 ${
                      typeof cell === 'number'
                        ? 'stone-cell border-[#e6e0d2]/30 text-[#f0ece2]'
                        : isWall
                          ? 'border-dashed border-[#e2dfd5]/14 bg-[#091224]/70 text-[#8a94a6] placeholder:text-[#8a94a6]/45'
                          : 'slot-empty border-[#d5e0f2]/40 text-[#f0ece2] placeholder:text-[#e8cf95]/70'
                    } ${isParadoxPreviewCell ? 'editor-paradox-ring' : ''}`}
                  />
                );
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                  aria-label={`マス (${rowIndex + 1}行 ${colIndex + 1}列)`}
                  className={`font-display relative flex h-14 w-14 items-center justify-center rounded-lg border text-xl tabular-nums transition-all hover:border-[#d6bc84]/80 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] sm:h-16 sm:w-16 ${
                    isWall
                      ? 'border-dashed border-[#e2dfd5]/12 bg-[#091224]/55 text-[#8a94a6]/40'
                      : isEmpty
                        ? 'slot-empty border-[#d5e0f2]/40 text-[#e8cf95]'
                        : 'stone-cell border-[#e6e0d2]/28 text-[#f0ece2]'
                  } ${isParadoxPreviewCell ? 'editor-paradox-ring' : ''}`}
                >
                  {isWall ? (
                    <span className="text-xs">.</span>
                  ) : isEmpty ? (
                    previewVal !== undefined ? (
                      <span
                        className={`text-lg font-semibold ${
                          isParadoxPreviewCell ? 'text-red-200' : 'text-[#e8cf95]'
                        }`}
                      >
                        {previewVal}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rotate-45 bg-[#d5e0f2]/50"
                      />
                    )
                  ) : typeof cell === 'number' ? (
                    cell
                  ) : (
                    '?'
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>

      <p className="mt-3 text-center text-[11px] text-[#8f9fb8]">
        {activeTool === 'number'
          ? 'マスに直接整数（例: 12, -5）を入力できます。空欄で空きマス、「.」で壁になります。'
          : 'マスをクリックして選択中のツールで塗り替えます。'}
      </p>
    </section>
  );
}
