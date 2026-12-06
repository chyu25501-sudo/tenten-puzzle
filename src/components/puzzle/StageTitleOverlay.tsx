'use client';

import { useEffect, useState } from 'react';

interface StageTitleOverlayProps {
  readonly stageId: string;
  readonly title: string;
}

const INTRO_DURATION_MS = 2350;

/**
 * ステージ画面へ移行した直後に、画面中央へ大きくステージタイトルを
 * フェードイン→フェードアウトで表示する演出オーバーレイ。
 */
export function StageTitleOverlay({ stageId, title }: StageTitleOverlayProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setVisible(false);
    }, INTRO_DURATION_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [stageId, title]);

  if (!visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="animate-stage-title-backdrop pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#0a1529]/55 px-6 backdrop-blur-[2px]"
    >
      <div className="animate-stage-title-text flex flex-col items-center text-center">
        <div className="hairline-divider mb-5 w-24" />
        <p className="text-xs font-medium tracking-[0.38em] text-[#d6bc84]/90 sm:text-sm">
          {stageId}
        </p>
        <p className="font-display mt-2.5 pl-[0.26em] text-4xl font-normal tracking-[0.26em] text-[#f6f1e4] drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:text-6xl">
          {title}
        </p>
        <div className="hairline-divider mt-6 w-24" />
      </div>
    </div>
  );
}
