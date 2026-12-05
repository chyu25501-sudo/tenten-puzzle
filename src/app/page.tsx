import { Suspense } from 'react';
import { WorldMapView } from '@/components/world/WorldMapView';
import { STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <WorldMapView worlds={WORLDS} stages={STAGES} />
    </Suspense>
  );
}
