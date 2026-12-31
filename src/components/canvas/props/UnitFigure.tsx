import type { UnitType } from '../../../types/game';

export function UnitFigure({
  unitType,
  bodyColor,
  crestColor,
  isHidden = false,
}: {
  unitType: UnitType;
  bodyColor: string;
  crestColor: string;
  isHidden?: boolean;
}) {
  const stealthMat = isHidden ? { transparent: true, opacity: 0.52 } : {};
  switch (unitType) {
    case 'rider':
      return (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.18, 0.14, 0.36]} />
            <meshStandardMaterial color="#9a6b42" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.26, 0.16]} castShadow>
            <boxGeometry args={[0.11, 0.14, 0.13]} />
            <meshStandardMaterial color="#855834" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.33, -0.02]} castShadow>
            <boxGeometry args={[0.16, 0.2, 0.14]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.48, -0.02]} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.56, -0.02]} castShadow>
            <boxGeometry args={[0.16, 0.06, 0.16]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0.14, 0.36, 0.06]} rotation={[0.45, 0, -0.15]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.48, 5]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      );

    case 'archer':
      return (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.18, 0.25, 0.15]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.52, -0.02]} castShadow>
            <coneGeometry args={[0.14, 0.18, 5]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0.14, 0.26, 0.08]} rotation={[0, 0, -0.15]} castShadow>
            <torusGeometry args={[0.13, 0.022, 5, 10, Math.PI]} />
            <meshStandardMaterial color="#b45309" flatShading roughness={0.8} />
          </mesh>
        </group>
      );

    case 'defender':
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.25, 0.28, 0.2]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.18, 0.17, 0.18]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <boxGeometry args={[0.22, 0.08, 0.22]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.25, 0.15]} castShadow>
            <boxGeometry args={[0.28, 0.34, 0.06]} />
            <meshStandardMaterial color={crestColor} metalness={0.3} roughness={0.45} />
          </mesh>
        </group>
      );

    case 'swordsman':
      return (
        <group>
          <mesh position={[0, 0.23, 0]} castShadow>
            <boxGeometry args={[0.23, 0.3, 0.18]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[0.06, 0.1, 0.2]} />
            <meshStandardMaterial color={crestColor} flatShading roughness={0.45} />
          </mesh>
          <mesh position={[-0.16, 0.24, 0.06]} castShadow>
            <boxGeometry args={[0.06, 0.24, 0.2]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[0.18, 0.34, 0.06]} rotation={[0.15, 0, -0.2]} castShadow>
            <boxGeometry args={[0.045, 0.38, 0.07]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'knight':
      return (
        <group>
          <mesh position={[0, 0.17, 0]} castShadow>
            <boxGeometry args={[0.21, 0.16, 0.4]} />
            <meshStandardMaterial color="#64748b" metalness={0.35} roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 0.28, 0.18]} castShadow>
            <boxGeometry args={[0.13, 0.15, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 0.36, -0.02]} castShadow>
            <boxGeometry args={[0.18, 0.22, 0.16]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.52, -0.02]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.63, -0.02]} castShadow>
            <boxGeometry args={[0.05, 0.1, 0.18]} />
            <meshStandardMaterial color={crestColor} flatShading />
          </mesh>
          <mesh position={[0.16, 0.38, 0.14]} rotation={[1.05, 0, -0.1]} castShadow>
            <coneGeometry args={[0.035, 0.55, 5]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'catapult':
      return (
        <group>
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.3, 0.1, 0.38]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
          </mesh>
          {[-0.17, 0.17].map((x, idx) => (
            <mesh key={idx} position={[x, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.04, 8]} />
              <meshStandardMaterial color="#78350f" flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.28, -0.02]} rotation={[-0.6, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.34, 0.05]} />
            <meshStandardMaterial color="#b45309" flatShading />
          </mesh>
          <mesh position={[0, 0.42, -0.14]} castShadow>
            <dodecahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color="#94a3b8" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.26, 0.16]} castShadow>
            <boxGeometry args={[0.14, 0.09, 0.03]} />
            <meshStandardMaterial color={bodyColor} flatShading />
          </mesh>
        </group>
      );

    case 'mind_bender':
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <coneGeometry args={[0.17, 0.34, 6]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.43, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading />
          </mesh>
          <mesh position={[0, 0.53, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.13, 0.08, 6]} />
            <meshStandardMaterial color={crestColor} flatShading />
          </mesh>
          <mesh position={[0.16, 0.28, 0.06]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.48, 5]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[0.16, 0.55, 0.06]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.8}
              flatShading
            />
          </mesh>
        </group>
      );

    case 'cloak':
      return (
        <group>
          {/* Dark hooded stealth cloak */}
          <mesh position={[0, 0.22, 0]} castShadow>
            <coneGeometry args={[0.18, 0.38, 6]} />
            <meshStandardMaterial color="#1e1b4b" flatShading roughness={0.8} {...stealthMat} />
          </mesh>
          {/* Team shoulder mantle */}
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.16, 0.1, 6]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} {...stealthMat} />
          </mesh>
          {/* Deep pointed hood */}
          <mesh position={[0, 0.48, 0]} castShadow>
            <coneGeometry args={[0.13, 0.22, 5]} />
            <meshStandardMaterial color="#312e81" flatShading roughness={0.75} {...stealthMat} />
          </mesh>
          {/* Glowing stealth eyes under hood */}
          <mesh position={[-0.035, 0.43, 0.095]}>
            <boxGeometry args={[0.028, 0.022, 0.02]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1}
              {...stealthMat}
            />
          </mesh>
          <mesh position={[0.035, 0.43, 0.095]}>
            <boxGeometry args={[0.028, 0.022, 0.02]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1}
              {...stealthMat}
            />
          </mesh>
        </group>
      );

    case 'dagger':
      return (
        <group>
          {/* Agile hooded rebel tunic */}
          <mesh position={[0, 0.19, 0]} castShadow>
            <boxGeometry args={[0.18, 0.24, 0.14]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          {/* Rebel hood/bandana */}
          <mesh position={[0, 0.47, -0.01]} castShadow>
            <coneGeometry args={[0.13, 0.16, 5]} />
            <meshStandardMaterial color="#334155" flatShading roughness={0.8} />
          </mesh>
          {/* Twin gleaming daggers */}
          <mesh position={[-0.14, 0.22, 0.1]} rotation={[0.55, 0, 0.2]} castShadow>
            <coneGeometry args={[0.026, 0.22, 4]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0.14, 0.22, 0.1]} rotation={[0.55, 0, -0.2]} castShadow>
            <coneGeometry args={[0.026, 0.22, 4]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'pirate':
      return (
        <group>
          {/* Sleek dark corsair skiff */}
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.11, 0.56]} />
            <meshStandardMaterial color="#3f2e21" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.05, 0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.15, 0.16, 4]} />
            <meshStandardMaterial color="#271c14" flatShading roughness={0.85} />
          </mesh>
          {/* Pirate corsair body */}
          <mesh position={[0, 0.22, -0.02]} castShadow>
            <boxGeometry args={[0.18, 0.22, 0.15]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.39, -0.02]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          {/* Crimson pirate bandana */}
          <mesh position={[0, 0.48, -0.02]} castShadow>
            <boxGeometry args={[0.18, 0.06, 0.18]} />
            <meshStandardMaterial color="#dc2626" flatShading roughness={0.6} />
          </mesh>
          {/* Cutlass */}
          <mesh position={[0.15, 0.29, 0.08]} rotation={[0.4, 0, -0.25]} castShadow>
            <boxGeometry args={[0.03, 0.28, 0.06]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.65} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'giant':
      return (
        <group scale={1.38}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.28, 0.34, 0.22]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          <mesh position={[-0.19, 0.33, 0]} castShadow>
            <boxGeometry args={[0.11, 0.18, 0.14]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0.19, 0.33, 0]} castShadow>
            <boxGeometry args={[0.11, 0.18, 0.14]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.22, 0.08, 0.22]} />
            <meshStandardMaterial color={crestColor} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[0.22, 0.34, 0.08]} rotation={[0.25, 0, -0.18]} castShadow>
            <cylinderGeometry args={[0.065, 0.035, 0.42, 6]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.85} />
          </mesh>
        </group>
      );

    case 'warrior':
    default:
      return (
        <group>
          <mesh position={[0, 0.21, 0]} castShadow>
            <boxGeometry args={[0.2, 0.26, 0.16]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.17, 0.17, 0.17]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.51, 0]} castShadow>
            <boxGeometry args={[0.19, 0.07, 0.19]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.57, 0]} castShadow>
            <boxGeometry args={[0.05, 0.08, 0.16]} />
            <meshStandardMaterial color={crestColor} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[-0.14, 0.22, 0.06]} castShadow>
            <boxGeometry args={[0.05, 0.2, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0.15, 0.27, 0.04]} rotation={[0.2, 0, -0.25]} castShadow>
            <cylinderGeometry args={[0.035, 0.02, 0.28, 6]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
          </mesh>
        </group>
      );
  }
}

