import { useMemo } from 'react';
import { MONUMENT_POP_GAIN, TECH_TREE } from '../../config/constants';
import { selectTaskProgress } from '../../store/selectors';
import { useGameStore } from '../../store/useGameStore';

export function TasksModal() {
  const isOpen = useGameStore((s) => s.ui.isTasksModalOpen);
  const game = useGameStore((s) => s.game);
  const viewingPlayerId = useGameStore((s) => s.ui.viewingPlayerId);
  const setTasksModalOpen = useGameStore((s) => s.setTasksModalOpen);

  const tasks = useMemo(
    () => (isOpen ? selectTaskProgress(game, viewingPlayerId) : null),
    [isOpen, game, viewingPlayerId],
  );

  if (!isOpen || !tasks) return null;

  const readyCount = tasks.filter((t) => t.readyToPlace).length;
  const builtCount = tasks.filter((t) => t.placed).length;

  return (
    <div
      data-testid="modal-tasks"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 pt-[calc(var(--safe-top)+0.75rem)] pr-[calc(var(--safe-right)+0.75rem)] pb-[calc(var(--safe-bottom)+0.75rem)] pl-[calc(var(--safe-left)+0.75rem)] backdrop-blur-sm"
    >
      <div className="flex max-h-full w-full max-w-2xl flex-col rounded-3xl border border-white/20 bg-slate-900/95 p-4 text-white shadow-2xl sm:p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold tracking-tight">Tasks & Monuments</h2>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
              {builtCount}/{tasks.length} Built
            </span>
            {readyCount > 0 && (
              <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                {readyCount} Ready to Place!
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setTasksModalOpen(false)}
            aria-label="Close tasks modal"
            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <p className="mt-2.5 text-xs text-slate-300">
          Complete tasks to unlock unique Monuments (free <strong className="text-amber-300">0 ★</strong>, grants{' '}
          <strong className="text-emerald-300">+{MONUMENT_POP_GAIN} City Population</strong>). Click any empty tile inside your city borders to place an earned Monument.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {tasks.map((task) => {
            const pct = Math.min(100, Math.round((task.current / task.target) * 100));
            return (
              <div
                key={task.id}
                className={`flex flex-col justify-between rounded-2xl border p-3 ${
                  task.placed
                    ? 'border-emerald-400/50 bg-emerald-950/40'
                    : task.readyToPlace
                      ? 'border-amber-300/80 bg-amber-500/15 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
                      : 'border-white/10 bg-slate-800/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold">{task.name}</span>
                    {task.placed ? (
                      <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        ✓ Built
                      </span>
                    ) : task.readyToPlace ? (
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                        Ready!
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {task.taskName}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{task.goalLabel}</p>
                  {task.requiredTech && !task.hasRequiredTech && (
                    <p className="mt-1 text-[11px] text-amber-300/90">
                      Requires {TECH_TREE[task.requiredTech].name}
                    </p>
                  )}
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Progress</span>
                    <span className="font-bold tabular-nums text-white">
                      {task.id === 'eye_of_god'
                        ? `${task.current}%`
                        : `${task.current}/${task.target}`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/70">
                    <div
                      className={`h-full rounded-full transition-all ${
                        task.placed || task.readyToPlace ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TasksModal;
