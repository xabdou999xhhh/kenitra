import { type RefObject, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Crosshair,
  Droplets,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Store,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAliEndingCutscene, getBlevarkoEndingCutscene } from '../game/cutscene';
import { ALI_WIN_SCORE, type HudSnapshot, type ParkourAction, type Role } from '../game/types';

interface PersonaHUDProps {
  hud: HudSnapshot;
  fpsRef: RefObject<HTMLDivElement | null>;
  onSelectRole: (role: Role) => void;
  onStart: (role: Role) => void;
  onPaperSlide: () => void;
  onPaperSelect: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onToggleFps: () => void;
  onParkourGesture: (action: ParkourAction) => void;
}


export function PersonaHUD({
  hud,
  fpsRef,
  onSelectRole,
  onStart,
  onPaperSlide,
  onPaperSelect,
  onPause,
  onResume,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onToggleQuality,
  onToggleFps,
  onParkourGesture,
}: PersonaHUDProps) {
  const [slashKey, setSlashKey] = useState(0);
  const [showSlash, setShowSlash] = useState(false);
  const slashTimer1 = useRef<number | null>(null);
  const slashTimer2 = useRef<number | null>(null);

  const [coinPopKey, setCoinPopKey] = useState(0);
  const prevCoinsRef = useRef(hud.runCoins);

  const [bloodPopKey, setBloodPopKey] = useState(0);
  const prevBloodRef = useRef(hud.bloodCollected);

  const [videoState, setVideoState] = useState<'loading' | 'playing' | 'ended'>('loading');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [expandedRole, setExpandedRole] = useState<Role | null>(null);
  const [launchRole, setLaunchRole] = useState<Role | null>(null);
  const [launchKey, setLaunchKey] = useState(0);
  const launchTimer1 = useRef<number | null>(null);
  const launchTimer2 = useRef<number | null>(null);

  useEffect(() => {
    if (hud.phase !== 'title') setExpandedRole(null);
  }, [hud.phase]);

  const isGameOver = hud.phase === 'gameover';
  const endingCutscene = isGameOver
    ? hud.role === 'ali'
      ? getAliEndingCutscene(hud.endReason, hud.deathCause)
      : getBlevarkoEndingCutscene(hud.endReason, hud.deathCause)
    : null;

  useEffect(() => {
    if (hud.runCoins > prevCoinsRef.current) setCoinPopKey((k) => k + 1);
    prevCoinsRef.current = hud.runCoins;
  }, [hud.runCoins]);

  useEffect(() => {
    if (hud.bloodCollected > prevBloodRef.current) setBloodPopKey((k) => k + 1);
    prevBloodRef.current = hud.bloodCollected;
  }, [hud.bloodCollected]);

  useEffect(() => {
    if (!isGameOver || !endingCutscene) {
      setVideoState('loading');
      return;
    }
    setVideoState('loading');
    const vid = videoRef.current;
    if (!vid) return;

    vid.currentTime = 0;
    vid.muted = false;
    vid.play().then(() => {
      setVideoState('playing');
    }).catch(() => {
      vid.muted = true;
      vid.play().then(() => {
        setVideoState('playing');
      }).catch(() => {
        setVideoState('ended');
      });
    });
  }, [isGameOver, endingCutscene?.src]);

  const aliProgressPct = Math.min(100, Math.max(0, (hud.score / ALI_WIN_SCORE) * 100));
  const aliProgressInt = Math.floor(aliProgressPct);

  const aliHealthPct = Math.min(100, Math.max(0, (hud.aliHealth / Math.max(1, hud.aliMaxHealth)) * 100));
  const [delayedHpPct, setDelayedHpPct] = useState(100);
  useEffect(() => {
    if (aliHealthPct >= delayedHpPct) {
      setDelayedHpPct(aliHealthPct);
      return;
    }
    const t = window.setTimeout(() => setDelayedHpPct(aliHealthPct), 320);
    return () => window.clearTimeout(t);
  }, [aliHealthPct, delayedHpPct]);

  const glassTimePct = Math.min(100, Math.max(0, (hud.glassTimer / Math.max(0.1, hud.glassMaxTimer)) * 100));
  const glassPowerPct = Math.min(100, Math.max(0, hud.glassPower * 100));

  useEffect(() => {
    return () => {
      if (slashTimer1.current !== null) window.clearTimeout(slashTimer1.current);
      if (slashTimer2.current !== null) window.clearTimeout(slashTimer2.current);
      if (launchTimer1.current !== null) window.clearTimeout(launchTimer1.current);
      if (launchTimer2.current !== null) window.clearTimeout(launchTimer2.current);
    };
  }, []);

  const fireSlash = (action: () => void) => {
    if (slashTimer1.current !== null) window.clearTimeout(slashTimer1.current);
    if (slashTimer2.current !== null) window.clearTimeout(slashTimer2.current);
    setSlashKey((k) => k + 1);
    setShowSlash(true);
    slashTimer1.current = window.setTimeout(action, 180);
    slashTimer2.current = window.setTimeout(() => setShowSlash(false), 520);
  };

  const fireRoleLaunch = (role: Role) => {
    if (launchRole !== null) return;
    if (launchTimer1.current !== null) window.clearTimeout(launchTimer1.current);
    if (launchTimer2.current !== null) window.clearTimeout(launchTimer2.current);
    setLaunchKey((k) => k + 1);
    setLaunchRole(role);
    launchTimer1.current = window.setTimeout(() => {
      onSelectRole(role);
      onStart(role);
    }, 240);
    launchTimer2.current = window.setTimeout(() => {
      setLaunchRole(null);
    }, 640);
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-20 pointer-events-none overflow-hidden font-body">
      {/* Optional zero-re-render FPS counter badge (updated directly via ref at 2Hz) */}
      <div
        ref={fpsRef}
        dir="ltr"
        className={`fixed bottom-2.5 left-2.5 z-50 pointer-events-none px-2 py-0.5 bg-[#0A0A0E]/85 border border-[#FAFAFA]/70 font-mono text-[11px] font-bold tabular-nums text-[#06B68B] gpu-layer ${
          hud.showFps ? 'block' : 'hidden'
        }`}
      >
        -- FPS
      </div>
      {/* Subtle crimson edge warning when stumbled or glass hits Ali (hidden during slow-mo B&W) */}
      {hud.phase === 'playing' && hud.glassMode === 'none' && (hud.stumbled || hud.hitFlash > 0.05) && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-75"
          style={{
            boxShadow: 'inset 0 0 0 6px #E6002E, inset 0 0 42px rgba(230,0,46,0.45)',
            opacity: hud.hitFlash > 0.05 ? Math.min(1, hud.hitFlash + 0.25) : 0.9,
          }}
        />
      )}

      {/* Dramatic Glass Slow-Mo Vignette Frame (strictly monochrome so ONLY Ali is red!) */}
      {hud.phase === 'playing' && hud.role === 'blevarko' && hud.glassMode !== 'none' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: hud.glassLocked
              ? 'inset 0 0 0 4px rgba(255,255,255,0.88), inset 0 0 78px rgba(0,0,0,0.68)'
              : 'inset 0 0 0 2px rgba(250,250,250,0.42), inset 0 0 90px rgba(8,8,12,0.72)',
          }}
        />
      )}

      {/* Smooth Iris / Shutter Close transition when falling into a deep manhole or finishing kill */}
      {hud.phase === 'playing' && hud.holeCloseProgress > 0 && (
        <div
          className="fixed inset-0 z-50 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 54%, transparent ${Math.max(0, (1 - hud.holeCloseProgress) * 78)}%, #0A0A0E ${Math.max(0, (1 - hud.holeCloseProgress) * 98)}%)`,
          }}
        />
      )}

      <div className="relative mx-auto h-full w-full max-w-[540px] flex flex-col justify-between p-3 sm:p-4">
        {/* ================= TITLE / SPLIT RED-VS-BLUE ROLE SELECT ================= */}
        {hud.phase === 'title' && (() => {
          const isBlevarkoExpanded = expandedRole === 'blevarko';
          const isAliExpanded = expandedRole === 'ali';

          // Single rigid GPU-composited panel translation (zero clip-path/layout animation = locked 60fps on mobile!)
          const panelTx = isBlevarkoExpanded ? '-6vw' : isAliExpanded ? '-68vw' : '-36vw';
          const blevarkoLocalX = isBlevarkoExpanded ? '48vw' : isAliExpanded ? '74vw' : '58vw';
          const blevarkoScale = isBlevarkoExpanded ? 1.0 : isAliExpanded ? 0.56 : 0.8;
          const aliScreenX = isAliExpanded ? '58vw' : isBlevarkoExpanded ? '95vw' : '74vw';
          const aliScale = isAliExpanded ? 1.0 : isBlevarkoExpanded ? 0.56 : 0.78;

          const gpuEase = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';

          const handleRoleTap = (role: Role) => {
            if (launchRole !== null) return;
            if (expandedRole !== role) {
              onPaperSlide();
              setExpandedRole(role);
              return;
            }
            onPaperSelect();
            fireRoleLaunch(role);
          };

          return (
            <div
              dir="ltr"
              className="fixed inset-0 z-30 pointer-events-auto overflow-hidden select-none bg-[#0A0A0E]"
            >
              {/* RIGHT / BASE: BLUE (Ali) full-screen panel (static clip = zero repaint cost) */}
              <button
                type="button"
                aria-pressed={isAliExpanded}
                aria-label={isAliExpanded ? 'ابدأ اللعب بـ Ali' : 'اختر Ali'}
                onClick={() => handleRoleTap('ali')}
                className="group absolute inset-0 z-[5] cursor-pointer overflow-hidden focus:outline-none bg-gradient-to-bl from-[#3AA0FF] via-[#1268E8] to-[#083B8E]"
              >
                <div className="pointer-events-none absolute inset-0 p5-halftone-light opacity-35" />
                <div className="pointer-events-none absolute inset-0 p5-stripes-dark opacity-40" />

                {/* Ali accent stripe when expanded (transform/opacity only) */}
                <div
                  style={{
                    opacity: isAliExpanded ? 1 : 0,
                    transform: isAliExpanded
                      ? 'translate3d(0,0,0) rotate(5deg)'
                      : 'translate3d(40px,0,0) rotate(5deg)',
                    transition: `${gpuEase}, opacity 220ms ease`,
                  }}
                  className="pointer-events-none absolute -right-10 top-[56%] w-[115%] h-20 bg-[#0A0A0E]/32 border-y-4 border-[#FAFAFA]/30 will-change-transform"
                />

                {/* Ali character + locked overhead name (big resting presence, pure GPU transform) */}
                <div
                  style={{
                    transform: `translate3d(calc(${aliScreenX} - 50%), 0, 0) scale(${aliScale})`,
                    transformOrigin: 'bottom center',
                    opacity: isBlevarkoExpanded ? 0.35 : 1,
                    transition: `${gpuEase}, opacity 200ms ease`,
                    backfaceVisibility: 'hidden',
                  }}
                  className="pointer-events-none absolute left-0 bottom-0 w-[min(92vw,520px)] sm:w-[min(56vw,520px)] will-change-transform"
                >
                  <div
                    style={{ opacity: isBlevarkoExpanded ? 0 : 1, transition: 'opacity 180ms ease' }}
                    className="absolute -top-[13%] sm:-top-[10%] left-[56%] -translate-x-1/2 z-20 whitespace-nowrap"
                  >
                    <span className="inline-block font-display text-[3.5rem] sm:text-[4rem] font-black leading-none tracking-tight text-[#FAFAFA] p5-stroke-ink -skew-x-6 rotate-2">
                      Ali
                    </span>
                  </div>

                  <img
                    src="/assets/aistudio/1798390342825_8693c68c.png"
                    alt="Ali"
                    draggable={false}
                    style={{ transform: 'translate3d(0,0,0)', backfaceVisibility: 'hidden' }}
                    className="block w-full h-auto max-h-[78dvh] object-contain object-bottom drop-shadow-[5px_5px_0px_#0A0A0E]"
                  />
                </div>

                {/* Second-click confirmation prompt (Ali) */}
                <div
                  dir="rtl"
                  style={{
                    opacity: isAliExpanded ? 1 : 0,
                    transform: isAliExpanded
                      ? 'translate3d(calc(58vw - 50%), 0, 0) skewX(-6deg) rotate(2deg) scale(1)'
                      : 'translate3d(calc(58vw - 50%), 24px, 0) skewX(-6deg) rotate(2deg) scale(0.86)',
                    transition: 'transform 280ms cubic-bezier(0.22,1.25,0.36,1), opacity 180ms ease',
                  }}
                  className="pointer-events-none absolute left-0 bottom-[13%] z-30 bg-[#FAFAFA] text-[#0A0A0E] p5-border p5-shadow-ink px-5 py-2 flex items-center gap-2 whitespace-nowrap will-change-transform"
                >
                  <Play className="w-5 h-5 fill-[#1268E8] text-[#1268E8] skew-x-6" />
                  <span className="font-display text-lg font-black leading-none skew-x-6">
                    اضغط للدخول
                  </span>
                </div>
              </button>

              {/* LEFT / SLIDING: RED (Blevarko) rigid jagged panel moving via single GPU translate3d */}
              <button
                type="button"
                aria-pressed={isBlevarkoExpanded}
                aria-label={isBlevarkoExpanded ? 'ابدأ اللعب بـ Blevarko' : 'اختر Blevarko'}
                onClick={() => handleRoleTap('blevarko')}
                style={{
                  clipPath: 'polygon(0% 0%, 97.2% 0%, 81.2% 43%, 93.2% 48%, 79.2% 100%, 0% 100%)',
                  transform: `translate3d(${panelTx}, 0, 0)`,
                  transition: gpuEase,
                  backfaceVisibility: 'hidden',
                }}
                className="group absolute top-0 bottom-0 left-0 w-screen z-10 cursor-pointer overflow-hidden focus:outline-none bg-gradient-to-br from-[#FF244F] via-[#E6002E] to-[#87001B] will-change-transform"
              >
                <div className="pointer-events-none absolute inset-0 p5-halftone opacity-40" />
                <div className="pointer-events-none absolute inset-0 p5-stripes-dark opacity-45" />

                {/* Blevarko accent stripe when expanded (transform/opacity only) */}
                <div
                  style={{
                    opacity: isBlevarkoExpanded ? 1 : 0,
                    transform: isBlevarkoExpanded
                      ? 'translate3d(0,0,0) rotate(-6deg)'
                      : 'translate3d(-40px,0,0) rotate(-6deg)',
                    transition: `${gpuEase}, opacity 220ms ease`,
                  }}
                  className="pointer-events-none absolute -left-10 top-[56%] w-[115%] h-20 bg-[#0A0A0E]/32 border-y-4 border-[#FAFAFA]/30 will-change-transform"
                />

                {/* Blevarko character + locked overhead name (big resting presence, pure GPU transform) */}
                <div
                  style={{
                    transform: `translate3d(calc(${blevarkoLocalX} - 50%), 0, 0) scale(${blevarkoScale})`,
                    transformOrigin: 'bottom center',
                    opacity: isAliExpanded ? 0.35 : 1,
                    transition: `${gpuEase}, opacity 200ms ease`,
                    backfaceVisibility: 'hidden',
                  }}
                  className="pointer-events-none absolute left-0 bottom-0 w-[min(92vw,520px)] sm:w-[min(56vw,520px)] will-change-transform"
                >
                  <div
                    style={{ opacity: isAliExpanded ? 0 : 1, transition: 'opacity 180ms ease' }}
                    className="absolute -top-[13%] sm:-top-[10%] left-1/2 -translate-x-1/2 z-20 whitespace-nowrap"
                  >
                    <span className="inline-block font-display text-[3rem] sm:text-[3.5rem] font-black leading-none tracking-tight text-[#FAFAFA] p5-stroke-ink -skew-x-6 -rotate-3">
                      Blevarko
                    </span>
                  </div>

                  <img
                    src="/assets/aistudio/1798390122413_f5c53f83.png"
                    alt="Blevarko"
                    draggable={false}
                    style={{ transform: 'translate3d(0,0,0)', backfaceVisibility: 'hidden' }}
                    className="block w-full h-auto max-h-[78dvh] object-contain object-bottom drop-shadow-[5px_5px_0px_#0A0A0E]"
                  />
                </div>

                {/* Second-click confirmation prompt (Blevarko) */}
                <div
                  dir="rtl"
                  style={{
                    opacity: isBlevarkoExpanded ? 1 : 0,
                    transform: isBlevarkoExpanded
                      ? 'translate3d(calc(48vw - 50%), 0, 0) skewX(-6deg) rotate(-2deg) scale(1)'
                      : 'translate3d(calc(48vw - 50%), 24px, 0) skewX(-6deg) rotate(-2deg) scale(0.86)',
                    transition: 'transform 280ms cubic-bezier(0.22,1.25,0.36,1), opacity 180ms ease',
                  }}
                  className="pointer-events-none absolute left-0 bottom-[13%] z-30 bg-[#FAFAFA] text-[#0A0A0E] p5-border p5-shadow-ink px-5 py-2 flex items-center gap-2 whitespace-nowrap will-change-transform"
                >
                  <Play className="w-5 h-5 fill-[#E6002E] text-[#E6002E] skew-x-6" />
                  <span className="font-display text-lg font-black leading-none skew-x-6">
                    اضغط للدخول
                  </span>
                </div>

                {/* Static jagged white + black ink seam glued right to the sliding panel edge */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 w-full h-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <polyline
                    points="96,0 80,43 92,48 78,100"
                    fill="none"
                    stroke="#FAFAFA"
                    vectorEffect="non-scaling-stroke"
                    style={{ strokeWidth: '18px' }}
                  />
                  <polyline
                    points="96,0 80,43 92,48 78,100"
                    fill="none"
                    stroke="#0A0A0E"
                    vectorEffect="non-scaling-stroke"
                    style={{ strokeWidth: '8px' }}
                  />
                </svg>
              </button>

              {/* Top HUD Overlay: Blood counter + store (LEFT red) | Money counter + store (RIGHT blue) */}
              <div className="pointer-events-none relative z-30 mx-auto h-full w-full max-w-[540px] flex flex-col justify-between px-3.5 pt-3.5">
                <div className="flex items-start justify-between gap-2">
                  {/* LEFT TOP (Blevarko / Red): Blood Counter & Store Button */}
                  {!isAliExpanded ? (
                    <div className="flex flex-col items-start gap-2.5 anim-p5-left">
                      <div className="bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p5-shadow-ink px-3.5 py-1.5 -skew-x-6 flex items-center gap-2">
                        <Droplets className="w-5 h-5 text-[#FF2E4D] fill-[#FF2E4D] skew-x-6" />
                        <span className="font-display text-xl font-black tabular-nums leading-none skew-x-6">
                          {hud.totalBlood.toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        aria-label="متجر Blevarko"
                        className="pointer-events-auto p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p5-shadow-ink p-2.5 -skew-x-6 cursor-pointer"
                      >
                        <Store className="w-5 h-5 skew-x-6 text-[#FF4D6A]" />
                      </button>
                    </div>
                  ) : (
                    <div />
                  )}

                  {/* RIGHT TOP (Ali / Blue): Money Counter & Store Button */}
                  {!isBlevarkoExpanded ? (
                    <div className="flex flex-col items-end gap-2.5 anim-p5-right">
                      <div className="bg-[#FAFAFA] text-[#0A0A0E] p5-border p5-shadow-ink px-3.5 py-1.5 -skew-x-6 flex items-center gap-2">
                        <span className="font-display text-xl font-black tabular-nums leading-none skew-x-6">
                          {hud.totalCoins.toLocaleString()}
                        </span>
                        <Coins className="w-5 h-5 text-[#B45309] skew-x-6" />
                      </div>

                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        aria-label="متجر Ali"
                        className="pointer-events-auto p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p5-shadow-ink p-2.5 -skew-x-6 cursor-pointer"
                      >
                        <Store className="w-5 h-5 skew-x-6 text-[#4FC3FF]" />
                      </button>
                    </div>
                  ) : (
                    <div />
                  )}
                </div>
              </div>

              {/* Compact Utility Toggles floating cleanly at bottom center */}
              <div
                dir="rtl"
                className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFps();
                  }}
                  className={`p5-btn-flat p5-border-white px-2.5 py-1 font-mono text-[10px] font-black cursor-pointer ${
                    hud.showFps ? 'bg-[#06B68B] text-[#0A0A0E]' : 'bg-[#0A0A0E] text-[#FAFAFA]'
                  }`}
                >
                  FPS
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleQuality();
                  }}
                  className="p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white px-2.5 py-1 font-display text-[10px] font-black cursor-pointer"
                >
                  {hud.quality === 'low' ? 'خفيف' : 'عادي'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute();
                  }}
                  aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                  className="p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p-1.5 cursor-pointer"
                >
                  {hud.muted ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#E6002E]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#06B68B]" />
                  )}
                </button>
              </div>
            </div>
          );
        })()}

        {/* ================= IN-GAME HUD (COMPACT CORNERS ONLY, ZERO POPUPS) ================= */}
        {hud.phase === 'playing' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              {/* Top-Right (RTL): Persona Progress Bar (Ali) OR Score (Blevarko) + Coins */}
              {hud.role === 'ali' ? (
                <div className="flex-1 min-w-0 flex flex-col gap-1.5 max-w-[330px]">
                  <div className="flex items-center gap-2">
                    {/* Sharp Persona Escape Ribbon + Percentage Badge (Hides Raw Score!) */}
                    <div className="bg-[#E6002E] text-[#FAFAFA] p5-border p5-shadow-ink px-2 py-0.5 p5-card-tilt-ali">
                      <span className="p5-unskew block font-display text-[11px] font-black leading-none tracking-wide">
                        الهروب
                      </span>
                    </div>
                    <div className="bg-[#0A0A0E] text-[#FFC21A] p5-border-white px-2 py-0.5 p5-card-tilt-blevarko">
                      <span className="p5-unskew block font-display text-xs font-black tabular-nums leading-none">
                        {aliProgressInt}%
                      </span>
                    </div>
                    <div
                      key={coinPopKey}
                      className={`mr-auto bg-[#FAFAFA] text-[#0A0A0E] p5-border p5-shadow-amber px-2 py-0.5 p5-card-tilt-blevarko ${
                        coinPopKey > 0 ? 'anim-p5-pop' : ''
                      }`}
                    >
                      <div className="p5-unskew flex items-center gap-1 leading-none">
                        <Coins className="w-3.5 h-3.5 text-[#B45309]" />
                        <span className="font-display text-sm font-black tabular-nums">
                          {hud.runCoins}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Slanted Persona 5 Progress Track */}
                  <div className="relative flex items-center gap-1.5 pl-1">
                    <div
                      className={`relative flex-1 h-5 bg-[#0A0A0E] p5-border-white p5-card-tilt-ali overflow-hidden ${
                        aliProgressPct >= 80
                          ? 'p5-progress-glow-teal'
                          : aliProgressPct >= 50
                            ? 'p5-progress-glow-gold'
                            : 'p5-shadow-crimson'
                      }`}
                    >
                      {/* Halftone empty track */}
                      <div className="absolute inset-0 p5-halftone-light opacity-50" />

                      {/* GPU-composited progress bar (scaleX avoids layout/repaint spikes on mobile!) */}
                      <div
                        className={`relative h-full w-full origin-right transition-transform duration-150 ease-out gpu-layer ${
                          aliProgressPct >= 80
                            ? 'bg-gradient-to-l from-[#06B68B] via-[#2DE1B4] to-[#FFC21A]'
                            : aliProgressPct >= 50
                              ? 'bg-gradient-to-l from-[#E6002E] via-[#FF3B5C] to-[#FFC21A]'
                              : 'bg-gradient-to-l from-[#FFC21A] to-[#FF7B00]'
                        }`}
                        style={{ transform: `scaleX(${aliProgressPct / 100}) translate3d(0,0,0)` }}
                      >
                        <div className="absolute inset-0 p5-bar-stripes" />
                      </div>

                      {/* Sharp Milestone Ticks (25%, 50%, 75%) */}
                      <div className="absolute inset-y-0 right-1/4 w-[2px] bg-[#0A0A0E]/80 pointer-events-none" />
                      <div className="absolute inset-y-0 right-1/2 w-[3px] bg-[#0A0A0E]/85 pointer-events-none" />
                      <div className="absolute inset-y-0 right-3/4 w-[2px] bg-[#0A0A0E]/80 pointer-events-none" />
                    </div>

                    {/* Finish Flag Star Badge */}
                    <div
                      className={`shrink-0 w-7 h-7 flex items-center justify-center p5-border p5-card-tilt-blevarko transition-colors duration-200 ${
                        aliProgressPct >= 80
                          ? 'bg-[#06B68B] text-[#0A0A0E] p5-shadow-amber'
                          : 'bg-[#FAFAFA] text-[#E6002E] p5-shadow-ink'
                      }`}
                    >
                      <Flag className="p5-unskew w-4 h-4 fill-current" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-w-0 flex flex-col gap-1.5 max-w-[340px]">
                  {/* Persona 5 Style Ali Health Bar (Top of Screen for Blevarko) */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`bg-[#E6002E] text-[#FAFAFA] p5-border p5-shadow-ink px-2 py-0.5 p5-card-tilt-ali flex items-center gap-1 ${
                        hud.hitFlash > 0.2 ? 'anim-p5-pop' : ''
                      }`}
                    >
                      <Skull className="p5-unskew w-3 h-3" />
                      <span dir="ltr" className="p5-unskew block font-display text-[11px] font-black leading-none tracking-wide">
                        Ali
                      </span>
                    </div>
                    <div className="bg-[#0A0A0E] text-[#FF3B5C] p5-border-white px-2 py-0.5 p5-card-tilt-blevarko">
                      <span className="p5-unskew block font-display text-xs font-black tabular-nums leading-none">
                        {Math.ceil(hud.aliHealth)}%
                      </span>
                    </div>
                    <div
                      className={`mr-auto p5-border-white px-2 py-0.5 p5-card-tilt-blevarko ${
                        hud.timeLeft < 12
                          ? 'bg-[#E6002E] text-[#FAFAFA] anim-p5-urgency'
                          : 'bg-[#0A0A0E] text-[#FFC21A]'
                      }`}
                    >
                      <span className="p5-unskew flex items-center gap-1 font-display text-[11px] font-black tabular-nums leading-none">
                        <Timer className="w-3 h-3" />
                        {hud.timeLeft.toFixed(0)}ث
                      </span>
                    </div>
                  </div>

                  {/* Slanted Persona 5 Ali Health Track with Delayed White/Gold Damage Trail */}
                  <div className="relative flex items-center gap-1.5 pl-1">
                    <div
                      className={`relative flex-1 h-5 bg-[#0A0A0E] p5-border-white p5-card-tilt-ali overflow-hidden ${
                        hud.hitFlash > 0.15 ? 'p5-shadow-amber scale-[1.03]' : 'p5-shadow-crimson'
                      } transition-transform duration-100`}
                    >
                      <div className="absolute inset-0 p5-halftone-light opacity-45" />

                      {/* Delayed damage trail bar (GPU-composited scaleX) */}
                      <div
                        className="absolute inset-0 origin-right bg-[#FAFAFA] transition-transform duration-300 ease-out gpu-layer"
                        style={{ transform: `scaleX(${delayedHpPct / 100}) translate3d(0,0,0)` }}
                      />

                      {/* Active crimson health fill (GPU-composited scaleX) */}
                      <div
                        className="relative h-full w-full origin-right bg-gradient-to-l from-[#E6002E] via-[#FF284F] to-[#FF8A00] transition-transform duration-100 ease-out gpu-layer"
                        style={{ transform: `scaleX(${aliHealthPct / 100}) translate3d(0,0,0)` }}
                      >
                        <div className="absolute inset-0 p5-bar-stripes" />
                      </div>

                      {/* 5 segment notches matching each glass hit (20 HP each) */}
                      <div className="absolute inset-y-0 right-[20%] w-[2px] bg-[#0A0A0E]/85 pointer-events-none" />
                      <div className="absolute inset-y-0 right-[40%] w-[2px] bg-[#0A0A0E]/85 pointer-events-none" />
                      <div className="absolute inset-y-0 right-[60%] w-[2px] bg-[#0A0A0E]/85 pointer-events-none" />
                      <div className="absolute inset-y-0 right-[80%] w-[2px] bg-[#0A0A0E]/85 pointer-events-none" />
                    </div>

                    {/* Blood Drops Collected Badge (Primary Blevarko Collectible) */}
                    <div
                      key={bloodPopKey}
                      className={`shrink-0 bg-[#0A0A0E] text-[#FF3B5C] p5-border-white p5-shadow-crimson px-2 h-6 flex items-center gap-1 p5-card-tilt-blevarko ${
                        bloodPopKey > 0 ? 'anim-p5-pop' : ''
                      }`}
                    >
                      <Droplets className="p5-unskew w-3.5 h-3.5 fill-current" />
                      <span className="p5-unskew font-display text-xs font-black tabular-nums leading-none">
                        {hud.bloodCollected}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Top-Left (RTL): Mute + Pause */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                  className="p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p-2 cursor-pointer"
                >
                  {hud.muted ? (
                    <VolumeX className="w-4 h-4 text-[#E6002E]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#06B68B]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onPause}
                  aria-label="إيقاف مؤقت"
                  className="p5-btn-flat bg-[#E6002E] text-[#FAFAFA] p5-border-white p-2 cursor-pointer"
                >
                  <Pause className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>

            {/* Glass Slow-Mo First-Person Aim & Power HUD */}
            {hud.role === 'blevarko' && hud.glassMode === 'aiming' && (
              <div className="fixed inset-x-0 bottom-7 z-30 mx-auto w-full max-w-[300px] px-5 flex flex-col items-center gap-2 pointer-events-none">
                <div className="flex items-center gap-2">
                  <div className="bg-[#0A0A0E] text-[#FAFAFA] p5-border-white px-2.5 py-0.5 p5-card-tilt-ali flex items-center gap-1">
                    <Crosshair className="p5-unskew w-3.5 h-3.5" />
                    <span className="p5-unskew font-display text-[11px] font-black leading-none">
                      {hud.glassPower >= 0.85 ? 'قوة قصوى' : hud.glassPower >= 0.52 ? 'رمية قوية' : 'رمية خفيفة'}
                    </span>
                  </div>
                  <div className="bg-[#0A0A0E] text-[#FFC21A] p5-border-white px-2 py-0.5 p5-card-tilt-blevarko">
                    <span className="p5-unskew font-display text-xs font-black tabular-nums leading-none">
                      {Math.round(glassPowerPct)}% • {Math.round(10 + Math.max(0, Math.min(1, (hud.glassPower - 0.25) / 0.75)) * 28)} ضرر
                    </span>
                  </div>
                </div>

                {/* Power gauge (GPU-composited scaleX, cyan -> gold -> red matching trajectory dots) */}
                <div className="w-full h-3.5 bg-[#0A0A0E]/95 p5-border-white p5-card-tilt-ali overflow-hidden relative">
                  <div
                    className="h-full w-full origin-right transition-transform duration-75 gpu-layer"
                    style={{
                      transform: `scaleX(${glassPowerPct / 100}) translate3d(0,0,0)`,
                      background:
                        hud.glassPower < 0.5
                          ? '#4FE4FF'
                          : hud.glassPower < 0.82
                            ? 'linear-gradient(to left, #FFC21A, #4FE4FF)'
                            : 'linear-gradient(to left, #FF2E1A, #FFC21A)',
                    }}
                  >
                    <div className="absolute inset-0 p5-bar-stripes opacity-30" />
                  </div>
                </div>

                {/* Slow-mo remaining timer hairline (GPU-composited scaleX) */}
                <div className="w-3/4 h-1.5 bg-[#0A0A0E]/85 border border-[#FAFAFA]/60 overflow-hidden">
                  <div
                    className="h-full w-full origin-right bg-[#FAFAFA] transition-transform duration-75 gpu-layer"
                    style={{ transform: `scaleX(${glassTimePct / 100}) translate3d(0,0,0)` }}
                  />
                </div>
              </div>
            )}

            {/* Blevarko Alley Turn Banner */}
            {hud.role === 'blevarko' && (hud.alleyPhase === 'approach' || hud.alleyPhase === 'enter') && (
              <div
                key={`alley-${hud.alleySide}`}
                className="fixed inset-x-0 top-[22%] z-30 flex justify-center pointer-events-none px-4"
              >
                <div className="anim-p5-alley-turn bg-[#0A0A0E] p5-border-white p5-shadow-amber px-6 py-2 flex items-center gap-3">
                  {hud.alleySide === -1 ? (
                    <ArrowLeft className="w-7 h-7 text-[#FFC21A] anim-p5-arrow-left" />
                  ) : (
                    <ArrowRight className="w-7 h-7 text-[#FFC21A] anim-p5-arrow-right" />
                  )}
                  <span className="font-display text-2xl sm:text-3xl font-black text-[#FAFAFA] p5-stroke-crimson leading-none">
                    {hud.alleySide === -1 ? 'زقاق يسار!' : 'زقاق يمين!'}
                  </span>
                </div>
              </div>
            )}

            {/* Blevarko Alley Parkour Status Strip: 3 Strike Pips + Beat Progress */}
            {hud.role === 'blevarko' && hud.alleyPhase === 'parkour' && (
              <div className="fixed inset-x-0 top-[88px] z-30 flex justify-center pointer-events-none px-4">
                <div className="bg-[#0A0A0E]/95 p5-border-white p5-shadow-ink px-3.5 py-1.5 -skew-x-6 flex items-center gap-3">
                  <div className="flex items-center gap-1.5 skew-x-6" aria-label={`الأخطاء ${hud.alleyStrikes} من ${hud.alleyMaxStrikes}`}>
                    {Array.from({ length: hud.alleyMaxStrikes }).map((_, idx) => {
                      const struck = idx < hud.alleyStrikes;
                      return (
                        <span
                          key={idx}
                          className={`w-4 h-4 p5-border-white flex items-center justify-center transition-colors duration-150 ${
                            struck
                              ? 'bg-[#E6002E] text-[#FAFAFA] anim-p5-pop'
                              : 'bg-[#17171F] text-transparent'
                          }`}
                        >
                          <span className="font-display text-[10px] font-black leading-none">×</span>
                        </span>
                      );
                    })}
                  </div>
                  <span className="h-4 w-[2px] bg-[#FAFAFA]/35 skew-x-6" />
                  <span className="font-display text-xs font-black tabular-nums text-[#FFC21A] leading-none skew-x-6">
                    {Math.min(hud.alleyBeatsTotal, hud.alleyBeatIndex + 1)}/{hud.alleyBeatsTotal}
                  </span>
                </div>
              </div>
            )}

            {/* Blevarko Minimal Non-Blocking Parkour Gesture Cue */}
            {hud.role === 'blevarko' && hud.alleyPhase === 'parkour' && hud.parkourAction !== null && (() => {
              const act = hud.parkourAction;
              const isVault = act === 'vault';
              const isSlide = act === 'slide';
              const isLeft = act === 'wallrun_left';
              const isUrgent = hud.parkourWindowPct < 0.35;
              const accent = isVault ? '#FFC21A' : isSlide ? '#1DE99A' : '#26E6FF';
              const barColor = isUrgent ? '#E6002E' : accent;
              const label = isVault ? 'قفز' : isSlide ? 'انزلق' : isLeft ? 'يسار' : 'يمين';
              const arrowCls = isVault
                ? 'anim-p5-arrow-up'
                : isSlide
                  ? 'anim-p5-arrow-down'
                  : isLeft
                    ? 'anim-p5-arrow-left'
                    : 'anim-p5-arrow-right';
              return (
                <div
                  key={`pk-${act}-${hud.alleyBeatIndex}`}
                  className="fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-1.5 px-4 pointer-events-none"
                >
                  <button
                    type="button"
                    onClick={() => onParkourGesture(act)}
                    aria-label={label}
                    className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 cursor-pointer bg-transparent border-0 active:scale-95 ${
                      isUrgent ? 'anim-p5-urgency' : ''
                    }`}
                  >
                    <span
                      className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${arrowCls}`}
                      style={{ color: barColor }}
                    >
                      {isVault && <ArrowUp className="w-7 h-7 stroke-[3.2]" />}
                      {isSlide && <ArrowDown className="w-7 h-7 stroke-[3.2]" />}
                      {isLeft && <ArrowLeft className="w-7 h-7 stroke-[3.2]" />}
                      {!isVault && !isSlide && !isLeft && <ArrowRight className="w-7 h-7 stroke-[3.2]" />}
                    </span>
                    <span
                      className="font-display text-lg font-black leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                      style={{ color: barColor }}
                    >
                      {label}
                    </span>
                  </button>

                  {/* Slim hairline timing bar */}
                  <div className="w-40 h-1 bg-[#0A0A0E]/65 overflow-hidden rounded-full">
                    <div
                      className="h-full w-full origin-right gpu-layer transition-transform duration-75"
                      style={{
                        transform: `scaleX(${Math.max(0.02, hud.parkourWindowPct)}) translate3d(0,0,0)`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            {/* Parkour Hit / Miss Feedback Pop */}
            {hud.role === 'blevarko' && hud.parkourResult !== 'none' && (
              <div
                key={`pkres-${hud.parkourStreak}-${hud.alleyStrikes}-${hud.parkourResult}`}
                className="fixed inset-x-0 top-[30%] z-30 flex justify-center pointer-events-none"
              >
                <div
                  className={`anim-p5-parkour-result px-5 py-1.5 p5-border-white p5-shadow-ink ${
                    hud.parkourResult === 'hit'
                      ? 'bg-[#06B68B] text-[#0A0A0E]'
                      : 'bg-[#E6002E] text-[#FAFAFA]'
                  }`}
                >
                  <span className="font-display text-2xl font-black leading-none">
                    {hud.parkourResult === 'hit'
                      ? hud.parkourStreak > 1
                        ? `ممتاز! ×${hud.parkourStreak}`
                        : 'ممتاز!'
                      : 'تعثر! −8ث'}
                  </span>
                </div>
              </div>
            )}

            {/* Alley Exit Return Banner */}
            {hud.role === 'blevarko' && hud.alleyPhase === 'exit' && (
              <div className="fixed inset-x-0 top-[24%] z-30 flex justify-center pointer-events-none px-4">
                <div className="anim-p5-alley-turn bg-[#06B68B] text-[#0A0A0E] p5-border-white p5-shadow-ink px-5 py-1.5">
                  <span className="font-display text-2xl font-black leading-none">
                    العودة للطريق!
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= PAUSE OVERLAY ================= */}
        {hud.phase === 'paused' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0A0A0E]/76 pointer-events-auto p-5">
            <div className="w-full max-w-[310px] flex flex-col gap-3">
              <div className="anim-p5-cmd bg-[#0A0A0E] text-[#FAFAFA] p5-border-white p5-shadow-crimson px-5 py-2 p5-slab-left self-center">
                <h2 className="font-display font-black text-3xl leading-none">إيقاف مؤقت</h2>
              </div>

              <button
                type="button"
                onClick={onResume}
                className="anim-p5-cmd p5-btn w-full bg-[#E6002E] text-[#FAFAFA] p5-shadow-double py-3 font-display font-black text-xl cursor-pointer p5-card-tilt-ali"
              >
                <span className="p5-unskew flex items-center justify-center gap-2">
                  <Play className="w-5 h-5 fill-current" />
                  <span>استمرار</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => fireSlash(onRestart)}
                className="anim-p5-cmd p5-btn w-full bg-[#FFC21A] text-[#0A0A0E] p5-border p5-shadow-ink py-2.5 font-display font-black text-lg cursor-pointer p5-card-tilt-blevarko"
              >
                <span className="p5-unskew flex items-center justify-center gap-2">
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة</span>
                </span>
              </button>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onToggleQuality}
                  className="p5-btn-flat bg-[#0A0A0E] text-[#FAFAFA] p5-border-white py-2 font-display font-black text-xs cursor-pointer"
                >
                  {hud.quality === 'low' ? 'خفيف' : 'عادي'}
                </button>
                <button
                  type="button"
                  onClick={onToggleFps}
                  className={`p5-btn-flat p5-border-white py-2 font-mono font-black text-xs cursor-pointer ${
                    hud.showFps ? 'bg-[#06B68B] text-[#0A0A0E]' : 'bg-[#0A0A0E] text-[#FAFAFA]'
                  }`}
                >
                  FPS
                </button>
                <button
                  type="button"
                  onClick={() => fireSlash(onReturnTitle)}
                  className="p5-btn-flat bg-[#FAFAFA] text-[#0A0A0E] p5-border py-2 font-display font-black text-xs cursor-pointer"
                >
                  الشخصيات
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= ENDING: FULLSCREEN VIDEO CUTSCENE (Ali & Blevarko!) ================= */}
        {isGameOver && endingCutscene && (
          <div className="fixed inset-0 z-40 bg-[#0A0A0E] pointer-events-auto flex flex-col justify-between overflow-hidden">
            {/* Fullscreen Video Slot (win/deep/catchup for Ali; bwin/bdeep/bdie for Blevarko) */}
            <video
              ref={videoRef}
              key={endingCutscene.src}
              src={endingCutscene.src}
              playsInline
              autoPlay
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                videoState === 'playing' ? 'opacity-100' : 'opacity-0'
              }`}
              onPlay={() => setVideoState('playing')}
              onEnded={() => setVideoState('ended')}
              onError={() => setVideoState('ended')}
            />

            {/* Clean Fullscreen Persona Cinema Backdrop when video file is empty or finished */}
            {videoState !== 'playing' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pointer-events-none">
                <div className="absolute inset-0 p5-halftone-crimson opacity-30" />
                <div
                  className="absolute inset-x-[-20%] top-1/2 -translate-y-1/2 h-40 -rotate-6 opacity-15"
                  style={{ backgroundColor: endingCutscene.accent }}
                />
                <div className="relative flex flex-col items-center gap-3 anim-p5-cmd">
                  <div
                    className="p5-shadow-double p5-slab-left px-7 py-3"
                    style={{ backgroundColor: endingCutscene.accent }}
                  >
                    <h2 className="font-display font-black text-4xl sm:text-5xl text-[#FAFAFA] p5-stroke-ink leading-none text-center">
                      {endingCutscene.title}
                    </h2>
                  </div>
                  <div className="bg-[#0A0A0E] p5-border-white px-3.5 py-1 p5-card-tilt-blevarko">
                    <span dir="ltr" className="p5-unskew block font-mono text-xs font-bold text-[#FFC21A]">
                      {endingCutscene.src}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Top Skip control while real video is playing */}
            {videoState === 'playing' && (
              <div className="relative z-10 p-4 flex justify-start">
                <button
                  type="button"
                  onClick={() => {
                    videoRef.current?.pause();
                    setVideoState('ended');
                  }}
                  className="p5-btn-flat bg-[#E6002E] text-[#FAFAFA] p5-border-white px-4 py-1.5 font-display text-sm font-black cursor-pointer"
                >
                  تخطي ◂
                </button>
              </div>
            )}

            {/* Minimal Bottom Actions once video finishes / is empty */}
            {videoState === 'ended' && (
              <div className="relative z-10 mt-auto mx-auto w-full max-w-[360px] p-5 pb-7 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => fireSlash(onRestart)}
                  className="p5-btn w-full bg-[#E6002E] text-[#FAFAFA] p5-shadow-double py-3 font-display font-black text-xl cursor-pointer p5-card-tilt-ali"
                >
                  <span className="p5-unskew flex items-center justify-center gap-2">
                    <RotateCcw className="w-5 h-5" />
                    <span>إعادة</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => fireSlash(onReturnTitle)}
                  className="p5-btn w-full bg-[#FAFAFA] text-[#0A0A0E] p5-border p5-shadow-teal py-2.5 font-display font-black text-base cursor-pointer p5-card-tilt-blevarko"
                >
                  <span className="p5-unskew block">الشخصيات</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Character-Matched Persona Launch Transition (Red Blevarko / Blue Ali) */}
      {launchRole !== null && (
        <div
          key={`launch-${launchKey}`}
          className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
        >
          {/* Full-screen diagonal color + ink wipe matching selected menu side */}
          <div className="anim-p5-entry-wipe fixed inset-y-0 -left-[18vw] w-[136vw] flex">
            <div className="w-[8%] h-full bg-[#FAFAFA]" />
            <div
              className={`w-[84%] h-full relative overflow-hidden ${
                launchRole === 'blevarko'
                  ? 'bg-gradient-to-br from-[#FF244F] via-[#E6002E] to-[#7A0018]'
                  : 'bg-gradient-to-bl from-[#3AA0FF] via-[#1268E8] to-[#062E70]'
              }`}
            >
              <div
                className={`absolute inset-0 ${
                  launchRole === 'blevarko' ? 'p5-halftone opacity-45' : 'p5-halftone-light opacity-38'
                }`}
              />
              <div className="absolute inset-0 p5-stripes-dark opacity-45" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-32 bg-[#0A0A0E]/82 border-y-4 border-[#FAFAFA]" />
            </div>
            <div className="w-[8%] h-full bg-[#0A0A0E]" />
          </div>

          {/* Crisp impact flash at peak wipe */}
          <div className="anim-p5-entry-flash fixed inset-0 bg-[#FAFAFA]" />

          {/* Character cutout dashing across center */}
          <div className="anim-p5-entry-cutout fixed inset-x-0 bottom-0 flex justify-center pointer-events-none">
            <img
              src={
                launchRole === 'blevarko'
                  ? '/assets/aistudio/1798390122413_f5c53f83.png'
                  : '/assets/aistudio/1798390342825_8693c68c.png'
              }
              alt=""
              draggable={false}
              className="h-[68dvh] max-h-[600px] w-auto object-contain object-bottom drop-shadow-[6px_6px_0px_#0A0A0E]"
            />
          </div>

          {/* Bold Persona impact banner */}
          <div
            dir="rtl"
            className="anim-p5-entry-banner fixed inset-x-0 top-[44%] flex flex-col items-center gap-1.5 pointer-events-none"
          >
            <div className="bg-[#0A0A0E] p5-border-white p5-shadow-ink px-7 py-1.5">
              <span
                dir="ltr"
                className={`block font-display text-5xl sm:text-6xl font-black leading-none tracking-tight ${
                  launchRole === 'blevarko' ? 'text-[#FF2E4D]' : 'text-[#4FC3FF]'
                }`}
              >
                {launchRole === 'blevarko' ? 'Blevarko' : 'Ali'}
              </span>
            </div>
            <div className="bg-[#FAFAFA] text-[#0A0A0E] p5-border px-4 py-1">
              <span className="font-display text-xl font-black leading-none">
                {launchRole === 'blevarko' ? 'هيا نصطاد!' : 'اهرب الآن!'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Diagonal Slash Transition (Pause / Restart / Characters) */}
      {showSlash && (
        <div
          key={slashKey}
          className="anim-p5-slash fixed inset-y-0 -left-1/4 w-[150vw] z-50 pointer-events-none flex"
        >
          <div className="w-1/5 h-full bg-[#E6002E]" />
          <div className="w-3/5 h-full bg-[#0A0A0E]" />
          <div className="w-1/5 h-full bg-[#06B68B]" />
        </div>
      )}
    </div>
  );
}
