import { UNIT_STATS } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function ActionBar() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const trainUnitInSelectedCity = useGameStore((s) => s.trainUnitInSelectedCity);
  const clearSelection = useGameStore((s) => s.clearSelection);

  const selectedCity = ui.selectedCityId ? game.cities[ui.selectedCityId] : undefined;
  const selectedUnit = ui.selectedUnitId ? game.units[ui.selectedUnitId] : undefined;
  const warriorStats = UNIT_STATS.warrior;

  if (!selectedCity && !selectedUnit) {
    return (
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
        <div className="rounded-full border border-white/10 bg-slate-900/70 px-4 py-1.5 text-xs text-slate-300 shadow-lg backdrop-blur-md">
          Click a Warrior to move · Click your Capital to train · Drag to orbit
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
      <div className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-white/15 bg-slate-900/85 px-5 py-3 text-white shadow-2xl backdrop-blur-md">
        {selectedCity && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{selectedCity.name}</span>
                {selectedCity.isCapital && (
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Capital
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                Level {selectedCity.level} · +{ui.selectedCityIncome} ★/turn
              </div>
            </div>

            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                disabled={!ui.canTrainWarrior.ok}
                onClick={() => trainUnitInSelectedCity('warrior')}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  ui.canTrainWarrior.ok
                    ? 'cursor-pointer bg-sky-500 text-slate-950 shadow-md hover:bg-sky-400 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                }`}
              >
                Train {warriorStats.label} ({warriorStats.cost} ★)
              </button>
              {!ui.canTrainWarrior.ok && ui.canTrainWarrior.reason && (
                <span className="text-[11px] text-amber-300/90">{ui.canTrainWarrior.reason}</span>
              )}
            </div>
          </>
        )}

        {selectedUnit && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{UNIT_STATS[selectedUnit.type].label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    selectedUnit.hasMoved
                      ? 'bg-slate-700 text-slate-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {selectedUnit.hasMoved ? 'Moved' : 'Ready'}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3 text-xs text-slate-300">
                <span>
                  HP{' '}
                  <strong className="text-white">
                    {selectedUnit.hp}/{selectedUnit.maxHp}
                  </strong>
                </span>
                <span>
                  ATK <strong className="text-white">{selectedUnit.attack}</strong>
                </span>
                <span>
                  DEF <strong className="text-white">{selectedUnit.defense}</strong>
                </span>
                <span>
                  MOV <strong className="text-white">{selectedUnit.movement}</strong>
                </span>
              </div>
            </div>

            <div className="text-xs text-sky-200">
              {selectedUnit.hasMoved
                ? 'End turn to refresh movement'
                : ui.validMoveKeys.length > 0
                  ? 'Click a highlighted tile to move'
                  : 'No valid adjacent tiles'}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={clearSelection}
          aria-label="Close selection"
          className="ml-1 cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
