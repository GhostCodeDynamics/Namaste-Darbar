import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, QrCode, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { playQrAudioNow, preloadQrAudio } from '../components/QrAudio';
import { API_BASE_URL } from '../data/menu';
import { RESTAURANT_INFO } from '../data/restaurant';
import { AboutPage } from './AboutPage';
import { ContactPage } from './ContactPage';
import { GalleryPage } from './GalleryPage';
import { Home } from './Home';
import { MenuPage } from './MenuPage';
import { ReservationPage } from './ReservationPage';
import { ReviewsPage } from './ReviewsPage';

/** Offline fallbacks used only when the backend cannot be reached. */
const FALLBACK_TARGETS: Record<string, string> = {
  menu: '/menu',
  review: RESTAURANT_INFO.googleReviewsUrl,
  book: '/reserve',
};

const CTA_BY_SLUG: Record<string, { label: string; subtitle: string }> = {
  menu: {
    label: 'Open Royal Menu',
    subtitle: 'Handi Biryani, Tandoori Classics, Curries & Freshly Made Snacks',
  },
  book: {
    label: 'Reserve a Table',
    subtitle: 'Book a welcoming family dining table at Namaste Darbar, Tarapur',
  },
  review: {
    label: 'Share Your Review',
    subtitle: 'Thank you for dining with us at Namaste Darbar, Tarapur',
  },
};

