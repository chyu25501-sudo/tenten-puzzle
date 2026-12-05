import { describe, expect, it } from 'vitest';
import type { StageDefinition } from '@/types/puzzle';
import {
  createInitialGameState,
  evaluateGameState,
  puzzleGameReducer,
  toCellKey,
} from './gameState';

const SAMPLE_STAGE: StageDefinition = {
  id: 'test-1',
  worldId: 'world-1',
  stageNumber: 1,
  title: 'テストステージ',
  targetSum: 10,
  grid: [
    ['.', 4, '.'],
    [2, '_', '_'],
    ['.', '_', '.'],
  ],
  tiles: [1, 3, 5],
};

const NEGATIVE_STAGE: StageDefinition = {
  id: 'test-2',
  worldId: 'world-1',
  stageNumber: 2,
  title: '負の数テスト',
  targetSum: 10,
  grid: [
    [12, '_', '.'],
    ['.', '_', 15],
    ['.', '_', '.'],
  ],
  tiles: [-5, -2, 17],
};

describe('puzzleGameReducer', () => {
  it('タップ選択→空きマス配置→配置済みマスタップで回収できる', () => {
    let state = createInitialGameState(SAMPLE_STAGE);

    // タイル0（値: 1）を選択
    state = puzzleGameReducer(state, { type: 'SELECT_TILE', tileId: 'tile-0' });
    expect(state.selectedTileId).toBe('tile-0');

    // 空きマス (2, 1) に配置
    state = puzzleGameReducer(state, {
      type: 'TAP_CELL',
      cellKey: toCellKey(2, 1),
    });
    expect(state.placedTileIds[toCellKey(2, 1)]).toBe('tile-0');
    expect(state.selectedTileId).toBeNull();
    expect(state.history).toHaveLength(1);

    // 未選択で配置済みマスをタップすると回収される
    state = puzzleGameReducer(state, {
      type: 'TAP_CELL',
      cellKey: toCellKey(2, 1),
    });
    expect(state.placedTileIds[toCellKey(2, 1)]).toBeUndefined();
    expect(state.history).toHaveLength(2);
  });

  it('配置済みマスへの差し替え、セル間の移動・入れ替え、Undo・リセットが正しく動作する', () => {
    let state = createInitialGameState(SAMPLE_STAGE);

    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(1, 1),
      tileId: 'tile-0',
    });
    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(1, 2),
      tileId: 'tile-1',
    });

    // セル間の入れ替え
    state = puzzleGameReducer(state, {
      type: 'MOVE_CELL_TILE',
      fromCellKey: toCellKey(1, 1),
      toCellKey: toCellKey(1, 2),
    });
    expect(state.placedTileIds[toCellKey(1, 1)]).toBe('tile-1');
    expect(state.placedTileIds[toCellKey(1, 2)]).toBe('tile-0');

    // Undo で入れ替え前に戻る
    state = puzzleGameReducer(state, { type: 'UNDO' });
    expect(state.placedTileIds[toCellKey(1, 1)]).toBe('tile-0');
    expect(state.placedTileIds[toCellKey(1, 2)]).toBe('tile-1');

    // 選択中タイルで配置済みマスをタップすると差し替わる
    state = puzzleGameReducer(state, { type: 'SELECT_TILE', tileId: 'tile-2' });
    state = puzzleGameReducer(state, {
      type: 'TAP_CELL',
      cellKey: toCellKey(1, 1),
    });
    expect(state.placedTileIds[toCellKey(1, 1)]).toBe('tile-2');

    // リセットで空に戻る
    state = puzzleGameReducer(state, { type: 'RESET' });
    expect(state.placedTileIds).toEqual({});
    expect(state.history).toEqual([]);
  });

  it('全マスが埋まり正誤判定が true になったときだけクリアモーダルが開く（2桁・負の数含む）', () => {
    let state = createInitialGameState(NEGATIVE_STAGE);

    // 不正解の配置で全マスを埋める
    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(0, 1),
      tileId: 'tile-0', // -5
    });
    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(1, 1),
      tileId: 'tile-1', // -2
    });
    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(2, 1),
      tileId: 'tile-2', // 17
    });

    expect(evaluateGameState(state).allEmptyCellsFilled).toBe(true);
    expect(evaluateGameState(state).isCorrect).toBe(false);
    expect(state.isClearModalOpen).toBe(false);

    // (0,1) と (1,1) を入れ替えると正解になる（12 + (-2) = 10, -5 + 15 = 10, -2 + (-5) + 17 = 10）
    state = puzzleGameReducer(state, {
      type: 'MOVE_CELL_TILE',
      fromCellKey: toCellKey(0, 1),
      toCellKey: toCellKey(1, 1),
    });

    expect(evaluateGameState(state).isCorrect).toBe(true);
    // クリア直後は盤面演出のため即座にはモーダルを開かない
    expect(state.isClearModalOpen).toBe(false);
    expect(state.hasShownClearModal).toBe(false);

    // 遅延後に OPEN_CLEAR_MODAL でモーダルが開く
    state = puzzleGameReducer(state, { type: 'OPEN_CLEAR_MODAL' });
    expect(state.isClearModalOpen).toBe(true);
    expect(state.hasShownClearModal).toBe(true);

    // モーダルを閉じても正解状態と表示済みフラグは維持される
    state = puzzleGameReducer(state, { type: 'CLOSE_CLEAR_MODAL' });
    expect(state.isClearModalOpen).toBe(false);
    expect(state.hasShownClearModal).toBe(true);
    expect(evaluateGameState(state).isCorrect).toBe(true);
  });

  it('同じ数字の重複タイルを独立したインスタンスとして扱える', () => {
    const dupStage: StageDefinition = {
      id: 'dup',
      worldId: 'world-1',
      stageNumber: 1,
      title: '重複',
      targetSum: 10,
      grid: [['_', '_']],
      tiles: [5, 5],
    };

    let state = createInitialGameState(dupStage);
    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(0, 0),
      tileId: 'tile-0',
    });
    expect(state.isClearModalOpen).toBe(false);

    state = puzzleGameReducer(state, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(0, 1),
      tileId: 'tile-1',
    });
    expect(evaluateGameState(state).isCorrect).toBe(true);
    expect(state.isClearModalOpen).toBe(false);

    state = puzzleGameReducer(state, { type: 'OPEN_CLEAR_MODAL' });
    expect(state.isClearModalOpen).toBe(true);

    // 1つ回収してももう1つは盤面に残る
    state = puzzleGameReducer(state, {
      type: 'REMOVE_FROM_CELL',
      cellKey: toCellKey(0, 0),
    });
    expect(state.placedTileIds[toCellKey(0, 0)]).toBeUndefined();
    expect(state.placedTileIds[toCellKey(0, 1)]).toBe('tile-1');
    expect(state.isClearModalOpen).toBe(false);
    expect(state.hasShownClearModal).toBe(false);
  });

  it('壁や固定数字マスへの配置操作は無視される', () => {
    const initial = createInitialGameState(SAMPLE_STAGE);
    const onWall = puzzleGameReducer(initial, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(0, 0),
      tileId: 'tile-0',
    });
    const onFixed = puzzleGameReducer(initial, {
      type: 'PLACE_TILE',
      cellKey: toCellKey(0, 1),
      tileId: 'tile-0',
    });

    expect(onWall.placedTileIds).toEqual({});
    expect(onFixed.placedTileIds).toEqual({});
  });
});
