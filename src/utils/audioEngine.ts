import { MusicTrack } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;
  private step = 0;
  private currentTrackId: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startTrack(track: MusicTrack) {
    if (this.currentTrackId === track.id && this.loopTimer !== null) return;
    this.stopTrack();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.currentTrackId = track.id;
    this.step = 0;
    const intervalMs = Math.max(180, Math.round((60 / track.bpm) * 500));

    const playNote = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = track.notes[this.step % track.notes.length];
      this.step += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = track.genre === 'Ambient' ? 'sine' : track.genre === 'Synth' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + intervalMs / 1000);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + intervalMs / 1000 + 0.02);
    };

    playNote();
    this.loopTimer = window.setInterval(playNote, intervalMs);
  }

  public stopTrack() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.currentTrackId = null;
  }

  public playChime(type: 'notification' | 'like' = 'notification') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (type === 'like') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09);
    } else {
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

export const audioEngine = new AudioEngine();
