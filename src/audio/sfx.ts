class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio errors
    }
  }

  public playBuy(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 659.25);
  }

  public playUpgrade(): void {
    this.playTone(523.25, 0.18, 'triangle', 0.09);
    setTimeout(() => this.playTone(659.25, 0.2, 'triangle', 0.09), 70);
    setTimeout(() => this.playTone(783.99, 0.28, 'sine', 0.1), 140);
  }

  public playPlace(): void {
    this.playTone(180, 0.09, 'sine', 0.07, 110);
  }

  public playCombatStart(): void {
    this.playTone(220, 0.25, 'sawtooth', 0.06, 330);
    setTimeout(() => this.playTone(330, 0.3, 'triangle', 0.07), 120);
  }

  public playHit(): void {
    this.playTone(150, 0.06, 'square', 0.025, 80);
  }

  public playVictory(): void {
    this.playTone(440, 0.2, 'triangle', 0.08);
    setTimeout(() => this.playTone(554.37, 0.2, 'triangle', 0.08), 110);
    setTimeout(() => this.playTone(659.25, 0.35, 'triangle', 0.09), 220);
  }
}

export const sfx = new SoundEffects();
