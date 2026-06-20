let audioContext: AudioContext | null = null;
let unlocked = false;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioContext) {
      audioContext = new AudioContext();
    }
    return audioContext;
  } catch {
    return null;
  }
}

function playTone(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(587.33, now);
  osc.frequency.linearRampToValueAtTime(880, now + 0.1);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

export function unlockNotificationSound(): void {
  const ctx = getAudioContext();
  if (!ctx || unlocked) return;

  if (ctx.state === "suspended") {
    void ctx.resume().then(() => {
      unlocked = true;
    });
    return;
  }

  unlocked = true;
}

export function playNotificationSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = (): void => playTone(ctx);

  if (ctx.state === "suspended") {
    void ctx.resume().then(run);
    return;
  }

  run();
}
