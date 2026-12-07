// Procedural adaptive multi-scene Web Audio soundtrack, ambience & SFX engine
// Zero external audio network requests, zero visible audio UI controls, smooth crossfades & dialogue ducking.

export type AudioMood =
  | "welcome"
  | "garden"
  | "butterfly"
  | "heart_question"
  | "heart_reveal"
  | "mind_question"
  | "celebration"
  | "departure"
  | "dressing_room";

type MoodScoreConfig = {
  tempoMs: number;
  padChords: number[][];
  melodyNotes: number[];
  padWave: OscillatorType;
  melodyWave: OscillatorType;
  padGain: number;
  melodyGain: number;
  cutoffHz: number;
  withShimmerBell?: boolean;
};

const MOOD_SCORES: Record<AudioMood, MoodScoreConfig> = {
  // 1. Welcome Page: soft romantic piano/music-box warmth
  welcome: {
    tempoMs: 2600,
    padChords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    melodyNotes: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 392.0],
    padWave: "sine",
    melodyWave: "triangle",
    padGain: 0.042,
    melodyGain: 0.036,
    cutoffHz: 1850,
    withShimmerBell: true,
  },
  // 2. Scene 1 Magical Garden: gentle acoustic-like breeze + sunny meadow strings
  garden: {
    tempoMs: 2400,
    padChords: [
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [220.0, 277.18, 329.63, 440.0], // A6
    ],
    melodyNotes: [587.33, 739.99, 880.0, 739.99, 659.25, 587.33, 554.37, 440.0],
    padWave: "triangle",
    melodyWave: "sine",
    padGain: 0.04,
    melodyGain: 0.038,
    cutoffHz: 2200,
  },
  // 3. Scene 2 Butterfly: playful fluttering sparkle celesta
  butterfly: {
    tempoMs: 1800,
    padChords: [
      [329.63, 415.3, 493.88, 622.25], // Emaj7
      [277.18, 329.63, 415.3, 493.88], // C#m7
      [220.0, 277.18, 329.63, 415.3], // Amaj7
      [246.94, 311.13, 369.99, 493.88], // B6
    ],
    melodyNotes: [659.25, 830.61, 987.77, 1174.66, 987.77, 830.61, 739.99, 659.25],
    padWave: "sine",
    melodyWave: "sine",
    padGain: 0.036,
    melodyGain: 0.042,
    cutoffHz: 2800,
    withShimmerBell: true,
  },
  // 4. Scene 3 Heart Question: tender playful curiosity
  heart_question: {
    tempoMs: 2200,
    padChords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 329.63, 392.0], // G13
    ],
    melodyNotes: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0],
    padWave: "sine",
    melodyWave: "triangle",
    padGain: 0.038,
    melodyGain: 0.034,
    cutoffHz: 1900,
  },
  // 5. Heart Reveal: sweeping emotional romantic strings & warm swell
  heart_reveal: {
    tempoMs: 2800,
    padChords: [
      [220.0, 277.18, 329.63, 440.0], // A
      [164.81, 246.94, 329.63, 415.3], // E/G#
      [185.0, 220.0, 277.18, 369.99], // F#m7
      [146.83, 220.0, 277.18, 369.99], // Dmaj7
    ],
    melodyNotes: [440.0, 554.37, 659.25, 880.0, 830.61, 659.25, 554.37, 493.88],
    padWave: "sawtooth",
    melodyWave: "sine",
    padGain: 0.032,
    melodyGain: 0.044,
    cutoffHz: 1450,
    withShimmerBell: true,
  },
  // 6. Scene 4 Mind Question: sweet light anticipation
  mind_question: {
    tempoMs: 2100,
    padChords: [
      [246.94, 311.13, 369.99, 466.16], // Bmaj7
      [207.65, 246.94, 311.13, 369.99], // G#m7
      [164.81, 207.65, 246.94, 329.63], // Emaj7
      [185.0, 233.08, 277.18, 369.99], // F#6
    ],
    melodyNotes: [493.88, 622.25, 739.99, 622.25, 659.25, 587.33, 493.88, 466.16],
    padWave: "sine",
    melodyWave: "triangle",
    padGain: 0.038,
    melodyGain: 0.036,
    cutoffHz: 2100,
  },
  // 7. Scene 5 Birthday Celebration: bright joyful celebratory waltz/bell motif
  celebration: {
    tempoMs: 1750,
    padChords: [
      [261.63, 329.63, 392.0, 523.25], // C
      [196.0, 246.94, 293.66, 392.0], // G
      [220.0, 261.63, 329.63, 440.0], // Am
      [174.61, 220.0, 261.63, 349.23], // F
    ],
    melodyNotes: [523.25, 523.25, 587.33, 523.25, 698.46, 659.25, 783.99, 1046.5],
    padWave: "triangle",
    melodyWave: "triangle",
    padGain: 0.044,
    melodyGain: 0.046,
    cutoffHz: 3000,
    withShimmerBell: true,
  },
  // 8. Scene 6 Bicycle Departure: uplifting dreamy journey ahead
  departure: {
    tempoMs: 1900,
    padChords: [
      [293.66, 369.99, 440.0, 587.33], // D
      [220.0, 277.18, 329.63, 440.0], // A
      [246.94, 293.66, 369.99, 493.88], // Bm7
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    melodyNotes: [587.33, 659.25, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25],
    padWave: "sine",
    melodyWave: "triangle",
    padGain: 0.042,
    melodyGain: 0.042,
    cutoffHz: 2500,
    withShimmerBell: true,
  },
  // 9. Luxury Dressing Room: warm fairytale harp/music-box elegance
  dressing_room: {
    tempoMs: 2400,
    padChords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 440.0], // Am9
      [174.61, 261.63, 329.63, 392.0], // Fmaj9
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    melodyNotes: [783.99, 659.25, 587.33, 659.25, 880.0, 783.99, 659.25, 523.25],
    padWave: "sine",
    melodyWave: "sine",
    padGain: 0.036,
    melodyGain: 0.038,
    cutoffHz: 2300,
    withShimmerBell: true,
  },
};

