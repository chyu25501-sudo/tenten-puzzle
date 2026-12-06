'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpDown, Plus, Trash2, X } from 'lucide-react';
import { parseTileNumbersInput } from '@/lib/puzzle/stageCodeFormatter';

interface EditorTileListProps {
  readonly tiles: readonly number[];
  readonly emptyCellCount: number;
  readonly onAddTiles: (values: readonly number[]) => void;
  readonly onRemoveTileAt: (index: number) => void;
  readonly onSortTiles: () => void;
  readonly onClearTiles: () => void;
}

export function EditorTileList({
  tiles,
  emptyCellCount,
  onAddTiles,
  onRemoveTileAt,
  onSortTiles,
  onClearTiles,
}: EditorTileListProps) {
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const isSufficient = tiles.length >= emptyCellCount;
  const diff = tiles.length - emptyCellCount;
  const countLabel =
    diff > 0
      ? `${tiles.length} / 空きマス ${emptyCellCount}（余剰 ${diff}）`
      : diff < 0
        ? `${tiles.length} / 空きマス ${emptyCellCount}（不足 ${-diff}）`
        : `${tiles.length} / 空きマス ${emptyCellCount}`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseTileNumbersInput(inputValue);
    if (parsed === null) {
      setInputError('整数のみ入力してください（例: -5, 2, 17）');
      return;
    }
    if (parsed.length === 0) {
      return;
    }
    onAddTiles(parsed);
    setInputValue('');
    setInputError(null);
  };

  return (
    <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
            数字タイルリスト
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
              isSufficient
                ? 'bg-[#d6bc84]/16 text-[#e8cf95]'
                : 'bg-[#c48d72]/20 text-[#efb295]'
            }`}
          >
            {countLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSortTiles}
            disabled={tiles.length < 2}
            className="inline-flex items-center gap-1 rounded-md border border-[#e2dfd5]/14 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#c4cfdf] hover:bg-white/[0.08] disabled:opacity-30"
          >
            <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
            <span>昇順</span>
          </button>
          <button
            type="button"
            onClick={onClearTiles}
            disabled={tiles.length === 0}
            className="inline-flex items-center gap-1 rounded-md border border-[#e2dfd5]/14 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#c4cfdf] hover:bg-white/[0.08] disabled:opacity-30"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>全削除</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value);
            if (inputError !== null) {
              setInputError(null);
            }
          }}
          placeholder="数字を追加（例: 3 または -5, -2, 17）"
          aria-label="追加する数字タイル"
          className="flex-1 rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-3 py-2 text-sm text-[#f0ede4] placeholder:text-[#7f8fa8] focus:border-[#d6bc84] focus:outline-none"
        />
        <button
          type="submit"
          className="ivory-tile inline-flex items-center gap-1.5 rounded-lg border border-[#f5f0e4]/60 px-4 py-2 text-xs font-semibold tracking-wider transition-transform hover:-translate-y-0.5"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>追加</span>
        </button>
      </form>

      {inputError !== null && (
        <p className="mt-2 text-xs text-[#efb295]">{inputError}</p>
      )}

      <div className="mt-4 flex min-h-14 flex-wrap items-center gap-2.5 rounded-lg border border-[#e2dfd5]/10 bg-[#091224]/50 p-3">
        {tiles.length === 0 ? (
          <span className="text-xs text-[#7f8fa8]">
            数字タイルがまだ登録されていません
          </span>
        ) : (
          tiles.map((value, index) => (
            <button
              key={`${index}-${value}`}
              type="button"
              onClick={() => onRemoveTileAt(index)}
              aria-label={`数字 ${value} を削除`}
              title="クリックで削除"
              className="ivory-tile font-display group inline-flex items-center gap-1.5 rounded-lg border border-[#f5f0e4]/60 px-3 py-1.5 text-base font-semibold tabular-nums transition-transform hover:-translate-y-0.5"
            >
              <span>{value}</span>
              <X
                className="h-3.5 w-3.5 text-[#141923]/45 transition-colors group-hover:text-[#141923]"
                aria-hidden="true"
              />
            </button>
          ))
        )}
      </div>
    </section>
  );
}
