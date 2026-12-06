'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock, RotateCcw, Undo2 } from 'lucide-react';
import { useProgress } from '@/hooks/useProgress';
import { usePuzzleGame } from '@/hooks/usePuzzleGame';
import {
  buildWorldMapHref,
  findWorldIdForStage,
  isStageUnlockedInWorlds,
} from '@/lib/puzzle/worldProgress';
import type { StageDefinition, WorldDefinition } from '@/types/puzzle';
import { ClearModal } from './ClearModal';
import { PuzzleBoard } from './PuzzleBoard';
import { StageTitleOverlay } from './StageTitleOverlay';
import { TileTray } from './TileTray';

interface PuzzlePlayViewProps {
  readonly stage: StageDefinition;
  readonly worlds: readonly WorldDefinition[];
}

export function PuzzlePlayView({ stage, worlds }: PuzzlePlayViewProps) {
  const router = useRouter();
  const game = usePuzzleGame(stage);
  const { clearedStageIds, isLoaded, markCleared } = useProgress();

  // クリア成立時に即座に進行データへ保存する
  useEffect(() => {
    if (!game.isCleared) {
      return;
    }
    void markCleared(game.stage.id);
  }, [game.isCleared, game.stage.id, markCleared]);

  const isLockedStage =
    isLoaded && !isStageUnlockedInWorlds(stage.id, worlds, clearedStageIds);

  const isAllFilledIncorrect =
    !game.isParadoxFlashing &&
    !game.isVanishCleared &&
    game.validation.allEmptyCellsFilled &&
    !game.validation.isCorrect;

  const parentWorldId = findWorldIdForStage(stage.id, worlds, stage.worldId);
  const backToMapHref = buildWorldMapHref(parentWorldId);
  const formattedStageHeading = `${game.stage.id}:${game.stage.title}`;

  const handleBackToMap = () => {
    router.push(backToMapHref);
  };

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
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              href={backToMapHref}
              aria-label="マップへ戻る"
              title="マップへ戻る"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e2dfd5]/14 bg-white/[0.02] text-[#c4cfdf] transition-colors hover:border-[#d6bc84]/50 hover:bg-white/[0.06] hover:text-[#f4efe3] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div>
              <p className="text-[10px] font-medium tracking-[0.34em] text-[#98a8c4]">
                TENTEN PUZZLE
              </p>
              <h1 className="font-display mt-0.5 text-xl font-normal tracking-[0.14em] text-[#f0ede4] sm:text-2xl">
                {formattedStageHeading}
              </h1>
            </div>
          </div>
        </header>

        {isLockedStage ? (
          <main className="my-8 flex flex-1 flex-col items-center justify-center gap-6 text-center">
            <div className="stone-cell flex h-16 w-16 items-center justify-center rounded-lg border border-[#e2dfd5]/16 text-[#98a8c4]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-lg tracking-widest text-[#e2dfd5]">
              未解放のステージです
            </p>
            <Link
              href={backToMapHref}
              className="ivory-tile inline-flex items-center gap-2 rounded-lg border border-[#f5f0e4]/60 px-6 py-2.5 text-sm font-medium tracking-wider transition-transform hover:-translate-y-0.5"
            >
              <span>マップへ戻る</span>
            </Link>
          </main>
        ) : (
          <>
            <main className="my-8 flex flex-1 items-center justify-center">
              <PuzzleBoard
                grid={game.currentGrid}
                placedTileIds={game.placedTileIds}
                tileById={game.tileById}
                selectedTileId={game.selectedTileId}
                paradoxCellKeySet={game.paradoxCellKeySet}
                isCleared={game.isCleared}
                isVanishCleared={game.isVanishCleared}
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
          </>
        )}

        {!isLockedStage && (
          <StageTitleOverlay
            key={game.stage.id}
            stageId={game.stage.id}
            title={game.stage.title}
          />
        )}

        <ClearModal
          isOpen={game.isClearModalOpen}
          stageLabel={formattedStageHeading}
          onBackToMap={handleBackToMap}
          onReplay={game.reset}
          onClose={game.closeClearModal}
        />
      </div>
    </div>
  );
}
