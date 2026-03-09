import { Storage } from '../utils/Storage';

export class SoundManager {
  private static instance: SoundManager;
  private ctx: AudioContext | null = null;

  static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      try {
        const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
        const CtxClass = W.AudioContext || W.webkitAudioContext;
        if (!CtxClass) return null;
        this.ctx = new CtxClass();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private isEnabled(): boolean {
    return Storage.loadSettings().soundEnabled;
  }

  private playBeep(freq: number, duration: number, type: OscillatorType, gain: number = 0.15): void {
    if (!this.isEnabled()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gainNode.gain.setValueAtTime(gain, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration / 1000);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
    osc.onended = () => {
      osc.disconnect();
      gainNode.disconnect();
    };
  }

  playClick(): void {
    this.playBeep(800, 80, 'square');
  }

  playMove(): void {
    this.playBeep(600, 100, 'triangle');
  }

  playCapture(): void {
    this.playBeep(400, 150, 'sawtooth');
  }

  playCheck(): void {
    if (!this.isEnabled()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const beep = (offset: number) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 900;
      gainNode.gain.setValueAtTime(0.18, ctx.currentTime + offset);
      gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + offset + 0.08);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.08);
      osc.onended = () => {
        osc.disconnect();
        gainNode.disconnect();
      };
    };
    beep(0);
    beep(0.13); // 80ms beep + 50ms gap
  }

  playGameOver(): void {
    if (!this.isEnabled()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const tones = [800, 600, 400];
    tones.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.16;
      gainNode.gain.setValueAtTime(0.18, start);
      gainNode.gain.linearRampToValueAtTime(0, start + 0.15);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
      osc.onended = () => {
        osc.disconnect();
        gainNode.disconnect();
      };
    });
  }
}
