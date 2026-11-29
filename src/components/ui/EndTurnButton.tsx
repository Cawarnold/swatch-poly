import { useGameStore } from '../../store/useGameStore';

export function EndTurnButton() {
  const endTurn = useGameStore((s) => s.endTurn);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-20">
      <button
        type="button"
        onClick={endTurn}
        className="pointer-events-auto cursor-pointer rounded-2xl border border-amber-300/40 bg-amber-400 px-5 py-3 text-sm font-extrabold tracking-wide text-slate-950 shadow-xl transition hover:bg-amber-300 active:scale-95"
      >
        End Turn →
      </button>
    </div>
  );
}
