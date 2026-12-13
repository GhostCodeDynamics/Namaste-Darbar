import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MapPin, Star } from 'lucide-react';
import { HERO_IMAGE, RESTAURANT_INFO } from '../data/restaurant';
import { Link } from '../lib/router';
import { ImageWithFallback } from './ImageWithFallback';

const REAL_HANDI_BIRYANI = '/assets/aistudio/image_19f25069.png';

export function Hero() {
  const prefersReducedMotion = useReducedMotion();

  const initialFade = prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 };
  const animateFade = { opacity: 1, y: 0 };

  return (
    <section
      id="home"
      className="relative bg-[#FAFAF8] text-[#161412] pt-24 pb-12 md:pt-32 md:pb-16 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Crisp Asymmetric Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <motion.p
              initial={initialFade}
              animate={animateFade}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm font-medium text-[#C83226] mb-4"
            >
              {RESTAURANT_INFO.officialSubtitle} · {RESTAURANT_INFO.shortLocation}
            </motion.p>

            <motion.h1
              initial={initialFade}
              animate={animateFade}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif font-semibold text-[#161412] leading-[1.06] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(2.15rem, 4.8vw, 4.25rem)' }}
            >
              Experience the Royal Taste of India
            </motion.h1>

            <motion.p
              initial={initialFade}
              animate={animateFade}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 sm:mt-6 text-base sm:text-lg text-[#5C5650] leading-relaxed max-w-xl"
            >
              Discover delicious food, authentic flavors, and warm hospitality at Namaste Darbar. A
              place where every meal brings people together.
            </motion.p>

            <motion.div
              initial={initialFade}
              animate={animateFade}
              transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5"
            >
              <Link
                href="/menu"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[50px] px-6 sm:px-7 py-3 text-sm sm:text-base font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(200,50,38,0.22)]"
              >
                <span>Explore Our Menu</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[50px] px-6 py-3 text-sm sm:text-base font-semibold text-[#161412] bg-white hover:bg-[#F4F2EE] border border-black/[0.1] transition-colors rounded-xl whitespace-nowrap shrink-0"
              >
                <MapPin className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                <span>Visit Restaurant</span>
              </Link>
            </motion.div>
          </div>

          {/* Right Photo-First Bento Showcase */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 grid grid-cols-12 gap-3.5 sm:min-h-[440px] lg:min-h-[500px]"
          >
            {/* Primary Real Dish Photo */}
            <div className="col-span-12 sm:col-span-7 h-[250px] sm:h-auto relative rounded-3xl overflow-hidden bg-[#161412] shadow-[0_14px_40px_rgba(22,20,18,0.1)]">
              <ImageWithFallback
                src={REAL_HANDI_BIRYANI}
                alt="Real Namaste Darbar Handi Biryani topped with boiled eggs, fried onions, and fresh coriander"
                fallbackTitle="Handi Biryani"
                priority
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-xs font-medium text-white/80">Served Hot at Namaste Darbar</p>
                <p className="font-serif text-lg sm:text-xl font-semibold leading-tight mt-0.5">
                  Signature Handi Biryani
                </p>
              </div>
            </div>

            {/* Right Stack: Editorial Spread + Compact Rating Highlight */}
            <div className="col-span-12 sm:col-span-5 grid grid-cols-12 sm:flex sm:flex-col gap-3.5">
              <div className="col-span-5 sm:flex-1 min-h-[132px] sm:min-h-0 relative rounded-3xl overflow-hidden bg-[#161412] shadow-[0_10px_30px_rgba(22,20,18,0.08)]">
                <ImageWithFallback
                  src={HERO_IMAGE}
                  alt="Aromatic saffron Dum Biryani in a brass handi with cooling raita"
                  fallbackTitle="Royal Indian Flavors"
                  priority
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="col-span-7 sm:col-span-12 rounded-3xl bg-[#161412] text-white p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-[#F2B84B] text-sm font-semibold tabular-nums">
                  <Star className="w-4 h-4 fill-[#F2B84B] text-[#F2B84B]" aria-hidden="true" />
                  <span>{RESTAURANT_INFO.googleRating} / 5</span>
                </div>
                <p className="font-serif text-base sm:text-lg lg:text-xl font-medium leading-snug mt-2">
                  Loved by families across Tarapur
                </p>
                <p className="text-[11px] sm:text-xs text-white/65 mt-1.5 tabular-nums leading-relaxed">
                  {RESTAURANT_INFO.googleReviewCount} Google Reviews ·{' '}
                  <span className="whitespace-nowrap">{RESTAURANT_INFO.priceRange}</span>
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width Clean Restaurant Fact Strip */}
        <div className="mt-10 md:mt-16 pt-6 sm:pt-7 border-t border-black/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-4 sm:gap-x-8">
          <div>
            <p className="text-xs font-medium text-[#5C5650]">Google Rating</p>
            <p className="mt-1 text-sm sm:text-base lg:text-lg font-semibold text-[#161412] tabular-nums">
              {RESTAURANT_INFO.googleRating}/5 · {RESTAURANT_INFO.googleReviewCount} reviews
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5650]">Price Range</p>
            <p className="mt-1 text-sm sm:text-base lg:text-lg font-semibold text-[#161412] tabular-nums">
              {RESTAURANT_INFO.priceRange} per person
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5650]">Daily Hours</p>
            <p className="mt-1 text-sm sm:text-base lg:text-lg font-semibold text-[#161412] tabular-nums">
              {RESTAURANT_INFO.operatingHours}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5650]">Location</p>
            <p className="mt-1 text-sm sm:text-base lg:text-lg font-semibold text-[#161412]">
              In front of Shiv Market, Tarapur
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
