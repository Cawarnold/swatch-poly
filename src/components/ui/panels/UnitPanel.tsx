import {
  RESOURCE_INFO,
  SHIP_STATS,
  UNIT_STATS,
  UPGRADEABLE_SHIP_TYPES,
  VETERAN_KILLS_REQUIRED,
} from '../../../config/constants';
import { useGameStore } from '../../../store/useGameStore';
import type { Unit } from '../../../types/game';

export function UnitPanel({ unit }: { unit: Unit }) {
  const homeCityName = useGameStore((s) => s.game.cities[unit.homeCityId]?.name);
  const stats = useGameStore((s) => s.ui.selectedUnitEffectiveStats);
  const defenseBonus = useGameStore((s) => s.ui.selectedUnitDefenseBonus);
  const validMoveKeys = useGameStore((s) => s.ui.validMoveKeys);
  const validAttackKeys = useGameStore((s) => s.ui.validAttackKeys);
  const shipUpgradeChecks = useGameStore((s) => s.ui.shipUpgradeChecks);
  const canPromote = useGameStore((s) => s.ui.canPromote);
  const canCapture = useGameStore((s) => s.ui.canCapture);
  const canMindBendHeal = useGameStore((s) => s.ui.canMindBendHeal);
  const canRecover = useGameStore((s) => s.ui.canRecover);
  const canDisband = useGameStore((s) => s.ui.canDisband);
  const selectedUnitTileHarvest = useGameStore((s) => s.ui.selectedUnitTileHarvest);
  const selectedUnitTileActionCount = useGameStore((s) => s.ui.selectedUnitTileActionCount);
  const combatPreview = useGameStore((s) => s.combatPreview);

  const promoteSelectedUnit = useGameStore((s) => s.promoteSelectedUnit);
  const captureWithSelectedUnit = useGameStore((s) => s.captureWithSelectedUnit);
  const mindBendHealSelectedUnit = useGameStore((s) => s.mindBendHealSelectedUnit);
  const recoverSelectedUnit = useGameStore((s) => s.recoverSelectedUnit);
  const disbandSelectedUnit = useGameStore((s) => s.disbandSelectedUnit);
  const upgradeSelectedShip = useGameStore((s) => s.upgradeSelectedShip);
  const harvestUnderSelectedUnit = useGameStore((s) => s.harvestUnderSelectedUnit);
  const inspectTileUnderSelectedUnit = useGameStore((s) => s.inspectTileUnderSelectedUnit);

  if (!stats) return null;

  return (
    <>
      <div className="pr-4 border-r border-white/15">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold">{stats.label}</span>
          {unit.shipType && (
            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
              {UNIT_STATS[unit.type].label}
            </span>
          )}
          {unit.isVeteran && (
            <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              ★ Veteran
            </span>
          )}
          {stats.splash && (
            <span className="rounded bg-orange-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-orange-200">
              Splash
            </span>
          )}
          {stats.stiff && (
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
              Stiff
            </span>
          )}
          {stats.scout && (
            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
              Scout
            </span>
          )}
          {unit.isHidden && (
            <span className="rounded bg-indigo-500/30 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200">
              Hidden
            </span>
          )}
          {stats.escape && (
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
              Escape
            </span>
          )}
          {stats.creep && (
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
              Creep
            </span>
          )}
          {stats.infiltrate && (
            <span className="rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200">
              Infiltrate
            </span>
          )}
          {stats.surprise && (
            <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
              Surprise
            </span>
          )}
          {stats.independent && (
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              Independent
            </span>
          )}
          {homeCityName && !stats.independent && (
            <span className="text-[11px] text-slate-400">({homeCityName})</span>
          )}
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
              !unit.hasMoved && unit.hasAttacked
                ? 'bg-orange-500/25 text-orange-200'
                : !unit.hasMoved
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : !unit.hasAttacked && validAttackKeys.length > 0
                    ? 'bg-red-500/25 text-red-300'
                    : 'bg-slate-700 text-slate-300'
            }`}
          >
            {!unit.hasMoved && unit.hasAttacked
              ? 'Can Escape'
              : !unit.hasMoved
                ? 'Ready'
                : !unit.hasAttacked && validAttackKeys.length > 0
                  ? stats.infiltrate
                    ? 'Can Infiltrate'
                    : 'Can Attack'
                  : 'Done'}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-3 text-xs text-slate-300">
          <span>
            HP{' '}
            <strong className="text-white">
              {unit.hp}/{unit.maxHp}
            </strong>
          </span>
          <span>
            ATK <strong className="text-white">{stats.attack}</strong>
          </span>
          <span>
            DEF <strong className="text-white">{stats.defense}</strong>
            {defenseBonus > 1 && (
              <span className="ml-1 text-sky-300">({defenseBonus}×)</span>
            )}
          </span>
          <span>
            MOV <strong className="text-white">{stats.movement}</strong>
          </span>
          {stats.range > 1 && (
            <span>
              RNG <strong className="text-sky-300">{stats.range}</strong>
            </span>
          )}
          {!unit.isVeteran && !stats.isStatic && unit.kills > 0 && (
            <span className="text-amber-200">
              Kills {unit.kills}/{VETERAN_KILLS_REQUIRED}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {unit.shipType === 'raft' &&
          UPGRADEABLE_SHIP_TYPES.map((shipType) => {
            const shipDef = SHIP_STATS[shipType];
            const check = shipUpgradeChecks[shipType];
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

        {canPromote && (
          <button
            type="button"
            onClick={promoteSelectedUnit}
            className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
          >
            ★ Promote Veteran (+5 Max HP)
          </button>
        )}

        {canCapture.ok && (
          <button
            type="button"
            onClick={captureWithSelectedUnit}
            className="cursor-pointer rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-emerald-300 active:scale-95"
          >
            Capture{' '}
            {canCapture.kind === 'city' ? canCapture.cityName ?? 'City' : 'Village'}
          </button>
        )}

        {canMindBendHeal && (
          <button
            type="button"
            onClick={mindBendHealSelectedUnit}
            className="cursor-pointer rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-cyan-300 active:scale-95"
          >
            Heal Allies (+4 HP)
          </button>
        )}

        {canRecover.ok && (
          <button
            type="button"
            title="Heal immediately, or leave untouched to auto-heal at end of turn"
            onClick={recoverSelectedUnit}
            className="cursor-pointer rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/35 active:scale-95"
          >
            Recover (+{canRecover.healAmount} HP)
          </button>
        )}

        {selectedUnitTileHarvest.ok && selectedUnitTileHarvest.resource && (
          <button
            type="button"
            onClick={harvestUnderSelectedUnit}
            className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
          >
            {RESOURCE_INFO[selectedUnitTileHarvest.resource].actionLabel} (
            {selectedUnitTileHarvest.cost} ★)
          </button>
        )}

        {selectedUnitTileActionCount > 0 && (
          <button
            type="button"
            onClick={inspectTileUnderSelectedUnit}
            className="cursor-pointer rounded-xl border border-amber-300/45 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 active:scale-95"
          >
            Tile ({selectedUnitTileActionCount})
          </button>
        )}

        {canDisband.ok && (
          <button
            type="button"
            onClick={disbandSelectedUnit}
            className="cursor-pointer rounded-xl border border-rose-400/35 bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60 active:scale-95"
          >
            Disband (+{canDisband.refundStars} ★)
          </button>
        )}

        {combatPreview ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-400/35 bg-red-950/60 px-3 py-1.5 text-xs">
            {combatPreview.isInfiltrate ? (
              <span className="font-bold text-purple-200">
                Infiltrate {combatPreview.infiltrateCityName}! (+{combatPreview.stealStars ?? 0} ★ · up to {combatPreview.maxRebels ?? 1} rebels)
              </span>
            ) : combatPreview.isConversion ? (
              <span className="font-bold text-cyan-200">Convert Enemy Unit!</span>
            ) : (
              <>
                <span className="font-bold text-red-200">
                  Deal {combatPreview.damageToDefender} dmg
                </span>
                {combatPreview.splashDamage && combatPreview.splashDamage > 0 && (
                  <span className="font-semibold text-orange-300">
                    (+{combatPreview.splashDamage} splash)
                  </span>
                )}
                <span className="text-slate-400">·</span>
                {combatPreview.defenderDies ? (
                  <span className="font-bold text-emerald-300">Lethal!</span>
                ) : combatPreview.damageToAttacker === 0 ? (
                  <span className="font-bold text-sky-300">No retaliation</span>
                ) : (
                  <span className="text-amber-200">
                    Take {combatPreview.damageToAttacker} dmg
                  </span>
                )}
              </>
            )}
          </div>
        ) : (
          !canCapture.ok &&
          !canPromote && (
            <div className="text-xs text-sky-200">
              {canCapture.reason
                ? canCapture.reason
                : validAttackKeys.length > 0 && validMoveKeys.length > 0
                  ? 'Click cyan tile to move or red tile to attack'
                  : validAttackKeys.length > 0
                    ? stats.infiltrate
                      ? 'Click red enemy city to Infiltrate'
                      : stats.isMindBender
                        ? 'Click a red enemy to convert'
                        : 'Click a red target to attack'
                    : validMoveKeys.length > 0
                      ? unit.hasAttacked && stats.escape
                        ? 'Escape: click a cyan tile to retreat'
                        : unit.shipType
                          ? 'Click sea to sail or land to disembark'
                          : 'Click a highlighted tile to move'
                      : 'End turn to refresh movement'}
            </div>
          )
        )}
      </div>
    </>
  );
}

