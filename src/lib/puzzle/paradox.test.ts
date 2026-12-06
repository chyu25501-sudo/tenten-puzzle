import { describe, expect, it } from 'vitest';
import type { CellInput } from '@/types/puzzle';
import { toCellKey } from './cells';
import {
  canTriggerParadox,
  collapseParadoxBoard,
  countNonWallCells,
  findParadoxSegments,
  type TrackedBoardCell,
} from './paradox';

function toTracked(
  grid: CellInput[][],
): TrackedBoardCell<string | null>[][] {
  return grid.map((row, r) =>
    row.map((cell, c) => ({
      cell,
      meta: cell === '.' ? null : toCellKey(r, c),
    })),
  );
}

function toGrid(board: TrackedBoardCell<string | null>[][]): CellInput[][] {
  return board.map((row) => row.map((item) => item.cell));
}

describe('paradox detection & collapse', () => {
  it('完成した対象ラインの合計がちょうど0のときだけパラドックスを検出する', () => {
    const grid: CellInput[][] = [
      [5, '_', '.'],
      [2, '_', '.'],
      [5, '_', '.'],
    ];

    // 未完成ラインは途中和0でも検出しない
    expect(findParadoxSegments([[3, -3, '_']], {})).toEqual([]);

    // 横1行目（2 + (-2) = 0）のみ検出
    const segments = findParadoxSegments(grid, {
      [toCellKey(1, 1)]: -2,
    });
    expect(segments).toHaveLength(1);
    expect(segments[0].direction).toBe('horizontal');
    expect(segments[0].cells).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
    ]);
  });

  it('横ラインのパラドックス消滅後、上下の行がくっつき新しいラインが形成される', () => {
    const grid: CellInput[][] = [
      [5, '_'],
      [2, '_'],
      [5, '_'],
    ];
    const tracked = toTracked(grid);
    const segments = findParadoxSegments(grid, { [toCellKey(1, 1)]: -2 });

    const { board, removedMetas } = collapseParadoxBoard(
      tracked,
      segments,
      () => null,
    );

    expect(toGrid(board)).toEqual([
      [5, '_'],
      [5, '_'],
    ]);
    expect(board[0][1].meta).toBe('0,1');
    expect(board[1][1].meta).toBe('2,1');
    expect(removedMetas).toEqual(['1,0', '1,1']);
  });

  it('縦ラインのパラドックス消滅後、左右の列がくっつく', () => {
    const grid: CellInput[][] = [
      [5, 2, 5],
      ['_', '_', '_'],
    ];
    const tracked = toTracked(grid);
    const segments = findParadoxSegments(grid, { [toCellKey(1, 1)]: -2 });

    const { board } = collapseParadoxBoard(tracked, segments, () => null);

    expect(toGrid(board)).toEqual([
      [5, 5],
      ['_', '_'],
    ]);
    expect(board[1][0].meta).toBe('1,0');
    expect(board[1][1].meta).toBe('1,2');
  });

  it('縦横同時のパラドックス（十字交差）で上下左右が正しくくっつく', () => {
    const grid: CellInput[][] = [
      [5, 2, 5],
      [3, '_', -1],
      [5, 0, 5],
    ];
    const tracked = toTracked(grid);
    const segments = findParadoxSegments(grid, { [toCellKey(1, 1)]: -2 });
    expect(segments).toHaveLength(2);

    const { board } = collapseParadoxBoard(tracked, segments, () => null);

    expect(toGrid(board)).toEqual([
      [5, 5],
      [5, 5],
    ]);
  });

  it('全ラインがパラドックスで消滅すると空盤面（非壁セル0）になる', () => {
    const grid: CellInput[][] = [[3, '_']];
    const tracked = toTracked(grid);
    const segments = findParadoxSegments(grid, { [toCellKey(0, 1)]: -3 });

    const { board } = collapseParadoxBoard(tracked, segments, () => null);
    expect(board).toEqual([]);
    expect(countNonWallCells(toGrid(board))).toBe(0);
  });
});

describe('canTriggerParadox', () => {
  it('解で使わない場合でも、いずれかの対象ラインを合計0にできれば true を返す', () => {
    // 通常解は 12 + (-2) = 10 だが、-12 がリストにあれば 12 + (-12) = 0 にできる
    expect(canTriggerParadox([[12, '_']], [-12, -2])).toBe(true);

    // 2マスの組み合わせで合計 0 にできる（-5 + 5 = 0）
    expect(canTriggerParadox([['_', '_']], [-5, 5, 10])).toBe(true);

    // 固定数字と複数タイルの組み合わせで 0 にできる（1 + 0 + (-1) = 0）
    expect(canTriggerParadox([[1, '_', '_']], [-1, 0, 10])).toBe(true);

    // 固定数字だけのラインが既に 0
    expect(canTriggerParadox([[4, -4]], [])).toBe(true);
  });

  it('どの対象ラインも合計0にできない場合は false を返す', () => {
    // 正の数のみ
    expect(canTriggerParadox([[2, '_', 5]], [1, 3, 7])).toBe(false);

    // 負の数はあるが、所持枚数不足（-5 が1枚しかなく 10 + (-5) + (-5) = 0 は作れない）
    expect(canTriggerParadox([[10, '_', '_']], [-5, 2, 3])).toBe(false);

    // タイル数が対象ラインの空きマス数に満たない
    expect(canTriggerParadox([['_', '_', '_']], [0, 0])).toBe(false);

    // 対象ラインが存在しない（単発1マスのみ）
    expect(canTriggerParadox([['_']], [0])).toBe(false);
  });
});
