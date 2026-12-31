import {
  IMPROVEMENT_LABELS,
  MONUMENT_DEFS,
  MONUMENT_POP_GAIN,
  RESOURCE_INFO,
  STARFISH_REWARD_STARS,
} from '../../../config/constants';
import { useGameStore } from '../../../store/useGameStore';
import type { TerrainType, Tile } from '../../../types/game';

const TERRAIN_LABELS: Record<TerrainType, string> = {
  plains: 'Field',
  forest: 'Forest',
  mountain: 'Mountain',
  water: 'Shallow Water',
  ocean: 'Deep Ocean',
};

const TERRAIN_DESCRIPTIONS: Record<TerrainType, string> = {
  plains: 'Open field · Standard movement',
  forest: 'Woodland · 1.5× defense with Archery',
  mountain: 'Requires Climbing · 1.5× defense & 5×5 vision',
  water: 'Coastal water · Build a Port with Fishing to embark',
  ocean: 'Deep sea · Requires Sailing to navigate',
};

const IMPROVEMENT_DESCRIPTIONS: Record<string, string> = {
  mine: 'Mountain mine · +2 Pop & Forge synergy',
  farm: 'Irrigated farmland · +2 Pop & Windmill synergy',
  lumber_hut: 'Timber camp · +1 Pop & Sawmill synergy',
  sawmill: 'Lumber processor · +1 Pop per adjacent Lumber Hut',
  windmill: 'Grain mill · +1 Pop per adjacent Farm',
  forge: 'Smelter · +2 Pop per adjacent Mine',
  market: 'Trade hub · +1 ★/turn per adjacent Forge, Sawmill, Windmill, or Port',
  port: 'Harbor · Embark land units into Rafts (or Juggernauts)',
  temple: 'Monument · Grants +1 Pop',
  monument: `Unique Monument · Granted +${MONUMENT_POP_GAIN} Pop`,
};

export function TilePanel({ tile }: { tile: Tile }) {
  const visibleResource = useGameStore((s) => s.ui.selectedTileVisibleResource);
  const tileInfo = useGameStore((s) => s.ui.selectedTileInfo);
  const canHarvest = useGameStore((s) => s.ui.canHarvest);
  const tileActions = useGameStore((s) => s.ui.tileActions);
  const harvestSelectedTile = useGameStore((s) => s.harvestSelectedTile);
  const performTileAction = useGameStore((s) => s.performTileAction);

  const terrainLabel = TERRAIN_LABELS[tile.terrain];
  const enemyCity = tileInfo?.occupyingEnemyCity;
  const enemyUnit = tileInfo?.occupyingEnemyUnit;

  const primaryTitle = enemyCity
    ? enemyCity.name
    : tile.hasVillage
      ? 'Neutral Village'
      : tile.improvement === 'monument' && tile.monument
        ? MONUMENT_DEFS[tile.monument].name
        : tile.improvement
          ? IMPROVEMENT_LABELS[tile.improvement]
          : visibleResource
            ? RESOURCE_INFO[visibleResource].label
            : terrainLabel;

  const showTerrainTag = primaryTitle !== terrainLabel;

  const subtitle = enemyCity
    ? `${enemyCity.ownerName} City · Lv.${enemyCity.level}${enemyCity.hasWall ? ' · Wall 4×' : ''}${enemyCity.isRioting ? ' · Rioting (0 ★ next turn)' : ''}`
    : tile.hasVillage
      ? 'Move a unit onto this village to capture it next turn'
      : tile.improvement
        ? IMPROVEMENT_DESCRIPTIONS[tile.improvement] ?? 'City improvement'
        : visibleResource === 'starfish'
          ? `+${STARFISH_REWARD_STARS} ★ when a ship sails onto this tile with Navigation`
          : visibleResource
            ? `+${RESOURCE_INFO[visibleResource].popGain} City Population · ${TERRAIN_DESCRIPTIONS[tile.terrain]}`
            : TERRAIN_DESCRIPTIONS[tile.terrain];

  const hasHarvestButton = Boolean(visibleResource && visibleResource !== 'starfish');
  const hasActionButtons = hasHarvestButton || tileActions.length > 0;

  return (
    <>
      <div className={hasActionButtons ? 'pr-4 border-r border-white/15' : 'pr-1'}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold">{primaryTitle}</span>
          {showTerrainTag && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              {terrainLabel}
            </span>
          )}
          {tile.hasRoad && (
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
              Road
            </span>
          )}
          {tileInfo?.territoryCityName ? (
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                tileInfo.isOwnTerritory
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'bg-rose-500/20 text-rose-200'
              }`}
            >
              {tileInfo.territoryCityName}
            </span>
          ) : (
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
              Wilderness
            </span>
          )}
        </div>

        <div className="mt-0.5 text-xs text-slate-300">{subtitle}</div>

        {enemyUnit && (
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-rose-200">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: enemyUnit.ownerColor }}
            />
            <span className="font-semibold">
              {enemyUnit.ownerName} {enemyUnit.label}
            </span>
            <span className="text-slate-400">·</span>
            <span>
              HP {enemyUnit.hp}/{enemyUnit.maxHp} · ATK {enemyUnit.attack} · DEF{' '}
              {enemyUnit.defense}
            </span>
          </div>
        )}
      </div>

      {hasActionButtons && (
        <div className="flex flex-wrap items-center gap-2">
          {hasHarvestButton && visibleResource && (
            <div className="flex flex-col items-start gap-0.5">
              <button
                type="button"
                disabled={!canHarvest.ok}
                onClick={harvestSelectedTile}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  canHarvest.ok
                    ? 'cursor-pointer bg-emerald-400 text-slate-950 shadow-md hover:bg-emerald-300 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                }`}
              >
                {RESOURCE_INFO[visibleResource].actionLabel} (
                {canHarvest.cost ?? RESOURCE_INFO[visibleResource].cost} ★)
              </button>
              {!canHarvest.ok && canHarvest.reason && (
                <span className="text-[11px] text-amber-300/90">{canHarvest.reason}</span>
              )}
            </div>
          )}

          {tileActions.map((action) => {
            const isMonument = action.id.startsWith('monument:');
            return (
              <button
                key={action.id}
                type="button"
                disabled={!action.ok}
                title={!action.ok ? action.reason : action.effectLabel}
                onClick={() => performTileAction(action.id)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  action.ok
                    ? isMonument
                      ? 'cursor-pointer bg-amber-400 text-slate-950 shadow-md hover:bg-amber-300 active:scale-95'
                      : 'cursor-pointer bg-sky-400 text-slate-950 shadow-md hover:bg-sky-300 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                }`}
              >
                {action.label}{' '}
                {isMonument
                  ? `(Free · +${MONUMENT_POP_GAIN} Pop)`
                  : action.cost > 0
                    ? `(${action.cost} ★)`
                    : action.cost < 0
                      ? `(+${Math.abs(action.cost)} ★)`
                      : ''}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
