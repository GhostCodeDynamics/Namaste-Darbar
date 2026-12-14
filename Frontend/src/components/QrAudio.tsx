import { useEffect, useRef, useState } from 'react';
import { Music, Pause } from 'lucide-react';

/**
 * Background music that plays ONCE when the visitor arrives through a QR code.
 *
 * Calling `playQrAudioNow()` synchronously inside a tap/click handler (such as
 * the Royal Darbar "Open Menu" entrance button on /q/:slug) guarantees instant
 * unmuted playback on iOS Safari, Android Chrome, and all desktop browsers.
 */
const TRACK_URL = '/assets/line2_neerja_FINAL_bg.mp3';
const FLAG = 'nd_qr_scan';
const QR_EVENT = 'nd:qr-scan';

let sharedAudio: HTMLAudioElement | null = null;

function getAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio(TRACK_URL);
    sharedAudio.loop = false;
    sharedAudio.volume = 0.45;
    sharedAudio.preload = 'auto';
    sharedAudio.setAttribute('playsinline', '');
  }
  return sharedAudio;
}

export function preloadQrAudio() {
  try {
    const audio = getAudio();
    if (audio.readyState === 0) {
      audio.load();
    }
  } catch {
    // Ignore preload failures on restricted browsers.
  }
}

export function markQrScan() {
  try {
    sessionStorage.setItem(FLAG, '1');
    window.dispatchEvent(new Event(QR_EVENT));
  } catch {
    // Ignore storage errors in private mode.
  }
}

/**
 * Synchronously starts the welcome MP3 inside a user tap/click handler.
 */
export function playQrAudioNow() {
  try {
    const audio = getAudio();
    if (!audio.paused) return;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          try {
            sessionStorage.setItem(FLAG, 'done');
          } catch {
            // Ignore storage errors.
          }
          window.dispatchEvent(new Event(QR_EVENT));
        })
        .catch(() => {
          markQrScan();
        });
    }
  } catch {
    markQrScan();
  }
}

function consumeQrQueryFlag(): boolean {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('qr') === '1') {
      sessionStorage.setItem(FLAG, '1');
      url.searchParams.delete('qr');
      const clean = url.pathname + url.search + url.hash;
      window.history.replaceState({}, '', clean);
      return true;
    }
  } catch {
    // Ignore URL errors.
  }
  return false;
}

const UNLOCK_EVENTS = ['touchend', 'pointerup', 'click', 'keydown'] as const;

export function QrAudio({ hidden = false }: { hidden?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onCartBar = (e: Event) => {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      setCartOpen(Boolean(detail?.open));
    };
    window.addEventListener('nd:cart-bar', onCartBar);
    return () => window.removeEventListener('nd:cart-bar', onCartBar);
  }, []);

  useEffect(() => {
    const audio = getAudio();

    let listenersAttached = false;

    const removeUnlockListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      UNLOCK_EVENTS.forEach((event) =>
        window.removeEventListener(event, unlockAndPlay, { capture: true }),
      );
    };

    const onEnded = () => {
      setPlaying(false);
      setNeedsTap(false);
      removeUnlockListeners();
      try {
        sessionStorage.setItem(FLAG, 'done');
      } catch {
        // Ignore storage errors.
      }
    };

    const onPlay = () => {
      setPlaying(true);
      setNeedsTap(false);
      removeUnlockListeners();
    };

    const onPause = () => {
      if (!audio.ended) setPlaying(false);
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    const unlockAndPlay = (event: Event) => {
      if (buttonRef.current && event.target instanceof Node && buttonRef.current.contains(event.target)) {
        return;
      }
      if (!audio.paused) {
        removeUnlockListeners();
        return;
      }
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setNeedsTap(false);
          try {
            sessionStorage.setItem(FLAG, 'done');
          } catch {
            // Ignore storage errors.
          }
          removeUnlockListeners();
        })
        .catch(() => {
          setNeedsTap(true);
        });
    };

    const attachUnlockListeners = () => {
      if (listenersAttached) return;
      listenersAttached = true;
      UNLOCK_EVENTS.forEach((event) =>
        window.addEventListener(event, unlockAndPlay, { capture: true, passive: true }),
      );
    };

    const syncOrTrigger = () => {
      const hasQueryFlag = consumeQrQueryFlag();
      let fromQr = hasQueryFlag;
      try {
        fromQr = fromQr || sessionStorage.getItem(FLAG) === '1';
      } catch {
        // Ignore storage errors.
      }

      if (!audio.paused) {
        setPlaying(true);
        setNeedsTap(false);
        return;
      }

      if (!fromQr) return;

      preloadQrAudio();
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setNeedsTap(false);
          try {
            sessionStorage.setItem(FLAG, 'done');
          } catch {
            // Ignore storage errors.
          }
        })
        .catch(() => {
          setNeedsTap(true);
          attachUnlockListeners();
        });
    };

    syncOrTrigger();
    window.addEventListener(QR_EVENT, syncOrTrigger);

    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      window.removeEventListener(QR_EVENT, syncOrTrigger);
      removeUnlockListeners();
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
          try {
            sessionStorage.setItem(FLAG, 'done');
          } catch {
            // Ignore storage errors.
          }
        })
        .catch(() => setNeedsTap(true));
    } else {
      audio.pause();
      setPlaying(false);
      setNeedsTap(true);
    }
  }

  if (hidden || (!playing && !needsTap)) return null;

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-label={playing ? 'Pause welcome music' : 'Play welcome music'}
      className={`fixed left-4 ${
        cartOpen ? 'bottom-[78px]' : 'bottom-4'
      } z-40 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full text-xs font-semibold shadow-lg transition-all cursor-pointer ${
        playing
          ? 'bg-[#161412] text-white ring-1 ring-white/15 hover:bg-black'
          : 'bg-[#C83226] text-white ring-2 ring-[#D99B26]/80 hover:bg-[#A8241A]'
      }`}
    >
      {playing ? (
        <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Music className="w-3.5 h-3.5 shrink-0 animate-pulse" aria-hidden="true" />
      )}
      <span>{playing ? 'Pause music' : 'Tap to play music'}</span>
    </button>
  );
}
