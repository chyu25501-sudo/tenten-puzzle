'use client';

import { useMemo } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { usePuzzleGame } from '@/hooks/usePuzzleGame';
import type { StageDefinition } from '@/types/puzzle';
import { ClearModal } from './ClearModal';
import { PuzzleBoard } from './PuzzleBoard';
import { TileTray } from './TileTray';

interface PuzzlePlayViewProps {
  readonly stages: readonly StageDefinition[];
}

export function PuzzlePlayView({ stages }: PuzzlePlayViewProps) {
  const initialStage = stages[0];
  const game = usePuzzleGame(initialStage);

  const currentStageIndex = useMemo(
    () => stages.findIndex((item) => item.id === game.stage.id),
    [stages, game.stage.id],
  );

  const hasNextStage =
    currentStageIndex >= 0 && currentStageIndex + 1 < stages.length;

  const handleNextStage = () => {
    if (!hasNextStage) {
      return;
    }
    game.loadStage(stages[currentStageIndex + 1]);
  };

  const isAllFilledIncorrect =
    game.validation.allEmptyCellsFilled && !game.validation.isCorrect;

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      {/* 背景に静かに沈む天文幾何学ライン */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full text-[#e2dfd5]/[0.055]"
          fill="none"
        >
          <circle cx="500" cy="460" r="260" stroke="currentColor" strokeWidth="0.8" />
          <circle
            cx="500"
            cy="460"
            r="390"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="3 8"
          />
          <line x1="500" y1="60" x2="500" y2="860" stroke="currentColor" strokeWidth="0.5" />
          <line x1="100" y1="460" x2="900" y2="460" stroke="currentColor" strokeWidth="0.5" />
          <circle cx="500" cy="200" r="2.5" fill="currentColor" />
          <circle cx="760" cy="460" r="2.5" fill="currentColor" />
          <circle cx="240" cy="460" r="2.5" fill="currentColor" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-xl flex-col justify-between px-5 py-7 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium tracking-[0.34em] text-[#8a94a6]">
                TENTEN PUZZLE
              </p>
              <h1 className="font-display mt-1 text-xl font-normal tracking-[0.14em] text-[#f0ede4] sm:text-2xl">
                {game.stage.title}
              </h1>
            </div>

            <nav
              className="flex items-center gap-1"
              role="tablist"
              aria-label="ステージ選択"
            >
              {stages.map((stage) => {
                const isActive = stage.id === game.stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={stage.title}
                    onClick={() => game.loadStage(stage)}
                    className={`font-display relative flex h-9 min-w-9 items-center justify-center px-2.5 text-sm tabular-nums tracking-wider transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] ${
                      isActive
                        ? 'text-[#f4efe3]'
                        : 'text-[#8a94a6]/75 hover:text-[#e2dfd5]'
                    }`}
                  >
                    <span>{stage.stageNumber}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1 left-2 right-2 h-[1.5px] transition-all duration-200 ${
                        isActive
                          ? 'bg-[#d6bc84] opacity-100'
                          : 'bg-transparent opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="my-8 flex flex-1 items-center justify-center">
          <PuzzleBoard
            grid={game.stage.grid}
            placedTileIds={game.placedTileIds}
            tileById={game.tileById}
            selectedTileId={game.selectedTileId}
            isCleared={game.isCleared}
            isAllFilledIncorrect={isAllFilledIncorrect}
            onTapCell={game.tapCell}
            onDropTrayTile={game.placeTile}
            onMoveCellTile={game.moveCellTile}
          />
        </main>

        <footer className="flex flex-col gap-1">
          <div className="flex items-center justify-end gap-1.5 px-2">
            <button
              type="button"
              onClick={game.undo}
              disabled={!game.canUndo}
              aria-label="もどす"
              title="もどす"
              className="flex h-9 w-9 items-center justify-center rounded-md text-[#b6becb] transition-colors hover:bg-white/[0.05] hover:text-[#f4efe3] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#b6becb]"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={game.reset}
              disabled={!game.canReset}
              aria-label="リセット"
              title="リセット"
              className="flex h-9 w-9 items-center justify-center rounded-md text-[#b6becb] transition-colors hover:bg-white/[0.05] hover:text-[#f4efe3] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#b6becb]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <TileTray
            tiles={game.tileInstances}
            usedTileIds={game.usedTileIds}
            selectedTileId={game.selectedTileId}
            onSelectTile={game.selectTile}
            onDropCellTileToTray={game.removeFromCell}
          />
        </footer>

        <ClearModal
          isOpen={game.isClearModalOpen}
          stageLabel={game.stage.title}
          hasNextStage={hasNextStage}
          onNextStage={handleNextStage}
          onReplay={game.reset}
          onClose={game.closeClearModal}
        />
      </div>
    </div>
  );
}
