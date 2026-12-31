import { useMemo, useState } from 'react';
import { TECH_IDS, TECH_TREE } from '../../config/constants';
import { selectTechChecks } from '../../store/selectors';
import { useGameStore } from '../../store/useGameStore';
import type { TechId } from '../../types/game';
import { TechIcon } from './TechIcon';

interface NodeLayout {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

const CENTER_NODE: NodeLayout = { x: 50, y: 50 };

function polar(angleDeg: number, rx: number, ry: number): NodeLayout {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((50 + Math.cos(rad) * rx).toFixed(2)),
    y: Number((50 + Math.sin(rad) * ry).toFixed(2)),
  };
}

// 5 radial sectors spaced every 72° around the center hub:
// Climbing (-90°), Riding (-18°), Hunting (54°), Organization (126°), Fishing (198°)
const BRANCH_SPECS: Array<{
  t1: TechId;
  t2a: TechId;
  t3a: TechId;
  t2b: TechId;
  t3b: TechId;
  angle: number;
}> = [
  {
    t1: 'climbing',
    t2a: 'meditation',
    t3a: 'philosophy',
    t2b: 'mining',
    t3b: 'smithery',
    angle: -90,
  },
  {
    t1: 'riding',
    t2a: 'free_spirit',
    t3a: 'chivalry',
    t2b: 'roads',
    t3b: 'trade',
    angle: -18,
  },
  {
    t1: 'hunting',
    t2a: 'forestry',
    t3a: 'mathematics',
    t2b: 'archery',
    t3b: 'spiritualism',
    angle: 54,
  },
  {
    t1: 'organization',
    t2a: 'strategy',
    t3a: 'diplomacy',
    t2b: 'farming',
    t3b: 'construction',
    angle: 126,
  },
  {
    t1: 'fishing',
    t2a: 'ramming',
    t3a: 'aquatism',
    t2b: 'sailing',
    t3b: 'navigation',
    angle: 198,
  },
];

const TECH_LAYOUT: Record<TechId, NodeLayout> = (() => {
  const layout = {} as Record<TechId, NodeLayout>;
  for (const b of BRANCH_SPECS) {
    layout[b.t1] = polar(b.angle, 16, 17);
    layout[b.t2a] = polar(b.angle - 16, 28.5, 29);
    layout[b.t3a] = polar(b.angle - 17, 44, 44.5);
    layout[b.t2b] = polar(b.angle + 16, 28.5, 29);
    layout[b.t3b] = polar(b.angle + 17, 44, 44.5);
  }
  return layout;
})();

