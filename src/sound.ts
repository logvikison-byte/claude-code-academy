/** Tiny synthesised sounds, so there are no audio files to load. */
const NOTES = { tap: [[520, 0, .05]], good: [[523, 0, .09], [784, .08, .14]], bad: [[220, 0, .16]], badge: [[523, 0, .1], [659, .09, .1], [784, .18, .1], [1047, .27, .22]], level: [[392, 0, .12], [523, .1, .12], [784, .2, .3]], hit: [[160, 0, .12], [90, .06, .18]] } as const
let ctx: AudioContext | null = null
export function play(name: keyof typeof NOTES) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    for (const [f, at, len] of NOTES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
      o.type = name === 'hit' ? 'square' : 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02)
    }
  } catch { /* sound is optional */ }
}
