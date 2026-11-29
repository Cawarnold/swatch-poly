import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import type { City } from '../../types/game';

interface CityMeshProps {
  city: City;
  color: string;
  boardCenter: number;
  isSelected: boolean;
  onClick: (x: number, z: number) => void;
}

export function CityMesh({
  city,
  color,
  boardCenter,
  isSelected,
  onClick,
}: CityMeshProps) {
  const worldX = city.x - boardCenter;
  const worldZ = city.z - boardCenter;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onClick(city.x, city.z);
  };

  return (
    <group position={[worldX, 0.27, worldZ]} onClick={handleClick}>
      {/* Stone foundation */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.06, 0.78]} />
        <meshStandardMaterial color="#d6d3d1" flatShading roughness={0.9} />
      </mesh>

      {/* Main keep */}
      <mesh position={[-0.14, 0.2, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.3, 0.28]} />
        <meshStandardMaterial color="#f5f5f4" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[-0.14, 0.42, -0.14]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.24, 0.2, 4]} />
        <meshStandardMaterial color={color} flatShading roughness={0.7} />
      </mesh>

      {/* Secondary cottage */}
      <mesh position={[0.18, 0.14, -0.12]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.18, 0.22]} />
        <meshStandardMaterial color="#e7e5e4" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.18, 0.28, -0.12]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.18, 0.14, 4]} />
        <meshStandardMaterial color={color} flatShading roughness={0.7} />
      </mesh>

      {/* Courtyard house */}
      <mesh position={[-0.18, 0.13, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.16, 0.2]} />
        <meshStandardMaterial color="#e7e5e4" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[-0.18, 0.26, 0.18]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.16, 0.13, 4]} />
        <meshStandardMaterial color={color} flatShading roughness={0.7} />
      </mesh>

      {/* Capital banner */}
      {city.isCapital && (
        <group position={[0.2, 0.06, 0.2]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.48, 6]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0.08, 0.42, 0]} castShadow>
            <boxGeometry args={[0.15, 0.09, 0.02]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* Selected ring */}
      {isSelected && (
        <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.49, 28]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      )}

      {/* City label badge (positioned in front of the city so it never overlaps a unit's HP badge) */}
      <Html position={[0, 0.12, 0.48]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-900/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-md whitespace-nowrap backdrop-blur-xs">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span>{city.name}</span>
          <span className="text-amber-300">Lv.{city.level}</span>
        </div>
      </Html>
    </group>
  );
}