export class StoryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBusGain: GainNode | null = null;
  private sfxBusGain: GainNode | null = null;
  private ambienceBusGain: GainNode | null = null;

  private activeMood: AudioMood = "welcome";
  private musicRunning = false;
  private musicTimer: number | undefined;
  private barIndex = 0;
  private activeVoiceNodes: Array<{ stopAt: (t: number) => void; disconnect: () => void }> = [];

  private ambientEnabled = false;
  private ambientNodes: AudioNode[] = [];
  private ambientTimer: number | undefined;
  private isDialogueDucked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicBusGain = this.ctx.createGain();
      this.musicBusGain.gain.value = 0.75;
      this.musicBusGain.connect(this.masterGain);

      this.sfxBusGain = this.ctx.createGain();
      this.sfxBusGain.gain.value = 0.7;
      this.sfxBusGain.connect(this.masterGain);

      this.ambienceBusGain = this.ctx.createGain();
      this.ambienceBusGain.gain.value = 0.52;
      this.ambienceBusGain.connect(this.masterGain);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStart(mood: AudioMood = "welcome"): void {
    this.ensureContext();
    this.activeMood = mood;
    if (!this.musicRunning) {
      this.startScoreLoop();
    } else {
      this.crossfadeToMood(mood);
    }
  }

  public setMood(mood: AudioMood): void {
    if (this.activeMood === mood && this.musicRunning) return;
    this.activeMood = mood;
    if (!this.ctx || !this.musicBusGain) return;
    this.crossfadeToMood(mood);
  }

  public setDialogueDucking(ducked: boolean): void {
    if (this.isDialogueDucked === ducked) return;
    this.isDialogueDucked = ducked;
    if (!this.ctx || !this.musicBusGain) return;
    const now = this.ctx.currentTime;
    const target = ducked ? 0.34 : 0.78;
    this.musicBusGain.gain.cancelScheduledValues(now);
    this.musicBusGain.gain.setTargetAtTime(target, now, 0.28);
  }

  public setGardenAmbience(enabled: boolean): void {
    if (enabled === this.ambientEnabled) return;
    this.ambientEnabled = enabled;

    if (!enabled) {
      this.stopAmbience();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceBusGain) return;

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i]!;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 440;
    filter.Q.value = 1.3;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.055;

    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(this.ambienceBusGain);
    noise.start();

    this.ambientNodes.push(noise, filter, breezeGain);

    const triggerChirp = () => {
      if (!this.ambientEnabled || !this.ctx || !this.ambienceBusGain) return;
      const now = this.ctx.currentTime;
      const base = 1820 + Math.random() * 580;
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + i * 0.125;
        osc.type = "sine";
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.24, t + 0.055);
        osc.frequency.exponentialRampToValueAtTime(base * 0.94, t + 0.095);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.024, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        osc.connect(g);
        g.connect(this.ambienceBusGain);
        osc.start(t);
        osc.stop(t + 0.12);
      }
      this.ambientTimer = window.setTimeout(triggerChirp, 2600 + Math.random() * 3200);
    };

    this.ambientTimer = window.setTimeout(triggerChirp, 750);
  }

  private stopAmbience(): void {
    window.clearTimeout(this.ambientTimer);
    this.ambientTimer = undefined;
    for (const node of this.ambientNodes) {
      try {
        if ("stop" in node && typeof (node as AudioScheduledSourceNode).stop === "function") {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.ambientNodes = [];
  }

  private crossfadeToMood(mood: AudioMood): void {
    if (!this.ctx || !this.musicBusGain) return;
    const now = this.ctx.currentTime;
    const targetBusGain = this.isDialogueDucked ? 0.34 : 0.78;

    // Smooth dip & bloom during mood transition so there is never an abrupt cut or harsh clash
    this.musicBusGain.gain.cancelScheduledValues(now);
    this.musicBusGain.gain.setTargetAtTime(0.18, now, 0.22);
    this.musicBusGain.gain.setTargetAtTime(targetBusGain, now + 0.45, 0.45);

    window.clearTimeout(this.musicTimer);
    this.barIndex = 0;
    this.musicTimer = window.setTimeout(() => this.playNextBar(mood), 320);
  }

  private startScoreLoop(): void {
    if (this.musicRunning) return;
    this.musicRunning = true;
    this.barIndex = 0;
    this.playNextBar(this.activeMood);
  }

  private playNextBar(expectedMood?: AudioMood): void {
    if (!this.musicRunning || !this.ctx || !this.musicBusGain) return;
    if (expectedMood && expectedMood !== this.activeMood) return;

    const score = MOOD_SCORES[this.activeMood];
    const chord = score.padChords[this.barIndex % score.padChords.length]!;
    const now = this.ctx.currentTime;
    const durSec = score.tempoMs / 1000;

    // Warm filtered harmonic pad for this bar
    const barFilter = this.ctx.createBiquadFilter();
    barFilter.type = "lowpass";
    barFilter.frequency.setValueAtTime(score.cutoffHz, now);
    barFilter.connect(this.musicBusGain);

    chord.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = now + idx * 0.08;
      osc.type = score.padWave;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(score.padGain, start + 0.36);
      gain.gain.setValueAtTime(score.padGain * 0.85, start + durSec * 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durSec + 0.45);

      osc.connect(gain);
      gain.connect(barFilter);
      osc.start(start);
      osc.stop(start + durSec + 0.5);
    });

    // Delicate arpeggiated melody notes inside the bar
    const noteA = score.melodyNotes[(this.barIndex * 2) % score.melodyNotes.length]!;
    const noteB = score.melodyNotes[(this.barIndex * 2 + 1) % score.melodyNotes.length]!;
    [noteA, noteB].forEach((freq, nIdx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const start = now + 0.22 + nIdx * (durSec * 0.48);
      osc.type = score.melodyWave;
      osc.frequency.setValueAtTime(freq, start);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(score.melodyGain, start + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, start + durSec * 0.58);

      osc.connect(g);
      g.connect(barFilter);
      osc.start(start);
      osc.stop(start + durSec * 0.62);
    });

    if (score.withShimmerBell) {
      const shimmerFreq = chord[chord.length - 1]! * 2;
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      const start = now + durSec * 0.28;
      bell.type = "sine";
      bell.frequency.setValueAtTime(shimmerFreq, start);
      bellGain.gain.setValueAtTime(0.0001, start);
      bellGain.gain.linearRampToValueAtTime(0.018, start + 0.03);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
      bell.connect(bellGain);
      bellGain.connect(this.musicBusGain);
      bell.start(start);
      bell.stop(start + 1.2);
    }

    this.barIndex += 1;
    this.musicTimer = window.setTimeout(() => this.playNextBar(this.activeMood), score.tempoMs);
  }

  public playHoverChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBusGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxBusGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playClickSparkle(warm = true): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBusGain) return;
    const notes = warm ? [523.25, 659.25, 783.99, 1046.5] : [493.88, 587.33, 739.99];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.048;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxBusGain!);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playHeartBloom(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBusGain) return;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    const now = ctx.currentTime;
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.07;
      osc.type = idx < 2 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.05, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
      osc.connect(gain);
      gain.connect(this.sfxBusGain!);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  }

  public playCelebrationFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBusGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.085;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.062, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
      osc.connect(gain);
      gain.connect(this.sfxBusGain!);
      osc.start(start);
      osc.stop(start + 0.78);
    });
  }

  public playBikeBell(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBusGain) return;
    const now = ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;
      osc.type = "sine";
      osc.frequency.setValueAtTime(1567.98, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxBusGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playPhotoTick(index: number): void {
    if (!this.ctx || this.ctx.state !== "running" || !this.sfxBusGain) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[index % scale.length] ?? 659.25;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxBusGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playVoiceInflection(baseFreq = 370, rising = true): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running" || !this.sfxBusGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      rising ? baseFreq * 1.18 : baseFreq * 0.9,
      now + 0.11,
    );

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1150, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBusGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public dispose(): void {
    this.musicRunning = false;
    window.clearTimeout(this.musicTimer);
    this.musicTimer = undefined;
    this.stopAmbience();
    for (const v of this.activeVoiceNodes) {
      try {
        v.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeVoiceNodes = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicBusGain = null;
      this.sfxBusGain = null;
      this.ambienceBusGain = null;
    }
  }
}
