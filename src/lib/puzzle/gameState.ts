import type { StageDefinition, TileInput } from '@/types/puzzle';
import { isEmptyCell, parseCellKey, toCellKey } from './cells';
import type { TilePlacementMap, ValidationResult } from './types';
import { checkSolution } from './validator';

/** トレイ上の各タイルを一意に識別するインスタンス */
export interface TileInstance {
  readonly id: string;
  readonly index: number;
  readonly value: TileInput;
}

/** 盤面セルキー -> 配置済みタイルID のマップ */
export type PlacedTileIdMap = Readonly<Record<string, string>>;

/** プレイ画面の状態 */
export interface PuzzleGameState {
  readonly stage: StageDefinition;
  readonly tileInstances: readonly TileInstance[];
  readonly placedTileIds: PlacedTileIdMap;
  readonly history: readonly PlacedTileIdMap[];
  readonly selectedTileId: string | null;
  readonly isClearModalOpen: boolean;
  readonly hasShownClearModal: boolean;
}

export type PuzzleGameAction =
  | { readonly type: 'SELECT_TILE'; readonly tileId: string | null }
  | { readonly type: 'PLACE_TILE'; readonly cellKey: string; readonly tileId: string }
  | { readonly type: 'TAP_CELL'; readonly cellKey: string }
  | { readonly type: 'REMOVE_FROM_CELL'; readonly cellKey: string }
  | { readonly type: 'MOVE_CELL_TILE'; readonly fromCellKey: string; readonly toCellKey: string }
  | { readonly type: 'UNDO' }
  | { readonly type: 'RESET' }
  | { readonly type: 'CLOSE_CLEAR_MODAL' }
  | { readonly type: 'OPEN_CLEAR_MODAL' }
  | { readonly type: 'LOAD_STAGE'; readonly stage: StageDefinition };

/** ステージ定義からタイルインスタンス一覧を生成する */
export function createTileInstances(stage: StageDefinition): TileInstance[] {
  return stage.tiles.map((value, index) => ({
    id: `tile-${index}`,
    index,
    value,
  }));
}

/** 指定セルキーがステージ盤面上の空きマス（'_'）かどうか判定する */
function isStageEmptyCell(stage: StageDefinition, cellKey: string): boolean {
  const coord = parseCellKey(cellKey);
  if (coord === null) {
    return false;
  }
  const row = stage.grid[coord.row];
  if (!row || coord.col >= row.length) {
    return false;
  }
  return isEmptyCell(row[coord.col]);
}

/** 配置済みタイルIDマップから、正誤判定用の TilePlacementMap へ変換する */
export function buildPlacementMap(
  tileInstances: readonly TileInstance[],
  placedTileIds: PlacedTileIdMap,
): TilePlacementMap {
  const tileById = new Map(tileInstances.map((tile) => [tile.id, tile.value]));
  const result: Record<string, TileInput> = {};

  for (const [cellKey, tileId] of Object.entries(placedTileIds)) {
    const value = tileById.get(tileId);
    if (value !== undefined) {
      result[cellKey] = value;
    }
  }

  return result;
}

/** 現在のゲーム状態に対する正誤判定結果を計算する */
export function evaluateGameState(state: PuzzleGameState): ValidationResult {
  const placementMap = buildPlacementMap(state.tileInstances, state.placedTileIds);
  return checkSolution(
    state.stage.grid,
    state.stage.tiles,
    placementMap,
    state.stage.targetSum,
  );
}

/** 使用済みタイルIDの集合を返す */
export function getUsedTileIdSet(placedTileIds: PlacedTileIdMap): Set<string> {
  return new Set(Object.values(placedTileIds));
}

/** 初期ゲーム状態を作成する */
export function createInitialGameState(stage: StageDefinition): PuzzleGameState {
  return {
    stage,
    tileInstances: createTileInstances(stage),
    placedTileIds: {},
    history: [],
    selectedTileId: null,
    isClearModalOpen: false,
    hasShownClearModal: false,
  };
}

function commitPlacementChange(
  state: PuzzleGameState,
  nextPlacedTileIds: PlacedTileIdMap,
): PuzzleGameState {
  return {
    ...state,
    placedTileIds: nextPlacedTileIds,
    history: [...state.history, state.placedTileIds],
    selectedTileId: null,
    isClearModalOpen: false,
    hasShownClearModal: false,
  };
}

