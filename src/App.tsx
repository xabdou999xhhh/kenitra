/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { PersonaHUD } from './components/PersonaHUD';
import { CasaDashEngine } from './game/engine';
import { playCutscene } from './game/cutscene';
import {
  ALI_MAX_HEALTH,
  loadCoinStats,
  loadHighScores,
  loadMuted,
  loadQuality,
  loadShowFps,
  loadTotalBlood,
  type HudSnapshot,
  type Role,
} from './game/types';

const coinStats = loadCoinStats();

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  role: 'ali',
  score: 0,
  runCoins: 0,
  totalCoins: coinStats.totalCoins,
  bestCoins: coinStats.bestCoins,
  distance: 0,
  speedKmh: 0,
  gap: 0.68,
  timeLeft: 75,
  maxTime: 75,
  aliHealth: ALI_MAX_HEALTH,
  aliMaxHealth: ALI_MAX_HEALTH,
  glassMode: 'none',
  glassTimer: 0,
  glassMaxTimer: 6.8,
  glassPower: 0.52,
  glassAimX: 0,
  glassAimY: 0,
  glassDragging: false,
  glassLocked: false,
  bloodCollected: 0,
  totalBlood: loadTotalBlood(),
  hitFlash: 0,
  stumbled: false,
  holeCloseProgress: 0,
  endReason: null,
  deathCause: null,
  highScore: 0,
  isNewBest: false,
  isNewBestCoins: false,
  muted: loadMuted(),
  quality: loadQuality(),
  showFps: loadShowFps(),
  highScores: loadHighScores(),
  alleyPhase: 'none',
  alleySide: 0,
  parkourAction: null,
  parkourWindowPct: 0,
  parkourResult: 'none',
  parkourStreak: 0,
  alleyStrikes: 0,
  alleyMaxStrikes: 3,
  alleyBeatIndex: 0,
  alleyBeatsTotal: 5,
};

interface LoadState {
  progress: number;
  label: string;
  done: boolean;
  visible: boolean;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fpsRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CasaDashEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [loadState, setLoadState] = useState<LoadState>({
    progress: 0,
    label: 'جاري التحميل...',
    done: false,
    visible: true,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let hideTimer = 0;

    const engine = new CasaDashEngine(container, (snapshot) => {
      if (!cancelled) setHud(snapshot);
    });
    engineRef.current = engine;
    if (fpsRef.current) engine.setFpsElement(fpsRef.current);

    engine
      .initAsync((progress, label) => {
        if (cancelled) return;
        setLoadState((prev) => ({
          progress: Math.max(prev.progress, Math.min(100, progress)),
          label,
          done: progress >= 100,
          visible: true,
        }));
      })
      .then(() => {
        if (cancelled) return;
        hideTimer = window.setTimeout(() => {
          if (!cancelled) {
            setLoadState((prev) => ({ ...prev, done: true, visible: false }));
          }
        }, 360);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadState({ progress: 100, label: 'جاهز!', done: true, visible: false });
      });

    return () => {
      cancelled = true;
      window.clearTimeout(hideTimer);
      engine.setFpsElement(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (hud.showFps && engineRef.current && fpsRef.current) {
      engineRef.current.setFpsElement(fpsRef.current);
    }
  }, [hud.showFps]);

  const handleStart = (role: Role) => {
    playCutscene('', () => {
      engineRef.current?.startGame(role);
    });
  };

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#0A0A0E]">
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-label="سباق القنيطرة ثلاثي الأبعاد"
      />

      {/* Zero-shader-cost static cinema vignette (replaces full-screen post-processing pass!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 58%, rgba(10, 10, 14, 0.34) 100%)',
        }}
      />

      <PersonaHUD
        hud={hud}
        fpsRef={fpsRef}
        onSelectRole={(role) => engineRef.current?.selectRole(role)}
        onStart={handleStart}
        onPaperSlide={() => engineRef.current?.playPaperSlide()}
        onPaperSelect={() => engineRef.current?.playPaperSelect()}
        onPause={() => engineRef.current?.pause()}
        onResume={() => engineRef.current?.resume()}
        onRestart={() => engineRef.current?.restart()}
        onReturnTitle={() => engineRef.current?.returnToTitle()}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onToggleQuality={() => engineRef.current?.toggleQuality()}
        onToggleFps={() => engineRef.current?.toggleFps()}
        onParkourGesture={(action) => engineRef.current?.triggerParkourGesture(action)}
      />

      {loadState.visible && (
        <div
          dir="rtl"
          role="status"
          aria-live="polite"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0E] p5-halftone-crimson px-6 transition-opacity duration-300 ${
            loadState.done ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Decorative sharp Persona diagonal slash band */}
          <div
            aria-hidden="true"
            className="absolute inset-x-[-20%] top-[44%] h-40 -rotate-6 bg-[#E6002E]/14 border-y-4 border-[#E6002E]/35 pointer-events-none"
          />

          <div className="relative z-10 w-full max-w-[360px] flex flex-col items-center gap-6">
            {/* Title Emblem */}
            <div className="flex flex-col items-center anim-p5-title">
              <div className="bg-[#E6002E] px-5 py-1.5 p5-border p5-shadow-ink -skew-x-6 mb-2">
                <span className="block font-display text-xs font-black tracking-wide text-[#FAFAFA] skew-x-6">
                  Ali ضد Blevarko
                </span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-black text-[#FAFAFA] p5-stroke-crimson leading-none">
                سباق القنيطرة
              </h1>
            </div>

            {/* Slanted GPU-composited progress bar */}
            <div className="w-full flex flex-col gap-2.5 mt-2">
              <div className="flex items-center justify-between px-1">
                <span className="font-display text-sm font-extrabold text-[#FAFAFA] -skew-x-6">
                  <span className="inline-block skew-x-6">{loadState.label}</span>
                </span>
                <span className="font-display text-lg font-black text-[#FFC21A] tabular-nums p5-stroke-ink -skew-x-6">
                  <span className="inline-block skew-x-6">{Math.round(loadState.progress)}%</span>
                </span>
              </div>

              <div className="relative w-full h-6 bg-[#17171F] p5-border-white p5-shadow-crimson -skew-x-6 overflow-hidden">
                <div
                  className="relative h-full w-full origin-right bg-gradient-to-l from-[#E6002E] via-[#FF3358] to-[#FFC21A] p5-bar-stripes gpu-layer transition-transform duration-200 ease-out"
                  style={{ transform: `scaleX(${Math.max(0.03, loadState.progress / 100)})` }}
                />
              </div>

              <p className="text-center text-xs font-bold text-[#FAFAFA]/65 font-body mt-1">
                يتم تحميل المجسمات والخامات مسبقاً لضمان أداء سلس
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
