import { create } from 'zustand';

// 5 discrete zoom presets from farthest (index 0) to closest (index 4)
export const CAMERA_ZOOM_DISTANCES = [26, 21.5, 17, 12.5, 8.5] as const;
export const CAMERA_MAX_DISTANCE = CAMERA_ZOOM_DISTANCES[0];
export const CAMERA_MIN_DISTANCE =
  CAMERA_ZOOM_DISTANCES[CAMERA_ZOOM_DISTANCES.length - 1];
export const DEFAULT_ISOMETRIC_AZIMUTH = Math.PI / 4;
export const DEFAULT_POLAR_ANGLE = Math.atan2(Math.hypot(12, 12), 13.5);

export function distanceToZoomRatio(distance: number): number {
  const clamped = Math.max(
    CAMERA_MIN_DISTANCE,
    Math.min(CAMERA_MAX_DISTANCE, distance),
  );
  return (
    (CAMERA_MAX_DISTANCE - clamped) /
    (CAMERA_MAX_DISTANCE - CAMERA_MIN_DISTANCE)
  );
}

export function zoomRatioToNearestLevel(zoomRatio: number): number {
  const maxIndex = CAMERA_ZOOM_DISTANCES.length - 1;
  return Math.max(0, Math.min(maxIndex, Math.round(zoomRatio * maxIndex)));
}

interface CameraStore {
  azimuthRad: number;
  zoomRatio: number; // 0 = zoomed out, 1 = zoomed in
  isPannedAway: boolean;
  targetDistance: number | null;
  targetAzimuthRad: number | null;
  targetPolarRad: number | null;
  targetFocusXZ: [number, number] | null;
  syncFromOrbit: (
    azimuthRad: number,
    distance: number,
    targetX: number,
    targetZ: number,
  ) => void;
  setZoomLevel: (levelIndex: number) => void;
  stepZoom: (delta: 1 | -1) => void;
  resetNorth: () => void;
  recenterTo: (x: number, z: number) => void;
  resetDefaultView: (x: number, z: number) => void;
  clearTargets: () => void;
}

const INITIAL_DISTANCE = Math.hypot(12, 13.5, 12);

export const useCameraStore = create<CameraStore>((set, get) => ({
  azimuthRad: DEFAULT_ISOMETRIC_AZIMUTH,
  zoomRatio: distanceToZoomRatio(INITIAL_DISTANCE),
  isPannedAway: false,
  targetDistance: null,
  targetAzimuthRad: null,
  targetPolarRad: null,
  targetFocusXZ: null,

  syncFromOrbit: (azimuthRad, distance, targetX, targetZ) => {
    const nextRatio = distanceToZoomRatio(distance);
    const azimuthDiff = Math.abs(
      Math.atan2(
        Math.sin(azimuthRad - DEFAULT_ISOMETRIC_AZIMUTH),
        Math.cos(azimuthRad - DEFAULT_ISOMETRIC_AZIMUTH),
      ),
    );
    const nextPannedAway =
      Math.hypot(targetX, targetZ) > 0.35 ||
      azimuthDiff > 0.08 ||
      Math.abs(distance - INITIAL_DISTANCE) > 0.6;
    const prev = get();
    if (
      Math.abs(prev.azimuthRad - azimuthRad) < 0.008 &&
      Math.abs(prev.zoomRatio - nextRatio) < 0.005 &&
      prev.isPannedAway === nextPannedAway
    ) {
      return;
    }
    set({
      azimuthRad,
      zoomRatio: nextRatio,
      isPannedAway: nextPannedAway,
    });
  },

  setZoomLevel: (levelIndex) => {
    const clamped = Math.max(
      0,
      Math.min(CAMERA_ZOOM_DISTANCES.length - 1, levelIndex),
    );
    set({ targetDistance: CAMERA_ZOOM_DISTANCES[clamped] });
  },

  stepZoom: (delta) => {
    const { zoomRatio } = get();
    const currentLevel = zoomRatioToNearestLevel(zoomRatio);
    const nextLevel = Math.max(
      0,
      Math.min(CAMERA_ZOOM_DISTANCES.length - 1, currentLevel + delta),
    );
    set({ targetDistance: CAMERA_ZOOM_DISTANCES[nextLevel] });
  },

  resetNorth: () => {
    // One tap always snaps cleanly back to North (0 rad) and default comfortable tilt
    set({
      targetAzimuthRad: 0,
      targetPolarRad: DEFAULT_POLAR_ANGLE,
    });
  },

  recenterTo: (x, z) => {
    set({ targetFocusXZ: [x, z] });
  },

  resetDefaultView: (x, z) => {
    // Smoothly reset viewpoint, compass direction, tilt angle, and zoom to the default starting view
    set({
      targetFocusXZ: [x, z],
      targetAzimuthRad: DEFAULT_ISOMETRIC_AZIMUTH,
      targetPolarRad: DEFAULT_POLAR_ANGLE,
      targetDistance: INITIAL_DISTANCE,
    });
  },

  clearTargets: () => {
    const {
      targetDistance,
      targetAzimuthRad,
      targetPolarRad,
      targetFocusXZ,
    } = get();
    if (
      targetDistance === null &&
      targetAzimuthRad === null &&
      targetPolarRad === null &&
      targetFocusXZ === null
    ) {
      return;
    }
    set({
      targetDistance: null,
      targetAzimuthRad: null,
      targetPolarRad: null,
      targetFocusXZ: null,
    });
  },
}));
