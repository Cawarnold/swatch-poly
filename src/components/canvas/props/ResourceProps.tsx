export function FruitProp() {
  return (
    <group position={[0, 0.27, 0]}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial color="#2d6a4f" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.13, 0.06, 0.09]} castShadow>
        <dodecahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#40916c" flatShading roughness={0.85} />
      </mesh>
      {[
        [-0.06, 0.17, 0.07],
        [0.06, 0.18, -0.05],
        [0.14, 0.13, 0.11],
        [-0.08, 0.11, -0.09],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <octahedronGeometry args={[0.04, 0]} />
          <meshStandardMaterial color="#f43f5e" flatShading roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function GameAnimalProp() {
  return (
    <group position={[0.2, 0.27, 0.18]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
        <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.19, 0.09]} castShadow>
        <boxGeometry args={[0.08, 0.08, 0.09]} />
        <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[-0.03, 0.25, 0.1]}>
        <boxGeometry args={[0.02, 0.07, 0.02]} />
        <meshStandardMaterial color="#fef3c7" flatShading />
      </mesh>
      <mesh position={[0.03, 0.25, 0.1]}>
        <boxGeometry args={[0.02, 0.07, 0.02]} />
        <meshStandardMaterial color="#fef3c7" flatShading />
      </mesh>
    </group>
  );
}

export function CropProp() {
  return (
    <group position={[0, 0.27, 0]}>
      {[
        [-0.14, 0, -0.1],
        [0.12, 0, -0.12],
        [-0.08, 0, 0.14],
        [0.14, 0, 0.1],
        [0, 0, 0],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.09, z]} castShadow>
          <coneGeometry args={[0.055, 0.18, 4]} />
          <meshStandardMaterial color="#eab308" flatShading roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export function FishProp() {
  return (
    <group position={[0, 0.21, 0]}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.2, 16]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.65} />
      </mesh>
      <mesh position={[-0.06, 0.04, 0.02]} rotation={[0, 0.4, 0.25]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.06]} />
        <meshStandardMaterial color="#e0f2fe" flatShading roughness={0.35} />
      </mesh>
      <mesh position={[0.08, 0.03, -0.06]} rotation={[0, -0.6, -0.2]} castShadow>
        <boxGeometry args={[0.11, 0.04, 0.05]} />
        <meshStandardMaterial color="#93c5fd" flatShading roughness={0.35} />
      </mesh>
    </group>
  );
}

export function StarfishProp() {
  const arms = [0, 1, 2, 3, 4];
  return (
    <group position={[0, 0.155, 0]}>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.26, 20]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.05, 5]} />
        <meshStandardMaterial
          color="#fb7185"
          emissive="#be123c"
          emissiveIntensity={0.25}
          flatShading
          roughness={0.45}
        />
      </mesh>
      {arms.map((i) => {
        const angle = (i * Math.PI * 2) / 5;
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.025, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <coneGeometry args={[0.048, 0.18, 4]} />
              <meshStandardMaterial
                color="#f97316"
                emissive="#c2410c"
                emissiveIntensity={0.25}
                flatShading
                roughness={0.45}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

