// Tiny WebAudio synth: every sound is generated, no asset files.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('wh_muted') === '1';
    this.music = null;
    this.intensity = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp).connect(this.ctx.destination);
    // shared noise buffer
    const len = this.ctx.sampleRate * 1.0;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startMusic();
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('wh_muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }

  tone({ f = 440, f2 = null, type = 'sine', dur = 0.12, vol = 0.3, attack = 0.005, delay = 0, q = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noiseHit({ dur = 0.15, vol = 0.3, freq = 1200, freq2 = null, type = 'bandpass', delay = 0, q = 1 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const fl = this.ctx.createBiquadFilter();
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(freq, t);
    if (freq2) fl.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(this.master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  // pitch climbs with combo: the core "one more" dopamine hook
  kill(combo = 0) {
    const step = Math.min(combo, 24);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semis = scale[step % scale.length] + 12 * Math.floor(step / scale.length);
    const f = 520 * Math.pow(2, semis / 12);
    this.tone({ f, f2: f * 1.5, type: 'triangle', dur: 0.14, vol: 0.22 });
    this.tone({ f: f * 2, type: 'sine', dur: 0.08, vol: 0.08, delay: 0.02 });
    this.noiseHit({ dur: 0.08, vol: 0.12, freq: 4000, type: 'highpass' });
  }
  crack() { this.tone({ f: 300, f2: 180, type: 'square', dur: 0.09, vol: 0.12 }); this.noiseHit({ dur: 0.1, vol: 0.2, freq: 2500 }); }
  swipe() { this.noiseHit({ dur: 0.12, vol: 0.06, freq: 900, freq2: 3500, q: 2 }); }
  bonk() { this.tone({ f: 220, f2: 110, type: 'square', dur: 0.18, vol: 0.18 }); this.tone({ f: 233, f2: 116, type: 'square', dur: 0.18, vol: 0.1 }); }
  damage() {
    this.tone({ f: 120, f2: 40, type: 'sawtooth', dur: 0.35, vol: 0.3 });
    this.noiseHit({ dur: 0.3, vol: 0.35, freq: 600, freq2: 120, type: 'lowpass' });
  }
  shieldBlock() { this.tone({ f: 900, f2: 1400, type: 'sine', dur: 0.2, vol: 0.18 }); this.tone({ f: 1350, type: 'sine', dur: 0.25, vol: 0.08, delay: 0.04 }); }
  ready() { [0, 4, 7, 12].forEach((s, i) => this.tone({ f: 440 * Math.pow(2, s / 12), type: 'triangle', dur: 0.18, vol: 0.14, delay: i * 0.06 })); }
  emp() {
    this.tone({ f: 80, f2: 30, type: 'sine', dur: 0.9, vol: 0.5, attack: 0.01 });
    this.tone({ f: 1800, f2: 60, type: 'sawtooth', dur: 0.6, vol: 0.12 });
    this.noiseHit({ dur: 0.8, vol: 0.4, freq: 3000, freq2: 100, type: 'lowpass' });
  }
  serverDown() {
    this.noiseHit({ dur: 1.2, vol: 0.45, freq: 1500, freq2: 60, type: 'lowpass' });
    this.tone({ f: 200, f2: 25, type: 'sawtooth', dur: 1.0, vol: 0.25 });
  }
  waveClear() { [0, 4, 7, 11, 14, 19].forEach((s, i) => this.tone({ f: 392 * Math.pow(2, s / 12), type: 'triangle', dur: 0.35, vol: 0.16, delay: i * 0.08 })); }
  card() { this.tone({ f: 1046, type: 'sine', dur: 0.12, vol: 0.18 }); this.tone({ f: 1568, type: 'sine', dur: 0.2, vol: 0.14, delay: 0.1 }); }
  correct() { [0, 7, 12].forEach((s, i) => this.tone({ f: 660 * Math.pow(2, s / 12), type: 'triangle', dur: 0.2, vol: 0.18, delay: i * 0.07 })); }
  wrong() { this.tone({ f: 300, f2: 150, type: 'sawtooth', dur: 0.4, vol: 0.2 }); this.tone({ f: 285, f2: 140, type: 'sawtooth', dur: 0.4, vol: 0.15 }); }
  pick() { this.tone({ f: 880, f2: 1760, type: 'triangle', dur: 0.15, vol: 0.18 }); }
  zap() { this.tone({ f: 2400, f2: 600, type: 'square', dur: 0.08, vol: 0.07 }); }
  gameOver() { [12, 7, 3, 0].forEach((s, i) => this.tone({ f: 220 * Math.pow(2, s / 12), type: 'triangle', dur: 0.5, vol: 0.18, delay: i * 0.18 })); }


  overdrive() {
    this.tone({ f: 220, f2: 1760, type: 'sawtooth', dur: 0.6, vol: 0.14 });
    [0, 4, 7, 12, 16, 19, 24].forEach((st, i) => this.tone({ f: 523 * Math.pow(2, st / 12), type: 'square', dur: 0.12, vol: 0.07, delay: 0.3 + i * 0.045 }));
  }
  loot() { [0, 7, 12, 16, 19].forEach((st, i) => this.tone({ f: 784 * Math.pow(2, st / 12), type: 'triangle', dur: 0.16, vol: 0.14, delay: i * 0.04 })); }
  clutch() { this.tone({ f: 1400, f2: 2800, type: 'sine', dur: 0.15, vol: 0.12 }); }
  chain() { this.noiseHit({ dur: 0.12, vol: 0.18, freq: 5000, type: 'highpass' }); this.tone({ f: 1800, f2: 400, type: 'square', dur: 0.1, vol: 0.06 }); }
  taunt() { this.tone({ f: 180, f2: 140, type: 'square', dur: 0.08, vol: 0.05 }); this.tone({ f: 160, f2: 120, type: 'square', dur: 0.08, vol: 0.05, delay: 0.09 }); }
  boss() {
    this.tone({ f: 55, f2: 40, type: 'sawtooth', dur: 1.6, vol: 0.35, attack: 0.2 });
    this.tone({ f: 58, f2: 41, type: 'sawtooth', dur: 1.6, vol: 0.25, attack: 0.2 });
    this.noiseHit({ dur: 1.4, vol: 0.25, freq: 300, freq2: 2000, type: 'bandpass', q: 3 });
  }

  // Ambient pulse: a bass + hat sequencer whose density follows intensity.
  startMusic() {
    const ctx = this.ctx;
    const bpm = 112, step = 60 / bpm / 4;
    let next = ctx.currentTime + 0.1, i = 0;
    const bass = [0, 0, 7, 0, 3, 0, 10, 5];
    const tick = () => {
      while (next < ctx.currentTime + 0.25) {
        const lvl = this.intensity;
        if (i % 4 === 0) {
          const n = bass[(i / 4) % bass.length];
          this.musicNote(55 * Math.pow(2, n / 12), next, step * 3.5, 0.10 + lvl * 0.06);
        }
        if (lvl > 0.15 && i % 2 === 1) this.musicHat(next, 0.02 + lvl * 0.03);
        if (lvl > 0.55 && i % 8 === 4) this.musicHat(next, 0.05, 1800);
        next += step; i++;
      }
    };
    this.music = setInterval(tick, 60);
  }
  musicNote(f, t, dur, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), fl = this.ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(160, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl).connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  musicHat(t, vol, freq = 8000) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const fl = this.ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(fl).connect(g).connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
  }
}
