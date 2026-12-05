'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Lock } from 'lucide-react';
import { useProgress } from '@/hooks/useProgress';
import {
  buildWorldEdges,
  buildWorldMapHref,
  getStageNodeStatus,
  resolveActiveWorld,
} from '@/lib/puzzle/worldProgress';
import type { StageDefinition, WorldDefinition } from '@/types/puzzle';

interface WorldMapViewProps {
  readonly worlds: readonly WorldDefinition[];
  readonly stages: readonly StageDefinition[];
}

function getNodeLabelFontClass(label: string): string {
  if (label.length >= 4) {
    return 'text-xs sm:text-sm';
  }
  if (label.length === 3) {
    return 'text-sm sm:text-base';
  }
  if (label.length === 2) {
    return 'text-lg sm:text-xl';
  }
  return 'text-xl sm:text-2xl';
}

export function WorldMapView({ worlds, stages }: WorldMapViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedWorldId = searchParams.get('world');
  const { clearedStageIds, isLoaded } = useProgress();

  const stageById = useMemo(
    () => new Map(stages.map((stage) => [stage.id, stage])),
    [stages],
  );

  const activeWorld = useMemo(
    () => resolveActiveWorld(worlds, requestedWorldId),
    [worlds, requestedWorldId],
  );

  const handleSelectWorld = (worldId: string) => {
    router.replace(buildWorldMapHref(worldId), { scroll: false });
  };

  const edges = useMemo(
    () =>
      activeWorld ? buildWorldEdges(activeWorld, clearedStageIds) : [],
    [activeWorld, clearedStageIds],
  );

  const clearedInWorldCount = useMemo(() => {
    if (!activeWorld) {
      return 0;
    }
    return activeWorld.nodes.filter((node) =>
      clearedStageIds.has(node.stageId),
    ).length;
  }, [activeWorld, clearedStageIds]);

  if (!activeWorld) {
    return null;
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      {/* 背景に静かに沈む天文幾何学ライン */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 800 1200"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full text-[#e2dfd5]/[0.05]"
          fill="none"
        >
          <circle cx="400" cy="600" r="240" stroke="currentColor" strokeWidth="0.8" />
          <circle
            cx="400"
            cy="600"
            r="370"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="3 9"
          />
          <line x1="40" y1="600" x2="760" y2="600" stroke="currentColor" strokeWidth="0.5" />
          <line x1="400" y1="60" x2="400" y2="1140" stroke="currentColor" strokeWidth="0.5" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-lg flex-col px-5 pb-16 pt-4 sm:px-6 sm:pt-6">
        <header className="sticky top-0 z-20 -mx-5 border-b border-[#e2dfd5]/10 bg-[#122241]/85 px-5 py-4 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium tracking-[0.34em] text-[#98a8c4]">
                TENTEN PUZZLE
              </p>
              <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.16em] text-[#f0ede4] sm:text-3xl">
                {activeWorld.name}
              </h1>
            </div>

            <div className="flex items-center gap-5">
              {worlds.length > 1 && (
                <nav
                  className="flex items-center gap-1"
                  role="tablist"
                  aria-label="ワールド選択"
                >
                  {worlds.map((world) => {
                    const isSelected = world.id === activeWorld.id;
                    return (
                      <button
                        key={world.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSelectWorld(world.id)}
                        className={`font-display relative px-3 py-1.5 text-sm tracking-wider transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] ${
                          isSelected
                            ? 'text-[#f4efe3]'
                            : 'text-[#8a94a6]/75 hover:text-[#e2dfd5]'
                        }`}
                      >
                        <span>{world.name}</span>
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-0.5 left-2 right-2 h-[1.5px] transition-all duration-200 ${
                            isSelected
                              ? 'bg-[#d6bc84] opacity-100'
                              : 'bg-transparent opacity-0'
                          }`}
                        />
                      </button>
                    );
                  })}
                </nav>
              )}

              <div
                className="flex items-center gap-2 text-xs tabular-nums tracking-[0.2em] text-[#c8d4e8]"
                aria-label={`クリア進捗 ${clearedInWorldCount} / ${activeWorld.nodes.length}`}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rotate-45 bg-[#d6bc84]"
                />
                <span className="font-display text-sm text-[#f0ede4]">
                  {isLoaded ? clearedInWorldCount : 0}
                </span>
                <span className="text-[#8a94a6]">/</span>
                <span className="font-display text-sm text-[#98a8c4]">
                  {activeWorld.nodes.length}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mt-8 flex flex-1 justify-center">
          <div className="relative aspect-[2/5] w-full max-w-[420px]">
            {/* 四隅の繊細な観測フレーム装飾 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t border-[#e2dfd5]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r border-t border-[#e2dfd5]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b border-l border-[#e2dfd5]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r border-[#e2dfd5]/20"
            />

            {/* unlockAfter の繋がりを描く SVG レイヤー */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            >
              {edges.map((edge) => {
                if (edge.isCompleted) {
                  return (
                    <g key={edge.id}>
                      <line
                        x1={`${edge.from.x}%`}
                        y1={`${edge.from.y}%`}
                        x2={`${edge.to.x}%`}
                        y2={`${edge.to.y}%`}
                        stroke="#d6bc84"
                        strokeOpacity="0.22"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <line
                        x1={`${edge.from.x}%`}
                        y1={`${edge.from.y}%`}
                        x2={`${edge.to.x}%`}
                        y2={`${edge.to.y}%`}
                        stroke="#e5cd95"
                        strokeOpacity="0.82"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                }

                if (edge.isUnlocked) {
                  return (
                    <line
                      key={edge.id}
                      x1={`${edge.from.x}%`}
                      y1={`${edge.from.y}%`}
                      x2={`${edge.to.x}%`}
                      y2={`${edge.to.y}%`}
                      stroke="#dbe5f7"
                      strokeOpacity="0.58"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  );
                }

                return (
                  <line
                    key={edge.id}
                    x1={`${edge.from.x}%`}
                    y1={`${edge.from.y}%`}
                    x2={`${edge.to.x}%`}
                    y2={`${edge.to.y}%`}
                    stroke="#98a8c4"
                    strokeOpacity="0.24"
                    strokeWidth="1.2"
                    strokeDasharray="4 6"
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>

            {/* 各ステージノード（%座標配置） */}
            {activeWorld.nodes.map((node) => {
              const stage = stageById.get(node.stageId);
              if (!stage) {
                return null;
              }

              const status = getStageNodeStatus(node, clearedStageIds);

              if (status === 'locked') {
                return (
                  <div
                    key={node.stageId}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <button
                      type="button"
                      disabled
                      aria-label={`${stage.title}（未解放）`}
                      className="stone-cell flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-lg border border-[#e2dfd5]/12 text-[#7f8fa8]/55 opacity-75 sm:h-14 sm:w-14"
                    >
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      aria-hidden="true"
                      className="font-display pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap text-[11px] tracking-widest text-[#7f8fa8]/45"
                    >
                      {stage.stageNumber}
                    </span>
                  </div>
                );
              }

              const isCleared = status === 'cleared';
              const nodeLabel = String(stage.stageNumber);

              return (
                <div
                  key={node.stageId}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <Link
                    href={`/play/${stage.id}`}
                    aria-label={`${stage.title}（${isCleared ? 'クリア済み' : '挑戦可能'}）`}
                    className={`group relative flex h-13 w-13 items-center justify-center rounded-lg border transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1d38] sm:h-15 sm:w-15 ${
                      isCleared
                        ? 'ivory-tile-cleared border-[#e5cd95]/85'
                        : 'ivory-tile border-[#f5f0e4]/70 shadow-[0_0_24px_rgba(219,229,247,0.22)]'
                    }`}
                  >
                    {/* 外輪の繊細なリング装飾 */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -inset-1.5 rounded-xl border transition-opacity duration-200 ${
                        isCleared
                          ? 'border-[#d6bc84]/45 opacity-90 group-hover:border-[#e5cd95]/75'
                          : 'border-[#dbe5f7]/35 opacity-75 group-hover:border-[#d6bc84]/70 group-hover:opacity-100'
                      }`}
                    />

                    <span
                      className={`font-display px-1 text-center font-semibold leading-none tabular-nums ${getNodeLabelFontClass(nodeLabel)}`}
                    >
                      {nodeLabel}
                    </span>

                    {isCleared && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#d6bc84]/80 bg-[#141418] text-[#e8cf95] shadow-sm"
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      </span>
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        </main>

        <footer className="h-6" aria-hidden="true" />
      </div>
    </div>
  );
}
