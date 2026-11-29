import { audio } from './audio';

// Original synthesized game sounds; use the game's existing master/mute control.
export function spinSound() {
  audio.init();
  audio.tone(90, .5, 'sine', .18);
  audio.tone(440, .2, 'triangle', .08);
}
export function spinTick(step: number) {
  audio.tone(1000 + step * 22, .035, 'triangle', .07);
}
export function rewardSound(grand: boolean): () => void {
  audio.init();
  const notes = grand ? [392, 494, 587, 784, 988, 1175, 1568] : [660, 880, 1320];
  if (grand) audio.tone(65, 1.1, 'sine', .16);
  const timers = notes.map((n, i) => window.setTimeout(() => audio.tone(n, grand ? .5 : .18, 'triangle', .12), i * (grand ? 125 : 100)));
  return () => timers.forEach(clearTimeout);
}