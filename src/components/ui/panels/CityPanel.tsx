import { UNIT_STATS, UNIT_TYPES } from '../../../config/constants';
import { useGameStore } from '../../../store/useGameStore';
import type { City } from '../../../types/game';

export function CityPanel({ city }: { city: City }) {
  const viewingPlayer = useGameStore((s) => s.game.players[s.ui.viewingPlayerId]);
  const selectedCityIncome = useGameStore((s) => s.ui.selectedCityIncome);
  const selectedCityNextLevelPop = useGameStore((s) => s.ui.selectedCityNextLevelPop);
  const selectedCityUnitCount = useGameStore((s) => s.ui.selectedCityUnitCount);
  const selectedCityUnitCapacity = useGameStore((s) => s.ui.selectedCityUnitCapacity);
  const selectedCityConnected = useGameStore((s) => s.ui.selectedCityConnected);
  const trainChecks = useGameStore((s) => s.ui.trainChecks);
  const trainUnitInSelectedCity = useGameStore((s) => s.trainUnitInSelectedCity);

  const unlockedUnitTypes = UNIT_TYPES.filter((type) => {
    const req = UNIT_STATS[type].requiredTech;
    return !req || Boolean(viewingPlayer.unlockedTechs[req]);
  });

  const cityBlockReason =
    selectedCityUnitCount >= selectedCityUnitCapacity
      ? trainChecks.warrior.reason
      : trainChecks.warrior.reason === 'Move the unit off this city first'
        ? trainChecks.warrior.reason
        : undefined;

  return (
    <>
      <div className="pr-3 border-r border-white/15">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold">{city.name}</span>
          {city.isCapital && (
            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              Capital
            </span>
          )}
          {city.hasWall && (
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
              Wall 4×
            </span>
          )}
          {city.hasWorkshop && (
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              Workshop
            </span>
          )}
          {city.borderRadius === 2 && (
            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
              5×5
            </span>
          )}
          {city.parks > 0 && (
            <span className="rounded bg-lime-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-lime-200">
              Park ×{city.parks}
            </span>
          )}
          {selectedCityConnected && (
            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
              Connected
            </span>
          )}
          {city.isRioting && (
            <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
              Riot (0 ★)
            </span>
          )}
        </div>
        <div className="mt-0.5 text-xs text-slate-300">
          Lv.{city.level} · Pop {city.population}/{selectedCityNextLevelPop} ·{' '}
          <span
            className={
              selectedCityUnitCount >= selectedCityUnitCapacity
                ? 'font-semibold text-amber-300'
                : 'text-sky-200'
            }
          >
            Units {selectedCityUnitCount}/{selectedCityUnitCapacity}
          </span>{' '}
          · +{selectedCityIncome} ★/turn
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {unlockedUnitTypes.map((unitType) => {
            const stats = UNIT_STATS[unitType];
            const check = trainChecks[unitType];
            return (
              <button
                key={unitType}
                type="button"
                disabled={!check.ok}
                title={!check.ok ? check.reason : `Train ${stats.label}`}
                onClick={() => trainUnitInSelectedCity(unitType)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                  check.ok
                    ? 'cursor-pointer bg-sky-500 text-slate-950 shadow-md hover:bg-sky-400 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                }`}
              >
                {stats.label} ({stats.cost} ★)
              </button>
            );
          })}
        </div>
        {cityBlockReason && (
          <span className="text-[11px] text-amber-300/90">{cityBlockReason}</span>
        )}
      </div>
    </>
  );
}

