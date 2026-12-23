import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { ActionBar } from './components/ui/ActionBar';
import { CameraControls } from './components/ui/CameraControls';
import { CityRewardModal } from './components/ui/CityRewardModal';
import { EndTurnButton } from './components/ui/EndTurnButton';
import { MatchOverlay } from './components/ui/MatchOverlay';
import { NewGameModal } from './components/ui/NewGameModal';
import { TechTreeModal } from './components/ui/TechTreeModal';
import { TopBar } from './components/ui/TopBar';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const clearSelection = useGameStore((s) => s.clearSelection);
  const isNewGameModalOpen = useGameStore((s) => s.ui.isNewGameModalOpen);
  const isTechTreeOpen = useGameStore((s) => s.ui.isTechTreeOpen);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isTechTreeOpen) {
          setTechTreeOpen(false);
        } else if (isNewGameModalOpen) {
          setNewGameModalOpen(false);
        } else {
          clearSelection();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearSelection,
    isNewGameModalOpen,
    isTechTreeOpen,
    setNewGameModalOpen,
    setTechTreeOpen,
  ]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-950">
      <GameCanvas />
      <TopBar />
      <CameraControls />
      <ActionBar />
      <EndTurnButton />
      <CityRewardModal />
      <TechTreeModal />
      <MatchOverlay />
      <NewGameModal />
    </main>
  );
}
