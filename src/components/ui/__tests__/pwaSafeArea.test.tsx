import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createStore, type StateCreator, type StoreApi } from 'zustand/vanilla';

// React renderToStaticMarkup uses Zustand's server snapshot (getInitialState);
// in this test file we point it at live getState() so modals & selected panels render.
vi.mock('zustand', () => {
  const identity = <T,>(arg: T): T => arg;
  function useStore<T, U = T>(api: StoreApi<T>, selector: (s: T) => U = identity as never): U {
    return React.useSyncExternalStore(
      api.subscribe,
      () => selector(api.getState()),
      () => selector(api.getState()),
    );
  }
  const createImpl = <T,>(createState: StateCreator<T>) => {
    const api = createStore(createState);
    const useBoundStore = <U = T,>(selector?: (s: T) => U) => useStore(api, selector);
    return Object.assign(useBoundStore, api);
  };
  return {
    useStore,
    create: <T,>(createState?: StateCreator<T>) =>
      createState ? createImpl(createState) : createImpl,
  };
});

import indexHtml from '../../../../index.html?raw';
import appTsx from '../../../App.tsx?raw';
import manifestRaw from '../../../../public/manifest.webmanifest?raw';
import { useGameStore } from '../../../store/useGameStore';
import { ActionBar } from '../ActionBar';
import { CameraControls } from '../CameraControls';
import { CityRewardModal } from '../CityRewardModal';
import { EndTurnButton } from '../EndTurnButton';
import { MatchOverlay } from '../MatchOverlay';
import { NewGameModal } from '../NewGameModal';
import { TasksModal } from '../TasksModal';
import { TechTreeModal } from '../TechTreeModal';
import { TopBar } from '../TopBar';

interface SafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
  hudTopOffset: number;
}

const IPHONE_PORTRAIT_INSETS: SafeInsets = {
  top: 59,
  right: 0,
  bottom: 34,
  left: 0,
  hudTopOffset: 40, // 2.5rem standalone clearance below iOS top blur & gesture zone
};
const IPHONE_LANDSCAPE_INSETS: SafeInsets = {
  top: 0,
  right: 59,
  bottom: 21,
  left: 59,
  hudTopOffset: 40,
};
const BROWSER_INSETS: SafeInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  hudTopOffset: 8, // 0.5rem compact browser spacing
};

const REM_PX = 16;

function extractRootClassName(markup: string, testId: string): string {
  const tagRegex = new RegExp(`<[^>]*data-testid="${testId}"[^>]*>`);
  const tagMatch = markup.match(tagRegex);
  expect(tagMatch, `Expected element with data-testid="${testId}" to render`).not.toBeNull();
  const classMatch = tagMatch![0].match(/class="([^"]+)"/);
  expect(classMatch, `Expected class attribute on data-testid="${testId}"`).not.toBeNull();
  return classMatch![1];
}

/**
 * Evaluates a mobile (unprefixed) Tailwind safe-area utility like
 * `pt-[calc(var(--safe-top)+0.5rem)]` or `pt-[calc(var(--safe-top)+var(--hud-top-offset))]`
 * into pixels for a given set of device insets.
 */
function evalSafeOffsetPx(
  className: string,
  utilityPrefix: 'pt' | 'pr' | 'pb' | 'pl' | 'top' | 'right' | 'bottom' | 'left',
  side: 'top' | 'right' | 'bottom' | 'left',
  insets: SafeInsets,
): number {
  const tokens = className.split(/\s+/);
  const pattern = new RegExp(`^${utilityPrefix}-\\[calc\\((.+)\\)\\]$`);
  const match = tokens.map((t) => t.match(pattern)).find(Boolean);
  expect(
    match,
    `Expected mobile class "${utilityPrefix}-[calc(...)]" referencing --safe-${side} in "${className}"`,
  ).not.toBeNull();

  const expr = match![1];
  expect(expr).toContain(`var(--safe-${side})`);

  let total = 0;
  for (const term of expr.split('+')) {
    if (term === `var(--safe-${side})`) {
      total += insets[side];
    } else if (term === 'var(--hud-top-offset)') {
      total += insets.hudTopOffset;
    } else if (term.endsWith('rem')) {
      total += Number.parseFloat(term) * REM_PX;
    } else {
      throw new Error(`Unexpected calc term "${term}" in "${className}"`);
    }
  }
  return total;
}

