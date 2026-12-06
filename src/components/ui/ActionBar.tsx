import {
  IMPROVEMENT_LABELS,
  RESOURCE_INFO,
  SHIP_STATS,
  STARFISH_REWARD_STARS,
  UNIT_STATS,
  UNIT_TYPES,
  UPGRADEABLE_SHIP_TYPES,
  VETERAN_KILLS_REQUIRED,
} from '../../config/constants';
import { isResourceVisibleToPlayer } from '../../logic/queries';
import { useGameStore } from '../../store/useGameStore';

export function ActionBar() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const trainUnitInSelectedCity = useGameStore((s) => s.trainUnitInSelectedCity);
  const captureWithSelectedUnit = useGameStore((s) => s.captureWithSelectedUnit);
  const recoverSelectedUnit = useGameStore((s) => s.recoverSelectedUnit);
  const promoteSelectedUnit = useGameStore((s) => s.promoteSelectedUnit);
  const disbandSelectedUnit = useGameStore((s) => s.disbandSelectedUnit);
  const mindBendHealSelectedUnit = useGameStore((s) => s.mindBendHealSelectedUnit);
  const upgradeSelectedShip = useGameStore((s) => s.upgradeSelectedShip);
  const harvestSelectedTile = useGameStore((s) => s.harvestSelectedTile);
  const performTileAction = useGameStore((s) => s.performTileAction);
  const clearSelection = useGameStore((s) => s.clearSelection);

  const selectedCity = ui.selectedCityId ? game.cities[ui.selectedCityId] : undefined;
  const selectedUnit = ui.selectedUnitId ? game.units[ui.selectedUnitId] : undefined;
  const selectedUnitHomeCity = selectedUnit
    ? game.cities[selectedUnit.homeCityId]
    : undefined;
  const selectedTile = ui.selectedTileKey ? game.tiles[ui.selectedTileKey] : undefined;
  const viewingPlayer = game.players[ui.viewingPlayerId];

  const visibleTileResource =
    selectedTile?.resource &&
    isResourceVisibleToPlayer(game, ui.viewingPlayerId, selectedTile.resource)
      ? selectedTile.resource
      : undefined;

  const unlockedUnitTypes = UNIT_TYPES.filter((type) => {
    const req = UNIT_STATS[type].requiredTech;
    return !req || Boolean(viewingPlayer.unlockedTechs[req]);
  });

  const hasTilePanel = Boolean(
    selectedTile && (visibleTileResource || ui.tileActions.length > 0),
  );

  if (!selectedCity && !selectedUnit && !hasTilePanel) {
    return (
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
        <div className="rounded-full border border-white/10 bg-slate-900/75 px-4 py-1.5 text-xs text-slate-300 shadow-lg backdrop-blur-md">
          Click a Unit to move/attack · Click a City to train · Open Tech to unlock all 25 techs
        </div>
      </div>
    );
  }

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
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold">{selectedCity.name}</span>
                {selectedCity.isCapital && (
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Capital
                  </span>
                )}
                {selectedCity.hasWall && (
                  <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                    Wall 4×
                  </span>
                )}
                {selectedCity.hasWorkshop && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Workshop
                  </span>
                )}
                {selectedCity.borderRadius === 2 && (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                    5×5
                  </span>
                )}
                {selectedCity.parks > 0 && (
                  <span className="rounded bg-lime-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-lime-200">
                    Park ×{selectedCity.parks}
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
              <div className="flex flex-wrap items-center gap-1.5">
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
        )}

        {selectedUnit && ui.selectedUnitEffectiveStats && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold">
                  {ui.selectedUnitEffectiveStats.label}
                </span>
                {selectedUnit.shipType && (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                    {UNIT_STATS[selectedUnit.type].label}
                  </span>
                )}
                {selectedUnit.isVeteran && (
                  <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    ★ Veteran
                  </span>
                )}
                {ui.selectedUnitEffectiveStats.splash && (
                  <span className="rounded bg-orange-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-orange-200">
                    Splash
                  </span>
                )}
                {ui.selectedUnitEffectiveStats.stiff && (
                  <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                    Stiff
                  </span>
                )}
                {ui.selectedUnitEffectiveStats.scout && (
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                    Scout
                  </span>
                )}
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
                  ATK{' '}
                  <strong className="text-white">
                    {ui.selectedUnitEffectiveStats.attack}
                  </strong>
                </span>
                <span>
                  DEF{' '}
                  <strong className="text-white">
                    {ui.selectedUnitEffectiveStats.defense}
                  </strong>
                  {ui.selectedUnitDefenseBonus > 1 && (
                    <span className="ml-1 text-sky-300">
                      ({ui.selectedUnitDefenseBonus}×)
                    </span>
                  )}
                </span>
                <span>
                  MOV{' '}
                  <strong className="text-white">
                    {ui.selectedUnitEffectiveStats.movement}
                  </strong>
                </span>
                {ui.selectedUnitEffectiveStats.range > 1 && (
                  <span>
                    RNG{' '}
                    <strong className="text-sky-300">
                      {ui.selectedUnitEffectiveStats.range}
                    </strong>
                  </span>
                )}
                {!selectedUnit.isVeteran &&
                  !ui.selectedUnitEffectiveStats.isStatic &&
                  selectedUnit.kills > 0 && (
                    <span className="text-amber-200">
                      Kills {selectedUnit.kills}/{VETERAN_KILLS_REQUIRED}
                    </span>
                  )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedUnit.shipType === 'raft' &&
                UPGRADEABLE_SHIP_TYPES.map((shipType) => {
                  const shipDef = SHIP_STATS[shipType];
                  const check = ui.shipUpgradeChecks[shipType];
                  return (
                    <button
                      key={shipType}
                      type="button"
                      disabled={!check.ok}
                      title={
                        !check.ok
                          ? check.reason
                          : `Upgrade Raft to ${shipDef.label} (ATK ${shipDef.attack}, DEF ${shipDef.defense}, MOV ${shipDef.movement}, RNG ${shipDef.range})`
                      }
                      onClick={() => upgradeSelectedShip(shipType)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                        check.ok
                          ? 'cursor-pointer bg-sky-400 text-slate-950 shadow-md hover:bg-sky-300 active:scale-95'
                          : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                      }`}
                    >
                      Upgrade: {shipDef.label} ({shipDef.upgradeCost} ★)
                    </button>
                  );
                })}

              {ui.canPromote && (
                <button
                  type="button"
                  onClick={promoteSelectedUnit}
                  className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
                >
                  ★ Promote Veteran (+5 Max HP)
                </button>
              )}

              {ui.canCapture.ok && (
                <button
                  type="button"
                  onClick={captureWithSelectedUnit}
                  className="cursor-pointer rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-emerald-300 active:scale-95"
                >
                  Capture{' '}
                  {ui.canCapture.kind === 'city'
                    ? ui.canCapture.cityName ?? 'City'
                    : 'Village'}
                </button>
              )}

              {ui.canMindBendHeal && (
                <button
                  type="button"
                  onClick={mindBendHealSelectedUnit}
                  className="cursor-pointer rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-cyan-300 active:scale-95"
                >
                  Heal Allies (+4 HP)
                </button>
              )}

              {ui.canRecover.ok && (
                <button
                  type="button"
                  title="Heal immediately, or leave untouched to auto-heal at end of turn"
                  onClick={recoverSelectedUnit}
                  className="cursor-pointer rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/35 active:scale-95"
                >
                  Recover (+{ui.canRecover.healAmount} HP)
                </button>
              )}

              {ui.canDisband.ok && (
                <button
                  type="button"
                  onClick={disbandSelectedUnit}
                  className="cursor-pointer rounded-xl border border-rose-400/35 bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60 active:scale-95"
                >
                  Disband (+{ui.canDisband.refundStars} ★)
                </button>
              )}

              {ui.combatPreview ? (
                <div className="flex items-center gap-2 rounded-xl border border-red-400/35 bg-red-950/60 px-3 py-1.5 text-xs">
                  {ui.combatPreview.isConversion ? (
                    <span className="font-bold text-cyan-200">Convert Enemy Unit!</span>
                  ) : (
                    <>
                      <span className="font-bold text-red-200">
                        Deal {ui.combatPreview.damageToDefender} dmg
                      </span>
                      {ui.combatPreview.splashDamage && ui.combatPreview.splashDamage > 0 && (
                        <span className="font-semibold text-orange-300">
                          (+{ui.combatPreview.splashDamage} splash)
                        </span>
                      )}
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
                    </>
                  )}
                </div>
              ) : (
                !ui.canCapture.ok &&
                !ui.canPromote && (
                  <div className="text-xs text-sky-200">
                    {ui.canCapture.reason
                      ? ui.canCapture.reason
                      : ui.validAttackKeys.length > 0 && ui.validMoveKeys.length > 0
                        ? 'Click cyan tile to move or red tile to attack'
                        : ui.validAttackKeys.length > 0
                          ? ui.selectedUnitEffectiveStats.isMindBender
                            ? 'Click a red enemy to convert'
                            : 'Click a red target to attack'
                          : ui.validMoveKeys.length > 0
                            ? selectedUnit.shipType
                              ? 'Click sea to sail or land to disembark'
                              : 'Click a highlighted tile to move'
                            : 'End turn to refresh movement'}
                  </div>
                )
              )}
            </div>
          </>
        )}

        {hasTilePanel && selectedTile && !selectedCity && !selectedUnit && (
          <>
            <div className="pr-4 border-r border-white/15">
              <div className="text-sm font-bold capitalize">
                {visibleTileResource
                  ? RESOURCE_INFO[visibleTileResource].label
                  : selectedTile.improvement
                    ? IMPROVEMENT_LABELS[selectedTile.improvement]
                    : selectedTile.terrain}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                {visibleTileResource === 'starfish'
                  ? `+${STARFISH_REWARD_STARS} ★ (Sail over with Navigation)`
                  : visibleTileResource
                    ? `+${RESOURCE_INFO[visibleTileResource].popGain} City Population`
                    : selectedTile.hasRoad
                      ? 'Road built'
                      : 'Tile Actions'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {visibleTileResource && visibleTileResource !== 'starfish' && (
                <div className="flex flex-col items-start gap-0.5">
                  <button
                    type="button"
                    disabled={!ui.canHarvest.ok}
                    onClick={harvestSelectedTile}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      ui.canHarvest.ok
                        ? 'cursor-pointer bg-emerald-400 text-slate-950 shadow-md hover:bg-emerald-300 active:scale-95'
                        : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                    }`}
                  >
                    {RESOURCE_INFO[visibleTileResource].actionLabel} (
                    {ui.canHarvest.cost ?? RESOURCE_INFO[visibleTileResource].cost} ★)
                  </button>
                  {!ui.canHarvest.ok && ui.canHarvest.reason && (
                    <span className="text-[11px] text-amber-300/90">
                      {ui.canHarvest.reason}
                    </span>
                  )}
                </div>
              )}

              {ui.tileActions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={!action.ok}
                  title={!action.ok ? action.reason : action.effectLabel}
                  onClick={() => performTileAction(action.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                    action.ok
                      ? 'cursor-pointer bg-sky-400 text-slate-950 shadow-md hover:bg-sky-300 active:scale-95'
                      : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                  }`}
                >
                  {action.label}{' '}
                  {action.cost > 0
                    ? `(${action.cost} ★)`
                    : action.cost < 0
                      ? `(+${Math.abs(action.cost)} ★)`
                      : ''}
                </button>
              ))}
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
