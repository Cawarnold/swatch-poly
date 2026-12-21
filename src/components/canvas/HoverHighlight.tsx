import { useGameStore } from '../../store/useGameStore';

/**
 * Isolated hover ring mesh: subscribes only to hoveredTileKey so pointer motion
 * across the board never triggers a full Board / TileMesh re-render.
 */
export function HoverHighlight() {
  const hoveredTileKey = useGameStore((s) => s.hoveredTileKey);
  const viewingPlayerId = useGameStore((s) => s.ui.viewingPlayerId);
  const mapSize = useGameStore((s) => s.game.mapSize);
  const tile = useGameStore((s) =>
    s.hoveredTileKey ? s.game.tiles[s.hoveredTileKey] : undefined,
  );
  const isExplored = useGameStore((s) =>
    s.hoveredTileKey
      ? Boolean(s.game.players[s.ui.viewingPlayerId]?.exploredTiles[s.hoveredTileKey])
      : false,
  );

  if (!hoveredTileKey || !tile || !isExplored || !viewingPlayerId) return null;

  const boardCenter = (mapSize - 1) / 2;
  const worldX = tile.x - boardCenter;
  const worldZ = tile.z - boardCenter;
  const topY =
    tile.terrain === 'ocean' ? 0.11 : tile.terrain === 'water' ? 0.16 : 0.24;

  return (
    <mesh
      position={[worldX, topY + 0.045, worldZ]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[0.37, 0.44, 4]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
    </mesh>
  );
}

