import { useGameStore } from '../../store/useGameStore';

export function MatchOverlay() {
  const game = useGameStore((s) => s.game);
  const rematch = useGameStore((s) => s.rematch);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);

  if (!game.winnerId) return null;

  const winner = game.players[game.winnerId];
  const isHumanVictory = game.mode === 'vs-ai' ? game.winnerId === 'p1' : true;
  const citiesOwned = Object.values(game.cities).filter(
    (c) => c.ownerId === game.winnerId,
  ).length;

  return (
    <div
      data-testid="modal-match-overlay"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 pt-[calc(var(--safe-top)+1rem)] pr-[calc(var(--safe-right)+1rem)] pb-[calc(var(--safe-bottom)+1rem)] pl-[calc(var(--safe-left)+1rem)] backdrop-blur-sm"
    >
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-3xl border border-white/20 bg-slate-900/95 p-6 text-center text-white shadow-2xl">
        <div
          className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold text-white"
          style={{ backgroundColor: winner.color }}
        >
          <span>{winner.name}</span>
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight">
          {game.mode === 'vs-ai'
            ? isHumanVictory
              ? 'Domination Victory!'
              : 'Defeat'
            : `${winner.name} Wins!`}
        </h2>

        <p className="mt-2 text-sm text-slate-300">
          {isHumanVictory
            ? 'All enemy Capitals have fallen under your banner.'
            : 'Your Capital was captured by the rival tribe.'}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-xs">
          <div>
            <div className="text-slate-400">Turns</div>
            <div className="mt-0.5 text-base font-bold">{game.turn}</div>
          </div>
          <div>
            <div className="text-slate-400">Cities</div>
            <div className="mt-0.5 text-base font-bold">{citiesOwned}</div>
          </div>
          <div>
            <div className="text-slate-400">Seed</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-sky-300">
              #{game.seed}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={rematch}
            className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={() => setNewGameModalOpen(true)}
            className="cursor-pointer rounded-xl border border-white/20 bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700 active:scale-95"
          >
            New Map
          </button>
        </div>
      </div>
    </div>
  );
}
