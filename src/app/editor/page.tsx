import { notFound } from 'next/navigation';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';
import { STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';

export default function EditorPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return (
    <EditorWorkspace existingStages={STAGES} existingWorlds={WORLDS} />
  );
}
