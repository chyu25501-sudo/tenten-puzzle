import { Grid3X3 } from 'lucide-react';
import { STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Grid3X3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              TENTEN PUZZLE
            </h1>
            <p className="text-sm text-slate-500">
              ルール推測系計算パズル（開発土台）
            </p>
          </div>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              登録ワールド数
            </dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-900">
              {WORLDS.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              登録ステージ数
            </dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-900">
              {STAGES.length}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
