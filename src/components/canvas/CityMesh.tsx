import { memo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { City } from '../../types/game';
import { SpriteBadge } from './SpriteBadge';

interface CityMeshProps {
  city: City;
  color: string;
  nextLevelPop: number;
  unitCount: number;
  unitCapacity: number;
  isConnected?: boolean;
  boardCenter: number;
  isSelected: boolean;
  onClick: (x: number, z: number) => void;
}

export const CityMesh = memo(function CityMesh({
  city,
  color,
  nextLevelPop,
  unitCount,
  unitCapacity,
  isConnected = false,
  boardCenter,
  isSelected,
  onClick,
}: CityMeshProps) {
  const worldX = city.x - boardCenter;
  const worldZ = city.z - boardCenter;
  const keepHeight = 0.28 + Math.min(city.level - 1, 3) * 0.1;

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

      {/* Main keep (grows taller as city levels up) */}
      <mesh position={[-0.14, 0.06 + keepHeight / 2, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[0.28, keepHeight, 0.28]} />
        <meshStandardMaterial color="#f5f5f4" flatShading roughness={0.85} />
      </mesh>
      <mesh
        position={[-0.14, 0.06 + keepHeight + 0.09, -0.14]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
      >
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

      {/* Extra watchtower unlocked at Level 2+ */}
      {city.level >= 2 && (
        <group position={[0.2, 0.06, 0.18]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.16, 0.32, 0.16]} />
            <meshStandardMaterial color="#f5f5f4" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.38, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.15, 0.14, 4]} />
            <meshStandardMaterial color={color} flatShading roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* Workshop chimney accent */}
      {city.hasWorkshop && (
        <mesh position={[-0.27, 0.28, -0.02]} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 0.36, 6]} />
          <meshStandardMaterial color="#78716c" flatShading roughness={0.9} />
        </mesh>
      )}

      {/* Park tree accent */}
      {city.parks > 0 && (
        <group position={[0.24, 0.06, 0.02]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.14, 5]} />
            <meshStandardMaterial color="#713f12" flatShading />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <dodecahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#22c55e" flatShading roughness={0.8} />
          </mesh>
        </group>
      )}

      {/* Low-poly stone perimeter battlements when City Wall is built */}
      {city.hasWall && (
        <group position={[0, 0.06, 0]}>
          {/* 4 wall sides */}
          <mesh position={[0, 0.08, -0.4]} castShadow receiveShadow>
            <boxGeometry args={[0.82, 0.16, 0.06]} />
            <meshStandardMaterial color="#a8a29e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.08, 0.4]} castShadow receiveShadow>
            <boxGeometry args={[0.82, 0.16, 0.06]} />
            <meshStandardMaterial color="#a8a29e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[-0.4, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 0.16, 0.82]} />
            <meshStandardMaterial color="#a8a29e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0.4, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 0.16, 0.82]} />
            <meshStandardMaterial color="#a8a29e" flatShading roughness={0.9} />
          </mesh>
          {/* 4 corner crenellation posts */}
          {[
            [-0.4, -0.4],
            [0.4, -0.4],
            [-0.4, 0.4],
            [0.4, 0.4],
          ].map(([cx, cz], idx) => (
            <mesh key={idx} position={[cx, 0.12, cz]} castShadow>
              <boxGeometry args={[0.11, 0.24, 0.11]} />
              <meshStandardMaterial color="#d6d3d1" flatShading roughness={0.85} />
            </mesh>
          ))}
        </group>
      )}

      {/* Capital banner */}
      {city.isCapital && (
        <group position={[0.04, 0.06, 0.24]}>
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

      {/* City label badge with Polytopia-style unit capacity dots & Capital-network link icon */}
      <SpriteBadge
        position={[0, 0.22, 0.48]}
        text={city.isRioting ? `${city.name} 🔥` : city.name}
        subText={
          city.isRioting
            ? `Riot! Lv.${city.level}`
            : `Lv.${city.level} (${city.population}/${nextLevelPop})`
        }
        dotColor={color}
        isConnected={isConnected}
        borderColor={
          city.isRioting ? '#f87171' : isConnected ? 'rgba(56, 189, 248, 0.65)' : undefined
        }
        subTextColor={city.isRioting || city.population < 0 ? '#fca5a5' : undefined}
        unitSlots={{ used: unitCount, capacity: unitCapacity }}
      />
    </group>
  );
});
