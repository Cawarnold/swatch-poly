import { useGameStore } from '../../store/useGameStore';
import { CityPanel } from './panels/CityPanel';
import { TilePanel } from './panels/TilePanel';
import { UnitPanel } from './panels/UnitPanel';

export function ActionBar() {
  const selectedCity = useGameStore((s) =>
    s.ui.selectedCityId ? s.game.cities[s.ui.selectedCityId] : undefined,
  );
  const selectedUnit = useGameStore((s) =>
    s.ui.selectedUnitId ? s.game.units[s.ui.selectedUnitId] : undefined,
  );
  const selectedTile = useGameStore((s) =>
    s.ui.selectedTileKey ? s.game.tiles[s.ui.selectedTileKey] : undefined,
  );
  const visibleTileResource = useGameStore((s) => s.ui.selectedTileVisibleResource);
  const hasTileActions = useGameStore((s) => s.ui.tileActions.length > 0);
  const clearSelection = useGameStore((s) => s.clearSelection);

  const hasTilePanel = Boolean(
    selectedTile && (visibleTileResource || hasTileActions),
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

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 max-w-[94vw] -translate-x-1/2">
      <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
        {selectedCity && <CityPanel city={selectedCity} />}
        {selectedUnit && <UnitPanel unit={selectedUnit} />}
        {hasTilePanel && selectedTile && !selectedCity && !selectedUnit && (
          <TilePanel tile={selectedTile} />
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
