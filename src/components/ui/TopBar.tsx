import { TECH_IDS } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function TopBar() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);
  const setTasksModalOpen = useGameStore((s) => s.setTasksModalOpen);

  const activePlayer = game.players[game.activePlayerId];
  const viewingPlayer = game.players[ui.viewingPlayerId];
  const exploredCount = Object.keys(viewingPlayer.exploredTiles).length;
  const totalTiles = game.mapSize * game.mapSize;
  const unlockedTechCount = Object.keys(viewingPlayer.unlockedTechs).length;

  return (
    <header
      data-testid="hud-topbar"
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-1.5 pt-[calc(var(--safe-top)+var(--hud-top-offset))] pr-[calc(var(--safe-right)+0.5rem)] pb-2 pl-[calc(var(--safe-left)+0.5rem)] sm:gap-2 sm:pt-[calc(var(--safe-top)+1rem)] sm:pr-[calc(var(--safe-right)+1rem)] sm:pb-4 sm:pl-[calc(var(--safe-left)+1rem)]"
    >
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/85 px-2.5 py-2 text-white shadow-xl backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-1.5 pr-1.5 border-r border-white/15 sm:gap-2 sm:pr-3">
          <span className="hidden text-sm font-bold tracking-wide sm:inline">
            SwatchPoly
          </span>
          <span
            className="flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
            style={{ backgroundColor: activePlayer.color }}
            data-testid="active-player"
          >
            {ui.isAiThinking && (
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            )}
            {activePlayer.name}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs sm:gap-4 sm:text-sm">
          <div className="flex items-baseline gap-0.5 sm:gap-1.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 sm:hidden">
              T
            </span>
            <span className="hidden text-xs uppercase tracking-wider text-slate-400 sm:inline">
              Turn
            </span>
            <span className="font-bold tabular-nums text-white" data-testid="turn-value">
              {game.turn}
            </span>
          </div>

          <div className="flex items-baseline gap-0.5 sm:gap-1.5">
            <span className="text-amber-400">★</span>
            <span className="font-bold tabular-nums text-amber-300" data-testid="stars-value">
              {viewingPlayer.stars}
            </span>
            <span className="text-[10px] font-medium text-emerald-300 sm:text-xs">
              (+{ui.viewingPlayerIncome})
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

      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setTasksModalOpen(true)}
          title="View Tasks & Monuments"
          className={`relative flex cursor-pointer touch-manipulation items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition active:scale-95 sm:px-3 sm:py-2 sm:text-xs ${
            ui.readyMonumentCount > 0
              ? 'border-emerald-300/85 bg-emerald-400/20 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.35)] hover:bg-emerald-400/30 hover:text-white'
              : 'border-white/15 bg-slate-900/85 text-slate-200 hover:border-white/30 hover:bg-slate-800/90 hover:text-white'
          }`}
        >
          {ui.readyMonumentCount > 0 && (
            <span
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300 sm:h-2 sm:w-2"
              aria-hidden="true"
            />
          )}
          <span>{ui.readyMonumentCount > 0 ? `Tasks (${ui.readyMonumentCount})` : 'Tasks'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTechTreeOpen(true)}
          className={`relative flex cursor-pointer touch-manipulation items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition active:scale-95 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs ${
            ui.hasAffordableTech
              ? 'border-amber-300/85 bg-amber-400/20 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.35)] hover:bg-amber-400/30 hover:text-white'
              : 'border-sky-400/35 bg-slate-900/85 text-sky-200 hover:border-sky-300/60 hover:bg-slate-800/90 hover:text-white'
          }`}
        >
          {ui.hasAffordableTech && (
            <span
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300 shadow-[0_0_8px_#fde047] sm:h-2 sm:w-2"
              aria-hidden="true"
            />
          )}
          <span>
            Tech
            <span className="hidden sm:inline">
              {' '}
              {unlockedTechCount}/{TECH_IDS.length}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setNewGameModalOpen(true)}
          className="cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-slate-900/85 px-2.5 py-2 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md transition hover:border-white/30 hover:bg-slate-800/90 hover:text-white active:scale-95 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          Menu
        </button>
      </div>
    </header>
  );
}
