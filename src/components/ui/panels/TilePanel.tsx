import {
  IMPROVEMENT_LABELS,
  RESOURCE_INFO,
  STARFISH_REWARD_STARS,
} from '../../../config/constants';
import { useGameStore } from '../../../store/useGameStore';
import type { Tile } from '../../../types/game';

export function TilePanel({ tile }: { tile: Tile }) {
  const visibleResource = useGameStore((s) => s.ui.selectedTileVisibleResource);
  const canHarvest = useGameStore((s) => s.ui.canHarvest);
  const tileActions = useGameStore((s) => s.ui.tileActions);
  const harvestSelectedTile = useGameStore((s) => s.harvestSelectedTile);
  const performTileAction = useGameStore((s) => s.performTileAction);

  return (
    <>
      <div className="pr-4 border-r border-white/15">
        <div className="text-sm font-bold capitalize">
          {visibleResource
            ? RESOURCE_INFO[visibleResource].label
            : tile.improvement
              ? IMPROVEMENT_LABELS[tile.improvement]
              : tile.terrain}
        </div>
        <div className="mt-0.5 text-xs text-slate-300">
          {visibleResource === 'starfish'
            ? `+${STARFISH_REWARD_STARS} ★ (Sail over with Navigation)`
            : visibleResource
              ? `+${RESOURCE_INFO[visibleResource].popGain} City Population`
              : tile.hasRoad
                ? 'Road built'
                : 'Tile Actions'}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {visibleResource && visibleResource !== 'starfish' && (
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

        {tileActions.map((action) => (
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
  );
}

