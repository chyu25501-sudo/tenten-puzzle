'use client';

import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  createInitialGameState,
  evaluateGameState,
  getUsedTileIdSet,
  puzzleGameReducer,
  type TileInstance,
} from '@/lib/puzzle/gameState';
import type { StageDefinition } from '@/types/puzzle';

const CLEAR_MODAL_DELAY_MS = 3000;

export function usePuzzleGame(initialStage: StageDefinition) {
  const [state, dispatch] = useReducer(
    puzzleGameReducer,
    initialStage,
    createInitialGameState,
  );

  const validation = useMemo(() => evaluateGameState(state), [state]);
  const usedTileIds = useMemo(
    () => getUsedTileIdSet(state.placedTileIds),
    [state.placedTileIds],
  );
  const tileById = useMemo(() => {
    const map = new Map<string, TileInstance>();
    for (const tile of state.tileInstances) {
      map.set(tile.id, tile);
    }
    return map;
  }, [state.tileInstances]);

  const canUndo = state.history.length > 0;
  const canReset =
    Object.keys(state.placedTileIds).length > 0 || state.selectedTileId !== null;
  const isCleared = validation.allEmptyCellsFilled && validation.isCorrect;

  // クリア成立後、全マスが光る盤面を約3秒見せてからクリアモーダルを開く
  useEffect(() => {
    if (!isCleared || state.isClearModalOpen || state.hasShownClearModal) {
      return;
    }

    const timerId = window.setTimeout(() => {
      dispatch({ type: 'OPEN_CLEAR_MODAL' });
    }, CLEAR_MODAL_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isCleared, state.isClearModalOpen, state.hasShownClearModal]);

  const selectTile = useCallback((tileId: string | null) => {
    dispatch({ type: 'SELECT_TILE', tileId });
  }, []);

  const placeTile = useCallback((cellKey: string, tileId: string) => {
    dispatch({ type: 'PLACE_TILE', cellKey, tileId });
  }, []);

  const tapCell = useCallback((cellKey: string) => {
    dispatch({ type: 'TAP_CELL', cellKey });
  }, []);

  const removeFromCell = useCallback((cellKey: string) => {
    dispatch({ type: 'REMOVE_FROM_CELL', cellKey });
  }, []);

  const moveCellTile = useCallback((fromCellKey: string, toCellKey: string) => {
    dispatch({ type: 'MOVE_CELL_TILE', fromCellKey, toCellKey });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const closeClearModal = useCallback(() => {
    dispatch({ type: 'CLOSE_CLEAR_MODAL' });
  }, []);

  const loadStage = useCallback((stage: StageDefinition) => {
    dispatch({ type: 'LOAD_STAGE', stage });
  }, []);

  return {
    stage: state.stage,
    tileInstances: state.tileInstances,
    placedTileIds: state.placedTileIds,
    selectedTileId: state.selectedTileId,
    isClearModalOpen: state.isClearModalOpen,
    validation,
    usedTileIds,
    tileById,
    canUndo,
    canReset,
    isCleared,
    selectTile,
    placeTile,
    tapCell,
    removeFromCell,
    moveCellTile,
    undo,
    reset,
    closeClearModal,
    loadStage,
  };
}
