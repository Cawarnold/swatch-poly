import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import type { GameMode } from '../../types/game';

function randomSeed(): number {
  return Math.floor(1000 + Math.random() * 900000);
}

export function NewGameModal() {
  const isOpen = useGameStore((s) => s.ui.isNewGameModalOpen);
  const currentMode = useGameStore((s) => s.game.mode);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const newGame = useGameStore((s) => s.newGame);

  const [mode, setMode] = useState<GameMode>(currentMode);
  const [seedInput, setSeedInput] = useState<string>(() => String(randomSeed()));

  useEffect(() => {
    if (isOpen) {
      setMode(currentMode);
      setSeedInput(String(randomSeed()));
    }
  }, [isOpen, currentMode]);

  if (!isOpen) return null;

  const handleStart = () => {
    const parsed = Number.parseInt(seedInput.trim(), 10);
    const seed = Number.isFinite(parsed) && parsed >= 0 ? parsed : randomSeed();
    newGame(seed, mode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-slate-900/95 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight">New Match</h2>
          <button
            type="button"
            onClick={() => setNewGameModalOpen(false)}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mode
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('vs-ai')}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                mode === 'vs-ai'
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="font-bold">vs AI</div>
              <div className="mt-0.5 text-[11px] text-slate-400">Solo vs Red AI</div>
            </button>
            <button
              type="button"
              onClick={() => setMode('hotseat')}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                mode === 'hotseat'
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="font-bold">2P Hotseat</div>
              <div className="mt-0.5 text-[11px] text-slate-400">Pass & play</div>
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="seed-input"
            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Map Seed
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="seed-input"
              type="number"
              min={0}
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 font-mono text-sm text-white outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => setSeedInput(String(randomSeed()))}
              className="cursor-pointer rounded-xl border border-white/15 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Random
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setNewGameModalOpen(false)}
            className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
          >
            Start Match
          </button>
        </div>
      </div>
    </div>
  );
}
