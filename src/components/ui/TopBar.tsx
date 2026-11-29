import { TECH_IDS } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function TopBar() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);

  const activePlayer = game.players[game.activePlayerId];
  const viewingPlayer = game.players[ui.viewingPlayerId];
  const exploredCount = Object.keys(viewingPlayer.exploredTiles).length;
  const totalTiles = game.mapSize * game.mapSize;
  const unlockedTechCount = Object.keys(viewingPlayer.unlockedTechs).length;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-4">
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/85 px-4 py-2.5 text-white shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 pr-3 border-r border-white/15">
          <span className="text-sm font-bold tracking-wide">SwatchPoly</span>
          <span
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm"
            style={{ backgroundColor: activePlayer.color }}
            data-testid="active-player"
          >
            {ui.isAiThinking && (
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            )}
            {activePlayer.name}
          </span>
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
              {viewingPlayer.stars}
            </span>
            <span className="text-xs font-medium text-emerald-300">
              (+{ui.viewingPlayerIncome}/turn)
            </span>
          </div>

          <div className="hidden sm:flex items-baseline gap-1.5">
            <span className="text-xs uppercase tracking-wider text-slate-400">Explored</span>
            <span className="font-semibold tabular-nums text-sky-200">
              {exploredCount}/{totalTiles}
            </span>
          </div>

          <div className="hidden md:flex items-baseline gap-1 text-xs text-slate-400">
            <span>Seed</span>
            <span className="font-mono text-slate-300">#{game.seed}</span>
          </div>
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTechTreeOpen(true)}
          className="cursor-pointer whitespace-nowrap rounded-xl border border-sky-400/35 bg-slate-900/85 px-3.5 py-2 text-xs font-bold text-sky-200 shadow-lg backdrop-blur-md transition hover:border-sky-300/60 hover:bg-slate-800/90 hover:text-white active:scale-95"
        >
          Tech {unlockedTechCount}/{TECH_IDS.length}
        </button>
        <button
          type="button"
          onClick={() => setNewGameModalOpen(true)}
          className="cursor-pointer rounded-xl border border-white/15 bg-slate-900/85 px-3.5 py-2 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md transition hover:border-white/30 hover:bg-slate-800/90 hover:text-white active:scale-95"
        >
          Menu
        </button>
      </div>
    </header>
  );
}
