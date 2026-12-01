// AudioManager: sonido procedural con WebAudio (público, golpeos, silbato, gol, postes).
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private excite = 0;
  volume = 0.7;

  /** Debe llamarse tras un gesto del usuario. */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 3;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02; // ruido marrón
        d[i] = last * 3.5 + w * 0.15;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  startCrowd() {
    const c = this.ctx;
    if (!c || !this.master || !this.noise || this.crowdGain) return;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.6;
    this.crowdGain = c.createGain();
    this.crowdGain.gain.value = 0.18;
    src.connect(bp).connect(this.crowdGain).connect(this.master);
    src.start();
  }
  stopCrowd() {
    if (this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.3);
      const g = this.crowdGain;
      setTimeout(() => g.disconnect(), 1500);
      this.crowdGain = null;
    }
  }

  /** Emoción del público (0..1) según peligro de la jugada. */
  setExcitement(x: number) {
    this.excite += (x - this.excite) * 0.05;
    if (this.crowdGain && this.ctx) this.crowdGain.gain.setTargetAtTime(0.14 + this.excite * 0.35, this.ctx.currentTime, 0.25);
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  kick(power: number, header = false) {
    const c = this.ctx;
    if (!c || !this.master) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(header ? 180 : 120 + power * 40, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = c.createGain();
    this.env(g, t, 0.004, 0.25 + power * 0.5, 0.14);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.2);
    if (this.noise) {
      const n = c.createBufferSource();
      n.buffer = this.noise;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500;
      const ng = c.createGain();
      this.env(ng, t, 0.002, 0.15 + power * 0.25, 0.06);
      n.connect(hp).connect(ng).connect(this.master);
      n.start(t, Math.random() * 2);
      n.stop(t + 0.1);
    }
  }

  whistle(n: number) {
    const c = this.ctx;
    if (!c || !this.master) return;
    const lens = n === 3 ? [0.25, 0.25, 0.9] : n === 2 ? [0.3, 0.8] : [0.35];
    let t = c.currentTime + 0.02;
    for (const len of lens) {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = 2900;
      const lfo = c.createOscillator();
      lfo.frequency.value = 32;
      const lg = c.createGain();
      lg.gain.value = 140;
      lfo.connect(lg).connect(o.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      g.gain.setValueAtTime(0.16, t + len - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(this.master);
      o.start(t);
      lfo.start(t);
      o.stop(t + len + 0.05);
      lfo.stop(t + len + 0.05);
      t += len + 0.12;
    }
  }

  roar(strength = 1) {
    const c = this.ctx;
    if (!c || !this.master || !this.noise) return;
    const t = c.currentTime;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.75 * strength, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
    n.connect(bp).connect(g).connect(this.master);
    n.start(t);
    n.stop(t + 5.2);
  }

  groan() {
    const c = this.ctx;
    if (!c || !this.master || !this.noise) return;
    const t = c.currentTime;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(300, t + 1.2);
    const g = c.createGain();
    this.env(g, t, 0.15, 0.35, 1.2);
    n.connect(lp).connect(g).connect(this.master);
    n.start(t, 0.5);
    n.stop(t + 1.5);
  }

  post() {
    const c = this.ctx;
    if (!c || !this.master) return;
    const t = c.currentTime;
    for (const f of [1250, 2730, 4100]) {
      const o = c.createOscillator();
      o.frequency.value = f;
      const g = c.createGain();
      this.env(g, t, 0.002, 0.12, 0.6);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.7);
    }
    this.groan();
  }

  net() {
    const c = this.ctx;
    if (!c || !this.master || !this.noise) return;
    const t = c.currentTime;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500;
    const g = c.createGain();
    this.env(g, t, 0.01, 0.2, 0.3);
    n.connect(bp).connect(g).connect(this.master);
    n.start(t, 1);
    n.stop(t + 0.4);
  }

  click() {
    const c = this.ctx;
    if (!c || !this.master) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.value = 880;
    const g = c.createGain();
    this.env(g, t, 0.002, 0.04, 0.05);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.08);
  }
}

export const audio = new AudioManager();
