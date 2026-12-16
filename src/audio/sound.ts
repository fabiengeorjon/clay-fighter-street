/**
 * Procedural WebAudio synthesizer for tactile claymation impacts & arcade fighting cues.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayed = new Map<string, number>();

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  play(name: string) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const prev = this.lastPlayed.get(name) ?? 0;
    if (now - prev < 0.045) return; // Rate-limit rapid one-shots
    this.lastPlayed.set(name, now);

    switch (name) {
      case 'whoosh':
        this.noiseBurst(0.09, 900, 320, 0.14);
        break;
      case 'jump':
        this.toneSweep(190, 440, 0.12, 'triangle', 0.16);
        break;
      case 'land':
        this.toneSweep(120, 45, 0.1, 'sine', 0.18);
        break;
      case 'hit_light':
        this.toneSweep(240, 68, 0.1, 'square', 0.22);
        this.noiseBurst(0.07, 1400, 400, 0.22);
        break;
      case 'hit_heavy':
        this.toneSweep(190, 42, 0.18, 'sawtooth', 0.3);
        this.noiseBurst(0.14, 1100, 220, 0.28);
        break;
      case 'super_hit':
        this.toneSweep(480, 55, 0.32, 'sawtooth', 0.34);
        this.noiseBurst(0.24, 1800, 200, 0.3);
        break;
      case 'block':
        this.toneSweep(760, 480, 0.09, 'triangle', 0.22);
        this.noiseBurst(0.05, 2200, 1200, 0.12);
        break;
      case 'electric':
      case 'shock_hit':
        this.noiseBurst(0.22, 3200, 900, 0.24);
        this.toneSweep(580, 140, 0.22, 'sawtooth', 0.2);
        break;
      case 'kikoken':
        this.toneSweep(320, 880, 0.18, 'sine', 0.22);
        this.noiseBurst(0.16, 1600, 600, 0.14);
        break;
      case 'roll':
        this.toneSweep(140, 260, 0.24, 'sawtooth', 0.18);
        this.noiseBurst(0.2, 650, 250, 0.16);
        break;
      case 'spin':
      case 'rapid':
        this.noiseBurst(0.18, 1500, 500, 0.18);
        this.toneSweep(320, 520, 0.14, 'triangle', 0.14);
        break;
      case 'super':
        this.toneSweep(880, 220, 0.42, 'sine', 0.28);
        this.toneSweep(110, 48, 0.48, 'sawtooth', 0.3);
        break;
      case 'round':
        this.toneSweep(330, 440, 0.2, 'triangle', 0.22);
        break;
      case 'fight':
        this.toneSweep(440, 660, 0.22, 'sawtooth', 0.24);
        break;
      case 'ko':
        this.toneSweep(280, 42, 0.65, 'sawtooth', 0.36);
        this.noiseBurst(0.35, 1200, 180, 0.3);
        break;
      case 'win':
        this.toneSweep(440, 554, 0.15, 'triangle', 0.2);
        setTimeout(() => this.toneSweep(554, 659, 0.22, 'triangle', 0.22), 140);
        setTimeout(() => this.toneSweep(659, 880, 0.36, 'triangle', 0.24), 290);
        break;
    }
  }

  private toneSweep(f0: number, f1: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noiseBurst(dur: number, fStart: number, fEnd: number, vol: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(fStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), now + dur);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }
}
