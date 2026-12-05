'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Grid3X3, Map as MapIcon } from 'lucide-react';
import type { StageDefinition, WorldDefinition } from '@/types/puzzle';
import { StageEditor } from './StageEditor';
import { WorldMapEditor } from './WorldMapEditor';

type EditorMode = 'stage' | 'map';

interface EditorWorkspaceProps {
  readonly existingStages: readonly StageDefinition[];
  readonly existingWorlds: readonly WorldDefinition[];
}

export function EditorWorkspace({
  existingStages,
  existingWorlds,
}: EditorWorkspaceProps) {
  const [mode, setMode] = useState<EditorMode>('stage');

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-5 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2dfd5]/14 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-[#d6bc84]/40 bg-[#d6bc84]/12 px-2 py-0.5 text-[10px] font-semibold tracking-widest text-[#e8cf95]">
              DEV ONLY
            </span>
            <span className="text-[11px] tracking-[0.26em] text-[#8a94a6]">
              TENTEN PUZZLE
            </span>
          </div>
          <h1 className="font-display mt-1.5 text-2xl font-normal tracking-wider text-[#f0ede4]">
            {mode === 'stage' ? 'ステージエディタ' : 'マップ配置エディタ'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center rounded-lg border border-[#e2dfd5]/16 bg-[#091224]/80 p-1"
            role="tablist"
            aria-label="エディタモード切替"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'stage'}
              onClick={() => setMode('stage')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium tracking-wider transition-colors ${
                mode === 'stage'
                  ? 'ivory-tile border border-[#f5f0e4]/60'
                  : 'text-[#b8c4d9] hover:text-[#f0ede4]'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ステージ編集</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'map'}
              onClick={() => setMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium tracking-wider transition-colors ${
                mode === 'map'
                  ? 'ivory-tile border border-[#f5f0e4]/60'
                  : 'text-[#b8c4d9] hover:text-[#f0ede4]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>マップ配置</span>
            </button>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2dfd5]/18 bg-white/[0.03] px-3 py-2 text-xs text-[#d8e0ef] hover:bg-white/[0.08]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>マップへ戻る</span>
          </Link>
        </div>
      </header>

      <div className="mt-6">
        {mode === 'stage' ? (
          <StageEditor existingStages={existingStages} />
        ) : (
          <WorldMapEditor
            existingStages={existingStages}
            existingWorlds={existingWorlds}
          />
        )}
      </div>
    </div>
  );
}
