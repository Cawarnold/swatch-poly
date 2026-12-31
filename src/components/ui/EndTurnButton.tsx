import { useGameStore } from '../../store/useGameStore';

export function EndTurnButton() {
  const endTurn = useGameStore((s) => s.endTurn);
  const isAiThinking = useGameStore((s) => s.ui.isAiThinking);
  const readyUnitCount = useGameStore((s) => s.ui.readyUnitCount);
  const winnerId = useGameStore((s) => s.game.winnerId);

  if (winnerId) return null;

  const allUnitsDone = !isAiThinking && readyUnitCount === 0;

  return (
    <div
      data-testid="hud-end-turn"
      className="pointer-events-none fixed right-[calc(var(--safe-right)+0.75rem)] bottom-[calc(var(--safe-bottom)+0.75rem)] z-20 sm:right-[calc(var(--safe-right)+1rem)] sm:bottom-[calc(var(--safe-bottom)+1rem)]"
    >
      <button
        type="button"
        disabled={isAiThinking}
        onClick={endTurn}
        title={
          isAiThinking
            ? 'AI is taking its turn'
            : allUnitsDone
              ? 'All units finished — end your turn'
              : `${readyUnitCount} unit${readyUnitCount === 1 ? '' : 's'} still ${readyUnitCount === 1 ? 'has' : 'have'} actions available`
        }
        className={`pointer-events-auto rounded-2xl border px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-xl transition sm:px-5 sm:py-3 sm:text-sm ${
          isAiThinking
            ? 'cursor-wait border-white/15 bg-slate-800/90 text-slate-300'
            : allUnitsDone
              ? 'cursor-pointer border-amber-200/70 bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:bg-amber-300 active:scale-95'
              : 'cursor-pointer border-white/20 bg-slate-900/85 text-slate-200 backdrop-blur-md hover:border-white/35 hover:bg-slate-800/95 hover:text-white active:scale-95'
        }`}
      >
        {isAiThinking ? 'AI Turn...' : 'End Turn →'}
      </button>
    </div>
  );
}
