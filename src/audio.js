'use strict';

(function (VC) {
  // 100% Procedural Web Audio Synthesizer — zero audio files!
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.volume = 0.6;
      this.musicEnabled = true;
      this.noiseBuffer = null;
      this.musicTimer = 0;
      this.nextNoteIn = 3.5;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Pre-generate 1s white noise buffer for footsteps, digging, splashes, explosions
      const sampleRate = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) data[i] = Math.random() * 2 - 1;
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = !!enabled;
    }

    _playNoise(duration, filterFreq, filterType, gainPeak, q = 1.2) {
      if (!this.ctx || !this.noiseBuffer || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.value = q;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 0.4, duration + 0.02);
    }

    _playTone(freqStart, freqEnd, duration, type, gainPeak) {
      if (!this.ctx || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playStep(mat = 'grass') {
      const jitter = 0.85 + Math.random() * 0.3;
      if (mat === 'water') {
        this._playNoise(0.14, 700 * jitter, 'bandpass', 0.14, 1.5);
      } else if (mat === 'stone') {
        this._playNoise(0.06, 1200 * jitter, 'bandpass', 0.12, 2.2);
        this._playTone(170 * jitter, 110, 0.05, 'triangle', 0.08);
      } else if (mat === 'wood') {
        this._playTone(150 * jitter, 90, 0.07, 'triangle', 0.14);
        this._playNoise(0.05, 550 * jitter, 'lowpass', 0.07);
      } else if (mat === 'sand') {
        this._playNoise(0.09, 2400 * jitter, 'highpass', 0.08);
      } else {
        this._playNoise(0.08, 900 * jitter, 'bandpass', 0.1, 1.0);
      }
    }

    playBreak(mat = 'stone') {
      const j = 0.85 + Math.random() * 0.3;
      if (mat === 'glass') {
        this._playNoise(0.18, 3600 * j, 'highpass', 0.25);
        this._playTone(1900 * j, 820, 0.12, 'sine', 0.15);
      } else if (mat === 'wood') {
        this._playTone(190 * j, 85, 0.12, 'square', 0.13);
        this._playNoise(0.1, 650 * j, 'bandpass', 0.18);
      } else if (mat === 'grass' || mat === 'dirt' || mat === 'sand') {
        this._playNoise(0.13, 750 * j, 'bandpass', 0.22);
        this._playTone(120 * j, 60, 0.09, 'triangle', 0.12);
      } else {
        this._playNoise(0.12, 1300 * j, 'bandpass', 0.22, 1.8);
        this._playTone(230 * j, 95, 0.1, 'triangle', 0.16);
      }
    }

    playPlace(mat = 'stone') {
      const j = 0.9 + Math.random() * 0.2;
      if (mat === 'wood') {
        this._playTone(240 * j, 160, 0.08, 'triangle', 0.16);
      } else if (mat === 'grass' || mat === 'dirt') {
        this._playNoise(0.08, 650 * j, 'lowpass', 0.16);
      } else {
        this._playTone(280 * j, 190, 0.07, 'triangle', 0.15);
        this._playNoise(0.05, 1500 * j, 'bandpass', 0.1);
      }
    }

    playHit() {
      this._playNoise(0.06, 1100, 'bandpass', 0.12);
      this._playTone(155, 95, 0.05, 'triangle', 0.09);
    }

    playSplash() {
      this._playNoise(0.35, 900, 'bandpass', 0.26, 0.9);
      this._playNoise(0.22, 2200, 'highpass', 0.1);
    }

    playHurt() {
      this._playTone(170, 58, 0.2, 'sawtooth', 0.22);
      this._playNoise(0.14, 500, 'lowpass', 0.2);
    }

    playEat() {
      this._playNoise(0.08, 1200, 'bandpass', 0.16, 1.5);
      setTimeout(() => this._playNoise(0.08, 1500, 'bandpass', 0.16, 1.5), 90);
    }

    playExplosion() {
      this._playNoise(0.75, 220, 'lowpass', 0.55, 0.7);
      this._playTone(95, 24, 0.55, 'sawtooth', 0.35);
    }

    playClick() {
      this._playTone(620, 480, 0.035, 'square', 0.07);
    }

    // Gentle C418-inspired ambient pentatonic piano chords
    updateAmbient(dt, isPlaying) {
      if (!isPlaying || !this.musicEnabled || !this.ctx || this.volume <= 0.01) return;
      this.musicTimer += dt;
      if (this.musicTimer < this.nextNoteIn) return;
      this.musicTimer = 0;
      this.nextNoteIn = 2.8 + Math.random() * 4.5;

      // C major / A minor calm pentatonic frequencies
      const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
      const root = scale[(Math.random() * scale.length) | 0];
      const now = this.ctx.currentTime;
      const playPianoNote = (freq, delay, vol) => {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.frequency.value = freq;
        osc2.frequency.value = freq * 2;

        const g = this.ctx.createGain();
        const g2 = this.ctx.createGain();
        g2.gain.value = 0.18;

        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 3.4);

        osc.connect(g);
        osc2.connect(g2);
        g2.connect(g);
        g.connect(this.masterGain);

        osc.start(now + delay);
        osc2.start(now + delay);
        osc.stop(now + delay + 3.5);
        osc2.stop(now + delay + 3.5);
      };

      playPianoNote(root, 0, 0.055);
      if (Math.random() < 0.65) {
        const fifth = scale[(scale.indexOf(root) + 2) % scale.length];
        playPianoNote(fifth * 0.5, 0.45, 0.038);
      }
    }

    _connectPanned(node, pan = 0) {
      if (this.ctx && typeof this.ctx.createStereoPanner === 'function' && pan !== 0) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        node.connect(panner);
        panner.connect(this.masterGain);
        return;
      }
      node.connect(this.masterGain);
    }

    playFlashlightClick() {
      this._playTone(1350, 720, 0.03, 'square', 0.08);
      this._playNoise(0.025, 3200, 'highpass', 0.09);
    }

    playHeartbeat(intensity = 0.5) {
      if (!this.ctx || this.volume <= 0.001) return;
      const vol = 0.14 + intensity * 0.28;
      this._playTone(62, 30, 0.16, 'sine', vol);
      setTimeout(() => this._playTone(54, 26, 0.19, 'sine', vol * 0.78), 165);
    }

    playHorrorStinger(heavy = false) {
      if (!this.ctx || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      // Classic dissonant horror film screech (minor second / tritone sawtooth cluster + static burst)
      const freqs = heavy ? [622, 659, 932, 1244] : [466, 494, 698];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freqs[i], now);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.86, now + (heavy ? 1.1 : 0.7));
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(heavy ? 0.11 : 0.065, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0005, now + (heavy ? 1.2 : 0.75));
        osc.connect(filter);
        filter.connect(g);
        this._connectPanned(g, (i % 2 === 0 ? -0.35 : 0.35));
        osc.start(now);
        osc.stop(now + 1.25);
      }
      this._playNoise(heavy ? 0.42 : 0.22, 1800, 'bandpass', heavy ? 0.32 : 0.16, 1.1);
      this._playTone(92, 32, 0.55, 'sine', heavy ? 0.32 : 0.18);
    }

    playPowerOutage(restoring = false) {
      if (!this.ctx || this.volume <= 0.001) return;
      if (restoring) {
        this._playNoise(0.06, 1600, 'bandpass', 0.18, 2.0);
        this._playTone(55, 120, 0.28, 'sawtooth', 0.08);
      } else {
        // Heavy breaker CLUNK + winding down hum
        this._playNoise(0.09, 900, 'lowpass', 0.28);
        this._playTone(120, 34, 0.45, 'sawtooth', 0.14);
      }
    }

    playDistantSlam(pan = 0) {
      if (!this.ctx || !this.noiseBuffer || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.65);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.72);
      src.connect(filter);
      filter.connect(g);
      this._connectPanned(g, pan);
      src.start(now, Math.random() * 0.3, 0.75);
      // Cavernous low boom
      this._playTone(72, 26, 0.5, 'sine', 0.22);
    }

    playWhisper(pan = 0) {
      if (!this.ctx || !this.noiseBuffer || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1900 + Math.random() * 900, now);
      filter.frequency.linearRampToValueAtTime(1200 + Math.random() * 500, now + 0.85);
      filter.Q.value = 5.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.92);
      src.connect(filter);
      filter.connect(g);
      this._connectPanned(g, pan);
      src.start(now, Math.random() * 0.2, 0.95);
    }

    playPhantomSteps(pan = 0, wet = false) {
      const count = 3 + ((Math.random() * 2) | 0);
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          if (!this.ctx || !this.noiseBuffer || this.volume <= 0.001) return;
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const f = this.ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.value = wet ? 850 + Math.random() * 260 : 520 + Math.random() * 180;
          f.Q.value = wet ? 1.4 : 2.2;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.13 + i * 0.025, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
          src.connect(f);
          f.connect(g);
          this._connectPanned(g, pan);
          src.start(now, Math.random() * 0.4, 0.18);
        }, i * 520);
      }
    }

    // Eerie distant rotary telephone / payphone ringing in an empty corridor
    playEeriePhoneRing(pan = 0) {
      if (!this.ctx || this.volume <= 0.001) return;
      for (let ring = 0; ring < 2; ring++) {
        setTimeout(() => {
          if (!this.ctx || this.volume <= 0.001) return;
          const now = this.ctx.currentTime;
          for (let bell = 0; bell < 9; bell++) {
            const t = now + bell * 0.052;
            const osc = this.ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(bell % 2 === 0 ? 1180 : 1460, t);
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1320;
            bp.Q.value = 3.2;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.048, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0008, t + 0.048);
            osc.connect(bp);
            bp.connect(g);
            this._connectPanned(g, pan);
            osc.start(t);
            osc.stop(t + 0.05);
          }
        }, ring * 920);
      }
    }

    // Reverberant metallic pipe clank & scrape down industrial corridors
    playPipeClank(pan = 0) {
      if (!this.ctx || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      for (const freq of [312, 468, 742, 1115]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.85);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.88);
        osc.connect(g);
        this._connectPanned(g, pan);
        osc.start(now);
        osc.stop(now + 0.9);
      }
      this._playNoise(0.14, 1800, 'bandpass', 0.14, 2.5);
    }

    // Chilling close raspy breath right behind one ear
    playCloseBreathing(pan = 0.75) {
      if (!this.ctx || !this.noiseBuffer || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.linearRampToValueAtTime(920, now + 0.55);
      bp.frequency.linearRampToValueAtTime(540, now + 1.25);
      bp.Q.value = 3.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0006, now);
      g.gain.linearRampToValueAtTime(0.095, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 1.3);
      src.connect(bp);
      bp.connect(g);
      this._connectPanned(g, pan);
      src.start(now, 0.05, 1.35);
    }

    // Muffled emergency lockdown klaxon pulse during crimson backup-power surges
    playRedAlertPulse() {
      if (!this.ctx || this.volume <= 0.001) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(245, now + 0.45);
      osc.frequency.linearRampToValueAtTime(175, now + 0.95);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.0);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.05);
    }

    // Cinematic horror movie ambient drone, fluorescent buzz, dissonant swells & heartbeat
    updateLiminalAmbient(dt, mode, threat = 0) {
      if (!this.musicEnabled || !this.ctx || this.volume <= 0.01) return;
      if (this._hbTimer === undefined) {
        this._hbTimer = 0;
        this._swellTimer = 0;
      }

      // Dynamic heartbeat when Watcher / dread rises
      if (threat > 0.15) {
        this._hbTimer += dt;
        const interval = Math.max(0.42, 1.32 - threat * 0.88);
        if (this._hbTimer >= interval) {
          this._hbTimer = 0;
          this.playHeartbeat(threat);
        }
      }

      // Deep ominous sub-bass horror drone + bowed dissonant swell
      this._swellTimer += dt;
      if (this._swellTimer > 4.6) {
        this._swellTimer = 0;
        const now = this.ctx.currentTime;
        const subFreq = 38 + Math.random() * 14;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(subFreq, now);
        osc.frequency.linearRampToValueAtTime(subFreq * 0.94, now + 4.8);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 130 + threat * 110;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042 + threat * 0.025, now + 1.4);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 4.9);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 5.0);

        // Occasional eerie bowed tritone metallic swell (cinema horror tension)
        if (Math.random() < 0.45 + threat * 0.35) {
          const base = 185 + Math.random() * 80;
          for (const ratio of [1.0, 1.059]) {
            const o2 = this.ctx.createOscillator();
            o2.type = 'triangle';
            o2.frequency.setValueAtTime(base * ratio, now + 0.3);
            o2.frequency.linearRampToValueAtTime(base * ratio * 0.97, now + 4.2);
            const g2 = this.ctx.createGain();
            g2.gain.setValueAtTime(0.0001, now + 0.3);
            g2.gain.linearRampToValueAtTime(0.018 + threat * 0.016, now + 1.9);
            g2.gain.exponentialRampToValueAtTime(0.0001, now + 4.3);
            o2.connect(g2);
            this._connectPanned(g2, (Math.random() * 1.4) - 0.7);
            o2.start(now + 0.3);
            o2.stop(now + 4.4);
          }
        }
      }

      this.musicTimer += dt;
      if (this.musicTimer < this.nextNoteIn) return;
      this.musicTimer = 0;
      const now = this.ctx.currentTime;

      if (mode === 'hum') {
        // Oppressive 60Hz/120Hz failing fluorescent buzz
        this.nextNoteIn = 2.8;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 60;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 250;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.032, now + 0.4);
        g.gain.linearRampToValueAtTime(0.026, now + 2.5);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 3.2);
      } else if (mode === 'echo') {
        // Cavernous echoing water drops + hollow wind resonance
        this.nextNoteIn = 2.1 + Math.random() * 2.8;
        const pan = Math.random() * 1.6 - 0.8;
        const f = 310 + Math.random() * 260;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.14);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0008, now);
        g.gain.linearRampToValueAtTime(0.048, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
        osc.connect(g);
        this._connectPanned(g, pan);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (mode === 'dream') {
        // Haunting detuned horror-piano / vinyl-warped chord
        this.nextNoteIn = 3.8 + Math.random() * 3.4;
        const notes = [146.83, 155.56, 196.0, 207.65, 233.08]; // D minor / eerie half-step intervals
        const base = notes[(Math.random() * notes.length) | 0];
        for (const mult of [1, 1.012, 1.498]) {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * mult, now);
          osc.frequency.linearRampToValueAtTime(base * mult * 0.985, now + 4.4);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.025, now + 0.9);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
          osc.connect(g);
          this._connectPanned(g, Math.random() * 1.2 - 0.6);
          osc.start(now);
          osc.stop(now + 4.6);
        }
      }
    }
  }

  VC.SoundEngine = SoundEngine;
})(window.VC || (window.VC = {}));
