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
  const clearSelection = useGameStore((s) => s.clearSelection);

  if (!selectedCity && !selectedUnit && !selectedTile) {
    return (
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 hidden -translate-x-1/2 sm:block">
        <div className="rounded-full border border-white/10 bg-slate-900/75 px-4 py-1.5 text-xs text-slate-300 shadow-lg backdrop-blur-md">
          Click any tile to inspect · Click a Unit to act · Click a City to train · Open Tech to research
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-16 left-1/2 z-20 w-[94vw] max-w-fit -translate-x-1/2 sm:bottom-4 sm:w-auto sm:max-w-[94vw]">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-900/90 px-3 py-2.5 text-white shadow-2xl backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3">
        {selectedCity && <CityPanel city={selectedCity} />}
        {selectedUnit && <UnitPanel unit={selectedUnit} />}
        {selectedTile && !selectedCity && !selectedUnit && (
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