/** プレイ画面の状態遷移リデューサー */
export function puzzleGameReducer(
  state: PuzzleGameState,
  action: PuzzleGameAction,
): PuzzleGameState {
  switch (action.type) {
    case 'LOAD_STAGE':
      return createInitialGameState(action.stage);

    case 'SELECT_TILE': {
      if (action.tileId === null) {
        return { ...state, selectedTileId: null };
      }
      const usedTileIds = getUsedTileIdSet(state.placedTileIds);
      if (usedTileIds.has(action.tileId)) {
        return state;
      }
      const exists = state.tileInstances.some((tile) => tile.id === action.tileId);
      if (!exists) {
        return state;
      }
      return {
        ...state,
        selectedTileId: state.selectedTileId === action.tileId ? null : action.tileId,
      };
    }

    case 'PLACE_TILE': {
      const { cellKey, tileId } = action;
      if (!isStageEmptyCell(state.stage, cellKey)) {
        return state;
      }
      const exists = state.tileInstances.some((tile) => tile.id === tileId);
      if (!exists) {
        return state;
      }

      // すでに同じセルに同じタイルがある場合は何もしない
      if (state.placedTileIds[cellKey] === tileId) {
        return { ...state, selectedTileId: null };
      }

      const nextPlaced: Record<string, string> = { ...state.placedTileIds };

      // 対象タイルが別のセルに配置済みだった場合はそこから外す
      for (const [existingKey, existingTileId] of Object.entries(nextPlaced)) {
        if (existingTileId === tileId) {
          delete nextPlaced[existingKey];
        }
      }

      nextPlaced[cellKey] = tileId;
      return commitPlacementChange(state, nextPlaced);
    }

    case 'TAP_CELL': {
      const { cellKey } = action;
      if (!isStageEmptyCell(state.stage, cellKey)) {
        return state;
      }

      // タイル選択中なら配置（すでに別タイルがあれば差し替え）
      if (state.selectedTileId !== null) {
        const nextPlaced: Record<string, string> = {
          ...state.placedTileIds,
          [cellKey]: state.selectedTileId,
        };
        return commitPlacementChange(state, nextPlaced);
      }

      // 未選択状態で配置済みマスをタップしたら回収
      if (state.placedTileIds[cellKey] !== undefined) {
        const nextPlaced: Record<string, string> = { ...state.placedTileIds };
        delete nextPlaced[cellKey];
        return commitPlacementChange(state, nextPlaced);
      }

      return state;
    }

    case 'REMOVE_FROM_CELL': {
      const { cellKey } = action;
      if (state.placedTileIds[cellKey] === undefined) {
        return state;
      }
      const nextPlaced: Record<string, string> = { ...state.placedTileIds };
      delete nextPlaced[cellKey];
      return commitPlacementChange(state, nextPlaced);
    }

    case 'MOVE_CELL_TILE': {
      const { fromCellKey, toCellKey } = action;
      if (fromCellKey === toCellKey) {
        return state;
      }
      if (!isStageEmptyCell(state.stage, toCellKey)) {
        return state;
      }
      const movingTileId = state.placedTileIds[fromCellKey];
      if (movingTileId === undefined) {
        return state;
      }

      const nextPlaced: Record<string, string> = { ...state.placedTileIds };
      const targetTileId = nextPlaced[toCellKey];

      nextPlaced[toCellKey] = movingTileId;
      if (targetTileId !== undefined) {
        // 移動先に別タイルがあれば入れ替える
        nextPlaced[fromCellKey] = targetTileId;
      } else {
        delete nextPlaced[fromCellKey];
      }

      return commitPlacementChange(state, nextPlaced);
    }

    case 'UNDO': {
      if (state.history.length === 0) {
        return state;
      }
      const previousPlaced = state.history[state.history.length - 1];
      return {
        ...state,
        placedTileIds: previousPlaced,
        history: state.history.slice(0, -1),
        selectedTileId: null,
        isClearModalOpen: false,
        hasShownClearModal: false,
      };
    }

    case 'RESET': {
      if (Object.keys(state.placedTileIds).length === 0 && state.selectedTileId === null) {
        return state;
      }
      return {
        ...state,
        placedTileIds: {},
        history: [],
        selectedTileId: null,
        isClearModalOpen: false,
        hasShownClearModal: false,
      };
    }

    case 'CLOSE_CLEAR_MODAL':
      return {
        ...state,
        isClearModalOpen: false,
        hasShownClearModal: true,
      };

    case 'OPEN_CLEAR_MODAL': {
      const validation = evaluateGameState(state);
      if (!validation.allEmptyCellsFilled || !validation.isCorrect) {
        return state;
      }
      return {
        ...state,
        isClearModalOpen: true,
        hasShownClearModal: true,
      };
    }
  }
}

/** 盤面のセル座標からキーを取得するための再エクスポート */
export { toCellKey };
