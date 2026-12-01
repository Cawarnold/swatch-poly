import { RESOURCE_INFO, UNIT_STATS, UNIT_TYPES } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function ActionBar() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const trainUnitInSelectedCity = useGameStore((s) => s.trainUnitInSelectedCity);
  const captureWithSelectedUnit = useGameStore((s) => s.captureWithSelectedUnit);
  const harvestSelectedTile = useGameStore((s) => s.harvestSelectedTile);
  const clearSelection = useGameStore((s) => s.clearSelection);

  const selectedCity = ui.selectedCityId ? game.cities[ui.selectedCityId] : undefined;
  const selectedUnit = ui.selectedUnitId ? game.units[ui.selectedUnitId] : undefined;
  const selectedUnitHomeCity = selectedUnit
    ? game.cities[selectedUnit.homeCityId]
    : undefined;
  const selectedTile = ui.selectedTileKey ? game.tiles[ui.selectedTileKey] : undefined;
  const viewingPlayer = game.players[ui.viewingPlayerId];

  const unlockedUnitTypes = UNIT_TYPES.filter((type) => {
    const req = UNIT_STATS[type].requiredTech;
    return !req || Boolean(viewingPlayer.unlockedTechs[req]);
  });

  if (!selectedCity && !selectedUnit && !selectedTile?.resource) {
    return (
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
        <div className="rounded-full border border-white/10 bg-slate-900/75 px-4 py-1.5 text-xs text-slate-300 shadow-lg backdrop-blur-md">
          Click a Unit to move/attack · Click a City to train · Open Tech to unlock new units
        </div>
      </div>
    );
  }

  // Shared city-wide blocker reason (unit cap or occupied city tile)
  const cityBlockReason = selectedCity
    ? ui.selectedCityUnitCount >= ui.selectedCityUnitCapacity
      ? ui.trainChecks.warrior.reason
      : ui.trainChecks.warrior.reason === 'Move the unit off this city first'
        ? ui.trainChecks.warrior.reason
        : undefined
    : undefined;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 max-w-[94vw] -translate-x-1/2">
      <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
        {selectedCity && (
          <>
            <div className="pr-3 border-r border-white/15">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{selectedCity.name}</span>
                {selectedCity.isCapital && (
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Capital
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                Lv.{selectedCity.level} · Pop {selectedCity.population}/
                {ui.selectedCityNextLevelPop} ·{' '}
                <span
                  className={
                    ui.selectedCityUnitCount >= ui.selectedCityUnitCapacity
                      ? 'font-semibold text-amber-300'
                      : 'text-sky-200'
                  }
                >
                  Units {ui.selectedCityUnitCount}/{ui.selectedCityUnitCapacity}
                </span>{' '}
                · +{ui.selectedCityIncome} ★/turn
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                {unlockedUnitTypes.map((unitType) => {
                  const stats = UNIT_STATS[unitType];
                  const check = ui.trainChecks[unitType];
                  return (
                    <button
                      key={unitType}
                      type="button"
                      disabled={!check.ok}
                      title={!check.ok ? check.reason : `Train ${stats.label}`}
                      onClick={() => trainUnitInSelectedCity(unitType)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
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
        )}

        {selectedUnit && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{UNIT_STATS[selectedUnit.type].label}</span>
                {selectedUnitHomeCity && (
                  <span className="text-[11px] text-slate-400">
                    ({selectedUnitHomeCity.name})
                  </span>
                )}
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    !selectedUnit.hasMoved
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : !selectedUnit.hasAttacked && ui.validAttackKeys.length > 0
                        ? 'bg-red-500/25 text-red-300'
                        : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {!selectedUnit.hasMoved
                    ? 'Ready'
                    : !selectedUnit.hasAttacked && ui.validAttackKeys.length > 0
                      ? 'Can Attack'
                      : 'Done'}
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
                {selectedUnit.range > 1 && (
                  <span>
                    RNG <strong className="text-sky-300">{selectedUnit.range}</strong>
                  </span>
                )}
              </div>
            </div>

            {ui.canCapture.ok ? (
              <button
                type="button"
                onClick={captureWithSelectedUnit}
                className="cursor-pointer rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-emerald-300 active:scale-95"
              >
                Capture {ui.canCapture.kind === 'city' ? ui.canCapture.cityName ?? 'City' : 'Village'}
              </button>
            ) : ui.combatPreview ? (
              <div className="flex items-center gap-2 rounded-xl border border-red-400/35 bg-red-950/60 px-3 py-1.5 text-xs">
                <span className="font-bold text-red-200">
                  Deal {ui.combatPreview.damageToDefender} dmg
                </span>
                <span className="text-slate-400">·</span>
                {ui.combatPreview.defenderDies ? (
                  <span className="font-bold text-emerald-300">Lethal!</span>
                ) : ui.combatPreview.damageToAttacker === 0 ? (
                  <span className="font-bold text-sky-300">No retaliation</span>
                ) : (
                  <span className="text-amber-200">
                    Take {ui.combatPreview.damageToAttacker} dmg
                  </span>
                )}
              </div>
            ) : (
              <div className="text-xs text-sky-200">
                {ui.canCapture.reason
                  ? ui.canCapture.reason
                  : ui.validAttackKeys.length > 0 && ui.validMoveKeys.length > 0
                    ? 'Click cyan tile to move or red tile to attack'
                    : ui.validAttackKeys.length > 0
                      ? 'Click a red target to attack'
                      : ui.validMoveKeys.length > 0
                        ? 'Click a highlighted tile to move'
                        : 'End turn to refresh movement'}
              </div>
            )}
          </>
        )}

        {selectedTile?.resource && !selectedCity && !selectedUnit && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="text-sm font-bold">{RESOURCE_INFO[selectedTile.resource].label}</div>
              <div className="mt-0.5 text-xs text-slate-300">+1 City Population</div>
            </div>

            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                disabled={!ui.canHarvest.ok}
                onClick={harvestSelectedTile}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  ui.canHarvest.ok
                    ? 'cursor-pointer bg-emerald-400 text-slate-950 shadow-md hover:bg-emerald-300 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                }`}
              >
                {RESOURCE_INFO[selectedTile.resource].actionLabel} ({ui.canHarvest.cost ?? 2} ★)
              </button>
              {!ui.canHarvest.ok && ui.canHarvest.reason && (
                <span className="text-[11px] text-amber-300/90">{ui.canHarvest.reason}</span>
              )}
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
