'use client';

import { useEffect } from 'react';
import { ArrowRight, RotateCcw, X } from 'lucide-react';

interface ClearModalProps {
  readonly isOpen: boolean;
  readonly stageLabel: string;
  readonly hasNextStage: boolean;
  readonly onNextStage: () => void;
  readonly onReplay: () => void;
  readonly onClose: () => void;
}

export function ClearModal({
  isOpen,
  stageLabel,
  hasNextStage,
  onNextStage,
  onReplay,
  onClose,
}: ClearModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081021]/75 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-reveal relative w-full max-w-sm rounded-xl border border-[#d6bc84]/35 bg-[#12203b]/95 px-8 py-9 text-center shadow-[0_24px_64px_rgba(5,10,22,0.7)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* 四隅の微細なコーナー装飾 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l border-t border-[#d6bc84]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r border-t border-[#d6bc84]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[#d6bc84]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[#d6bc84]/45"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-md text-[#8a94a6] transition-colors hover:bg-white/5 hover:text-[#e8e6df] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* 静謐な天文・幾何学エンブレム */}
        <div className="mx-auto flex h-14 w-14 items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 text-[#d6bc84]"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="32"
              cy="32"
              r="24"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.45"
            />
            <circle
              cx="32"
              cy="32"
              r="16"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeDasharray="2 3"
              strokeOpacity="0.4"
            />
            <path
              d="M32 10 L35.5 28.5 L54 32 L35.5 35.5 L32 54 L28.5 35.5 L10 32 L28.5 28.5 Z"
              stroke="currentColor"
              strokeWidth="1"
              fill="currentColor"
              fillOpacity="0.14"
            />
            <circle cx="32" cy="32" r="2.2" fill="currentColor" />
          </svg>
        </div>

        <p className="mt-4 text-[11px] font-medium tracking-[0.24em] text-[#8a94a6]">
          {stageLabel}
        </p>
        <h2
          id="clear-modal-title"
          className="font-display mt-1.5 text-2xl font-normal tracking-[0.18em] text-[#f4efe3]"
        >
          クリア
        </h2>

        <div className="hairline-divider mx-auto my-6 w-28" aria-hidden="true" />

        <div className="flex flex-col gap-2.5">
          {hasNextStage && (
            <button
              type="button"
              onClick={onNextStage}
              className="ivory-tile inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#f5f0e4]/60 px-5 py-3 text-sm font-medium tracking-wider transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101622]"
            >
              <span>次のステージへ</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onReplay}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#e2dfd5]/16 bg-white/[0.03] px-5 py-2.5 text-sm font-medium tracking-wider text-[#d8d5cc] transition-colors hover:border-[#d6bc84]/40 hover:bg-white/[0.06] hover:text-[#f4efe3] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>もう一度遊ぶ</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg px-5 py-2 text-xs tracking-widest text-[#8a94a6] transition-colors hover:text-[#e8e6df] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6bc84]"
          >
            盤面を見る
          </button>
        </div>
      </div>
    </div>
  );
}
