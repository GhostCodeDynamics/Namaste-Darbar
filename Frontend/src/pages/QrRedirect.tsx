import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, QrCode, UtensilsCrossed } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { playQrAudioNow, preloadQrAudio } from '../components/QrAudio';
import { API_BASE_URL } from '../data/menu';
import { RESTAURANT_INFO } from '../data/restaurant';
import heroBiryaniImg from '../assets/images/hero_royal_biryani_1796569031265.jpg';
import curryNaanImg from '../assets/images/dish_butter_curry_naan_1796569030639.jpg';
import tandooriPlatterImg from '../assets/images/dish_tandoori_starters_1796569029905.jpg';
import gulabDessertImg from '../assets/images/dish_dessert_gulab.jpg';
import mintCoolerImg from '../assets/images/dish_drinks_mint_cooler.jpg';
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

const CTA_BY_SLUG: Record<string, { label: string; title: string; subtitle: string }> = {
  menu: {
    label: 'Explore Menu & Order',
    title: 'Fresh Flavors Await',
    subtitle: 'Handi Dum Biryani, Smoky Tandoori Starters & Comforting Curries — crafted fresh for your table.',
  },
  book: {
    label: 'Reserve a Table',
    title: 'Your Table Awaits',
    subtitle: 'Warm Indian hospitality and celebratory family dining at Namaste Darbar, Tarapur.',
  },
  review: {
    label: 'Share Your Review',
    title: 'Thank You for Dining',
    subtitle: 'Every review helps our kitchen serve Tarapur with even greater warmth and flavor.',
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
    label: 'Explore Namaste Darbar',
    title: 'Fresh Flavors Await',
    subtitle: 'Authentic Mughlai, Tandoori & North Indian Dining · Tarapur, Bihar',
  };

  function handleEnter() {
    if (opening) return;
    // Start MP3 synchronously inside tap/click so iOS & Android allow unmuted playback.
    playQrAudioNow();
    setOpening(true);

    const dest = target || FALLBACK_TARGETS[slug] || '/menu';
    const nextInternal = resolveInternalPath(dest);
    const delay = prefersReducedMotion ? 220 : 820;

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
      <div className="min-h-[100dvh] bg-[#14100E] text-white flex flex-col items-center justify-center px-4 sm:px-6 py-10 text-center overflow-x-clip">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.06] flex items-center justify-center mb-6">
          <QrCode className="w-7 h-7 text-[#D99B26]" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Ye QR link khul nahi paaya</h1>
        <p className="mt-2 text-sm text-white/60 max-w-sm">
          Internet check karein ya neeche se seedha aage badhein.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#C83226] hover:bg-[#A8241A] rounded-full transition-colors"
          >
            Go to website <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const liftDuration = prefersReducedMotion ? 0.2 : 0.78;
  const liftEase: [number, number, number, number] = [0.65, 0, 0.2, 1];

  return (
    <div className="relative min-h-[100dvh] overflow-x-clip bg-[#14100E]">
      {/* Pre-render internal destination underneath for a seamless upward culinary reveal */}
      {opening && internalPath && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.25, scale: 0.985, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderDestinationPage(internalPath)}
        </motion.div>
      )}

      {/* Elegant Full-Bleed Culinary Showcase Overlay */}
      <motion.div
        initial={{ y: '0%', opacity: 1 }}
        animate={opening ? { y: '-104%', opacity: 0.92 } : { y: '0%', opacity: 1 }}
        transition={{ duration: liftDuration, ease: liftEase }}
        className={`fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-center bg-[#14100E] text-white px-5 py-6 sm:py-10 ${
          opening ? 'pointer-events-none' : ''
        }`}
      >
        {/* Atmospheric blurred food backdrop — zero harsh lines or boxes */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <img
            src={heroBiryaniImg}
            alt=""
            className="w-full h-full object-cover scale-110 blur-xl opacity-30 saturate-125"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#120E0C]/90 via-[#16110E]/75 to-[#100C0A]/95" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[540px] h-[360px] sm:h-[540px] rounded-full bg-[#D99B26]/12 blur-[110px]" />
          <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#C83226]/15 blur-[100px]" />
        </div>

        <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center text-center">
          {/* Brand Signature Pill */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
            animate={opening ? { opacity: 0, y: -18 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.07] backdrop-blur-md shadow-sm"
          >
            <BrandLogo size="sm" className="!w-7 !h-7 sm:!w-8 sm:!h-8" />
            <span className="text-[11px] sm:text-xs font-medium tracking-[0.16em] uppercase text-[#F4E6D2]">
              Namaste Darbar · Tarapur
            </span>
          </motion.div>

          {/* Editorial Floating Food Medley — Clean Line-Free Dish Silhouettes */}
          <div className="relative mt-5 sm:mt-7 w-full max-w-[330px] sm:max-w-[390px] h-[190px] sm:h-[245px] flex items-center justify-center select-none">
            {/* Soft warm glow behind central plate */}
            <div
              aria-hidden="true"
              className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-[#D99B26]/20 blur-3xl pointer-events-none"
            />

            {/* Left Dish Card — Smoky Tandoori */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: -24, rotate: -10, scale: 0.9 }}
              animate={
                opening
                  ? { opacity: 0, x: -45, y: -24, rotate: -14, scale: 0.92 }
                  : { opacity: 1, x: 0, y: 0, rotate: -7, scale: 1 }
              }
              transition={{ duration: 0.65, delay: opening ? 0 : 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="relative -mr-6 sm:-mr-8 mt-5 w-[104px] h-[126px] sm:w-[132px] sm:h-[160px] rounded-[26px] overflow-hidden shadow-[0_18px_38px_rgba(0,0,0,0.6)]"
            >
              <img
                src={tandooriPlatterImg}
                alt="Smoky Tandoori Platter"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-2 inset-x-2 text-[10px] font-medium text-white/95 truncate">
                Tandoor
              </span>
            </motion.div>

            {/* Centerpiece Dish — Royal Dum Biryani */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.9 }}
              animate={
                opening
                  ? { opacity: 0, y: -32, scale: 1.06 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              transition={{ duration: 0.7, delay: opening ? 0 : 0.03, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[142px] h-[176px] sm:w-[178px] sm:h-[222px] rounded-full overflow-hidden shadow-[0_24px_54px_rgba(0,0,0,0.72)]"
            >
              <img
                src={heroBiryaniImg}
                alt="Royal Handi Dum Biryani"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute bottom-3.5 inset-x-2 flex flex-col items-center">
                <span className="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-[10px] font-semibold tracking-wider uppercase text-[#F5C563]">
                  Chef&apos;s Kitchen
                </span>
              </div>
            </motion.div>

            {/* Right Dish Card — Curries & Garlic Naan */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: 24, rotate: 10, scale: 0.9 }}
              animate={
                opening
                  ? { opacity: 0, x: 45, y: -24, rotate: 14, scale: 0.92 }
                  : { opacity: 1, x: 0, y: 0, rotate: 7, scale: 1 }
              }
              transition={{ duration: 0.65, delay: opening ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative -ml-6 sm:-ml-8 mt-5 w-[104px] h-[126px] sm:w-[132px] sm:h-[160px] rounded-[26px] overflow-hidden shadow-[0_18px_38px_rgba(0,0,0,0.6)]"
            >
              <img
                src={curryNaanImg}
                alt="Rich Indian Curries & Garlic Naan"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-2 inset-x-2 text-[10px] font-medium text-white/95 truncate">
                Rich Curries
              </span>
            </motion.div>

            {/* Subtle Small Accent Food Bubbles */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.6 }}
              animate={opening ? { opacity: 0, scale: 0.7 } : { opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: opening ? 0 : 0.2 }}
              className="hidden sm:block absolute -left-2 top-3 w-12 h-12 rounded-full overflow-hidden shadow-lg"
            >
              <img src={mintCoolerImg} alt="Chilled Mocktails" className="w-full h-full object-cover" />
            </motion.div>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.6 }}
              animate={opening ? { opacity: 0, scale: 0.7 } : { opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: opening ? 0 : 0.24 }}
              className="hidden sm:block absolute -right-2 top-4 w-12 h-12 rounded-full overflow-hidden shadow-lg"
            >
              <img src={gulabDessertImg} alt="Indian Sweets" className="w-full h-full object-cover" />
            </motion.div>
          </div>

          {/* Warm Editorial Headline & Subtitle — zero decorative horizontal rules */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={opening ? { opacity: 0, y: -16 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: opening ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 sm:mt-6 flex flex-col items-center"
          >
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#FCF8F2] leading-[1.12]">
              {copy.title}
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#E6DDD0]/80 leading-relaxed max-w-xs sm:max-w-sm">
              {copy.subtitle}
            </p>
          </motion.div>

          {/* Sleek Tactile Action Pill */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={opening ? { opacity: 0, scale: 0.96 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: opening ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 sm:mt-8 w-full sm:w-auto flex flex-col items-center"
          >
            <button
              type="button"
              onClick={handleEnter}
              disabled={opening || (resolving && !target)}
              className="group w-full max-w-[290px] sm:w-auto inline-flex items-center justify-center gap-3 min-h-[52px] px-8 py-3.5 text-[15px] font-semibold text-white bg-gradient-to-r from-[#C83226] to-[#B0261B] hover:from-[#D93B2E] hover:to-[#C83226] rounded-full shadow-[0_14px_38px_-6px_rgba(200,50,38,0.6)] transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70"
            >
              <UtensilsCrossed className="w-4 h-4 text-[#F6CA6E] shrink-0" aria-hidden="true" />
              <span>{resolving && !target ? 'Opening kitchen…' : copy.label}</span>
              <ArrowRight
                className="w-4 h-4 text-white/90 transition-transform group-hover:translate-x-0.5 shrink-0"
                aria-hidden="true"
              />
            </button>

            <p className="mt-3.5 text-[11px] text-white/50 tracking-wide">
              Open Daily · 11:00 AM – 11:00 PM
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
