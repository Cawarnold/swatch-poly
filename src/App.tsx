import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { ActionBar } from './components/ui/ActionBar';
import { EndTurnButton } from './components/ui/EndTurnButton';
import { TopBar } from './components/ui/TopBar';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const clearSelection = useGameStore((s) => s.clearSelection);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSelection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearSelection]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-950">
      <GameCanvas />
      <TopBar />
      <ActionBar />
      <EndTurnButton />
    </main>
  );
}
