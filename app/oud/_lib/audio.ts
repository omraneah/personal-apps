/**
 * Sound engine: a synthesized oud (Karplus–Strong plucked string, doubled like a real course),
 * a darbuka (dum, tak) and a metronome click. Browser-only. The audio context is created on
 * first use, which must come from a user gesture.
 */
import { frequencyOf } from "./music";

export interface Outputs {
  oud: AudioNode;
  drum: AudioNode;
}

export interface PluckOptions {
  /** Seconds before the note is damped. */
  ring?: number;
  level?: number;
  /** Two strings a hair apart, like courses 1–5. */
  doubled?: boolean;
  out?: AudioNode;
}

/** String buffers are synthesized at a modest rate: the body filter rolls off above 5 kHz anyway. */
const STRING_RATE = 24000;
const STRING_SECONDS = 2.6;

class Engine {
  private ctx: AudioContext | null = null;
  private base: Outputs | null = null;
  private strings = new Map<number, AudioBuffer>();
  private noise: AudioBuffer | null = null;

  private ready(): { ctx: AudioContext; base: Outputs } {
    if (!this.ctx || !this.base) {
      this.ctx = new AudioContext({ latencyHint: "interactive" });
      this.base = buildGraph(this.ctx);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return { ctx: this.ctx, base: this.base };
  }

  context(): AudioContext {
    return this.ready().ctx;
  }

  now(): number {
    return this.ready().ctx.currentTime;
  }

  /** Fresh outputs that fade out together, so stopping a run also cuts the notes it has queued. */
  bus(): { outputs: Outputs; release: () => void } {
    const { ctx, base } = this.ready();
    const oud = ctx.createGain();
    const drum = ctx.createGain();
    oud.connect(base.oud);
    drum.connect(base.drum);
    const release = () => {
      for (const gain of [oud, drum]) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      window.setTimeout(() => {
        oud.disconnect();
        drum.disconnect();
      }, 400);
    };
    return { outputs: { oud, drum }, release };
  }

  pluck(pitch: number, when: number, { ring = 1.8, level = 0.8, doubled = true, out }: PluckOptions = {}): void {
    const { ctx, base } = this.ready();
    const frequency = frequencyOf(pitch);
    const period = Math.max(2, Math.round(STRING_RATE / frequency - 0.5));
    // The averaging filter adds half a sample to the loop, so the buffer's own pitch is this:
    const natural = STRING_RATE / (period + 0.5);
    const buffer = this.string(ctx, period, natural);
    // A course is two strings a hair apart in pitch and time: that shimmer is the oud's chorus.
    const voices = doubled
      ? [
          { cents: -1.5, lag: 0 },
          { cents: 2.5, lag: 0.006 },
        ]
      : [{ cents: 0, lag: 0 }];
    const peak = level / Math.sqrt(voices.length);
    for (const voice of voices) {
      const start = Math.max(when, ctx.currentTime) + voice.lag;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = (frequency / natural) * 2 ** (voice.cents / 1200);
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(peak, start + 0.003);
      envelope.gain.setTargetAtTime(0, start + ring, 0.045);
      source.connect(envelope).connect(out ?? base.oud);
      source.start(start);
      source.stop(start + ring + 0.35);
    }
  }

  /** Low drum stroke, struck in the centre of the skin. */
  dum(when: number, level = 0.85, out?: AudioNode): void {
    const { ctx, base } = this.ready();
    const dest = out ?? base.drum;
    const body = ctx.createOscillator();
    body.frequency.setValueAtTime(140, when);
    body.frequency.exponentialRampToValueAtTime(60, when + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.55);
    body.connect(gain).connect(dest);
    body.start(when);
    body.stop(when + 0.6);
    this.burst(ctx, dest, when, "lowpass", 700, level * 0.3, 0.05);
  }

  /** High, dry stroke at the rim. */
  tak(when: number, level = 0.6, out?: AudioNode): void {
    const { ctx, base } = this.ready();
    const dest = out ?? base.drum;
    this.burst(ctx, dest, when, "bandpass", 3400, level, 0.075);
    const ping = ctx.createOscillator();
    ping.type = "triangle";
    ping.frequency.setValueAtTime(900, when);
    ping.frequency.exponentialRampToValueAtTime(620, when + 0.03);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level * 0.35, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    ping.connect(gain).connect(dest);
    ping.start(when);
    ping.stop(when + 0.06);
  }

  click(when: number, accent = false, out?: AudioNode): void {
    const { ctx, base } = this.ready();
    const osc = ctx.createOscillator();
    osc.frequency.value = accent ? 2000 : 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.3 : 0.18, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.03);
    osc.connect(gain).connect(out ?? base.drum);
    osc.start(when);
    osc.stop(when + 0.04);
  }

