/** Place your ringtone at frontend/public/sounds/incoming-call.mp3 */
export const CALL_RING_AUDIO_PATH = "/sounds/incoming-call.mp3";

let ringAudio: HTMLAudioElement | null = null;
/** Bumped on start/stop so late play() resolutions don't restart audio after stop. */
let ringSession = 0;

function getRingAudio(): HTMLAudioElement {
  if (!ringAudio) {
    ringAudio = new Audio(CALL_RING_AUDIO_PATH);
    ringAudio.loop = true;
    ringAudio.preload = "auto";
  }
  return ringAudio;
}

export function startCallRing(): void {
  ringSession += 1;
  const session = ringSession;
  const audio = getRingAudio();
  audio.pause();
  audio.currentTime = 0;
  void audio.play().then(() => {
    if (session !== ringSession) {
      audio.pause();
      audio.currentTime = 0;
    }
  }).catch(() => {
    // Blocked until the user interacts with the page (see unlockCallRing).
  });
}

export function stopCallRing(): void {
  ringSession += 1;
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
