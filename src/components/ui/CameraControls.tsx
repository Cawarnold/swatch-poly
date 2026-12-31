import {
  CAMERA_ZOOM_DISTANCES,
  useCameraStore,
  zoomRatioToNearestLevel,
} from '../../store/useCameraStore';
import { useGameStore } from '../../store/useGameStore';

const ZOOM_LABELS = ['Overview', 'Far', 'Medium', 'Close', 'Detail'] as const;

export function CameraControls() {
  const azimuthRad = useCameraStore((s) => s.azimuthRad);
  const zoomRatio = useCameraStore((s) => s.zoomRatio);
  const isPannedAway = useCameraStore((s) => s.isPannedAway);
  const setZoomLevel = useCameraStore((s) => s.setZoomLevel);
  const stepZoom = useCameraStore((s) => s.stepZoom);
  const resetNorth = useCameraStore((s) => s.resetNorth);
  const resetDefaultView = useCameraStore((s) => s.resetDefaultView);

  const mapSize = useGameStore((s) => s.game.mapSize);
  const viewingPlayerId = useGameStore((s) => s.ui.viewingPlayerId);
  const cities = useGameStore((s) => s.game.cities);

  const azimuthDeg = (azimuthRad * 180) / Math.PI;
  const activeLevel = zoomRatioToNearestLevel(zoomRatio);
  const levelIndices = CAMERA_ZOOM_DISTANCES.map((_, idx) => idx).reverse();

  const handleRecenter = () => {
    const boardCenter = (mapSize - 1) / 2;
    const capital = Object.values(cities).find(
      (c) => c.ownerId === viewingPlayerId && c.isCapital,
    );
    if (capital) {
      resetDefaultView(capital.x - boardCenter, capital.z - boardCenter);
    } else {
      resetDefaultView(0, 0);
    }
  };

  return (
    <aside
      data-testid="hud-camera-controls"
      aria-label="Map orientation, zoom, and center controls"
      className="pointer-events-none fixed top-[calc(var(--safe-top)+var(--hud-top-offset)+3.25rem)] right-[calc(var(--safe-right)+0.625rem)] z-20 flex flex-col items-center gap-2 sm:top-[calc(var(--safe-top)+4.5rem)] sm:right-[calc(var(--safe-right)+1rem)] sm:gap-2.5"
    >
      {/* Google-Maps-style Compass (Red North / White South) — one tap snaps to North */}
      <button
        type="button"
        onClick={resetNorth}
        title="Snap orientation to North"
        aria-label="Reset map orientation to North"
        className="pointer-events-auto group relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-white shadow-xl backdrop-blur-md transition hover:border-white/40 hover:bg-slate-800/85 active:scale-95"
      >
        <span className="pointer-events-none absolute top-0.5 text-[7px] font-black tracking-tighter text-rose-300/90">
          N
        </span>
        <svg
          viewBox="0 0 36 36"
          className="h-7 w-7 transition-transform duration-75"
          style={{ transform: `rotate(${azimuthDeg.toFixed(1)}deg)` }}
          aria-hidden="true"
        >
          {/* Red North pointer */}
          <polygon points="18,4 22.2,18 18,16.4 13.8,18" fill="#ef4444" />
          <polygon points="18,4 22.2,18 18,16.4" fill="#f87171" />
          {/* White South pointer */}
          <polygon points="18,32 13.8,18 18,19.6 22.2,18" fill="#f8fafc" />
          <polygon points="18,32 22.2,18 18,19.6" fill="#cbd5e1" />
          {/* Center pivot */}
          <circle cx="18" cy="18" r="2.2" fill="#0f172a" stroke="#e2e8f0" strokeWidth="0.9" />
        </svg>
      </button>

      {/* 5-Level Translucent Zoom Bar */}
      <div className="pointer-events-auto flex flex-col items-center rounded-2xl border border-white/15 bg-slate-900/65 px-1.5 py-2 text-white shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => stepZoom(1)}
          disabled={activeLevel >= CAMERA_ZOOM_DISTANCES.length - 1}
          title="Zoom in"
          aria-label="Zoom in"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-slate-200 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          +
        </button>

        {/* Interactive translucent track with 5 clickable zoom stops */}
        <div className="relative my-1.5 flex h-28 w-7 flex-col items-center justify-between py-1">
          <div className="pointer-events-none absolute inset-y-1 left-1/2 w-2 -translate-x-1/2 overflow-hidden rounded-full bg-white/15">
            <div
              className="absolute inset-x-0 bottom-0 rounded-full bg-sky-300/75 shadow-[0_0_8px_rgba(125,211,252,0.75)] transition-[height] duration-100"
              style={{ height: `${Math.max(8, Math.round(zoomRatio * 100))}%` }}
            />
          </div>

          {levelIndices.map((levelIdx) => {
            const isActive = activeLevel === levelIdx;
            return (
              <button
                key={levelIdx}
                type="button"
                onClick={() => setZoomLevel(levelIdx)}
                title={`Zoom level ${levelIdx + 1}/5 (${ZOOM_LABELS[levelIdx]})`}
                aria-label={`Set zoom level ${levelIdx + 1}: ${ZOOM_LABELS[levelIdx]}`}
                className="relative z-10 flex h-4 w-7 cursor-pointer items-center justify-center group"
              >
                <span
                  className={`block rounded-full transition-all ${
                    isActive
                      ? 'h-2.5 w-4 border border-sky-200 bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]'
                      : 'h-1.5 w-2.5 bg-white/45 group-hover:w-3.5 group-hover:bg-white/85'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepZoom(-1)}
          disabled={activeLevel <= 0}
          title="Zoom out"
          aria-label="Zoom out"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-slate-200 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          −
        </button>
      </div>

      {/* Reset to Default View Button (resets position, compass direction, tilt angle & zoom) */}
      <button
        type="button"
        onClick={handleRecenter}
        title="Reset to default view (position, angle, compass & zoom)"
        aria-label="Reset camera to default view"
        className={`pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition active:scale-95 ${
          isPannedAway
            ? 'border-sky-300/70 bg-sky-500/25 text-sky-200 hover:bg-sky-500/35 hover:text-white'
            : 'border-white/15 bg-slate-900/70 text-slate-300 hover:border-white/35 hover:bg-slate-800/85 hover:text-white'
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" />
          <path
            d="M12 3V6M12 18V21M3 12H6M18 12H21"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </aside>
  );
}
