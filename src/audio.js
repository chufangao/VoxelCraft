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

    // Subtle procedural liminal space ambience ('hum' | 'echo' | 'dream')
    updateLiminalAmbient(dt, mode) {
      if (!this.musicEnabled || !this.ctx || this.volume <= 0.01) return;
      this.musicTimer += dt;
      if (this.musicTimer < this.nextNoteIn) return;
      this.musicTimer = 0;
      const now = this.ctx.currentTime;

      if (mode === 'hum') {
        // Distant eerie 60Hz/120Hz fluorescent electrical hum pulse
        this.nextNoteIn = 3.2;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 60;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 210;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.022, now + 0.6);
        g.gain.linearRampToValueAtTime(0.018, now + 2.8);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 3.7);
      } else if (mode === 'echo') {
        // Serene echoing water droplet / cavernous atrium chime
        this.nextNoteIn = 2.4 + Math.random() * 3.2;
        const freqs = [392.0, 440.0, 523.25, 587.33, 659.25];
        const f = freqs[(Math.random() * freqs.length) | 0];
        this._playTone(f, f * 1.15, 0.22, 'sine', 0.045);
        setTimeout(() => this._playTone(f, f * 1.12, 0.28, 'sine', 0.022), 280);
        setTimeout(() => this._playTone(f, f * 1.1, 0.32, 'sine', 0.01), 580);
      } else if (mode === 'dream') {
        // Slow liminal detuned synth pad chord
        this.nextNoteIn = 4.2 + Math.random() * 3.5;
        const chord = [174.61, 220.0, 261.63, 329.63, 392.0];
        const base = chord[(Math.random() * chord.length) | 0];
        for (const mult of [1, 1.006, 1.5]) {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = base * mult;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.024, now + 1.2);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 4.9);
        }
      }
    }
  }

  VC.SoundEngine = SoundEngine;
})(window.VC || (window.VC = {}));
