import { useEffect, useState } from 'react';
import { Music, Pause } from 'lucide-react';

/**
 * Background music that plays ONCE when the visitor arrived through one of
 * the dynamic QR codes (/q/:slug sets a session flag before redirecting).
 *
 * Mobile browsers refuse audio autoplay until the user touches the page, so:
 *  1. we try to play immediately,
 *  2. if that is refused we start on the very first touch / scroll / key press,
 *  3. and as a last resort a small "Play music" control is shown.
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

const GESTURES = ['pointerdown', 'touchstart', 'click', 'keydown', 'wheel'] as const;

export function QrAudio() {
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);

  useEffect(() => {
    const audio = getAudio();
    const fromQr = sessionStorage.getItem(FLAG) === '1';

    const onEnded = () => {
      setPlaying(false);
      setNeedsTap(false);
      sessionStorage.setItem(FLAG, 'done');
    };
    audio.addEventListener('ended', onEnded);

    const start = () => {
      if (!audio.paused) return;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setNeedsTap(false);
          sessionStorage.setItem(FLAG, 'done');
          GESTURES.forEach((event) => window.removeEventListener(event, start));
        })
        .catch(() => setNeedsTap(true));
    };

    if (!audio.paused) {
      setPlaying(true);
    } else if (fromQr) {
      audio
        .play()
        .then(() => {
          setPlaying(true);
          sessionStorage.setItem(FLAG, 'done');
        })
        .catch(() => {
          // Autoplay blocked: start on the first interaction with the page.
          setNeedsTap(true);
          GESTURES.forEach((event) =>
            window.addEventListener(event, start, { passive: true }),
          );
        });
    }

    return () => {
      audio.removeEventListener('ended', onEnded);
      GESTURES.forEach((event) => window.removeEventListener(event, start));
    };
  }, []);

  function toggle() {
    const audio = getAudio();
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setNeedsTap(false);
          sessionStorage.setItem(FLAG, 'done');
        })
        .catch(() => setNeedsTap(true));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }

  const visible = playing || needsTap;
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
