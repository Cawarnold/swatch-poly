import { useGameStore } from '../../store/useGameStore';

export function TopBar() {
  const game = useGameStore((s) => s.game);
  const income = useGameStore((s) => s.ui.activePlayerIncome);
  const newGame = useGameStore((s) => s.newGame);

  const player = game.players[game.activePlayerId];
  const exploredCount = Object.keys(player.exploredTiles).length;
  const totalTiles = game.mapSize * game.mapSize;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-4">
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/80 px-4 py-2.5 text-white shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 pr-2 border-r border-white/15">
          <span
            className="inline-block h-3 w-3 rounded-sm shadow-sm"
            style={{ backgroundColor: player.color }}
          />
          <span className="text-sm font-bold tracking-wide">SwatchPoly</span>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs uppercase tracking-wider text-slate-400">Turn</span>
            <span className="font-bold tabular-nums text-white" data-testid="turn-value">
              {game.turn}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-amber-400">★</span>
            <span className="font-bold tabular-nums text-amber-300" data-testid="stars-value">
              {player.stars}
            </span>
            <span className="text-xs font-medium text-emerald-300">(+{income}/turn)</span>
          </div>

          <div className="hidden sm:flex items-baseline gap-1.5">
            <span className="text-xs uppercase tracking-wider text-slate-400">Explored</span>
            <span className="font-semibold tabular-nums text-sky-200">
              {exploredCount}/{totalTiles}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => newGame()}
        className="pointer-events-auto cursor-pointer rounded-xl border border-white/15 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md transition hover:border-white/30 hover:bg-slate-800/90 hover:text-white active:scale-95"
      >
        New Map
      </button>
    </header>
  );
}
