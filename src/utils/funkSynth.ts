// Lightweight Web Audio API Lo-Fi Funk Groove synthesizer for study sessions

class FunkGrooveEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private volume = 0.35;
  private playing = false;

  public isPlaying(): boolean {
    return this.playing;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public start() {
    if (this.playing) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    this.playing = true;
    this.step = 0;

    // 100 BPM -> 16th note = 150 ms
    const stepMs = 150;
    this.tick();
    this.timerId = window.setInterval(() => this.tick(), stepMs);
  }

  public stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private tick() {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const now = this.ctx.currentTime;
    const s = this.step % 16;

    // Funk drum pattern (Kick on 0, 6, 10; Snare on 4, 12; Closed hat on even steps)
    if (s === 0 || s === 6 || s === 10) {
      this.playKick(now);
    }
    if (s === 4 || s === 12) {
      this.playSnare(now);
    }
    if (s % 2 === 0) {
      this.playHat(now, s % 4 === 2 ? 0.08 : 0.04);
    }

    // Slap-style muted funk bass (Am7 -> D9 feel over 32 steps)
    const bar = Math.floor(this.step / 16) % 2;
    const bassFreqsBar0: Record<number, number> = {
      0: 110.0, // A2
      3: 130.81, // C3
      6: 146.83, // D3
      7: 164.81, // E3
      10: 110.0, // A2
      14: 98.0, // G2
    };
    const bassFreqsBar1: Record<number, number> = {
      0: 146.83, // D3
      3: 164.81, // E3
      6: 196.0, // G3
      10: 146.83, // D3
      12: 130.81, // C3
      14: 110.0, // A2
    };
    const freq = bar === 0 ? bassFreqsBar0[s] : bassFreqsBar1[s];
    if (freq) {
      this.playBass(now, freq);
    }

    // Warm electric-piano chord stabs on syncopated funk beats
    if (s === 2 || s === 9 || s === 14) {
      const chord =
        bar === 0
          ? [220.0, 261.63, 329.63, 392.0] // Am7
          : [293.66, 369.99, 440.0, 523.25]; // D9-ish
      this.playChord(now, chord, s === 9 ? 0.12 : 0.08);
    }

    this.step = (this.step + 1) % 32;
  }

  private playKick(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playSnare(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 0.09;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  private playHat(time: number, level: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 0.03;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  private playBass(time: number, freq: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + 0.14);

    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playChord(time: number, freqs: number[], duration: number) {
    if (!this.ctx || !this.masterGain) return;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.055, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }
}

export const funkEngine = new FunkGrooveEngine();
