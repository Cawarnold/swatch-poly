import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
}

/**
 * Catches unexpected WebGL / 3D render exceptions so the player never hits a
 * blank screen and can restore the board without losing their game state.
 */
export class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is handled gracefully via fallback recovery UI
  }

  handleRestore = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0c2340] p-6 text-center text-white">
          <div className="max-w-xs rounded-2xl border border-white/15 bg-slate-900/90 p-5 shadow-2xl backdrop-blur-md">
            <h2 className="text-base font-extrabold">3D Board Paused</h2>
            <p className="mt-1.5 text-xs text-slate-300">
              Your match progress is safe. Tap below to restore the 3D display.
            </p>
            <button
              type="button"
              onClick={this.handleRestore}
              className="mt-4 cursor-pointer rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-sky-300 active:scale-95"
            >
              Restore 3D Board
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