function resolveInternalPath(target: string): string | null {
  try {
    const url = new URL(target, window.location.origin);
    if (url.origin === window.location.origin || url.hostname === 'namastedarbar.vercel.app') {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    if (target.startsWith('/')) return target;
  }
  return null;
}

function renderDestinationPage(pathWithQuery: string) {
  const pathname = pathWithQuery.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (pathname === '/menu') return <MenuPage />;
  if (pathname === '/about') return <AboutPage />;
  if (pathname === '/gallery') return <GalleryPage />;
  if (pathname === '/reviews') return <ReviewsPage />;
  if (pathname === '/contact') return <ContactPage />;
  if (pathname === '/reserve' || pathname === '/reservation') return <ReservationPage />;
  return <Home />;
}

export function QrRedirect({ slug }: { slug: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [target, setTarget] = useState<string | null>(FALLBACK_TARGETS[slug] ?? null);
  const [resolving, setResolving] = useState(true);
  const [failed, setFailed] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    document.title = 'Swagat Hai · Namaste Darbar';
    preloadQrAudio();

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);

    fetch(`${API_BASE_URL}/api/links/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('no link'))))
      .then((data: { target?: string }) => {
        if (cancelled) return;
        if (data.target) {
          setTarget(data.target);
          setFailed(false);
        } else if (!FALLBACK_TARGETS[slug]) {
          setFailed(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (!FALLBACK_TARGETS[slug]) {
          setFailed(true);
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) setResolving(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [slug]);

  const internalPath = useMemo(() => (target ? resolveInternalPath(target) : null), [target]);
  const copy = CTA_BY_SLUG[slug] || {
    label: 'Enter Darbar',
    subtitle: 'Taste the Royal Flavors of India · Tarapur, Bihar',
  };

  function handleEnter() {
    if (opening) return;
    // Start MP3 synchronously inside tap/click so iOS & Android allow unmuted playback.
    playQrAudioNow();
    setOpening(true);

    const dest = target || FALLBACK_TARGETS[slug] || '/menu';
    const nextInternal = resolveInternalPath(dest);
    const delay = prefersReducedMotion ? 220 : 900;

    window.setTimeout(() => {
      if (nextInternal) {
        const parsed = new URL(nextInternal, window.location.origin);
        window.history.replaceState({}, '', parsed.pathname + parsed.search + parsed.hash);
        window.dispatchEvent(new PopStateEvent('popstate'));
        if (parsed.hash) {
          window.requestAnimationFrame(() => {
            document.getElementById(parsed.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      } else {
        window.location.replace(dest);
      }
    }, delay);
  }

  if (failed && !target) {
    return (
      <div className="min-h-[100dvh] bg-[#161412] text-white flex flex-col items-center justify-center px-4 sm:px-6 py-10 text-center overflow-x-clip">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.06] ring-1 ring-white/10 flex items-center justify-center mb-6">
          <QrCode className="w-7 h-7 text-[#D99B26]" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Ye QR link khul nahi paaya</h1>
        <p className="mt-2 text-sm text-white/60 max-w-sm">
          Internet check karein ya neeche se seedha aage badhein.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#C83226] hover:bg-[#A8241A] rounded-xl transition-colors"
          >
            Go to website <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const doorDuration = prefersReducedMotion ? 0.2 : 0.85;
  const doorEase: [number, number, number, number] = [0.76, 0, 0.24, 1];

  return (
    <div className="relative min-h-[100dvh] overflow-x-clip">
      {/* Pre-render internal destination underneath so parting the Darbar doors reveals it seamlessly */}
      {opening && internalPath && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.4, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderDestinationPage(internalPath)}
        </motion.div>
      )}

      {/* Royal Darbar Parting Curtain / Palace Doors Overlay */}
      <div
        className={`fixed inset-0 z-50 overflow-hidden flex items-center justify-center ${
          opening ? 'pointer-events-none' : ''
        }`}
      >
        {/* Left Royal Darbar Door */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '0%' }}
          animate={{ x: opening ? '-102%' : '0%' }}
          transition={{ duration: doorDuration, ease: doorEase }}
          className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#231412] via-[#171110] to-[#110D0C] border-r-2 border-[#D99B26]/80 shadow-[12px_0_40px_rgba(0,0,0,0.65)]"
        >
          {/* Ornamental Inner Palace Arch / Frame */}
          <div className="absolute inset-3 sm:inset-5 border border-[#D99B26]/25 rounded-l-2xl pointer-events-none" />
          <div className="absolute inset-y-6 right-3 w-[1px] bg-gradient-to-b from-transparent via-[#D99B26]/55 to-transparent" />
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#C83226]/20 blur-3xl pointer-events-none" />
        </motion.div>

        {/* Right Royal Darbar Door */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '0%' }}
          animate={{ x: opening ? '102%' : '0%' }}
          transition={{ duration: doorDuration, ease: doorEase }}
          className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#231412] via-[#171110] to-[#110D0C] border-l-2 border-[#D99B26]/80 shadow-[-12px_0_40px_rgba(0,0,0,0.65)]"
        >
          <div className="absolute inset-3 sm:inset-5 border border-[#D99B26]/25 rounded-r-2xl pointer-events-none" />
          <div className="absolute inset-y-6 left-3 w-[1px] bg-gradient-to-b from-transparent via-[#D99B26]/55 to-transparent" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#D99B26]/15 blur-3xl pointer-events-none" />
        </motion.div>

        {/* Center Royal Seal, Greeting & Enter CTA */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.96 }}
          animate={
            opening
              ? { opacity: 0, scale: 1.06 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={{ duration: opening ? 0.25 : 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-sm mx-auto px-6 py-8 text-center text-white flex flex-col items-center"
        >
          <div className="p-1.5 rounded-full bg-gradient-to-b from-[#F2B84B]/50 to-[#D99B26]/15 shadow-[0_0_40px_rgba(217,155,38,0.28)]">
            <BrandLogo size="lg" />
          </div>

          <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.26em] uppercase text-[#F2B84B]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Swagat Hai</span>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          </p>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-2 tracking-tight text-white">
            Namaste Darbar
          </h1>

          <p className="text-xs uppercase tracking-[0.2em] text-white/55 mt-1.5">
            {RESTAURANT_INFO.officialSubtitle}
          </p>

          <div className="w-28 h-[1px] bg-gradient-to-r from-transparent via-[#D99B26]/70 to-transparent my-5" />

          <p className="text-sm text-white/80 leading-relaxed max-w-xs">
            {copy.subtitle}
          </p>

          <button
            type="button"
            onClick={handleEnter}
            disabled={opening || (resolving && !target)}
            className="mt-7 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 min-h-[52px] px-8 py-3.5 text-base font-semibold text-white bg-gradient-to-r from-[#C83226] to-[#B0261B] hover:from-[#D93B2E] hover:to-[#C83226] ring-1 ring-[#F2B84B]/60 rounded-2xl shadow-[0_10px_32px_rgba(200,50,38,0.45)] transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70"
          >
            <span>{resolving && !target ? 'Loading…' : copy.label}</span>
            <ArrowRight className="w-4 h-4 text-[#F2B84B]" aria-hidden="true" />
          </button>

          <p className="mt-4 text-[11px] text-white/45 tracking-wide">
            Tarapur Main Market · Munger, Bihar
          </p>
        </motion.div>
      </div>
    </div>
  );
}
