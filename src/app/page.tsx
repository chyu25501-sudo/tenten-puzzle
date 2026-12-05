import { WorldMapView } from '@/components/world/WorldMapView';
import { STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';

export default function HomePage() {
  return <WorldMapView worlds={WORLDS} stages={STAGES} />;
}
