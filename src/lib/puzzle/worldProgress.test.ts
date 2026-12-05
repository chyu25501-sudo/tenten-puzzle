import { describe, expect, it } from 'vitest';
import type { WorldDefinition } from '@/types/puzzle';
import {
  buildWorldEdges,
  buildWorldMapHref,
  findWorldIdForStage,
  getStageNodeStatus,
  isStageUnlockedInWorlds,
  resolveActiveWorld,
} from './worldProgress';

const SAMPLE_WORLD: WorldDefinition = {
  id: 'world-test',
  name: 'テストワールド',
  nodes: [
    { stageId: 's1', x: 10, y: 50, unlockAfter: [] },
    { stageId: 's2', x: 40, y: 30, unlockAfter: ['s1'] },
    { stageId: 's3', x: 40, y: 70, unlockAfter: ['s1'] },
    { stageId: 's4', x: 80, y: 50, unlockAfter: ['s2', 's3'] },
  ],
};

describe('worldProgress', () => {
  it('unlockAfter とクリア状況から cleared / available / locked を正しく判定する', () => {
    const empty = new Set<string>();
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[0], empty)).toBe('available');
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[1], empty)).toBe('locked');
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[3], empty)).toBe('locked');

    const clearedS1 = new Set<string>(['s1']);
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[0], clearedS1)).toBe('cleared');
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[1], clearedS1)).toBe('available');
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[2], clearedS1)).toBe('available');
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[3], clearedS1)).toBe('locked');

    // 複数前提（s2 と s3）は両方クリアで解放
    const clearedS1S2 = new Set<string>(['s1', 's2']);
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[3], clearedS1S2)).toBe('locked');

    const clearedS1S2S3 = new Set<string>(['s1', 's2', 's3']);
    expect(getStageNodeStatus(SAMPLE_WORLD.nodes[3], clearedS1S2S3)).toBe(
      'available',
    );
  });

  it('unlockAfter から接続エッジを生成し、解放・完了状態を正しく設定する', () => {
    const cleared = new Set<string>(['s1', 's2']);
    const edges = buildWorldEdges(SAMPLE_WORLD, cleared);

    expect(edges).toHaveLength(4);
    expect(edges.find((e) => e.id === 's1->s2')).toMatchObject({
      isUnlocked: true,
      isCompleted: true,
    });
    expect(edges.find((e) => e.id === 's1->s3')).toMatchObject({
      isUnlocked: true,
      isCompleted: false,
    });
    expect(edges.find((e) => e.id === 's2->s4')).toMatchObject({
      isUnlocked: true,
      isCompleted: false,
    });
    expect(edges.find((e) => e.id === 's3->s4')).toMatchObject({
      isUnlocked: false,
      isCompleted: false,
    });
  });

  it('isStageUnlockedInWorlds で解放済みかどうかを判定できる', () => {
    expect(isStageUnlockedInWorlds('s1', [SAMPLE_WORLD], new Set())).toBe(true);
    expect(isStageUnlockedInWorlds('s2', [SAMPLE_WORLD], new Set())).toBe(false);
    expect(
      isStageUnlockedInWorlds('s2', [SAMPLE_WORLD], new Set(['s1'])),
    ).toBe(true);
  });

  it('ステージから所属ワールドと戻り先URLを解決し、表示ワールドを選択できる', () => {
    const secondWorld: WorldDefinition = {
      id: 'world-2',
      name: 'ワールド 2',
      nodes: [{ stageId: 'w2-1', x: 20, y: 50, unlockAfter: ['s4'] }],
    };
    const worlds = [SAMPLE_WORLD, secondWorld];

    expect(findWorldIdForStage('w2-1', worlds)).toBe('world-2');
    expect(findWorldIdForStage('unknown', worlds, 'world-2')).toBe('world-2');
    expect(findWorldIdForStage('unknown', worlds)).toBe('world-test');

    expect(buildWorldMapHref('world-2')).toBe('/?world=world-2');
    expect(buildWorldMapHref(null)).toBe('/');

    expect(resolveActiveWorld(worlds, 'world-2')?.id).toBe('world-2');
    expect(resolveActiveWorld(worlds, 'non-existent')?.id).toBe('world-test');
    expect(resolveActiveWorld(worlds, null)?.id).toBe('world-test');
  });
});
