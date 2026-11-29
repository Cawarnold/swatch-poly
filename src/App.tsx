import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { ActionBar } from './components/ui/ActionBar';
import { EndTurnButton } from './components/ui/EndTurnButton';
import { MatchOverlay } from './components/ui/MatchOverlay';
import { NewGameModal } from './components/ui/NewGameModal';
import { TopBar } from './components/ui/TopBar';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const clearSelection = useGameStore((s) => s.clearSelection);
  const isNewGameModalOpen = useGameStore((s) => s.ui.isNewGameModalOpen);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isNewGameModalOpen) {
          setNewGameModalOpen(false);
        } else {
          clearSelection();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearSelection, isNewGameModalOpen, setNewGameModalOpen]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-950">
      <GameCanvas />
      <TopBar />
      <ActionBar />
      <EndTurnButton />
      <MatchOverlay />
      <NewGameModal />
    </main>
  );
}
