/**
 * Procedural Web Audio API SFX Engine
 * Zero external audio assets — all SFX synthesized in real time.
 * Mobile-optimized: master bus, voice limiter, auto node disconnect on ended,
 * per-SFX micro-cooldowns, and background suspend/resume.
 */

const MAX_ACTIVE_VOICES = 12;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean;
  private activeVoices = 0;
  private hornCooldown = 0;
  private footstepCooldown = 0;
  private coinCooldown = 0;
  private swipeCooldown = 0;
  private nearMissCooldown = 0;
  private paperCooldown = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(m ? 0 : 1, this.ctx.currentTime);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);
        this.createNoiseBuffer();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private getReady(): { ctx: AudioContext; out: GainNode } | null {
    if (
      this.muted ||
      !this.ctx ||
      !this.masterGain ||
      this.ctx.state !== 'running' ||
      this.activeVoices >= MAX_ACTIVE_VOICES
    ) {
      return null;
    }
    return { ctx: this.ctx, out: this.masterGain };
  }

  private trackSource(
    src: AudioScheduledSourceNode,
    n1: AudioNode,
    n2?: AudioNode,
  ): void {
    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      src.onended = null;
      try { src.disconnect(); } catch { /* noop */ }
      try { n1.disconnect(); } catch { /* noop */ }
      if (n2) {
        try { n2.disconnect(); } catch { /* noop */ }
      }
    };
  }

  public playMenuClick(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(out);
    this.trackSource(osc, gain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Crisp dry paper swoosh + subtle crinkle when expanding or switching menu cards */
  public playPaperSlide(): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.paperCooldown) return;
    this.paperCooldown = now + 0.06;

    // Main paper glide sweep (bandpass noise)
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1050, now);
    bp.frequency.exponentialRampToValueAtTime(2750, now + 0.065);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.145);
    bp.Q.value = 1.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    this.trackSource(src, bp, gain);
    src.start(now, Math.random() * 0.15, 0.165);

    // Subtle crisp paper edge crinkle transient
    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const tick = ctx.createBufferSource();
      tick.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3400, now);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.09, now + 0.012);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      tick.connect(hp);
      hp.connect(tg);
      tg.connect(out);
      this.trackSource(tick, hp, tg);
      tick.start(now + 0.012, Math.random() * 0.2, 0.05);
    }
  }

  /** Punchier double-crinkle paper snap when confirming a character and entering the run */
  public playPaperSelect(): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    this.paperCooldown = now + 0.08;

    // Initial crisp crease snap
    const src1 = ctx.createBufferSource();
    src1.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.22, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    src1.connect(hp);
    hp.connect(g1);
    g1.connect(out);
    this.trackSource(src1, hp, g1);
    src1.start(now, Math.random() * 0.1, 0.08);

    // Trailing sharp page rip / whip swoosh
    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const src2 = ctx.createBufferSource();
      src2.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now + 0.045);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.16);
      bp.frequency.exponentialRampToValueAtTime(1100, now + 0.24);
      bp.Q.value = 1.2;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.001, now + 0.045);
      g2.gain.linearRampToValueAtTime(0.21, now + 0.068);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      src2.connect(bp);
      bp.connect(g2);
      g2.connect(out);
      this.trackSource(src2, bp, g2);
      src2.start(now + 0.045, Math.random() * 0.12, 0.215);
    }
  }

  /** Tense short glass-clink alert telegraphing Ali's 0.9s lane ambush */
  public playAmbushWarn(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(760, now);
    osc1.frequency.setValueAtTime(1040, now + 0.09);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.11, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc1.connect(g1);
    g1.connect(out);
    this.trackSource(osc1, g1);
    osc1.start(now);
    osc1.stop(now + 0.25);

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2150, now);
      osc2.frequency.exponentialRampToValueAtTime(1580, now + 0.22);
      g2.gain.setValueAtTime(0.055, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc2.connect(g2);
      g2.connect(out);
      this.trackSource(osc2, g2);
      osc2.start(now);
      osc2.stop(now + 0.24);
    }
  }

  public playSlash(): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.18);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSource(src, filter, gain);
    src.start(now);
    src.stop(now + 0.21);
  }

  public playSwipe(): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.swipeCooldown) return;
    this.swipeCooldown = now + 0.04;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.09);
    filter.Q.value = 2.0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSource(src, filter, gain);
    src.start(now);
    src.stop(now + 0.11);
  }

  public playJump(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    this.trackSource(osc, gain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSlide(): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSource(src, filter, gain);
    src.start(now);
    src.stop(now + 0.31);
  }

  public playFootstep(onMetal = false): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.footstepCooldown) return;
    this.footstepCooldown = now + 0.065;

    if (onMetal && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1100;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSource(src, filter, gain);
      src.start(now);
      src.stop(now + 0.05);
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = 95 + Math.random() * 28;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.045);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(out);
    this.trackSource(osc, gain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCoin(combo = 1): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.coinCooldown) return;
    this.coinCooldown = now + 0.035;

    const pitchShift = Math.min(combo, 12) * 35;
    const osc1 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880 + pitchShift, now);
    osc1.frequency.setValueAtTime(1320 + pitchShift * 1.2, now + 0.05);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc1.connect(gain);
    gain.connect(out);
    this.trackSource(osc1, gain);
    osc1.start(now);
    osc1.stop(now + 0.21);

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1760 + pitchShift, now + 0.05);
      gain2.gain.setValueAtTime(0.06, now + 0.05);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc2.connect(gain2);
      gain2.connect(out);
      this.trackSource(osc2, gain2);
      osc2.start(now + 0.05);
      osc2.stop(now + 0.2);
    }
  }

  public playBoost(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.34);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSource(osc, filter, gain);
    osc.start(now);
    osc.stop(now + 0.43);
  }

  public playNearMiss(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.nearMissCooldown) return;
    this.nearMissCooldown = now + 0.12;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSource(osc, filter, gain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playBusHorn(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (now < this.hornCooldown) return;
    this.hornCooldown = now + 1.4;

    const freqs = [233, 294];
    for (let i = 0; i < freqs.length; i++) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) break;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freqs[i], now);
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.04);
      gain.gain.setValueAtTime(0.075, now + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSource(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  }

  public playStumble(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(out);
    this.trackSource(osc, gain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playSignBreak(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const freqs = [640, 1080];
    for (let i = 0; i < freqs.length; i++) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) break;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.42, now + 0.22);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(out);
      this.trackSource(osc, gain);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    if (this.noiseBuffer && this.activeVoices < MAX_ACTIVE_VOICES) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSource(src, filter, gain);
      src.start(now);
      src.stop(now + 0.18);
    }
  }

  public playCrash(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    oscGain.gain.setValueAtTime(0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(oscGain);
    oscGain.connect(out);
    this.trackSource(osc, oscGain);
    osc.start(now);
    osc.stop(now + 0.46);

    if (this.noiseBuffer && this.activeVoices < MAX_ACTIVE_VOICES) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.38);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSource(src, filter, gain);
      src.start(now);
      src.stop(now + 0.42);
    }
  }

  public playVictory(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) break;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(out);
      this.trackSource(osc, gain);
      osc.start(t);
      osc.stop(t + 0.34);
    }
  }

  public playGlassPickup(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const ringFreqs = [1760, 2637, 3520];
    for (let i = 0; i < ringFreqs.length; i++) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) break;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(ringFreqs[i], now + i * 0.025);
      osc.frequency.exponentialRampToValueAtTime(ringFreqs[i] * 0.72, now + 0.55);
      gain.gain.setValueAtTime(0.08, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(out);
      this.trackSource(osc, gain);
      osc.start(now + i * 0.025);
      osc.stop(now + 0.62);
    }

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const bass = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bass.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.52);
      bass.frequency.setValueAtTime(165, now);
      bass.frequency.exponentialRampToValueAtTime(42, now + 0.52);
      bassGain.gain.setValueAtTime(0.18, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      bass.connect(filter);
      filter.connect(bassGain);
      bassGain.connect(out);
      this.trackSource(bass, filter, bassGain);
      bass.start(now);
      bass.stop(now + 0.58);
    }
  }

  public playGlassThrow(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(480, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.16);
      filter.Q.value = 1.5;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSource(src, filter, gain);
      src.start(now);
      src.stop(now + 0.24);
    }
    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(2100, now + 0.15);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(out);
      this.trackSource(osc, g);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  public playGlassShatter(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2100, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(out);
      this.trackSource(src, hp, gain);
      src.start(now);
      src.stop(now + 0.38);
    }

    const shardFreqs = [3120, 4180, 2680, 4640];
    for (let i = 0; i < shardFreqs.length; i++) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) break;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.028 + Math.random() * 0.02;
      osc.frequency.setValueAtTime(shardFreqs[i] + Math.random() * 320, t);
      osc.frequency.exponentialRampToValueAtTime(shardFreqs[i] * 0.85, t + 0.14);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      this.trackSource(osc, gain);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(140, now);
      punch.frequency.exponentialRampToValueAtTime(34, now + 0.22);
      pg.gain.setValueAtTime(0.26, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      punch.connect(pg);
      pg.connect(out);
      this.trackSource(punch, pg);
      punch.start(now);
      punch.stop(now + 0.26);
    }
  }

  public playBloodCollect(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(out);
    this.trackSource(osc, gain);
    osc.start(now);
    osc.stop(now + 0.2);

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(340, now);
      osc2.frequency.exponentialRampToValueAtTime(680, now + 0.13);
      gain2.gain.setValueAtTime(0.11, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc2.connect(gain2);
      gain2.connect(out);
      this.trackSource(osc2, gain2);
      osc2.start(now);
      osc2.stop(now + 0.2);
    }
  }

  /** Dramatic Moroccan alley turn whoosh + low brass pulse */
  public playAlleyCue(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(2100, now + 0.18);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.36);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      this.trackSource(src, bp, g);
      src.start(now, 0, 0.4);
    }

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.34);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      this.trackSource(osc, lp, g);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  /** Crisp parkour vault/wallrun/slide whoosh + triumphant chime */
  public playParkourMove(streak = 1): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, now);
      bp.frequency.exponentialRampToValueAtTime(3100, now + 0.14);
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      this.trackSource(src, bp, g);
      src.start(now, 0, 0.2);
    }

    if (this.activeVoices < MAX_ACTIVE_VOICES) {
      const base = 440 + Math.min(streak, 6) * 58;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.12);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(out);
      this.trackSource(osc, g);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  }

  /** Short dull bump when missing a parkour move */
  public playParkourMiss(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(out);
    this.trackSource(osc, g);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public dispose(): void {
    this.activeVoices = 0;
    this.noiseBuffer = null;
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch { /* noop */ }
      this.masterGain = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
