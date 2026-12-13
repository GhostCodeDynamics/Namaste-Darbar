import { useEffect, useState } from 'react';
import { Music, Pause } from 'lucide-react';

/**
 * Background music that plays ONCE when the visitor arrived through one of
 * the dynamic QR codes (/q/:slug sets a session flag before redirecting).
 *
 * Browsers block audio autoplay until the user interacts with the page, so
 * when autoplay is refused a small "Play music" control is shown instead.
 */
const TRACK_URL = '/assets/line2_neerja_FINAL_bg.mp3';
const FLAG = 'nd_qr_scan';

let sharedAudio: HTMLAudioElement | null = null;

function getAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio(TRACK_URL);
    sharedAudio.loop = false;
    sharedAudio.volume = 0.45;
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

export function QrAudio() {
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = getAudio();
    const fromQr = sessionStorage.getItem(FLAG) === '1';

    const onEnded = () => {
      setPlaying(false);
      setVisible(false);
      sessionStorage.setItem(FLAG, 'done');
    };
    audio.addEventListener('ended', onEnded);

    if (!audio.paused) {
      // Already playing from a previous page in this session
      setVisible(true);
      setPlaying(true);
    } else if (fromQr) {
      setVisible(true);
      audio
        .play()
        .then(() => {
          setPlaying(true);
          sessionStorage.setItem(FLAG, 'done'); // never restart automatically
        })
        .catch(() => setPlaying(false)); // autoplay blocked -> user taps the control
    }

    return () => audio.removeEventListener('ended', onEnded);
  }, []);

  function toggle() {
    const audio = getAudio();
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          setPlaying(true);
          sessionStorage.setItem(FLAG, 'done');
        })
        .catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? 'Pause background music' : 'Play background music'}
      className="fixed left-4 bottom-4 z-40 inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-full bg-[#161412] text-white text-xs font-semibold shadow-lg ring-1 ring-white/15 hover:bg-black transition-colors cursor-pointer"
    >
      {playing ? (
        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <Music className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      {playing ? 'Pause music' : 'Play music'}
    </button>
  );
}
