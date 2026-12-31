import type { ImprovementType, MonumentId } from '../../../types/game';

function MonumentSculpture({ monument, baseY }: { monument?: MonumentId; baseY: number }) {
  switch (monument) {
    case 'gate_of_power':
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <boxGeometry args={[0.56, 0.06, 0.56]} />
            <meshStandardMaterial color="#334155" flatShading />
          </mesh>
          <mesh position={[-0.17, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.38, 0.14]} />
            <meshStandardMaterial color="#1e293b" flatShading />
          </mesh>
          <mesh position={[0.17, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.38, 0.14]} />
            <meshStandardMaterial color="#1e293b" flatShading />
          </mesh>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.52, 0.1, 0.18]} />
            <meshStandardMaterial color="#b91c1c" flatShading />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} flatShading />
          </mesh>
        </group>
      );

    case 'eye_of_god':
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <cylinderGeometry args={[0.28, 0.32, 0.08, 6]} />
            <meshStandardMaterial color="#d6d3d1" flatShading />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.15, 0.42, 4]} />
            <meshStandardMaterial color="#f5f5f4" flatShading />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow>
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.85}
              flatShading
            />
          </mesh>
        </group>
      );

    case 'altar_of_peace':
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.34, 0.1, 8]} />
            <meshStandardMaterial color="#f8fafc" flatShading />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.23, 0.12, 8]} />
            <meshStandardMaterial color="#e2e8f0" flatShading />
          </mesh>
          <mesh position={[0, 0.32, 0]} castShadow>
            <octahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f59e0b"
              emissiveIntensity={0.65}
              flatShading
            />
          </mesh>
        </group>
      );

    case 'grand_bazaar':
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <boxGeometry args={[0.5, 0.22, 0.5]} />
            <meshStandardMaterial color="#fef3c7" flatShading />
          </mesh>
          <mesh position={[0, 0.29, 0]} castShadow>
            <dodecahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color="#f97316" flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.49, 0]}>
            <coneGeometry args={[0.05, 0.12, 4]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'emperors_tomb':
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.56, 0.14, 0.56]} />
            <meshStandardMaterial color="#d97706" flatShading />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.4, 0.14, 0.4]} />
            <meshStandardMaterial color="#f59e0b" flatShading />
          </mesh>
          <mesh position={[0, 0.39, 0]} castShadow>
            <coneGeometry args={[0.22, 0.22, 4]} />
            <meshStandardMaterial color="#fde047" metalness={0.55} roughness={0.3} flatShading />
          </mesh>
        </group>
      );

    case 'tower_of_wisdom':
    default:
      return (
        <group position={[0, baseY, 0]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.22, 0.52, 6]} />
            <meshStandardMaterial color="#e2e8f0" flatShading />
          </mesh>
          <mesh position={[0, 0.55, 0]} castShadow>
            <coneGeometry args={[0.16, 0.18, 6]} />
            <meshStandardMaterial color="#6366f1" flatShading />
          </mesh>
          <mesh position={[0, 0.68, 0]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#a78bfa"
              emissive="#7c3aed"
              emissiveIntensity={0.8}
              flatShading
            />
          </mesh>
        </group>
      );
  }
}

