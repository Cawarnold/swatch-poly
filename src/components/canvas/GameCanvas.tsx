import { useEffect, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useCameraStore } from '../../store/useCameraStore';
import { useGameStore } from '../../store/useGameStore';
import { Board } from './Board';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

const OFFSET_VEC = new THREE.Vector3();
const SPHERICAL = new THREE.Spherical();

const MOUSE_BUTTONS = {
  LEFT: THREE.MOUSE.PAN,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.ROTATE,
};

const TOUCH_GESTURES = {
  ONE: THREE.TOUCH.PAN,
  TWO: THREE.TOUCH.DOLLY_ROTATE,
};

function CameraController() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const mapSize = useGameStore((s) => s.game.mapSize);
  const panLimit = mapSize / 2;

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onUserStart = () => {
      useCameraStore.getState().clearTargets();
    };
    controls.addEventListener('start', onUserStart);
    return () => {
      controls.removeEventListener('start', onUserStart);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const camStore = useCameraStore.getState();
    const lerpFactor = Math.min(1, delta * 9);
    let modified = false;

    // Smoothly animate focus target when Re-center is requested
    if (camStore.targetFocusXZ !== null) {
      const [goalX, goalZ] = camStore.targetFocusXZ;
      const dx = goalX - controls.target.x;
      const dz = goalZ - controls.target.z;
      if (Math.hypot(dx, dz) < 0.03) {
        camera.position.x += dx;
        camera.position.z += dz;
        controls.target.x = goalX;
        controls.target.z = goalZ;
        useCameraStore.setState({ targetFocusXZ: null });
      } else {
        const stepX = dx * lerpFactor;
        const stepZ = dz * lerpFactor;
        controls.target.x += stepX;
        controls.target.z += stepZ;
        camera.position.x += stepX;
        camera.position.z += stepZ;
      }
      modified = true;
    }

    // Keep pan focus strictly on the ground plane and clamped to the island footprint
    const clampedX = Math.max(-panLimit, Math.min(panLimit, controls.target.x));
    const clampedZ = Math.max(-panLimit, Math.min(panLimit, controls.target.z));
    if (
      clampedX !== controls.target.x ||
      clampedZ !== controls.target.z ||
      controls.target.y !== 0
    ) {
      camera.position.x += clampedX - controls.target.x;
      camera.position.y += 0 - controls.target.y;
      camera.position.z += clampedZ - controls.target.z;
      controls.target.set(clampedX, 0, clampedZ);
      modified = true;
    }

    OFFSET_VEC.copy(camera.position).sub(controls.target);
    SPHERICAL.setFromVector3(OFFSET_VEC);

    if (camStore.targetDistance !== null) {
      const diff = camStore.targetDistance - SPHERICAL.radius;
      if (Math.abs(diff) < 0.05) {
        SPHERICAL.radius = camStore.targetDistance;
        useCameraStore.setState({ targetDistance: null });
      } else {
        SPHERICAL.radius += diff * lerpFactor;
      }
      modified = true;
    }

    if (camStore.targetAzimuthRad !== null) {
      const rawDiff = camStore.targetAzimuthRad - SPHERICAL.theta;
      const shortestDiff = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff));
      if (Math.abs(shortestDiff) < 0.01) {
        SPHERICAL.theta = camStore.targetAzimuthRad;
        useCameraStore.setState({ targetAzimuthRad: null });
      } else {
        SPHERICAL.theta += shortestDiff * lerpFactor;
      }
      modified = true;
    }

    if (camStore.targetPolarRad !== null) {
      const diff = camStore.targetPolarRad - SPHERICAL.phi;
      if (Math.abs(diff) < 0.01) {
        SPHERICAL.phi = camStore.targetPolarRad;
        useCameraStore.setState({ targetPolarRad: null });
      } else {
        SPHERICAL.phi += diff * lerpFactor;
      }
      modified = true;
    }

    if (modified) {
      OFFSET_VEC.setFromSpherical(SPHERICAL);
      camera.position.copy(controls.target).add(OFFSET_VEC);
      controls.update();
    }

    camStore.syncFromOrbit(
      SPHERICAL.theta,
      SPHERICAL.radius,
      controls.target.x,
      controls.target.z,
    );
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      screenSpacePanning={false}
      panSpeed={1.1}
      mouseButtons={MOUSE_BUTTONS}
      touches={TOUCH_GESTURES}
      minDistance={7}
      maxDistance={28}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2.6}
      target={[0, 0, 0]}
    />
  );
}

export function GameCanvas() {
  const clearSelection = useGameStore((s) => s.clearSelection);
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const handleRestore = () => {
    setContextLost(false);
    setCanvasKey((k) => k + 1);
  };

  return (
    <div className="relative h-full w-full touch-none select-none">
      <CanvasErrorBoundary onReset={handleRestore}>
        <Canvas
          key={canvasKey}
          shadows
          dpr={[1, 2]}
          camera={{ position: [12, 13.5, 12], fov: 30, near: 0.1, far: 120 }}
          onPointerMissed={() => clearSelection()}
          onCreated={({ gl }) => {
            cleanupRef.current?.();
            const dom = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            dom.addEventListener('webglcontextlost', onLost, false);
            dom.addEventListener('webglcontextrestored', onRestored, false);
            cleanupRef.current = () => {
              dom.removeEventListener('webglcontextlost', onLost, false);
              dom.removeEventListener('webglcontextrestored', onRestored, false);
            };
          }}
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
          <CameraController />
        </Canvas>
      </CanvasErrorBoundary>

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-6 text-center text-white backdrop-blur-sm">
          <div className="max-w-xs rounded-2xl border border-white/15 bg-slate-900/95 p-5 shadow-2xl">
            <h2 className="text-base font-extrabold">Display Paused</h2>
            <p className="mt-1.5 text-xs text-slate-300">
              WebGL graphics paused while in the background. Your match state is intact.
            </p>
            <button
              type="button"
              onClick={handleRestore}
              className="mt-4 cursor-pointer rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-sky-300 active:scale-95"
            >
              Tap to Restore
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
