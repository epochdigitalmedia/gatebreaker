// Procedural Web Audio sound engine (zero external audio files)
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.musicPlaying = false;
    this.musicIntense = false;
    this._musicStep = 0;
    this._musicTimer = null;
    this.lastShot = 0;
    this.lastHit = 0;
    this.lastTick = 0;
    this.lastWood = 0;
    this.lastCoin = 0;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playShoot(weaponId) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const minGap = weaponId === 'minigun' ? 0.042 : 0.058;
    if (now - this.lastShot < minGap) return;
    this.lastShot = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (weaponId === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (weaponId === 'shotgun' || weaponId === 'cannon') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(230, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.125);
    } else if (weaponId === 'rocket') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.155);
    } else if (weaponId === 'plasma' || weaponId === 'dirtbike') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.075);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.085);
    } else {
      osc.type = 'square';
      const base = weaponId === 'minigun' ? 460 : 370;
      osc.frequency.setValueAtTime(base + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.065);
    }
  }

  playWoodHit() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWood < 0.045) return;
    this.lastWood = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playHit() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHit < 0.038) return;
    this.lastHit = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210 + Math.random() * 70, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.042);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playGateTick(positive) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTick < 0.035) return;
    this.lastTick = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(positive ? 780 : 510, now);
    osc.frequency.exponentialRampToValueAtTime(positive ? 1020 : 650, now + 0.04);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playGateFlip() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.038;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playGatePass(good) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = good ? [440, 660, 880] : [250, 170, 105];
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = good ? 'triangle' : 'sawtooth';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playPowerup() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [587.3, 880, 1174.6, 1480].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playExplosion(big = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = big ? 0.48 : 0.22;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 440 : 740, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.24 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playSquadLoss() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.13);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playWarning() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.07);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playArmorClink() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHit < 0.055) return;
    this.lastHit = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.045);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playCoin() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCoin < 0.055) return;
    this.lastCoin = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, now);
    osc.frequency.setValueAtTime(1567.98, now + 0.045);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playUpgrade() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.042;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  // Procedural 128 BPM arcade synth action groove (zero audio downloads!)
  startMusic() {
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    const bassNormal = [110, 0, 110, 130.8, 146.8, 0, 130.8, 110, 98, 0, 98, 110, 130.8, 0, 146.8, 164.8];
    const bassBoss   = [110, 110, 130.8, 110, 146.8, 110, 164.8, 146.8, 98, 98, 110, 98, 130.8, 146.8, 164.8, 196];
    const leadArp    = [440, 0, 523.25, 0, 659.25, 0, 587.33, 523.25, 392, 0, 440, 0, 523.25, 0, 659.25, 0];

    this._musicTimer = setInterval(() => {
      if (this.muted || this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this._musicStep++ % 16;
      const seq = this.musicIntense ? bassBoss : bassNormal;

      // Punchy kick on beats 0, 4, 8, 12
      if (step % 4 === 0) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(125, now);
        kick.frequency.exponentialRampToValueAtTime(38, now + 0.09);
        kg.gain.setValueAtTime(0.11, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        kick.connect(kg);
        kg.connect(this.ctx.destination);
        kick.start(now);
        kick.stop(now + 0.11);
      }

      // Crisp off-beat hi-hat tick
      if (step % 2 === 1) {
        const hat = this.ctx.createOscillator();
        const hg = this.ctx.createGain();
        hat.type = 'square';
        hat.frequency.setValueAtTime(step % 4 === 3 ? 6200 : 4800, now);
        hg.gain.setValueAtTime(0.014, now);
        hg.gain.exponentialRampToValueAtTime(0.0005, now + 0.025);
        hat.connect(hg);
        hg.connect(this.ctx.destination);
        hat.start(now);
        hat.stop(now + 0.028);
      }

      // Driving filtered synth bassline
      const freq = seq[step];
      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(this.musicIntense ? 950 : 620, now);
        g.gain.setValueAtTime(0.042, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      }

      // Subtle arcade lead arp during Boss / Siege!
      if (this.musicIntense && leadArp[step] > 0) {
        const l = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        l.type = 'triangle';
        l.frequency.setValueAtTime(leadArp[step], now);
        lg.gain.setValueAtTime(0.026, now);
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        l.connect(lg);
        lg.connect(this.ctx.destination);
        l.start(now);
        l.stop(now + 0.11);
      }
    }, 117); // ~128 BPM 16th-note pulse
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
