import { TECH_IDS, TECH_TREE } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function TechTreeModal() {
  const isOpen = useGameStore((s) => s.ui.isTechTreeOpen);
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);
  const researchTech = useGameStore((s) => s.researchTech);

  if (!isOpen) return null;

  const viewingPlayer = game.players[ui.viewingPlayerId];
  const unlockedCount = Object.keys(viewingPlayer.unlockedTechs).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-3xl border border-white/20 bg-slate-900/95 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-extrabold tracking-tight">Tech Tree</h2>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-sky-200">
              {unlockedCount}/{TECH_IDS.length} Unlocked
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-1 rounded-full bg-slate-950/70 px-3 py-1 text-sm">
              <span className="text-amber-400">★</span>
              <span className="font-bold text-amber-300">{viewingPlayer.stars}</span>
            </div>
            <button
              type="button"
              onClick={() => setTechTreeOpen(false)}
              aria-label="Close tech tree"
              className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TECH_IDS.map((techId) => {
            const def = TECH_TREE[techId];
            const check = ui.techChecks[techId];
            const unlocked = Boolean(check.alreadyUnlocked);

            return (
              <div
                key={techId}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  unlocked
                    ? 'border-emerald-400/40 bg-emerald-950/35'
                    : check.ok
                      ? 'border-sky-400/40 bg-slate-800/80'
                      : 'border-white/10 bg-slate-950/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{def.name}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        Tier {def.tier}
                      </span>
                    </div>
                    {unlocked ? (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                        Unlocked
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-300">
                        {check.cost} ★
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {def.description}
                  </p>
                </div>

                {!unlocked && (
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      {!check.ok && check.reason ? check.reason : 'Ready to research'}
                    </span>
                    <button
                      type="button"
                      disabled={!check.ok || ui.isAiThinking}
                      onClick={() => researchTech(techId)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        check.ok && !ui.isAiThinking
                          ? 'cursor-pointer bg-sky-400 text-slate-950 shadow hover:bg-sky-300 active:scale-95'
                          : 'cursor-not-allowed bg-slate-800 text-slate-500'
                      }`}
                    >
                      Research
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
