import type { WorldDefinition, WorldStageNode } from '@/types/puzzle';

function escapeSingleQuoted(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * 座標（%）を 0〜100 の範囲に収め、必要に応じて指定ステップ（例: 5%）にスナップする。
 */
export function snapPercent(value: number, step = 1): number {
  const clamped = Math.min(100, Math.max(0, value));
  const safeStep = step > 0 ? step : 1;
  const snapped = Math.round(clamped / safeStep) * safeStep;
  return Math.min(100, Math.max(0, snapped));
}

/**
 * fromStageId -> toStageId の依存関係を追加した場合に循環参照が発生するか判定する。
 */
export function wouldCreateCycle(
  nodes: readonly WorldStageNode[],
  fromStageId: string,
  toStageId: string,
): boolean {
  if (fromStageId === toStageId) {
    return true;
  }

  // toStageId を前提とする先（依存先方向）へ辿って fromStageId に到達できるか確認
  // 等価に、fromStageId の unlockAfter を遡って toStageId に到達できるなら循環になる
  const nodeById = new Map(nodes.map((node) => [node.stageId, node]));
  const visited = new Set<string>();
  const stack: string[] = [fromStageId];

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (!currentId || visited.has(currentId)) {
      continue;
    }
    if (currentId === toStageId) {
      return true;
    }
    visited.add(currentId);

    const currentNode = nodeById.get(currentId);
    if (!currentNode) {
      continue;
    }
    for (const prereqId of currentNode.unlockAfter) {
      if (!visited.has(prereqId)) {
        stack.push(prereqId);
      }
    }
  }

  return false;
}

export interface ToggleEdgeResult {
  readonly nodes: WorldStageNode[];
  readonly action: 'added' | 'removed' | 'ignored-cycle' | 'ignored-invalid';
}

/**
 * fromStageId -> toStageId（toStageId の unlockAfter に fromStageId を含める）の接続をトグルする。
 */
export function toggleUnlockEdge(
  nodes: readonly WorldStageNode[],
  fromStageId: string,
  toStageId: string,
): ToggleEdgeResult {
  if (fromStageId === toStageId) {
    return { nodes: [...nodes], action: 'ignored-invalid' };
  }

  const fromExists = nodes.some((node) => node.stageId === fromStageId);
  const toNode = nodes.find((node) => node.stageId === toStageId);
  if (!fromExists || !toNode) {
    return { nodes: [...nodes], action: 'ignored-invalid' };
  }

  const alreadyConnected = toNode.unlockAfter.includes(fromStageId);
  if (alreadyConnected) {
    return {
      action: 'removed',
      nodes: nodes.map((node) =>
        node.stageId === toStageId
          ? {
              ...node,
              unlockAfter: node.unlockAfter.filter((id) => id !== fromStageId),
            }
          : node,
      ),
    };
  }

  if (wouldCreateCycle(nodes, fromStageId, toStageId)) {
    return { nodes: [...nodes], action: 'ignored-cycle' };
  }

  return {
    action: 'added',
    nodes: nodes.map((node) =>
      node.stageId === toStageId
        ? {
            ...node,
            unlockAfter: [...node.unlockAfter, fromStageId],
          }
        : node,
    ),
  };
}

/**
 * WorldDefinition を src/data/worlds.ts の WORLDS 配列へそのまま貼り付けられるコードに整形する。
 */
export function formatWorldCode(world: WorldDefinition): string {
  const nodeBlocks = world.nodes.map((node) => {
    const unlockList = node.unlockAfter
      .map((id) => `'${escapeSingleQuoted(id)}'`)
      .join(', ');

    return [
      '      {',
      `        stageId: '${escapeSingleQuoted(node.stageId)}',`,
      `        x: ${node.x},`,
      `        y: ${node.y},`,
      `        unlockAfter: [${unlockList}],`,
      '      },',
    ].join('\n');
  });

  return [
    '  {',
    `    id: '${escapeSingleQuoted(world.id)}',`,
    `    name: '${escapeSingleQuoted(world.name)}',`,
    '    nodes: [',
    ...nodeBlocks,
    '    ],',
    '  },',
  ].join('\n');
}