describe('iOS / PWA Home Screen Standalone Safe-Area Layout', () => {
  afterEach(() => {
    useGameStore.getState().newGame(1337, 'vs-ai');
  });

  it('configures index.html, manifest.webmanifest, and index.css for standalone safe areas', () => {
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(indexHtml).toContain(
      'name="apple-mobile-web-app-status-bar-style" content="black-translucent"',
    );
    expect(indexHtml).toContain('href="./manifest.webmanifest"');
    expect(indexHtml).toContain('href="./icon-192.png"');
    // iOS standalone viewport-fit=cover clips 100dvh/100vh short of the bottom safe area;
    // #root and <main> must use fixed inset-0 so the 3D canvas spans full edge-to-edge height.
    expect(indexHtml).toContain('id="root" class="fixed inset-0 overflow-hidden"');
    expect(indexHtml).not.toContain('h-dvh');
    expect(appTsx).toContain('<main className="fixed inset-0 overflow-hidden bg-sky-950">');
    expect(appTsx).not.toContain('h-dvh');

    const manifest = JSON.parse(manifestRaw) as {
      display: string;
      start_url: string;
      scope: string;
      icons: Array<{ src: string; sizes: string }>;
    };
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.icons.some((i) => i.sizes === '192x192' && i.src.startsWith('./'))).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512' && i.src.startsWith('./'))).toBe(true);

    expect(indexHtml).toContain('--safe-top: env(safe-area-inset-top, 0px)');
    expect(indexHtml).toContain('--safe-right: env(safe-area-inset-right, 0px)');
    expect(indexHtml).toContain('--safe-bottom: env(safe-area-inset-bottom, 0px)');
    expect(indexHtml).toContain('--safe-left: env(safe-area-inset-left, 0px)');
    expect(indexHtml).toContain('--hud-top-offset: 0.5rem');
    expect(indexHtml).toContain('--hud-top-offset: 2.5rem');
  });

  it('keeps TopBar, CameraControls, EndTurnButton, and ActionBar strictly inside iPhone portrait & landscape safe areas', () => {
    // Select player capital so ActionBar renders in its active mobile sheet state
    const state = useGameStore.getState();
    const capital = Object.values(state.game.cities).find((c) => c.ownerId === 'p1')!;
    useGameStore.setState((s) => ({
      ui: { ...s.ui, selectedCityId: capital.id, selectedUnitId: null, selectedTileKey: null },
    }));

    const topBarClass = extractRootClassName(renderToStaticMarkup(<TopBar />), 'hud-topbar');
    const cameraClass = extractRootClassName(
      renderToStaticMarkup(<CameraControls />),
      'hud-camera-controls',
    );
    const endTurnClass = extractRootClassName(
      renderToStaticMarkup(<EndTurnButton />),
      'hud-end-turn',
    );
    const actionBarClass = extractRootClassName(
      renderToStaticMarkup(<ActionBar />),
      'hud-action-bar',
    );

    // iPhone Dynamic Island portrait (top 59px, bottom 34px)
    const topBarTop = evalSafeOffsetPx(topBarClass, 'pt', 'top', IPHONE_PORTRAIT_INSETS);
    const cameraTop = evalSafeOffsetPx(cameraClass, 'top', 'top', IPHONE_PORTRAIT_INSETS);
    const endTurnBottom = evalSafeOffsetPx(endTurnClass, 'bottom', 'bottom', IPHONE_PORTRAIT_INSETS);
    const actionBarBottom = evalSafeOffsetPx(
      actionBarClass,
      'bottom',
      'bottom',
      IPHONE_PORTRAIT_INSETS,
    );

    // TopBar starts cleanly below Dynamic Island + iOS top progressive blur & gesture zone (~95pt)
    expect(topBarTop).toBeGreaterThanOrEqual(IPHONE_PORTRAIT_INSETS.top + 36);
    // CameraControls sits cleanly below TopBar (~40px tall) with breathing room
    expect(cameraTop).toBeGreaterThanOrEqual(topBarTop + 48);
    // EndTurnButton sits cleanly above iOS home indicator (34px)
    expect(endTurnBottom).toBeGreaterThanOrEqual(IPHONE_PORTRAIT_INSETS.bottom + 12);
    // Mobile ActionBar clears both the home indicator and the EndTurn button (~44px tall)
    expect(actionBarBottom).toBeGreaterThanOrEqual(endTurnBottom + 52);

    // iPhone landscape (left/right 59px notch/island, bottom 21px home bar)
    const topBarLeft = evalSafeOffsetPx(topBarClass, 'pl', 'left', IPHONE_LANDSCAPE_INSETS);
    const topBarRight = evalSafeOffsetPx(topBarClass, 'pr', 'right', IPHONE_LANDSCAPE_INSETS);
    const cameraRight = evalSafeOffsetPx(cameraClass, 'right', 'right', IPHONE_LANDSCAPE_INSETS);
    const endTurnRight = evalSafeOffsetPx(endTurnClass, 'right', 'right', IPHONE_LANDSCAPE_INSETS);
    const endTurnLandscapeBottom = evalSafeOffsetPx(
      endTurnClass,
      'bottom',
      'bottom',
      IPHONE_LANDSCAPE_INSETS,
    );

    expect(topBarLeft).toBeGreaterThanOrEqual(IPHONE_LANDSCAPE_INSETS.left + 8);
    expect(topBarRight).toBeGreaterThanOrEqual(IPHONE_LANDSCAPE_INSETS.right + 8);
    expect(cameraRight).toBeGreaterThanOrEqual(IPHONE_LANDSCAPE_INSETS.right + 8);
    expect(endTurnRight).toBeGreaterThanOrEqual(IPHONE_LANDSCAPE_INSETS.right + 8);
    expect(endTurnLandscapeBottom).toBeGreaterThanOrEqual(IPHONE_LANDSCAPE_INSETS.bottom + 12);

    // Standard browser (all insets 0px) keeps compact spacing intact
    expect(evalSafeOffsetPx(topBarClass, 'pt', 'top', BROWSER_INSETS)).toBe(8);
    expect(evalSafeOffsetPx(cameraClass, 'top', 'top', BROWSER_INSETS)).toBe(60);
    expect(evalSafeOffsetPx(endTurnClass, 'bottom', 'bottom', BROWSER_INSETS)).toBe(12);
  });

  it('keeps all modals padded inside all four safe-area insets with max-h-full', () => {
    const store = useGameStore.getState();
    const capital = Object.values(store.game.cities).find((c) => c.ownerId === 'p1')!;
    useGameStore.setState((s) => ({
      game: { ...s.game, winnerId: 'p1' },
      ui: {
        ...s.ui,
        isTechTreeOpen: true,
        isTasksModalOpen: true,
        isNewGameModalOpen: true,
        pendingReward: {
          cityId: capital.id,
          cityName: capital.name,
          reachedLevel: 2,
          options: ['workshop', 'explorer'],
        },
      },
    }));

    const modalCases: Array<{ testId: string; markup: string }> = [
      { testId: 'modal-tech-tree', markup: renderToStaticMarkup(<TechTreeModal />) },
      { testId: 'modal-tasks', markup: renderToStaticMarkup(<TasksModal />) },
      { testId: 'modal-new-game', markup: renderToStaticMarkup(<NewGameModal />) },
      { testId: 'modal-city-reward', markup: renderToStaticMarkup(<CityRewardModal />) },
      { testId: 'modal-match-overlay', markup: renderToStaticMarkup(<MatchOverlay />) },
    ];

    for (const { testId, markup } of modalCases) {
      const cls = extractRootClassName(markup, testId);
      expect(evalSafeOffsetPx(cls, 'pt', 'top', IPHONE_PORTRAIT_INSETS)).toBeGreaterThanOrEqual(
        IPHONE_PORTRAIT_INSETS.top + 12,
      );
      expect(evalSafeOffsetPx(cls, 'pb', 'bottom', IPHONE_PORTRAIT_INSETS)).toBeGreaterThanOrEqual(
        IPHONE_PORTRAIT_INSETS.bottom + 12,
      );
      expect(evalSafeOffsetPx(cls, 'pl', 'left', IPHONE_LANDSCAPE_INSETS)).toBeGreaterThanOrEqual(
        IPHONE_LANDSCAPE_INSETS.left + 12,
      );
      expect(evalSafeOffsetPx(cls, 'pr', 'right', IPHONE_LANDSCAPE_INSETS)).toBeGreaterThanOrEqual(
        IPHONE_LANDSCAPE_INSETS.right + 12,
      );
      expect(markup).toContain('max-h-full');
    }
  });
});
