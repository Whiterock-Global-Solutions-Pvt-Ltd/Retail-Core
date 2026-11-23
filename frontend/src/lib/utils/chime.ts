/**
 * A short two-note notification chime, made with the Web Audio API (no sound file needed).
 * Browsers only allow sound after the user has interacted with the site; if it is blocked, nothing plays.
 */
let lastPlayed = 0;

export function playChime(): void {
  // One chime per moment, even if asked twice (e.g. React running an effect twice in development).
  const now = Date.now();
  if (now - lastPlayed < 1500) return;
  lastPlayed = now;
  try {
    const AudioCtx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const start = () => {
      const t = ctx.currentTime;
      // Two soft sine notes (E5 then A5), each fading out.
      [659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const at = t + i * 0.16;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
        osc.connect(gain).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + 0.5);
      });
      setTimeout(() => void ctx.close(), 1000);
    };
    if (ctx.state === "suspended") {
      ctx.resume().then(start, () => void ctx.close());
    } else {
      start();
    }
  } catch {
    // Sound is a nice-to-have; never let it break the page.
  }
}
