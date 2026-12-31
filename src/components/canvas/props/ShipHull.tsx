import type { ShipType } from '../../../types/game';

export function ShipHull({
  shipType,
  color,
  isHidden = false,
}: {
  shipType: ShipType;
  color: string;
  isHidden?: boolean;
}) {
  const stealthMat = isHidden ? { transparent: true, opacity: 0.55 } : {};
  switch (shipType) {
    case 'dinghy':
      return (
        <group position={[0, -0.04, 0]}>
          {/* Low-profile stealth skiff hull */}
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.09, 0.52]} />
            <meshStandardMaterial color="#1e1b4b" flatShading roughness={0.8} {...stealthMat} />
          </mesh>
          <mesh position={[0, 0.045, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.13, 0.14, 4]} />
            <meshStandardMaterial color="#312e81" flatShading roughness={0.8} {...stealthMat} />
          </mesh>
          {/* Crossed oar */}
          <mesh position={[0.16, 0.09, -0.04]} rotation={[0.2, 0.4, 0.5]}>
            <cylinderGeometry args={[0.012, 0.012, 0.44, 5]} />
            <meshStandardMaterial color="#78350f" flatShading {...stealthMat} />
          </mesh>
          {/* Hooded cyan bow lantern */}
          <mesh position={[0, 0.1, 0.25]}>
            <octahedronGeometry args={[0.04, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.85}
              flatShading
              {...stealthMat}
            />
          </mesh>
          {/* Subtle team trim */}
          <mesh position={[0, 0.09, -0.22]}>
            <boxGeometry args={[0.26, 0.03, 0.04]} />
            <meshStandardMaterial color={color} flatShading {...stealthMat} />
          </mesh>
        </group>
      );

    case 'rammer':
      return (
        <group position={[0, -0.04, 0]}>
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.14, 0.58]} />
            <meshStandardMaterial color="#5c3a1e" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.07, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.14, 0.24, 4]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.3} flatShading />
          </mesh>
          {[-0.22, 0.22].map((x, idx) => (
            <mesh key={idx} position={[x, 0.12, 0]} castShadow>
              <boxGeometry args={[0.04, 0.1, 0.44]} />
              <meshStandardMaterial color={color} flatShading roughness={0.55} />
            </mesh>
          ))}
        </group>
      );

    case 'scout':
      return (
        <group position={[0, -0.04, 0]}>
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.11, 0.62]} />
            <meshStandardMaterial color="#8d5524" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.06, 0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.15, 0.16, 4]} />
            <meshStandardMaterial color="#7c471b" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[-0.12, 0.32, -0.1]} castShadow>
            <cylinderGeometry args={[0.02, 0.025, 0.54, 5]} />
            <meshStandardMaterial color="#5c3a1e" flatShading />
          </mesh>
          <mesh position={[-0.12, 0.36, 0.06]} castShadow>
            <boxGeometry args={[0.03, 0.34, 0.3]} />
            <meshStandardMaterial color="#f8fafc" flatShading roughness={0.75} />
          </mesh>
          <mesh position={[-0.12, 0.56, -0.04]} castShadow>
            <boxGeometry args={[0.03, 0.07, 0.16]} />
            <meshStandardMaterial color={color} flatShading roughness={0.5} />
          </mesh>
        </group>
      );

    case 'bomber':
      return (
        <group position={[0, -0.04, 0]}>
          <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.16, 0.64]} />
            <meshStandardMaterial color="#6b3e1b" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.16, -0.22]} castShadow>
            <boxGeometry args={[0.48, 0.1, 0.2]} />
            <meshStandardMaterial color={color} flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.18, 0.26]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 0.34, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.19, 0.35]} rotation={[Math.PI / 2 - 0.18, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.05, 6]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'juggernaut':
      return (
        <group position={[0, -0.05, 0]}>
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.2, 0.72]} />
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.45} flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.24, 0.24, 4]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} flatShading />
          </mesh>
          {[-0.33, 0.33].map((x, idx) => (
            <mesh key={idx} position={[x, 0.14, 0]} castShadow>
              <boxGeometry args={[0.05, 0.12, 0.58]} />
              <meshStandardMaterial color={color} flatShading roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'raft':
    default:
      return (
        <group position={[0, -0.04, 0]}>
          {[-0.14, 0, 0.14].map((x, idx) => (
            <mesh
              key={idx}
              position={[x, 0.04, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.06, 0.06, 0.54, 6]} />
              <meshStandardMaterial color="#9a6324" flatShading roughness={0.9} />
            </mesh>
          ))}
          {[-0.16, 0.16].map((z, idx) => (
            <mesh key={idx} position={[0, 0.085, z]}>
              <boxGeometry args={[0.42, 0.02, 0.05]} />
              <meshStandardMaterial color="#d6b485" flatShading roughness={0.95} />
            </mesh>
          ))}
          <mesh position={[0.16, 0.2, -0.16]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.26, 4]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[0.16, 0.28, -0.08]} castShadow>
            <boxGeometry args={[0.02, 0.1, 0.14]} />
            <meshStandardMaterial color={color} flatShading roughness={0.6} />
          </mesh>
        </group>
      );
  }
}

