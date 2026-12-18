/**
 * Transport: plays a list of cues in time. Cues are scheduled a little ahead against the
 * audio clock rather than fired by timers, so playback stays steady while the UI renders.
 */
import { getEngine, type Outputs } from "./audio";

export interface Cue {
  beat: number;
  play: (when: number, secondsPerBeat: number, out: Outputs) => void;
}

export interface TransportOptions {
  bpm: number;
  lengthBeats: number;
  cues: Cue[];
  /** Read on every pass, so looping can be switched while playing. */
  loop?: () => boolean;
  /** Metronome clicks before beat 0. */
  countIn?: number;
  onEnded?: () => void;
}

export interface Transport {
  /** Current beat: negative during the count-in, growing past lengthBeats when looping. */
  beat(): number;
  setBpm(bpm: number): void;
  stop(): void;
}

const LOOKAHEAD_SECONDS = 0.12;
const TICK_MS = 25;

export function startTransport(options: TransportOptions): Transport {
  const engine = getEngine();
  const ctx = engine.context();
  const { outputs, release } = engine.bus();
  const cues = [...options.cues].sort((a, b) => a.beat - b.beat);
  const countIn = options.countIn ?? 0;
  const loops = options.loop ?? (() => false);
  const length = options.lengthBeats;

  // Beat ↔ time is a line through an anchor; changing tempo re-anchors at the current beat.
  let secondsPerBeat = 60 / options.bpm;
  let anchorTime = ctx.currentTime + 0.05;
  let anchorBeat = -countIn;
  const timeAt = (beat: number) => anchorTime + (beat - anchorBeat) * secondsPerBeat;
  const beatAt = (time: number) => anchorBeat + (time - anchorTime) / secondsPerBeat;

  let nextCount = -countIn;
  let cycle = 0;
  let index = 0;
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    release();
  };

  const tick = () => {
    if (stopped) return;
    const horizon = ctx.currentTime + LOOKAHEAD_SECONDS;
    while (nextCount < 0 && timeAt(nextCount) < horizon) {
      engine.click(timeAt(nextCount), nextCount === -countIn, outputs.drum);
      nextCount += 1;
    }
    while (cues.length > 0) {
      if (index === cues.length) {
        if (!loops()) break;
        cycle += 1;
        index = 0;
      }
      const at = timeAt(cycle * length + cues[index].beat);
      if (at >= horizon) break;
      cues[index].play(Math.max(at, ctx.currentTime), secondsPerBeat, outputs);
      index += 1;
    }
    if (!loops() && index === cues.length && beatAt(ctx.currentTime) >= (cycle + 1) * length) {
      stop();
      options.onEnded?.();
    }
  };

  const timer = window.setInterval(tick, TICK_MS);
  tick();

  return {
    beat: () => beatAt(ctx.currentTime),
    setBpm(bpm) {
      const now = ctx.currentTime;
      anchorBeat = beatAt(now);
      anchorTime = now;
      secondsPerBeat = 60 / bpm;
    },
    stop,
  };
}