export function TechTreeModal() {
  const isOpen = useGameStore((s) => s.ui.isTechTreeOpen);
  const game = useGameStore((s) => s.game);
  const viewingPlayerId = useGameStore((s) => s.ui.viewingPlayerId);
  const isAiThinking = useGameStore((s) => s.ui.isAiThinking);
  const setTechTreeOpen = useGameStore((s) => s.setTechTreeOpen);
  const researchTech = useGameStore((s) => s.researchTech);

  const [focusedTechId, setFocusedTechId] = useState<TechId>('climbing');

  const techChecks = useMemo(
    () => (isOpen ? selectTechChecks(game, viewingPlayerId) : null),
    [isOpen, game, viewingPlayerId],
  );

  if (!isOpen || !techChecks) return null;

  const viewingPlayer = game.players[viewingPlayerId];
  const unlockedCount = Object.keys(viewingPlayer.unlockedTechs).length;
  const activeDef = TECH_TREE[focusedTechId];
  const activeCheck = techChecks[focusedTechId];
  const hasLiteracy = Boolean(viewingPlayer.unlockedTechs.philosophy);

  return (
    <div
      data-testid="modal-tech-tree"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 pt-[calc(var(--safe-top)+0.75rem)] pr-[calc(var(--safe-right)+0.75rem)] pb-[calc(var(--safe-bottom)+0.75rem)] pl-[calc(var(--safe-left)+0.75rem)] backdrop-blur-sm"
    >
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-y-auto rounded-3xl border border-white/20 bg-slate-900/95 p-4 text-white shadow-2xl sm:p-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-extrabold tracking-tight">Tech Tree</h2>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-sky-200">
              {unlockedCount}/{TECH_IDS.length} Unlocked
            </span>
            {hasLiteracy && (
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                Literacy (-33% ★)
              </span>
            )}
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

        {/* Full 25-Node Radial Tree Canvas (horizontally scrollable on narrow mobile screens) */}
        <div className="mt-3 w-full overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/80">
          <div className="relative h-[470px] min-w-[640px] w-full sm:h-[520px]">
          {/* Subtle concentric tier rings */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <ellipse
              cx="50"
              cy="50"
              rx="16"
              ry="17"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="0.25"
            />
            <ellipse
              cx="50"
              cy="50"
              rx="28.5"
              ry="29"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="0.25"
            />
            <ellipse
              cx="50"
              cy="50"
              rx="44"
              ry="44.5"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="0.25"
            />

            {/* Branch connectors */}
            {TECH_IDS.map((techId) => {
              const def = TECH_TREE[techId];
              const to = TECH_LAYOUT[techId];
              const from = def.prereq ? TECH_LAYOUT[def.prereq] : CENTER_NODE;
              const check = techChecks[techId];
              const unlocked = Boolean(check.alreadyUnlocked);
              const stroke = unlocked
                ? '#34d399'
                : check.ok
                  ? '#38bdf8'
                  : 'rgba(148, 163, 184, 0.3)';

              return (
                <line
                  key={`edge-${techId}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={stroke}
                  strokeWidth={unlocked ? 0.6 : 0.4}
                  strokeDasharray={unlocked || check.ok ? undefined : '1.2 1.1'}
                />
              );
            })}
          </svg>

          {/* Center Starting Tech Hub */}
          <div
            style={{ left: `${CENTER_NODE.x}%`, top: `${CENTER_NODE.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-900 px-1.5 text-center shadow-[0_0_24px_rgba(251,191,36,0.22)]">
              <span
                className="mb-0.5 inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: viewingPlayer.color }}
              />
              <span className="text-[10px] font-extrabold leading-tight text-amber-200">
                Starting Tech
              </span>
              <span className="mt-0.5 text-[8px] leading-tight text-slate-300">
                Warrior
              </span>
            </div>
          </div>

          {/* All 25 Tech Nodes */}
          {TECH_IDS.map((techId) => {
            const def = TECH_TREE[techId];
            const pos = TECH_LAYOUT[techId];
            const check = techChecks[techId];
            const unlocked = Boolean(check.alreadyUnlocked);
            const isFocused = focusedTechId === techId;

            return (
              <button
                key={techId}
                type="button"
                onClick={() => setFocusedTechId(techId)}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className={`absolute flex w-[80px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center rounded-xl border px-1 py-1 text-center shadow-md transition ${
                  unlocked
                    ? 'border-emerald-400 bg-emerald-950/90 text-white'
                    : check.ok
                      ? 'border-sky-400 bg-slate-800/95 text-white hover:bg-slate-700'
                      : 'border-white/15 bg-slate-900/90 text-slate-300 hover:border-white/30'
                } ${isFocused ? 'z-10 ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-950' : ''}`}
              >
                <TechIcon techId={techId} className="mb-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="w-full truncate text-[9.5px] font-extrabold leading-tight">
                  {def.name}
                </span>
                <span
                  className={`text-[8.5px] font-bold ${
                    unlocked
                      ? 'text-emerald-300'
                      : check.ok
                        ? 'text-amber-300'
                        : 'text-slate-400'
                  }`}
                >
                  {unlocked ? '✓ Done' : `${check.cost} ★`}
                </span>
              </button>
            );
          })}
          </div>
        </div>

        {/* Selected Node Details & Action Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-800/75 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900/90">
              <TechIcon techId={activeDef.id} className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold">{activeDef.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                  Tier {activeDef.tier}
                </span>
                {activeDef.prereq && (
                  <span className="text-[11px] text-slate-400">
                    from {TECH_TREE[activeDef.prereq].name}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-300">{activeDef.description}</p>
            </div>
          </div>

          {activeCheck.alreadyUnlocked ? (
            <span className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300">
              ✓ Unlocked
            </span>
          ) : (
            <div className="flex items-center gap-3">
              {!activeCheck.ok && activeCheck.reason && (
                <span className="text-xs text-amber-300/90">{activeCheck.reason}</span>
              )}
              <button
                type="button"
                disabled={!activeCheck.ok || isAiThinking}
                onClick={() => researchTech(activeDef.id)}
                className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  activeCheck.ok && !isAiThinking
                    ? 'cursor-pointer bg-sky-400 text-slate-950 shadow-md hover:bg-sky-300 active:scale-95'
                    : 'cursor-not-allowed bg-slate-700 text-slate-400'
                }`}
              >
                Research ({activeCheck.cost} ★)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
