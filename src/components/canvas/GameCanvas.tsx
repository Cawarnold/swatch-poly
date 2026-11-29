import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useGameStore } from '../../store/useGameStore';
import { Board } from './Board';

export function GameCanvas() {
  const clearSelection = useGameStore((s) => s.clearSelection);

  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [12, 13.5, 12], fov: 30, near: 0.1, far: 120 }}
        onPointerMissed={() => clearSelection()}
      >
        <color attach="background" args={['#0c2340']} />

        <hemisphereLight args={['#dbeafe', '#1e3a5f', 0.85]} />
        <directionalLight
          position={[11, 18, 9]}
          intensity={1.55}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={1}
          shadow-camera-far={45}
          shadow-bias={-0.0005}
        />

        <Board />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={7}
          maxDistance={28}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.6}
          target={[0, 0, 0]}
        />
      </Canvas>
    </div>
  );
}
