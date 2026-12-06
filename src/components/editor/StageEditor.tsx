'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  Sparkles,
} from 'lucide-react';
import { isEmptyCell } from '@/lib/puzzle/cells';
import { canTriggerParadox } from '@/lib/puzzle/paradox';
import { extractSegments } from '@/lib/puzzle/segments';
import { solvePuzzle } from '@/lib/puzzle/solver';
import { formatStageCode } from '@/lib/puzzle/stageCodeFormatter';
import type { CellInput, StageDefinition } from '@/types/puzzle';
import { EditorGrid, type EditorTool } from './EditorGrid';
import { EditorTileList } from './EditorTileList';

interface StageEditorProps {
  readonly existingStages: readonly StageDefinition[];
}

const SOLVER_MAX_SOLUTIONS = 100;
const SOLVER_COLLECT_LIMIT = 5;

function cloneGrid(grid: readonly (readonly CellInput[])[]): CellInput[][] {
  return grid.map((row) => [...row]);
}

function extractNumericTiles(stage: StageDefinition): number[] {
  return stage.tiles.filter((tile): tile is number => typeof tile === 'number');
}

function createBlankGrid(rows: number, cols: number): CellInput[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => '_' as CellInput),
  );
}

function parseStageNumberInput(raw: string): number | string {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return 1;
  }
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number(trimmed);
    if (Number.isSafeInteger(parsed)) {
      return parsed;
    }
  }
  return trimmed;
}

