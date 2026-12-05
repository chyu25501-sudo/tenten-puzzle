import { PuzzlePlayView } from '@/components/puzzle/PuzzlePlayView';
import { STAGES } from '@/data/stages';

export default function HomePage() {
  return <PuzzlePlayView stages={STAGES} />;
}
