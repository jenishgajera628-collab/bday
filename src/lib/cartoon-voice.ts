import type { StoryAudioEngine } from "@/lib/story-audio";

export type VoiceMood = "happy" | "ask" | "yay" | "oops" | "loving";

export type DialogueLine = {
  text: string;
  mood?: VoiceMood;
  pauseAfterMs?: number;
};

export type DialogueCallbacks = {
  onLineStart?: (index: number, line: DialogueLine) => void;
  onComplete?: () => void;
};

function stripEmojisForSpeech(input: string): string {
  return input
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\uFE0F/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function estimateSpeechDurationMs(spokenText: string): number {
  const words = spokenText.split(/\s+/).filter(Boolean);
  const commaCount = (spokenText.match(/[,;]/g) ?? []).length;
  const pauseCount = (spokenText.match(/\.{2,}|[!?]/g) ?? []).length;
  const baseMs = words.length * 335 + commaCount * 140 + pauseCount * 220;
  return Math.max(1050, Math.min(4800, baseMs));
}

function selectCuteCartoonVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase();
    if (!lang.startsWith("en")) return -100;

    let score = 10;
    const name = v.name.toLowerCase();
    if (name.includes("natural") || name.includes("online")) score += 45;
    if (name.includes("google")) score += 35;
    if (
      name.includes("rishi") ||
      name.includes("daniel") ||
      name.includes("samantha") ||
      name.includes("karen") ||
      name.includes("arthur") ||
      name.includes("aria") ||
      name.includes("guy") ||
      name.includes("jenny")
    ) {
      score += 24;
    }
    if (lang.includes("in") || lang.includes("gb") || lang.includes("us")) score += 8;
    if (name.includes("espeak") || name.includes("compact")) score -= 25;
    if (v.localService) score += 4;
    return score;
  };

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  for (const v of voices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return bestScore > 0 ? best : null;
}

export class CartoonVoiceController {
  private audioEngine: StoryAudioEngine | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private timers: number[] = [];
  private activeToken = 0;

  private speaking = false;
  private currentMood: VoiceMood = "happy";
  private speakStartMs = 0;
  private lastBoundaryPulseMs = 0;
  private syllableCount = 4;