  private burst(
    ctx: AudioContext,
    dest: AudioNode,
    when: number,
    type: BiquadFilterType,
    frequency: number,
    level: number,
    decay: number,
  ): void {
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    source.connect(filter).connect(gain).connect(dest);
    source.start(when, Math.random() * 0.5);
    source.stop(when + decay + 0.02);
  }

  private string(ctx: AudioContext, period: number, natural: number): AudioBuffer {
    let buffer = this.strings.get(period);
    if (!buffer) {
      buffer = karplusStrong(ctx, period, natural);
      this.strings.set(period, buffer);
    }
    return buffer;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q: number, gain = 0): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.gain.value = gain;
  return node;
}

function buildGraph(ctx: AudioContext): Outputs {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.knee.value = 8;
  limiter.ratio.value = 4;
  limiter.connect(ctx.destination);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(limiter);
  // The oud's voice: clear the mud, a woody low-mid body, a slightly nasal bite, a soft top.
  const chain = [
    filter(ctx, "highpass", 75, 0.7),
    filter(ctx, "peaking", 240, 0.9, 3),
    filter(ctx, "peaking", 1300, 1.2, 2.5),
    filter(ctx, "lowpass", 5000, 0.6),
  ];
  chain.forEach((node, i) => node.connect(chain[i + 1] ?? master));
  return { oud: chain[0], drum: master };
}

/** A plucked string: a burst of noise circulating through a delay line that slowly loses its highs. */
function karplusStrong(ctx: AudioContext, period: number, natural: number): AudioBuffer {
  const length = Math.floor(STRING_RATE * STRING_SECONDS);
  const buffer = ctx.createBuffer(1, length, STRING_RATE);
  const out = buffer.getChannelData(0);
  // Low strings ring longer, as on the instrument: ~2.8 s at the bass, ~1.2 s up top.
  const sustain = 1.2 + 1.6 * Math.min(1, Math.max(0, (400 - natural) / 330));
  const loss = Math.min(0.9995, 0.001 ** (1 / (natural * sustain)));

  // Excitation: a plectrum flick, i.e. bright noise, lightly smoothed, with no DC offset.
  const line = new Float32Array(period);
  let smooth = 0;
  let mean = 0;
  for (let i = 0; i < period; i++) {
    smooth += 0.55 * (Math.random() * 2 - 1 - smooth);
    line[i] = smooth;
    mean += smooth / period;
  }
  for (let i = 0; i < period; i++) line[i] -= mean;

  let peak = 0;
  let i = 0;
  for (let n = 0; n < length; n++) {
    const next = i + 1 === period ? 0 : i + 1;
    const sample = line[i];
    out[n] = sample;
    line[i] = loss * 0.5 * (sample + line[next]);
    i = next;
    peak = Math.max(peak, Math.abs(sample));
  }
  if (peak > 0) for (let n = 0; n < length; n++) out[n] *= 0.9 / peak;
  return buffer;
}

let engine: Engine | null = null;

export function getEngine(): Engine {
  engine ??= new Engine();
  return engine;
}
