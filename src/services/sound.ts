// Web Audio API synthesizer for 3D quill writing, paper folding, iconic "Ho Ho Ho!" Santa laugh + Jingle Bells music, gift thud, and unwrap chimes

class FestiveSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sleighInterval: ReturnType<typeof setInterval> | null = null;
  private melodyTimeouts: Array<ReturnType<typeof setTimeout>> = [];

  constructor() {
    try {
      const saved = localStorage.getItem('santa_ai_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage issues
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem('santa_ai_muted', String(val));
    } catch {
      // ignore
    }
    if (val) {
      this.stopSleighBells();
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Soft tactile typewriter / quill scribble tick when typing on the 3D letter
  public playQuillTick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620 + Math.random() * 180, now);
    gain.gain.setValueAtTime(0.015, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  // Crisp paper folding & wax seal stamp sound when the letter folds and flies into the Santa Sock
  public playLetterFoldAndFly(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.22, 0.45].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240 + idx * 110, now + offset);
      osc.frequency.exponentialRampToValueAtTime(520 + idx * 160, now + offset + 0.16);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.05, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  // Plays a single metallic sleigh bell jingle cluster
  public playBellJingle(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [2637, 3136, 3951, 4698];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (idx % 2 === 0 ? 12 : -9), now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.025 / (idx + 1), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22 + idx * 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28 + idx * 0.03);
    });
  }

  /**
   * Synthesizes Santa's iconic deep "HO! HO! HO!" belly laugh + festive Jingle Bells Santa melody
   * when Santa peeks through the window and takes the letter from the sock.
   */
  public playSantaHoHoHoAndMusic(): void {
    this.stopSleighBells();
    if (this.muted) return;

    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Acoustic Formant-Synthesized Deep Baritone "HO! HO! HO!" (3 hearty syllables)
    const hoOffsets = [0.02, 0.34, 0.68];
    const hoBasePitches = [132, 124, 116];

    hoOffsets.forEach((offset, idx) => {
      const t0 = now + offset;
      const baseFreq = hoBasePitches[idx];

      // Vocal fold sawtooth oscillator + sub-octave chest resonance
      const vocalOsc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      vocalOsc.type = 'sawtooth';
      subOsc.type = 'triangle';

      vocalOsc.frequency.setValueAtTime(baseFreq * 1.12, t0);
      vocalOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, t0 + 0.24);

      subOsc.frequency.setValueAtTime(baseFreq * 0.56, t0);
      subOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.39, t0 + 0.24);

      // "O" Vowel Formant Filters (F1 ~ 460 Hz, F2 ~ 860 Hz)
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(460, t0);
      f1.Q.setValueAtTime(4.5, t0);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(860, t0);
      f2.Q.setValueAtTime(5.0, t0);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0.001, t0);
      voiceGain.gain.linearRampToValueAtTime(0.22, t0 + 0.035);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);

      vocalOsc.connect(f1);
      vocalOsc.connect(f2);
      subOsc.connect(f1);
      f1.connect(voiceGain);
      f2.connect(voiceGain);
      voiceGain.connect(ctx.destination);

      vocalOsc.start(t0);
      subOsc.start(t0);
      vocalOsc.stop(t0 + 0.27);
      subOsc.stop(t0 + 0.27);
    });

    // Layer native Web Speech API "Ho, ho, ho!" if available in the browser
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('Ho, ho, ho!');
        utter.pitch = 0.45;
        utter.rate = 0.85;
        utter.volume = 0.9;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore if blocked by browser policy
      }
    }

    // 2. Iconic Festive Santa Melody ("Jingle Bells" Chorus on Celesta Chime + Warm Brass)
    // E5 E5 E5 — E5 E5 E5 — E5 G5 C5 D5 E5 — F5 F5 F5 F5 F5 E5 E5 E5 E5 D5 D5 E5 D5 G5
    const melodyNotes: Array<{ freq: number; bass?: number; delayMs: number; dur: number }> = [
      // "Jin-gle bells,"
      { freq: 659.25, bass: 261.63, delayMs: 250, dur: 0.2 },
      { freq: 659.25, delayMs: 470, dur: 0.2 },
      { freq: 659.25, bass: 196.0, delayMs: 690, dur: 0.42 },
      // "Jin-gle bells,"
      { freq: 659.25, bass: 261.63, delayMs: 1150, dur: 0.2 },
      { freq: 659.25, delayMs: 1370, dur: 0.2 },
      { freq: 659.25, bass: 196.0, delayMs: 1590, dur: 0.42 },
      // "Jin-gle all the way!"
      { freq: 659.25, bass: 261.63, delayMs: 2050, dur: 0.2 },
      { freq: 783.99, delayMs: 2270, dur: 0.2 },
      { freq: 523.25, bass: 196.0, delayMs: 2490, dur: 0.3 },
      { freq: 587.33, delayMs: 2800, dur: 0.16 },
      { freq: 659.25, bass: 261.63, delayMs: 2980, dur: 0.65 },
      // "Oh what fun it is to ride..."
      { freq: 698.46, bass: 349.23, delayMs: 3680, dur: 0.2 },
      { freq: 698.46, delayMs: 3900, dur: 0.2 },
      { freq: 698.46, bass: 349.23, delayMs: 4120, dur: 0.28 },
      { freq: 698.46, delayMs: 4420, dur: 0.16 },
      { freq: 659.25, bass: 261.63, delayMs: 4620, dur: 0.2 },
      { freq: 659.25, delayMs: 4840, dur: 0.2 },
      { freq: 587.33, bass: 293.66, delayMs: 5060, dur: 0.22 },
      { freq: 587.33, delayMs: 5300, dur: 0.22 },
      { freq: 659.25, delayMs: 5540, dur: 0.22 },
      { freq: 587.33, bass: 196.0, delayMs: 5780, dur: 0.38 },
      { freq: 783.99, bass: 261.63, delayMs: 6200, dur: 0.55 },
    ];

    melodyNotes.forEach((n) => {
      const timer = setTimeout(() => {
        if (this.muted) return;
        const audioCtx = this.getContext();
        if (!audioCtx) return;
        const t = audioCtx.currentTime;

        // Lead Celesta / Music Box Chime
        const lead = audioCtx.createOscillator();
        const leadGain = audioCtx.createGain();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(n.freq, t);
        leadGain.gain.setValueAtTime(0.001, t);
        leadGain.gain.exponentialRampToValueAtTime(0.075, t + 0.015);
        leadGain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur + 0.08);
        lead.connect(leadGain);
        leadGain.connect(audioCtx.destination);
        lead.start(t);
        lead.stop(t + n.dur + 0.1);

        // Sparkle overtone
        const overtone = audioCtx.createOscillator();
        const overGain = audioCtx.createGain();
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(n.freq * 2, t);
        overGain.gain.setValueAtTime(0.001, t);
        overGain.gain.exponentialRampToValueAtTime(0.022, t + 0.01);
        overGain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur * 0.7);
        overtone.connect(overGain);
        overGain.connect(audioCtx.destination);
        overtone.start(t);
        overtone.stop(t + n.dur);

        // Warm Bass Harmony Note
        if (n.bass) {
          const bass = audioCtx.createOscillator();
          const bassGain = audioCtx.createGain();
          bass.type = 'sine';
          bass.frequency.setValueAtTime(n.bass, t);
          bassGain.gain.setValueAtTime(0.001, t);
          bassGain.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
          bassGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
          bass.connect(bassGain);
          bassGain.connect(audioCtx.destination);
          bass.start(t);
          bass.stop(t + 0.45);
        }
      }, n.delayMs);

      this.melodyTimeouts.push(timer);
    });

    // 3. Background Sleigh Bell Rhythm
    this.playBellJingle();
    this.sleighInterval = setInterval(() => {
      if (this.muted) return;
      this.playBellJingle();
    }, 440);
  }

  // Backward-compatible alias that triggers Santa's iconic Ho Ho Ho + festive music
  public startSleighBells(): void {
    this.playSantaHoHoHoAndMusic();
  }

  public stopSleighBells(): void {
    if (this.sleighInterval) {
      clearInterval(this.sleighInterval);
      this.sleighInterval = null;
    }
    if (this.melodyTimeouts.length > 0) {
      this.melodyTimeouts.forEach((t) => clearTimeout(t));
      this.melodyTimeouts = [];
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  // Warm thud + magical sparkle when the 3D gift box pops up
  public playGiftLandOnTable(): void {
    this.stopSleighBells();
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    thudGain.gain.setValueAtTime(0.12, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.22);

    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.12 + i * 0.1);
      gain.gain.setValueAtTime(0.06, now + 0.12 + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55 + i * 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.12 + i * 0.1);
      osc.stop(now + 0.6 + i * 0.1);
    });
  }

  // Celebratory ascending chime arpeggio when the user unwraps the 3D gift on the table
  public playGiftUnwrapChime(): void {
    this.stopSleighBells();
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];

    notes.forEach((freq, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.085, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }
}

export const soundEngine = new FestiveSoundEngine();
