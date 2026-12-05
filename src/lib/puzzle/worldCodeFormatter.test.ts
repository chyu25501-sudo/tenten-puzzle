import { describe, expect, it } from 'vitest';
import type { WorldDefinition, WorldStageNode } from '@/types/puzzle';
import {
  formatWorldCode,
  snapPercent,
  toggleUnlockEdge,
  wouldCreateCycle,
} from './worldCodeFormatter';

describe('snapPercent', () => {
  it('0〜100の範囲に丸め、ステップ指定時に吸着する', () => {
    expect(snapPercent(12.6, 1)).toBe(13);
    expect(snapPercent(12.6, 5)).toBe(15);
    expect(snapPercent(12.4, 5)).toBe(10);
    expect(snapPercent(-10, 5)).toBe(0);
    expect(snapPercent(108, 5)).toBe(100);
  });
});

describe('toggleUnlockEdge / wouldCreateCycle', () => {
  const baseNodes: WorldStageNode[] = [
    { stageId: 'w1-1', x: 20, y: 50, unlockAfter: [] },
    { stageId: 'w1-2', x: 50, y: 50, unlockAfter: ['w1-1'] },
    { stageId: 'w1-3', x: 80, y: 50, unlockAfter: [] },
  ];

  it('未接続なら unlockAfter に追加し、接続済みなら解除する', () => {
    const added = toggleUnlockEdge(baseNodes, 'w1-2', 'w1-3');
    expect(added.action).toBe('added');
    expect(added.nodes[2].unlockAfter).toEqual(['w1-2']);

    const removed = toggleUnlockEdge(added.nodes, 'w1-2', 'w1-3');
    expect(removed.action).toBe('removed');
    expect(removed.nodes[2].unlockAfter).toEqual([]);
  });

  it('循環参照になる接続と自己参照を拒否する', () => {
    expect(wouldCreateCycle(baseNodes, 'w1-2', 'w1-1')).toBe(true);

    const cyclic = toggleUnlockEdge(baseNodes, 'w1-2', 'w1-1');
    expect(cyclic.action).toBe('ignored-cycle');
    expect(cyclic.nodes[0].unlockAfter).toEqual([]);

    const selfLoop = toggleUnlockEdge(baseNodes, 'w1-1', 'w1-1');
    expect(selfLoop.action).toBe('ignored-invalid');
  });
});

describe('formatWorldCode', () => {
  it('worlds.ts 形式のコードリテラルを正しく整形する', () => {
    const world: WorldDefinition = {
      id: 'world-1',
      name: 'ワールド 1',
      nodes: [
        { stageId: 'w1-1', x: 15, y: 65, unlockAfter: [] },
        { stageId: 'w1-2', x: 45, y: 40, unlockAfter: ['w1-1'] },
      ],
    };

    const code = formatWorldCode(world);

    expect(code).toBe(
      [
        '  {',
        "    id: 'world-1',",
        "    name: 'ワールド 1',",
        '    nodes: [',
        '      {',
        "        stageId: 'w1-1',",
        '        x: 15,',
        '        y: 65,',
        '        unlockAfter: [],',
        '      },',
        '      {',
        "        stageId: 'w1-2',",
        '        x: 45,',
        '        y: 40,',
        "        unlockAfter: ['w1-1'],",
        '      },',
        '    ],',
        '  },',
      ].join('\n'),
    );
  });
});
