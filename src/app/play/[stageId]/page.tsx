import { notFound } from 'next/navigation';
import { PuzzlePlayView } from '@/components/puzzle/PuzzlePlayView';
import { STAGE_MAP, STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';

interface PlayStagePageProps {
  readonly params: Promise<{ readonly stageId: string }>;
}

export function generateStaticParams() {
  return STAGES.map((stage) => ({
    stageId: stage.id,
  }));
}

export default async function PlayStagePage({ params }: PlayStagePageProps) {
  const { stageId } = await params;
  const stage = STAGE_MAP.get(stageId);

  if (!stage) {
    notFound();
  }

  return <PuzzlePlayView stage={stage} worlds={WORLDS} />;
}
