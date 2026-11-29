import { useGameStore } from '../../store/useGameStore';

export function EndTurnButton() {
  const endTurn = useGameStore((s) => s.endTurn);
  const isAiThinking = useGameStore((s) => s.ui.isAiThinking);
  const winnerId = useGameStore((s) => s.game.winnerId);

  if (winnerId) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-20">
      <button
        type="button"
        disabled={isAiThinking}
        onClick={endTurn}
        className={`pointer-events-auto rounded-2xl border px-5 py-3 text-sm font-extrabold tracking-wide shadow-xl transition ${
          isAiThinking
            ? 'cursor-wait border-white/15 bg-slate-800/90 text-slate-300'
            : 'cursor-pointer border-amber-300/40 bg-amber-400 text-slate-950 hover:bg-amber-300 active:scale-95'
        }`}
      >
        {isAiThinking ? 'AI Turn...' : 'End Turn →'}
      </button>
    </div>
  );
}
