/** Place your ringtone at frontend/public/sounds/incoming-call.mp3 */
export const CALL_RING_AUDIO_PATH = "/sounds/incoming-call.mp3";

let ringAudio: HTMLAudioElement | null = null;

function getRingAudio(): HTMLAudioElement {
  if (!ringAudio) {
    ringAudio = new Audio(CALL_RING_AUDIO_PATH);
    ringAudio.loop = true;
    ringAudio.preload = "auto";
  }
  return ringAudio;
}

export function startCallRing(): void {
  stopCallRing();
  const audio = getRingAudio();
  audio.currentTime = 0;
  void audio.play().catch(() => {
    // Blocked until the user interacts with the page (see unlockCallRing).
  });
}

export function stopCallRing(): void {
  if (!ringAudio) return;
  ringAudio.pause();
  ringAudio.currentTime = 0;
}

/** Call once after a user gesture so incoming calls can autoplay the ringtone. */
export function unlockCallRing(): void {
  const audio = getRingAudio();
  const volume = audio.volume;
  audio.volume = 0;
  void audio
    .play()
    .then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = volume;
    })
    .catch(() => {
      audio.volume = volume;
    });
}