export function ImprovementProp({
  type,
  monument,
  isSea,
}: {
  type: ImprovementType;
  monument?: MonumentId;
  isSea: boolean;
}) {
  switch (type) {
    case 'monument':
      return <MonumentSculpture monument={monument} baseY={isSea ? 0.18 : 0.27} />;
    case 'port':
      return (
        <group position={[0, 0.18, 0]}>
          {[
            [-0.24, -0.24],
            [0.24, -0.24],
            [-0.24, 0.24],
            [0.24, 0.24],
          ].map(([x, z], idx) => (
            <mesh key={idx} position={[x, 0.02, z]} castShadow>
              <cylinderGeometry args={[0.035, 0.04, 0.16, 6]} />
              <meshStandardMaterial color="#5c3a1e" flatShading roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.05, 0.62]} />
            <meshStandardMaterial color="#a16207" flatShading roughness={0.85} />
          </mesh>
          {[-0.2, 0, 0.2].map((z, idx) => (
            <mesh key={idx} position={[0, 0.12, z]}>
              <boxGeometry args={[0.58, 0.015, 0.12]} />
              <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
            </mesh>
          ))}
          <mesh position={[-0.24, 0.22, -0.24]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.26, 5]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[-0.24, 0.36, -0.24]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#f59e0b"
              emissiveIntensity={0.85}
              flatShading
            />
          </mesh>
          <mesh position={[0.18, 0.16, -0.18]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.14]} />
            <meshStandardMaterial color="#d97706" flatShading roughness={0.85} />
          </mesh>
        </group>
      );

    case 'farm':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[0.72, 0.04, 0.72]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.95} />
          </mesh>
          {[-0.2, 0, 0.2].map((z, i) => (
            <mesh key={i} position={[0, 0.09, z]} castShadow>
              <boxGeometry args={[0.62, 0.1, 0.1]} />
              <meshStandardMaterial color="#facc15" flatShading roughness={0.85} />
            </mesh>
          ))}
        </group>
      );

    case 'lumber_hut':
      return (
        <group position={[0.18, 0.27, 0.18]}>
          <mesh position={[0, 0.09, 0]} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.22]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.23, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.2, 0.14, 4]} />
            <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
          </mesh>
        </group>
      );

    case 'sawmill':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[-0.08, 0.12, 0]} castShadow>
            <boxGeometry args={[0.34, 0.24, 0.28]} />
            <meshStandardMaterial color="#a16207" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[-0.08, 0.29, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.28, 0.16, 4]} />
            <meshStandardMaterial color="#713f12" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0.2, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      );

    case 'windmill':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.2, 0.48, 6]} />
            <meshStandardMaterial color="#f5f5f4" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.53, 0]} castShadow>
            <coneGeometry args={[0.16, 0.14, 6]} />
            <meshStandardMaterial color="#b91c1c" flatShading roughness={0.75} />
          </mesh>
          <group position={[0, 0.42, 0.16]} rotation={[0, 0, 0.45]}>
            <mesh castShadow>
              <boxGeometry args={[0.52, 0.07, 0.025]} />
              <meshStandardMaterial color="#fef3c7" flatShading />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.07, 0.52, 0.025]} />
              <meshStandardMaterial color="#fef3c7" flatShading />
            </mesh>
          </group>
        </group>
      );

    case 'forge':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.42, 0.28, 0.36]} />
            <meshStandardMaterial color="#57534e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[-0.12, 0.36, -0.06]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 0.24, 6]} />
            <meshStandardMaterial color="#44403c" flatShading />
          </mesh>
          <mesh position={[0.08, 0.12, 0.19]}>
            <boxGeometry args={[0.16, 0.12, 0.03]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.8} />
          </mesh>
        </group>
      );

    case 'market':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.46, 0.14, 0.36]} />
            <meshStandardMaterial color="#d6d3d1" flatShading />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.52, 0.06, 0.42]} />
            <meshStandardMaterial color="#ef4444" flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.275, 0]}>
            <boxGeometry args={[0.18, 0.02, 0.43]} />
            <meshStandardMaterial color="#fef08a" flatShading />
          </mesh>
        </group>
      );

    case 'temple':
      return (
        <group position={[0, isSea ? 0.18 : 0.27, 0]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.54, 0.12, 0.54]} />
            <meshStandardMaterial color="#e2e8f0" flatShading />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.38, 0.12, 0.38]} />
            <meshStandardMaterial color="#f8fafc" flatShading />
          </mesh>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.2, 0.12, 0.2]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.4} flatShading />
          </mesh>
        </group>
      );

    case 'mine':
    default:
      return null; // Mine renders directly inside MountainProp
  }
}

