/* Rest-over alert: beep (Web Audio) + vibration. Browser APIs only; no-ops where unsupported. */

let audio: AudioContext | undefined

interface AudioSessionNavigator {
  audioSession?: { type: string }
}

/**
 * Must run inside a tap (browsers only allow sound after a user gesture).
 * On iOS the "ambient" audio session makes the beep obey the silent switch.
 */
export function primeAudio(): void {
  const nav = navigator as Navigator & AudioSessionNavigator
  if (nav.audioSession) nav.audioSession.type = 'ambient'
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

function beep(ctx: AudioContext, startAt: number, freq: number, duration: number): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(0.4, startAt + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.05)
}

export function restFinishedAlert(options: { sound: boolean; vibration: boolean }): void {
  if (options.vibration && typeof navigator.vibrate === 'function') {
    navigator.vibrate([250, 120, 250, 120, 500])
  }
  if (options.sound && audio && audio.state === 'running') {
    const t = audio.currentTime
    beep(audio, t, 880, 0.18)
    beep(audio, t + 0.25, 880, 0.18)
    beep(audio, t + 0.5, 1320, 0.35)
  }
}