  constructor(audioEngine?: StoryAudioEngine | null) {
    this.audioEngine = audioEngine ?? null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices();
        window.speechSynthesis.addEventListener?.("voiceschanged", this.refreshVoices);
      } catch {
        this.cachedVoices = [];
      }
    }
  }

  private refreshVoices = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        this.cachedVoices = [];
      }
    }
  };

  public attachAudioEngine(audioEngine: StoryAudioEngine | null): void {
    this.audioEngine = audioEngine;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public getCurrentMood(): VoiceMood {
    return this.currentMood;
  }

  /**
   * Smooth 0..1 syllable mouth-open envelope synchronized with speech boundaries
   * and conversational cadence so lip movement always stays lively & accurate.
   */
  public getLipSyncLevel(nowMs = performance.now()): number {
    if (!this.speaking) return 0;

    const elapsedSec = Math.max(0, (nowMs - this.speakStartMs) / 1000);
    const sincePulseSec = Math.max(0, (nowMs - this.lastBoundaryPulseMs) / 1000);

    // Expressive multi-harmonic syllable cadence (~4.5–5.5 syllables/sec feel)
    const syllableFreq = 14.5 + (this.syllableCount % 3) * 1.4;
    const carrier =
      0.52 +
      0.34 * Math.sin(elapsedSec * syllableFreq) +
      0.16 * Math.sin(elapsedSec * syllableFreq * 1.73 + 0.8);

    // Subtle word-boundary emphasis burst
    const boundaryBoost =
      sincePulseSec < 0.22 ? Math.sin((sincePulseSec / 0.22) * Math.PI) * 0.28 : 0;

    // Gentle breath dip every ~1.2s
    const phraseDip = 0.78 + 0.22 * Math.sin(elapsedSec * 3.1 + 0.5);
    const fadeIn = Math.min(1, elapsedSec / 0.09);

    return Math.max(0.06, Math.min(1, (carrier * phraseDip + boundaryBoost) * fadeIn));
  }

  public stop(): void {
    this.activeToken += 1;
    this.speaking = false;
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore TTS cancel errors on locked tabs
      }
    }
    this.audioEngine?.setDialogueDucking(false);
  }

  public speakDialogueSequence(lines: DialogueLine[], callbacks?: DialogueCallbacks): void {
    this.stop();
    const token = this.activeToken;

    if (lines.length === 0) {
      callbacks?.onComplete?.();
      return;
    }

    this.audioEngine?.setDialogueDucking(true);

    const runLine = (index: number) => {
      if (token !== this.activeToken) return;
      if (index >= lines.length) {
        this.speaking = false;
        this.audioEngine?.setDialogueDucking(false);
        callbacks?.onComplete?.();
        return;
      }

      const line = lines[index]!;
      const spoken = stripEmojisForSpeech(line.text);
      const mood: VoiceMood = line.mood ?? "happy";
      const estimatedMs = estimateSpeechDurationMs(spoken);
      const pauseAfterMs = line.pauseAfterMs ?? (index < lines.length - 1 ? 260 : 120);

      this.currentMood = mood;
      this.speaking = true;
      this.speakStartMs = performance.now();
      this.lastBoundaryPulseMs = this.speakStartMs;
      this.syllableCount = Math.max(2, spoken.split(/\s+/).filter(Boolean).length);

      callbacks?.onLineStart?.(index, line);

      let lineSettled = false;
      const finishLine = () => {
        if (token !== this.activeToken || lineSettled) return;
        lineSettled = true;
        this.speaking = false;
        const pauseTimer = window.setTimeout(() => runLine(index + 1), pauseAfterMs);
        this.timers.push(pauseTimer);
      };

      const synthAvailable =
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof SpeechSynthesisUtterance !== "undefined";

      if (!synthAvailable || !spoken) {
        this.scheduleMusicalCadence(token, spoken, mood, estimatedMs);
        const fallbackTimer = window.setTimeout(finishLine, estimatedMs);
        this.timers.push(fallbackTimer);
        return;
      }

      let speechStarted = false;
      try {
        const utterance = new SpeechSynthesisUtterance(spoken);
        this.refreshVoices();
        const chosenVoice = selectCuteCartoonVoice(this.cachedVoices);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
        utterance.lang = "en-US";
        utterance.volume = 0.92;

        // Cute, bright animated-character intonation (warm & lively, never robotic)
        if (mood === "ask") {
          utterance.pitch = 1.24;
          utterance.rate = 0.94;
        } else if (mood === "yay") {
          utterance.pitch = 1.32;
          utterance.rate = 1.02;
        } else if (mood === "oops") {
          utterance.pitch = 1.28;
          utterance.rate = 0.98;
        } else if (mood === "loving") {
          utterance.pitch = 1.18;
          utterance.rate = 0.91;
        } else {
          utterance.pitch = 1.22;
          utterance.rate = 0.96;
        }

        utterance.onstart = () => {
          if (token !== this.activeToken) return;
          speechStarted = true;
          this.speakStartMs = performance.now();
          this.lastBoundaryPulseMs = this.speakStartMs;
        };

        utterance.onboundary = () => {
          if (token !== this.activeToken) return;
          this.lastBoundaryPulseMs = performance.now();
        };

        utterance.onend = () => {
          finishLine();
        };

        utterance.onerror = () => {
          // Wait until estimated duration finishes so lip animation never snaps shut abruptly
          const elapsed = performance.now() - this.speakStartMs;
          const remaining = Math.max(180, estimatedMs - elapsed);
          const errTimer = window.setTimeout(finishLine, remaining);
          this.timers.push(errTimer);
        };

        window.speechSynthesis.speak(utterance);

        // If the browser TTS engine ignores or stalls without starting, provide soft cadence + clean finish
        const detectSilentTimer = window.setTimeout(() => {
          if (token !== this.activeToken || lineSettled) return;
          if (!speechStarted && !window.speechSynthesis.speaking) {
            this.scheduleMusicalCadence(token, spoken, mood, Math.max(600, estimatedMs - 240));
            const fallbackEnd = window.setTimeout(finishLine, Math.max(650, estimatedMs - 240));
            this.timers.push(fallbackEnd);
          }
        }, 260);
        this.timers.push(detectSilentTimer);

        // Hard safety ceiling so TTS bugs never stall scene flow or buttons
        const safetyTimer = window.setTimeout(finishLine, estimatedMs + 2200);
        this.timers.push(safetyTimer);
      } catch {
        this.scheduleMusicalCadence(token, spoken, mood, estimatedMs);
        const catchTimer = window.setTimeout(finishLine, estimatedMs);
        this.timers.push(catchTimer);
      }
    };

    runLine(0);
  }

  private scheduleMusicalCadence(
    token: number,
    spoken: string,
    mood: VoiceMood,
    durationMs: number,
  ): void {
    const words = Math.max(2, Math.min(8, spoken.split(/\s+/).filter(Boolean).length));
    const stepMs = Math.max(150, Math.floor(durationMs / words));
    const basePitch = mood === "yay" ? 430 : mood === "ask" ? 390 : mood === "oops" ? 355 : 375;

    for (let i = 0; i < words; i++) {
      const t = window.setTimeout(() => {
        if (token !== this.activeToken || !this.speaking) return;
        this.lastBoundaryPulseMs = performance.now();
        const isLast = i === words - 1;
        const rising = mood === "ask" ? isLast || i % 2 === 0 : i % 2 === 0;
        this.audioEngine?.playVoiceInflection(basePitch + (i % 3) * 28, rising);
      }, i * stepMs);
      this.timers.push(t);
    }
  }

  public dispose(): void {
    this.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.removeEventListener?.("voiceschanged", this.refreshVoices);
      } catch {
        // Ignore cleanup errors
      }
    }
    this.audioEngine = null;
  }
}
