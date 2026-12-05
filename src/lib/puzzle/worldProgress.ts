import type { WorldDefinition, WorldStageNode } from '@/types/puzzle';

/** ワールドマップ上のステージ解放状態 */
export type StageNodeStatus = 'cleared' | 'available' | 'locked';

/** unlockAfter に基づくノード間の接続エッジ */
export interface WorldConnectionEdge {
  readonly id: string;
  readonly from: WorldStageNode;
  readonly to: WorldStageNode;
  /** 前提ステージがクリアされ、この線が解放されているか */
  readonly isUnlocked: boolean;
  /** 接続元・接続先の両方がクリア済みか */
  readonly isCompleted: boolean;
}

/** ステージノードの現在状態（クリア済み / 挑戦可能 / 未解放）を判定する */
export function getStageNodeStatus(
  node: WorldStageNode,
  clearedStageIds: ReadonlySet<string>,
): StageNodeStatus {
  if (clearedStageIds.has(node.stageId)) {
    return 'cleared';
  }

  const allPrereqsCleared = node.unlockAfter.every((prereqId) =>
    clearedStageIds.has(prereqId),
  );

  return allPrereqsCleared ? 'available' : 'locked';
}

/** ワールド内の全ノードから、unlockAfter による接続線リストを構築する */
export function buildWorldEdges(
  world: WorldDefinition,
  clearedStageIds: ReadonlySet<string>,
): WorldConnectionEdge[] {
  const nodeByStageId = new Map(
    world.nodes.map((node) => [node.stageId, node]),
  );
  const edges: WorldConnectionEdge[] = [];

  for (const targetNode of world.nodes) {
    for (const prereqId of targetNode.unlockAfter) {
      const sourceNode = nodeByStageId.get(prereqId);
      if (!sourceNode) {
        continue;
      }

      const isUnlocked = clearedStageIds.has(sourceNode.stageId);
      const isCompleted = isUnlocked && clearedStageIds.has(targetNode.stageId);

      edges.push({
        id: `${sourceNode.stageId}->${targetNode.stageId}`,
        from: sourceNode,
        to: targetNode,
        isUnlocked,
        isCompleted,
      });
    }
  }

  return edges;
}

/** 指定ステージがワールド定義上で解放済み（cleared または available）か判定する */
export function isStageUnlockedInWorlds(
  stageId: string,
  worlds: readonly WorldDefinition[],
  clearedStageIds: ReadonlySet<string>,
): boolean {
  for (const world of worlds) {
    const node = world.nodes.find((item) => item.stageId === stageId);
    if (node) {
      return getStageNodeStatus(node, clearedStageIds) !== 'locked';
    }
  }
  return true;
}

/** ステージが配置されているワールドIDを解決する */
export function findWorldIdForStage(
  stageId: string,
  worlds: readonly WorldDefinition[],
  fallbackWorldId?: string,
): string | null {
  for (const world of worlds) {
    if (world.nodes.some((node) => node.stageId === stageId)) {
      return world.id;
    }
  }
  if (
    fallbackWorldId &&
    worlds.some((world) => world.id === fallbackWorldId)
  ) {
    return fallbackWorldId;
  }
  return worlds[0]?.id ?? null;
}

/** 指定ワールドを開くためのマップURLを生成する */
export function buildWorldMapHref(worldId: string | null | undefined): string {
  if (!worldId) {
    return '/';
  }
  return `/?world=${encodeURIComponent(worldId)}`;
}

/** クエリ指定のワールドIDから表示対象のワールドを解決する（未一致時は先頭ワールド） */
export function resolveActiveWorld(
  worlds: readonly WorldDefinition[],
  requestedWorldId: string | null | undefined,
): WorldDefinition | undefined {
  if (requestedWorldId) {
    const matched = worlds.find((world) => world.id === requestedWorldId);
    if (matched) {
      return matched;
    }
  }
  return worlds[0];
}
