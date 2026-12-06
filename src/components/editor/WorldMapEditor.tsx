'use client';

import { useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  Check,
  Copy,
  Grid,
  Link2,
  Plus,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import {
  formatWorldCode,
  snapPercent,
  toggleUnlockEdge,
} from '@/lib/puzzle/worldCodeFormatter';
import type {
  StageDefinition,
  WorldDefinition,
  WorldStageNode,
} from '@/types/puzzle';

interface WorldMapEditorProps {
  readonly existingStages: readonly StageDefinition[];
  readonly existingWorlds: readonly WorldDefinition[];
}

interface DragState {
  readonly stageId: string;
  readonly pointerId: number;
}

const CANVAS_VB_W = 800;
const CANVAS_VB_H = 2000;
const GRID_STEPS = Array.from({ length: 19 }, (_, idx) => (idx + 1) * 5);

function cloneNodes(nodes: readonly WorldStageNode[]): WorldStageNode[] {
  return nodes.map((node) => ({
    ...node,
    unlockAfter: [...node.unlockAfter],
  }));
}

export function WorldMapEditor({
  existingStages,
  existingWorlds,
}: WorldMapEditorProps) {
  const initialWorld = existingWorlds[0] ?? {
    id: 'world-1',
    name: 'ワールド 1',
    nodes: [],
  };

  const [worldId, setWorldId] = useState(initialWorld.id);
  const [worldName, setWorldName] = useState(initialWorld.name);
  const [nodes, setNodes] = useState<WorldStageNode[]>(() =>
    cloneNodes(initialWorld.nodes),
  );
  const [selectedStageId, setSelectedStageId] = useState<string | null>(
    initialWorld.nodes[0]?.stageId ?? null,
  );
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [isLinkMode, setIsLinkMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const [draggingStageId, setDraggingStageId] = useState<string | null>(null);

  const stageById = useMemo(
    () => new Map(existingStages.map((stage) => [stage.id, stage])),
    [existingStages],
  );

  const placedStageIds = useMemo(
    () => new Set(nodes.map((node) => node.stageId)),
    [nodes],
  );

  const unplacedStages = useMemo(
    () => existingStages.filter((stage) => !placedStageIds.has(stage.id)),
    [existingStages, placedStageIds],
  );

  const selectedNode = useMemo(
    () => nodes.find((node) => node.stageId === selectedStageId) ?? null,
    [nodes, selectedStageId],
  );

  const edges = useMemo(() => {
    const nodeMap = new Map(nodes.map((node) => [node.stageId, node]));
    const result: {
      readonly id: string;
      readonly from: WorldStageNode;
      readonly to: WorldStageNode;
    }[] = [];

    for (const to of nodes) {
      for (const prereqId of to.unlockAfter) {
        const from = nodeMap.get(prereqId);
        if (from) {
          result.push({ id: `${from.stageId}->${to.stageId}`, from, to });
        }
      }
    }
    return result;
  }, [nodes]);

  const currentWorld: WorldDefinition = useMemo(
    () => ({
      id: worldId.trim() || 'world-1',
      name: worldName.trim() || 'ワールド 1',
      nodes,
    }),
    [worldId, worldName, nodes],
  );

  const generatedCode = useMemo(
    () => formatWorldCode(currentWorld),
    [currentWorld],
  );

  const handleLoadWorld = (targetWorldId: string) => {
    const found = existingWorlds.find((w) => w.id === targetWorldId);
    if (!found) {
      return;
    }
    setWorldId(found.id);
    setWorldName(found.name);
    setNodes(cloneNodes(found.nodes));
    setSelectedStageId(found.nodes[0]?.stageId ?? null);
    setLinkSourceId(null);
    setStatusMessage(null);
  };

  const updateNodePositionFromClient = (
    stageId: string,
    clientX: number,
    clientY: number,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }

    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const step = snapToGrid ? 5 : 1;
    const nextX = snapPercent(rawX, step);
    const nextY = snapPercent(rawY, step);

    setNodes((prev) =>
      prev.map((node) =>
        node.stageId === stageId ? { ...node, x: nextX, y: nextY } : node,
      ),
    );
  };

  const handleLinkInteraction = (targetStageId: string) => {
    if (linkSourceId === null) {
      setLinkSourceId(targetStageId);
      setSelectedStageId(targetStageId);
      setStatusMessage(
        isLinkMode
          ? `${targetStageId} を接続元に選択しました。接続先のノードをクリックしてください`
          : `${targetStageId} を接続元に選択しました。接続先を Shift+クリック してください`,
      );
      return;
    }

    if (linkSourceId === targetStageId) {
      setLinkSourceId(null);
      setStatusMessage(null);
      return;
    }

    const result = toggleUnlockEdge(nodes, linkSourceId, targetStageId);
    setNodes(result.nodes);
    setSelectedStageId(targetStageId);

    if (result.action === 'added') {
      setStatusMessage(
        `${linkSourceId} → ${targetStageId} を接続しました（unlockAfter に追加）`,
      );
      setLinkSourceId(null);
    } else if (result.action === 'removed') {
      setStatusMessage(
        `${linkSourceId} → ${targetStageId} の接続を解除しました`,
      );
      setLinkSourceId(null);
    } else if (result.action === 'ignored-cycle') {
      setStatusMessage(
        `循環参照になるため ${linkSourceId} → ${targetStageId} は接続できません`,
      );
    }
  };

  const handleNodePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    stageId: string,
  ) => {
    event.stopPropagation();

    // Shift+クリック または 接続モードON のときはドラッグせず接続操作を行う
    if (event.shiftKey || isLinkMode) {
      event.preventDefault();
      handleLinkInteraction(stageId);
      return;
    }

    // 通常ドラッグ操作
    setLinkSourceId(null);
    setSelectedStageId(stageId);
    dragStateRef.current = { stageId, pointerId: event.pointerId };
    setDraggingStageId(stageId);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleNodePointerMove = (
    event: PointerEvent<HTMLButtonElement>,
    stageId: string,
  ) => {
    const activeDrag = dragStateRef.current;
    if (
      !activeDrag ||
      activeDrag.stageId !== stageId ||
      activeDrag.pointerId !== event.pointerId
    ) {
      return;
    }
    updateNodePositionFromClient(stageId, event.clientX, event.clientY);
  };

  const handleNodePointerUp = (
    event: PointerEvent<HTMLButtonElement>,
    stageId: string,
  ) => {
    const activeDrag = dragStateRef.current;
    if (
      !activeDrag ||
      activeDrag.stageId !== stageId ||
      activeDrag.pointerId !== event.pointerId
    ) {
      return;
    }
    dragStateRef.current = null;
    setDraggingStageId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleAddStageNode = (stageId: string) => {
    if (placedStageIds.has(stageId)) {
      return;
    }
    const offset = (nodes.length % 5) * 10;
    const newNode: WorldStageNode = {
      stageId,
      x: snapPercent(20 + offset, snapToGrid ? 5 : 1),
      y: snapPercent(50, snapToGrid ? 5 : 1),
      unlockAfter: [],
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedStageId(stageId);
    setStatusMessage(`${stageId} をマップへ追加しました`);
  };

  const handleRemoveNode = (stageId: string) => {
    setNodes((prev) =>
      prev
        .filter((node) => node.stageId !== stageId)
        .map((node) => ({
          ...node,
          unlockAfter: node.unlockAfter.filter((id) => id !== stageId),
        })),
    );
    if (selectedStageId === stageId) {
      setSelectedStageId(null);
    }
    if (linkSourceId === stageId) {
      setLinkSourceId(null);
    }
    setStatusMessage(`${stageId} をマップから外しました`);
  };

  const handleRemoveEdge = (fromStageId: string, toStageId: string) => {
    const result = toggleUnlockEdge(nodes, fromStageId, toStageId);
    setNodes(result.nodes);
    setStatusMessage(`${fromStageId} → ${toStageId} の接続を解除しました`);
  };

  const handleManualCoordChange = (
    stageId: string,
    axis: 'x' | 'y',
    value: number,
  ) => {
    const clamped = snapPercent(Number.isNaN(value) ? 0 : value, 1);
    setNodes((prev) =>
      prev.map((node) =>
        node.stageId === stageId ? { ...node, [axis]: clamped } : node,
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 左カラム：ワールド情報・方眼グリッドキャンバス */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
              ワールド基本情報
            </h2>
            {existingWorlds.length > 0 && (
              <select
                aria-label="既存ワールドを読み込む"
                defaultValue=""
                onChange={(event) => {
                  if (event.target.value) {
                    handleLoadWorld(event.target.value);
                    event.target.value = '';
                  }
                }}
                className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224] px-2.5 py-1 text-xs text-[#e2dfd5] focus:border-[#d6bc84] focus:outline-none"
              >
                <option value="" disabled>
                  既存ワールドを読み込む…
                </option>
                {existingWorlds.map((world) => (
                  <option key={world.id} value={world.id}>
                    {world.id} : {world.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <span>ワールド名</span>
              <input
                type="text"
                value={worldName}
                onChange={(event) => setWorldName(event.target.value)}
                className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsLinkMode((prev) => !prev);
                  setLinkSourceId(null);
                }}
                aria-pressed={isLinkMode}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium tracking-wider transition-colors ${
                  isLinkMode
                    ? 'ivory-tile border border-[#f5f0e4]/60'
                    : 'border border-[#e2dfd5]/16 bg-white/[0.03] text-[#c4cfdf] hover:bg-white/[0.08]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isLinkMode ? '接続モード ON' : '接続モード'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSnapToGrid((prev) => !prev)}
                aria-pressed={snapToGrid}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  snapToGrid
                    ? 'border-[#d6bc84]/55 bg-[#d6bc84]/14 text-[#e8cf95]'
                    : 'border-[#e2dfd5]/16 bg-white/[0.03] text-[#c4cfdf] hover:bg-white/[0.08]'
                }`}
              >
                <Grid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{snapToGrid ? '5% スナップ' : '1% 自由配置'}</span>
              </button>
            </div>

            {linkSourceId !== null && (
              <button
                type="button"
                onClick={() => {
                  setLinkSourceId(null);
                  setStatusMessage(null);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#d6bc84]/40 bg-[#d6bc84]/12 px-2.5 py-1 text-[11px] text-[#e8cf95] hover:bg-[#d6bc84]/20"
              >
                <Unlink className="h-3 w-3" aria-hidden="true" />
                <span>接続元（{linkSourceId}）を解除</span>
              </button>
            )}
          </div>

          {/* 方眼グリッドキャンバス（本番ワールドマップと同一の 2:5 縦長比率） */}
          <div
            ref={canvasRef}
            onClick={(event) => {
              if (event.target === event.currentTarget && linkSourceId !== null) {
                setLinkSourceId(null);
                setStatusMessage(null);
              }
            }}
            className="relative mx-auto mt-4 aspect-[2/5] w-full max-w-[420px] select-none overflow-hidden rounded-xl border border-[#e2dfd5]/20 bg-[#081226]"
          >
            {/* 方眼グリッド & 方向矢印付き接続線 SVG */}
            <svg
              viewBox={`0 0 ${CANVAS_VB_W} ${CANVAS_VB_H}`}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <marker
                  id="world-editor-arrow"
                  viewBox="0 0 10 10"
                  refX="5"
                  refY="5"
                  markerWidth="8"
                  markerHeight="8"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#e5cd95" />
                </marker>
              </defs>

              {/* 方眼グリッド（5% 細線・10% 強調線） */}
              {GRID_STEPS.map((pct) => {
                const isMajor = pct % 10 === 0;
                const x = (pct / 100) * CANVAS_VB_W;
                const y = (pct / 100) * CANVAS_VB_H;
                return (
                  <g key={pct}>
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={CANVAS_VB_H}
                      stroke={isMajor ? '#cbd5e1' : '#94a3b8'}
                      strokeOpacity={isMajor ? 0.16 : 0.07}
                      strokeWidth={isMajor ? 1.2 : 1}
                    />
                    <line
                      x1={0}
                      y1={y}
                      x2={CANVAS_VB_W}
                      y2={y}
                      stroke={isMajor ? '#cbd5e1' : '#94a3b8'}
                      strokeOpacity={isMajor ? 0.16 : 0.07}
                      strokeWidth={isMajor ? 1.2 : 1}
                    />
                    {isMajor && (
                      <>
                        <text
                          x={x + 6}
                          y={20}
                          fill="#98a8c4"
                          fillOpacity="0.45"
                          fontSize="16"
                        >
                          {pct}
                        </text>
                        <text
                          x={8}
                          y={y - 6}
                          fill="#98a8c4"
                          fillOpacity="0.45"
                          fontSize="16"
                        >
                          {pct}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* unlockAfter 接続線（中点に方向矢印を表示） */}
              {edges.map((edge) => {
                const x1 = (edge.from.x / 100) * CANVAS_VB_W;
                const y1 = (edge.from.y / 100) * CANVAS_VB_H;
                const x2 = (edge.to.x / 100) * CANVAS_VB_W;
                const y2 = (edge.to.y / 100) * CANVAS_VB_H;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;

                return (
                  <polyline
                    key={edge.id}
                    points={`${x1},${y1} ${mx},${my} ${x2},${y2}`}
                    fill="none"
                    stroke="#d6bc84"
                    strokeOpacity="0.72"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    markerMid="url(#world-editor-arrow)"
                  />
                );
              })}
            </svg>

            {/* ドラッグ可能なステージノード */}
            {nodes.map((node) => {
              const stage = stageById.get(node.stageId);
              const isSelected = selectedStageId === node.stageId;
              const isLinkSource = linkSourceId === node.stageId;
              const isDragging = draggingStageId === node.stageId;
              const label = stage ? String(stage.stageNumber) : node.stageId;
              const labelSizeClass =
                label.length >= 4
                  ? 'text-[11px]'
                  : label.length === 3
                    ? 'text-xs'
                    : label.length === 2
                      ? 'text-base'
                      : 'text-lg';

              return (
                <button
                  key={node.stageId}
                  type="button"
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  onClick={(event) => event.stopPropagation()}
                  onPointerDown={(event) =>
                    handleNodePointerDown(event, node.stageId)
                  }
                  onPointerMove={(event) =>
                    handleNodePointerMove(event, node.stageId)
                  }
                  onPointerUp={(event) =>
                    handleNodePointerUp(event, node.stageId)
                  }
                  onPointerCancel={(event) =>
                    handleNodePointerUp(event, node.stageId)
                  }
                  aria-label={`${node.stageId} (x: ${node.x}%, y: ${node.y}%)`}
                  className={`group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-lg border font-display font-semibold tabular-nums transition-shadow focus:outline-none sm:h-12 sm:w-12 ${labelSizeClass} ${
                    isLinkSource
                      ? 'ivory-tile-selected z-30 cursor-crosshair border-[#e5cd95] ring-2 ring-[#e5cd95]'
                      : isDragging
                        ? 'ivory-tile-selected z-30 cursor-grabbing border-[#d6bc84]'
                        : isSelected
                          ? 'ivory-tile z-20 cursor-grab border-[#d6bc84] ring-2 ring-[#d6bc84]/60'
                          : 'ivory-tile z-10 cursor-grab border-[#f5f0e4]/60 hover:ring-2 hover:ring-[#d6bc84]/45'
                  }`}
                >
                  <span>{label}</span>
                  <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-[#081226]/90 px-1.5 py-0.5 font-sans text-[10px] font-normal text-[#cbd5e1]">
                    {node.stageId} ({node.x},{node.y})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8f9fb8]">
            <p>
              ドラッグで移動（x, y 自動更新）／
              <span className="text-[#e8cf95]"> Shift＋クリック</span>
              （または接続モード）で 2 つのノードを繋ぐ・解除
            </p>
            {statusMessage !== null && (
              <p className="text-[#e8cf95]">{statusMessage}</p>
            )}
          </div>

          {unplacedStages.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#e2dfd5]/10 pt-3">
              <span className="text-[11px] text-[#98a8c4]">
                未配置ステージを追加:
              </span>
              {unplacedStages.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleAddStageNode(stage.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#e2dfd5]/18 bg-white/[0.03] px-2.5 py-1 text-xs text-[#dce4f2] hover:border-[#d6bc84]/50 hover:bg-white/[0.08]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>{stage.id}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 右カラム：選択ノード詳細 & worlds.ts 用コード出力（縦スクロールに追従） */}
      <div className="flex flex-col gap-5 lg:sticky lg:top-6 lg:col-span-5 lg:self-start">
        <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
              選択中ノード
            </h2>
            {selectedNode && (
              <button
                type="button"
                onClick={() => handleRemoveNode(selectedNode.stageId)}
                className="inline-flex items-center gap-1 rounded-md border border-[#c48d72]/35 bg-[#c48d72]/10 px-2.5 py-1 text-[11px] text-[#efb295] hover:bg-[#c48d72]/20"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>マップから外す</span>
              </button>
            )}
          </div>

          {selectedNode ? (
            <div className="mt-3.5 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg text-[#f0ede4]">
                  {selectedNode.stageId}
                </span>
                <span className="text-xs text-[#98a8c4]">
                  {stageById.get(selectedNode.stageId)?.title ?? ''}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                  <span>X 座標 (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedNode.x}
                    onChange={(event) =>
                      handleManualCoordChange(
                        selectedNode.stageId,
                        'x',
                        Number(event.target.value),
                      )
                    }
                    className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm tabular-nums text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px] text-[#98a8c4]">
                  <span>Y 座標 (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedNode.y}
                    onChange={(event) =>
                      handleManualCoordChange(
                        selectedNode.stageId,
                        'y',
                        Number(event.target.value),
                      )
                    }
                    className="rounded-lg border border-[#e2dfd5]/18 bg-[#091224]/80 px-2.5 py-1.5 text-sm tabular-nums text-[#f0ede4] focus:border-[#d6bc84] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <p className="text-[11px] text-[#98a8c4]">
                  前提クリア条件（unlockAfter）
                </p>
                <div className="mt-2 flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-[#e2dfd5]/10 bg-[#091224]/50 p-2.5">
                  {selectedNode.unlockAfter.length === 0 ? (
                    <span className="text-xs text-[#7f8fa8]">
                      なし（初期解放）
                    </span>
                  ) : (
                    selectedNode.unlockAfter.map((prereqId) => (
                      <button
                        key={prereqId}
                        type="button"
                        onClick={() =>
                          handleRemoveEdge(prereqId, selectedNode.stageId)
                        }
                        title="クリックで接続解除"
                        className="inline-flex items-center gap-1 rounded-md border border-[#d6bc84]/40 bg-[#d6bc84]/12 px-2.5 py-1 text-xs text-[#e8cf95] hover:bg-[#d6bc84]/25"
                      >
                        <span>{prereqId}</span>
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#7f8fa8]">
              グリッド上のステージアイコンをクリックして選択してください
            </p>
          )}
        </section>

        <section className="rounded-xl border border-[#e2dfd5]/14 bg-[#0c172d]/80 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-widest text-[#d8e0ef]">
              worlds.ts 用コード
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

          <pre className="mt-3 max-h-[420px] overflow-auto rounded-lg border border-[#e2dfd5]/10 bg-[#070f1f] p-4 text-xs leading-relaxed text-[#dce4f2]">
            <code>{generatedCode}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
