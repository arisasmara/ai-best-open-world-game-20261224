// Tiny synthesized sound: no audio files, just oscillators with manners.
// Music is a slow pentatonic wander that changes with the time of day.
export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noteTimer = 0;
    this.step = 0;
  }
  unlock() {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.ctx = new AudioCtor();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, length, type = 'sine', gain = 0.06, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + length);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + length);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + length + 0.02);
  }
  pickup() { this.tone(880, 0.16, 'sine', 0.07, 1320); }
  coin() { this.tone(1180, 0.1, 'triangle', 0.06); setTimeout(() => this.tone(1560, 0.14, 'triangle', 0.05), 70); }
  swing() { this.tone(420, 0.12, 'sawtooth', 0.025, 140); }
  hit() { this.tone(180, 0.18, 'square', 0.05, 90); }
  hurt() { this.tone(300, 0.22, 'square', 0.06, 150); }
  quest() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.07), i * 110)); }
  beacon() { this.tone(392, 0.8, 'sine', 0.09, 784); }
  splash() { this.tone(240, 0.25, 'sine', 0.04, 120); }
  neigh() { this.tone(620, 0.28, 'sawtooth', 0.03, 880); }
  update(dt, isNight) {
    if (!this.ctx || this.muted) return;
    this.noteTimer -= dt;
    if (this.noteTimer > 0) return;
    this.noteTimer = isNight ? 1.6 : 1.15;
    const scale = isNight ? [262, 311, 392, 466, 523] : [294, 370, 440, 554, 587, 740];
    const pattern = [0, 2, 4, 3, 1, 2, 5, 4, 2, 0];
    const freq = scale[pattern[this.step % pattern.length] % scale.length];
    this.step++;
    this.tone(freq, 1.4, 'triangle', 0.022);
    if (this.step % 4 === 0) this.tone(freq / 2, 2.2, 'sine', 0.018);
  }
}