export function StageEditor({ existingStages }: StageEditorProps) {
  const defaultNextNumber = existingStages.length + 1;

  const [stageId, setStageId] = useState(`w1-${defaultNextNumber}`);
  const [worldId, setWorldId] = useState('world-1');
  const [stageNumberInput, setStageNumberInput] = useState(
    String(defaultNextNumber),
  );
  const [title, setTitle] = useState(`ステージ ${defaultNextNumber}`);
  const [grid, setGrid] = useState<CellInput[][]>(() => [
    ['.', 4, '.'],
    [2, '_', '_'],
    ['.', '_', '.'],
  ]);
  const [tiles, setTiles] = useState<number[]>([1, 3, 5]);
  const [activeTool, setActiveTool] = useState<EditorTool>('empty');
  const [showSolutionPreview, setShowSolutionPreview] = useState(true);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const emptyCellCount = useMemo(
    () => grid.flat().filter((cell) => isEmptyCell(cell)).length,
    [grid],
  );

  const segments = useMemo(() => extractSegments(grid), [grid]);
  const horizontalCount = useMemo(
    () => segments.filter((seg) => seg.direction === 'horizontal').length,
    [segments],
  );
  const verticalCount = useMemo(
    () => segments.filter((seg) => seg.direction === 'vertical').length,
    [segments],
  );

  const isParadoxPossible = useMemo(
    () => canTriggerParadox(grid, tiles),
    [grid, tiles],
  );

  const solveResult = useMemo(
    () =>
      solvePuzzle(grid, tiles, {
        maxSolutions: SOLVER_MAX_SOLUTIONS,
        collectSolutionsLimit: SOLVER_COLLECT_LIMIT,
      }),
    [grid, tiles],
  );

  const safePreviewIndex =
    solveResult.solutionDetails.length > 0
      ? Math.min(previewIndex, solveResult.solutionDetails.length - 1)
      : 0;

  const activePreviewDetail =
    showSolutionPreview && solveResult.solutionDetails.length > 0
      ? solveResult.solutionDetails[safePreviewIndex]
      : null;

  const activePreviewSolution = activePreviewDetail?.placements ?? null;

  const previewParadoxCellKeySet = useMemo(
    () => new Set(activePreviewDetail?.paradoxCellKeys ?? []),
    [activePreviewDetail],
  );

  const parsedStageNumber = useMemo(
    () => parseStageNumberInput(stageNumberInput),
    [stageNumberInput],
  );

  const currentStage: StageDefinition = useMemo(
    () => ({
      id: stageId.trim() || 'w1-new',
      worldId: worldId.trim() || 'world-1',
      stageNumber: parsedStageNumber,
      title: title.trim() || `ステージ ${parsedStageNumber}`,
      grid,
      tiles,
    }),
    [stageId, worldId, parsedStageNumber, title, grid, tiles],
  );

  const generatedCode = useMemo(
    () => formatStageCode(currentStage),
    [currentStage],
  );

  const handleLoadStage = (targetId: string) => {
    const found = existingStages.find((stage) => stage.id === targetId);
    if (!found) {
      return;
    }
    setStageId(found.id);
    setWorldId(found.worldId);
    setStageNumberInput(String(found.stageNumber));
    setTitle(found.title);
    setGrid(cloneGrid(found.grid));
    setTiles(extractNumericTiles(found));
    setPreviewIndex(0);
  };

  const handleResetBlank = () => {
    setStageId(`w1-${defaultNextNumber}`);
    setWorldId('world-1');
    setStageNumberInput(String(defaultNextNumber));
    setTitle(`ステージ ${defaultNextNumber}`);
    setGrid(createBlankGrid(3, 3));
    setTiles([]);
    setPreviewIndex(0);
  };

  const handleResizeGrid = (nextRows: number, nextCols: number) => {
    setGrid((prev) =>
      Array.from({ length: nextRows }, (_, r) =>
        Array.from({ length: nextCols }, (_, c) => prev[r]?.[c] ?? '.'),
      ),
    );
  };

  const handleUpdateCell = (row: number, col: number, nextCell: CellInput) => {
    setGrid((prev) =>
      prev.map((rowCells, r) =>
        r === row
          ? rowCells.map((cell, c) => (c === col ? nextCell : cell))
          : rowCells,
      ),
    );
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const isTileCountInsufficient = tiles.length < emptyCellCount;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <select
          aria-label="既存ステージを読み込む"
          defaultValue=""
          onChange={(event) => {
            if (event.target.value) {
              handleLoadStage(event.target.value);
              event.target.value = '';
            }
          }}
          className="rounded-lg border border-[#e2dfd5]/18 bg-[#0c172d] px-3 py-2 text-xs text-[#e2dfd5] focus:border-[#d6bc84] focus:outline-none"
        >
          <option value="" disabled>
            既存ステージを読み込む…
          </option>
          {existingStages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.id} : {stage.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleResetBlank}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2dfd5]/18 bg-white/[0.03] px-3 py-2 text-xs text-[#d8e0ef] hover:bg-white/[0.08]"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>新規盤面</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左カラム：設定・盤面・タイル編集 */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
            <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
              ステージ基本情報
            </h2>
            <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                <span>ID</span>
                <input
                  type="text"
                  value={stageId}
                  onChange={(event) => setStageId(event.target.value)}
                  className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                <span>ワールドID</span>
                <input
                  type="text"
                  value={worldId}
                  onChange={(event) => setWorldId(event.target.value)}
                  className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                <span>表示番号 / 記号</span>
                <input
                  type="text"
                  value={stageNumberInput}
                  placeholder="1, EX, ★"
                  onChange={(event) => setStageNumberInput(event.target.value)}
                  className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm text-[#f0ede4] placeholder:text-[#7f8fa8] focus:border-[#d6bc84] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                <span>タイトル</span>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
                />
              </label>
            </div>
          </section>

          <EditorGrid
            grid={grid}
            activeTool={activeTool}
            previewSolution={activePreviewSolution}
            previewParadoxCellKeySet={previewParadoxCellKeySet}
            onChangeTool={setActiveTool}
            onResize={handleResizeGrid}
            onUpdateCell={handleUpdateCell}
          />

          <EditorTileList
            tiles={tiles}
            emptyCellCount={emptyCellCount}
            onAddTiles={(values) => setTiles((prev) => [...prev, ...values])}
            onRemoveTileAt={(index) =>
              setTiles((prev) => prev.filter((_, i) => i !== index))
            }
            onSortTiles={() =>
              setTiles((prev) => [...prev].sort((a, b) => a - b))
            }
            onClearTiles={() => setTiles([])}
          />
        </div>

        {/* 右カラム：リアルタイムソルバー結果 & コード出力 */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
                  リアルタイム解析（自動ソルバー）
                </h2>
                {isParadoxPossible && (
                  <span className="rounded-md border border-rose-400/60 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                    パラドックス可能
                  </span>
                )}
              </div>
              {solveResult.solutions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSolutionPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#e2dfd5]/16 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#d8e0ef] hover:bg-white/[0.08]"
                >
                  {showSolutionPreview ? (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#d6bc84]" aria-hidden="true" />
                      <span>解プレビュー ON</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>解プレビュー OFF</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-[#e2dfd5]/12 bg-[#091224]/70 p-4">
              {isTileCountInsufficient ? (
                <div className="flex items-center gap-3 text-[#efb295]">
                  <AlertCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">
                      タイル数が空きマス数より不足しています
                    </p>
                    <p className="mt-0.5 text-xs text-[#c7a18f]">
                      空きマス {emptyCellCount} 個に対してタイルが {tiles.length} 個です（{emptyCellCount - tiles.length} 個不足）
                    </p>
                  </div>
                </div>
              ) : !solveResult.hasSolution ? (
                <div className="flex items-center gap-3 text-[#efb295]">
                  <AlertCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-display text-xl font-semibold">
                      解なし（0 通り）
                    </p>
                    <p className="mt-0.5 text-xs text-[#c7a18f]">
                      この状態ではビルド前検証でエラーになります
                    </p>
                  </div>
                </div>
              ) : solveResult.isUnique ? (
                <div className="flex items-center gap-3 text-[#e8cf95]">
                  <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xl font-semibold">
                        唯一解（1 通り）
                      </p>
                      {(solveResult.requiresParadox ||
                        activePreviewDetail?.usesParadox) && (
                        <span className="rounded-md border border-red-400/70 bg-red-500/20 px-2 py-0.5 text-[11px] font-semibold text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.45)]">
                          パラドックスあり
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#c8bd9f]">
                      {activePreviewDetail?.isVanishClear
                        ? 'パラドックスによる盤面全消滅クリア解です'
                        : 'ちょうど 1 通りの解が存在します'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-[#b8d4ff]">
                  <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xl font-semibold">
                        複数解（
                        {solveResult.truncated
                          ? `${SOLVER_MAX_SOLUTIONS} 通り以上`
                          : `${solveResult.solutionCount} 通り`}
                        ）
                      </p>
                      {(solveResult.requiresParadox ||
                        activePreviewDetail?.usesParadox) && (
                        <span className="rounded-md border border-red-400/70 bg-red-500/20 px-2 py-0.5 text-[11px] font-semibold text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.45)]">
                          パラドックスあり
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#95aecf]">
                      {solveResult.requiresParadox
                        ? 'すべての解でパラドックスが必要です'
                        : solveResult.hasParadoxSolution
                          ? '通常解とパラドックス解の両方が存在します'
                          : 'いずれの解でも正解扱いになります'}
                    </p>
                  </div>
                </div>
              )}

              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[#e2dfd5]/10 pt-3 text-center">
                <div>
                  <dt className="text-[10px] text-[#8a94a6]">対象ライン</dt>
                  <dd className="font-display mt-0.5 text-base tabular-nums text-[#f0ede4]">
                    {segments.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#8a94a6]">横 / 縦</dt>
                  <dd className="font-display mt-0.5 text-base tabular-nums text-[#f0ede4]">
                    {horizontalCount} / {verticalCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#8a94a6]">空きマス</dt>
                  <dd className="font-display mt-0.5 text-base tabular-nums text-[#f0ede4]">
                    {emptyCellCount}
                  </dd>
                </div>
              </dl>

              {solveResult.solutionDetails.length > 1 && showSolutionPreview && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#e2dfd5]/10 pt-3">
                  <span className="mr-1 text-[11px] text-[#8a94a6]">
                    解プレビュー:
                  </span>
                  {solveResult.solutionDetails.map((detail, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreviewIndex(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs tabular-nums ${
                        safePreviewIndex === idx
                          ? 'bg-[#d6bc84]/25 text-[#f0dec0]'
                          : 'bg-white/[0.04] text-[#98a8c4] hover:bg-white/[0.08]'
                      }`}
                    >
                      <span>解 {idx + 1}</span>
                      {detail.usesParadox && (
                        <span
                          aria-label="パラドックスあり"
                          className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.9)]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
                stages.ts 用コード
              </h2>
              <button
                type="button"
                onClick={handleCopyCode}
                className="ivory-tile inline-flex items-center gap-1.5 rounded-lg border border-[#f5f0e4]/60 px-3.5 py-1.5 text-xs font-semibold tracking-wider transition-transform hover:-translate-y-0.5"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>コピーしました</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>コードをコピー</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-3 overflow-x-auto rounded-lg border border-[#e2dfd5]/10 bg-[#070f1f] p-4 text-xs leading-relaxed text-[#dce4f2]">
              <code>{generatedCode}</code>
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
