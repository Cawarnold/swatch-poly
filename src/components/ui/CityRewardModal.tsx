import { CITY_REWARD_INFO } from '../../config/constants';
import { useGameStore } from '../../store/useGameStore';

export function CityRewardModal() {
  const pendingReward = useGameStore((s) => s.ui.pendingReward);
  const claimCityReward = useGameStore((s) => s.claimCityReward);

  if (!pendingReward) return null;

  return (
    <div
      data-testid="modal-city-reward"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 pt-[calc(var(--safe-top)+1rem)] pr-[calc(var(--safe-right)+1rem)] pb-[calc(var(--safe-bottom)+1rem)] pl-[calc(var(--safe-left)+1rem)] backdrop-blur-sm"
    >
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-amber-300/30 bg-slate-900/95 p-6 text-white shadow-2xl">
        <div className="text-center">
          <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            Level {pendingReward.reachedLevel} Reached!
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight">
            {pendingReward.cityName} Upgrades
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Choose a permanent city reward (+1 unit capacity &amp; +1 ★/turn already added).
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {pendingReward.options.map((rewardType) => {
            const info = CITY_REWARD_INFO[rewardType];
            return (
              <button
                key={rewardType}
                type="button"
                onClick={() => claimCityReward(pendingReward.cityId, rewardType)}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-white/15 bg-slate-800/80 p-4 text-left transition hover:border-amber-300/70 hover:bg-slate-800 active:scale-[0.98]"
              >
                <div>
                  <span className="inline-block rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                    {info.badge}
                  </span>
                  <div className="mt-2 text-base font-extrabold text-white group-hover:text-amber-200">
                    {info.title}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {info.description}
                  </p>
                </div>

                <div className="mt-4 text-xs font-bold text-amber-300">
                  Choose {info.title} →
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
