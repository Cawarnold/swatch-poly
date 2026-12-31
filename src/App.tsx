import { lazy, Suspense, useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { ActionBar } from './components/ui/ActionBar';
import { CameraControls } from './components/ui/CameraControls';
import { CityRewardModal } from './components/ui/CityRewardModal';
import { EndTurnButton } from './components/ui/EndTurnButton';
import { MatchOverlay } from './components/ui/MatchOverlay';
import { TopBar } from './components/ui/TopBar';
import { useGameStore } from './store/useGameStore';

const NewGameModal = lazy(() =>
  import('./components/ui/NewGameModal').then((m) => ({ default: m.NewGameModal })),
);
const TechTreeModal = lazy(() =>
  import('./components/ui/TechTreeModal').then((m) => ({ default: m.TechTreeModal })),
);
const TasksModal = lazy(() =>
  import('./components/ui/TasksModal').then((m) => ({ default: m.TasksModal })),
);

export default function App() {
  const clearSelection = useGameStore((s) => s.clearSelection);
  const isNewGameModalOpen = useGameStore((s) => s.ui.isNewGameModalOpen);
  const isTechTreeOpen = useGameStore((s) => s.ui.isTechTreeOpen);
  const isTasksModalOpen = useGameStore((s) => s.ui.isTasksModalOpen);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);
  const setTasksModalOpen = useGameStore((s) => s.setTasksModalOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isTechTreeOpen) {
          setTechTreeOpen(false);
        } else if (isTasksModalOpen) {
          setTasksModalOpen(false);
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
    isTasksModalOpen,
    isTechTreeOpen,
    setNewGameModalOpen,
    setTasksModalOpen,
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
      <MatchOverlay />
      <Suspense fallback={null}>
        {isTechTreeOpen && <TechTreeModal />}
        {isTasksModalOpen && <TasksModal />}
        {isNewGameModalOpen && <NewGameModal />}
      </Suspense>
    </main>
  );
}
