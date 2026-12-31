import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useGameStore } from '../../store/useGameStore';
import type { GameMode } from '../../types/game';

function randomSeed(): number {
  return Math.floor(1000 + Math.random() * 900000);
}

export function NewGameModal() {
  const isOpen = useGameStore((s) => s.ui.isNewGameModalOpen);
  const hasQuickSave = useGameStore((s) => s.ui.hasQuickSave);
  const currentMode = useGameStore((s) => s.game.mode);
  const currentSeed = useGameStore((s) => s.game.seed);
  const setNewGameModalOpen = useGameStore((s) => s.setNewGameModalOpen);
  const newGame = useGameStore((s) => s.newGame);
  const quickSave = useGameStore((s) => s.quickSave);
  const quickLoad = useGameStore((s) => s.quickLoad);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);
  const importSaveJson = useGameStore((s) => s.importSaveJson);

  const [mode, setMode] = useState<GameMode>(currentMode);
  const [seedInput, setSeedInput] = useState<string>(() => String(randomSeed()));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(currentMode);
      setSeedInput(String(randomSeed()));
      setStatusMsg(null);
    }
  }, [isOpen, currentMode]);

  if (!isOpen) return null;

  const handleStart = () => {
    const parsed = Number.parseInt(seedInput.trim(), 10);
    const seed = Number.isFinite(parsed) && parsed >= 0 ? parsed : randomSeed();
    newGame(seed, mode);
  };

  const handleQuickSave = () => {
    const ok = quickSave();
    setStatusMsg(ok ? 'Quick Save stored in browser.' : 'Failed to save.');
  };

  const handleQuickLoad = () => {
    const res = quickLoad();
    if (!res.ok) setStatusMsg(res.error ?? 'Failed to load.');
  };

  const handleExport = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swatchpoly-seed-${currentSeed}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported save JSON.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importSaveJson(text);
    if (!res.ok) {
      setStatusMsg(res.error ?? 'Invalid save file.');
    }
    e.target.value = '';
  };

  return (
    <div
      data-testid="modal-new-game"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 pt-[calc(var(--safe-top)+1rem)] pr-[calc(var(--safe-right)+1rem)] pb-[calc(var(--safe-bottom)+1rem)] pl-[calc(var(--safe-left)+1rem)] backdrop-blur-sm"
    >
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-3xl border border-white/20 bg-slate-900/95 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight">Match Menu</h2>
          <button
            type="button"
            onClick={() => setNewGameModalOpen(false)}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Save / Load section */}
        <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/60 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Save & Load
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleQuickSave}
              className="cursor-pointer rounded-xl border border-white/15 bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              Quick Save
            </button>
            <button
              type="button"
              disabled={!hasQuickSave}
              onClick={handleQuickLoad}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                hasQuickSave
                  ? 'cursor-pointer border-white/15 bg-slate-800 text-white hover:bg-slate-700'
                  : 'cursor-not-allowed border-white/5 bg-slate-900 text-slate-500'
              }`}
            >
              Quick Load
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="cursor-pointer rounded-xl border border-white/10 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-xl border border-white/10 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
          {statusMsg && (
            <div className="mt-2 text-[11px] text-emerald-300">{statusMsg}</div>
          )}
        </div>

        {/* New Match section */}
        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            New Match Mode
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

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setNewGameModalOpen(false)}
            className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            Close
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
