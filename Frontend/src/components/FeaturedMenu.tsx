import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, MessageCircle, Pause, Play, X } from 'lucide-react';
import { useGooglePlace, type LivePlacePhoto } from '../context/GooglePlaceContext';
import { MENU_CATEGORIES, MENU_ITEMS, type DietaryType, type MenuCategory, type MenuItem } from '../data/menu';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';
import { ImageWithFallback } from './ImageWithFallback';

function DietaryMark({ type }: { type: DietaryType }) {
  if (type === 'veg') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#157347]">
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-[#157347] shrink-0"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#157347]" />
        </span>
        <span>Veg</span>
      </span>
    );
  }
  if (type === 'non-veg') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C83226]">
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-[#C83226] shrink-0"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#C83226]" />
        </span>
        <span>Non-Veg</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5650]">
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-[#157347] shrink-0"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#157347]" />
      </span>
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-[#C83226] shrink-0"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#C83226]" />
      </span>
      <span>Veg / Non-Veg</span>
    </span>
  );
}

export function FeaturedMenu() {
  const { photos: liveGooglePhotos, place } = useGooglePlace();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('All');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [fullMenuOpen, setFullMenuOpen] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);

  const { row1Photos, row2Photos } = useMemo(() => {
    if (liveGooglePhotos.length === 0) {
      return { row1Photos: [] as LivePlacePhoto[], row2Photos: [] as LivePlacePhoto[] };
    }
    const ensureMinimum = (items: LivePlacePhoto[]): LivePlacePhoto[] => {
      if (items.length === 0) return [];
      const result: LivePlacePhoto[] = [...items];
      while (result.length < 5) {
        result.push(...items);
      }
      return result.slice(0, Math.max(5, items.length));
    };

    const half = Math.ceil(liveGooglePhotos.length / 2);
    const firstHalf = liveGooglePhotos.slice(0, half);
    const secondHalf =
      liveGooglePhotos.length > 1
        ? liveGooglePhotos.slice(half)
        : [...liveGooglePhotos].reverse();

    return {
      row1Photos: ensureMinimum(firstHalf),
      row2Photos: ensureMinimum(secondHalf.length > 0 ? secondHalf : firstHalf),
    };
  }, [liveGooglePhotos]);

  const filteredItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' ? true : item.category === selectedCategory;
      const matchesDiet =
        dietaryFilter === 'all'
          ? true
          : dietaryFilter === 'veg'
            ? item.dietary === 'veg' || item.dietary === 'veg-nonveg'
            : item.dietary === 'non-veg' || item.dietary === 'veg-nonveg';
      return matchesCategory && matchesDiet;
    });
  }, [selectedCategory, dietaryFilter]);

  const displayedItems = useMemo(() => {
    if (selectedCategory === 'All' && dietaryFilter === 'all') {
      return filteredItems.slice(0, 6);
    }
    return filteredItems;
  }, [filteredItems, selectedCategory, dietaryFilter]);

  const groupedFullMenu = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    for (const item of MENU_ITEMS) {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    }
    return Object.entries(groups);
  }, []);

  useEffect(() => {
    if (!fullMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [fullMenuOpen]);

  return (
    <section id="menu" aria-labelledby="menu-heading" className="bg-[#FAFAF8] py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C83226] mb-3">Our Menu</p>
            <h2
              id="menu-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
            >
              Freshly Prepared Favorites
            </h2>
            <p className="mt-3 text-base text-[#5C5650] leading-relaxed">
              Handi biryani, sizzling tandoori starters, rolls, momos, and comforting North Indian
              curries — average dining spend{' '}
              <span className="font-semibold text-[#161412] tabular-nums">
                {RESTAURANT_INFO.priceRangeLabel}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFullMenuOpen(true)}
            className="inline-flex items-center justify-center gap-2 self-start md:self-auto min-h-[46px] px-5 py-2.5 text-sm font-semibold text-[#161412] bg-white hover:bg-[#161412] hover:text-white border border-black/[0.1] transition-colors rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>View Full Menu</span>
          </button>
        </div>

        {/* Modern Category Tabs & Dietary Switch */}
        <div className="mt-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div
            role="tablist"
            aria-label="Menu categories"
            className="flex flex-wrap items-center gap-2"
          >
            {MENU_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 rounded-xl cursor-pointer ${
                    isActive
                      ? 'bg-[#161412] text-white'
                      : 'bg-white text-[#5C5650] hover:text-[#161412] hover:bg-[#F4F2EE] border border-black/[0.06]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Dietary preference filter"
            className="inline-flex items-center self-start lg:self-auto bg-[#EAE6DF]/70 p-1 rounded-xl shrink-0"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non-veg', label: 'Non-Veg' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setDietaryFilter(option.id)}
                className={`min-h-[34px] px-3.5 py-1 text-xs font-semibold transition-all whitespace-nowrap shrink-0 rounded-lg cursor-pointer ${
                  dietaryFilter === option.id
                    ? 'bg-white text-[#161412] shadow-xs'
                    : 'text-[#5C5650] hover:text-[#161412]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Photo-First Modern Menu Grid */}
        {displayedItems.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl mt-8 px-6 shadow-[0_2px_12px_rgba(22,20,18,0.04)]">
            <p className="font-serif text-2xl text-[#161412]">No dishes match this filter</p>
            <p className="text-sm text-[#5C5650] mt-2">
              Try another category or reset your dietary filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setDietaryFilter('all');
              }}
              className="mt-5 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl cursor-pointer"
            >
              Show Featured Menu
            </button>
          </div>
        ) : (
          <div className="mt-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedItems.map((item) => (
              <article
                key={item.id}
                className="group bg-white rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_2px_12px_rgba(22,20,18,0.04)] hover:shadow-[0_12px_32px_rgba(22,20,18,0.09)] transition-all duration-200 hover:-translate-y-0.5"
              >
                <div>
                  {item.image ? (
                    <div className="aspect-[4/3] overflow-hidden bg-[#F4F2EE]">
                      <ImageWithFallback
                        src={item.image}
                        alt={`${item.name} — ${item.category} at Namaste Darbar`}
                        fallbackTitle={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                  ) : (
                    <div className="px-6 pt-5 pb-2 bg-[#F4F2EE]/75 flex items-center justify-between text-xs text-[#5C5650]">
                      <span className="font-medium text-[#161412]">{item.category}</span>
                      <DietaryMark type={item.dietary} />
                    </div>
                  )}

                  <div className="p-6">
                    {item.image && (
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5C5650] mb-2">
                        <span>{item.category}</span>
                        <DietaryMark type={item.dietary} />
                      </div>
                    )}

                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#161412] leading-snug">
                      {item.name}
                    </h3>

                    <p className="mt-2 text-sm text-[#5C5650] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-5 pt-4 border-t border-black/[0.06] flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#161412] tabular-nums">
                    {item.price ?? 'Price on Menu'}
                  </span>

                  <a
                    href={buildWhatsAppUrl(WHATSAPP_MESSAGES.dishEnquiry(item.name))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 text-xs font-semibold text-[#C83226] bg-[#FDF2F0] hover:bg-[#C83226] hover:text-white transition-colors rounded-xl whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enquire</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Quiet Single Transparent Note Below Grid */}
        <p className="mt-6 text-xs text-[#5C5650] text-center">
          Itemized dish prices are editable placeholders until published —{' '}
          <a
            href={buildWhatsAppUrl(WHATSAPP_MESSAGES.menuEnquiry)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#C83226] hover:underline"
          >
            ask today’s live menu on WhatsApp
          </a>
          .
        </p>

        {/* Live Real Food & Dining Photos from Google Business Profile — Dual Auto-Scroll Rows */}
        {liveGooglePhotos.length > 0 && (
          <div
            className={`mt-16 pt-12 border-t border-black/[0.08] ${
              marqueePaused ? 'darbar-marquee-paused' : ''
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-sm font-medium text-[#C83226]">Google Business Profile</p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#161412] mt-1">
                  Real Food &amp; Dining Photos at Namaste Darbar
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMarqueePaused((prev) => !prev)}
                  aria-pressed={marqueePaused}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#161412] bg-white border border-black/[0.1] hover:bg-[#F4F2EE] transition-colors rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {marqueePaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <a
                  href={place?.googleMapsURI || RESTAURANT_INFO.googleMapsFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#161412] hover:text-[#C83226] underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>View all on Google</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="relative space-y-4 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 z-10 bg-gradient-to-r from-[#FAFAF8] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 z-10 bg-gradient-to-l from-[#FAFAF8] to-transparent"
              />

              {/* Row 1: Smooth Auto-Scroll Right */}
              <div className="darbar-marquee-row overflow-hidden">
                <div className="darbar-marquee-track-right gap-4 pr-4">
                  {[...row1Photos, ...row1Photos].map((photo, idx) => {
                    const isDuplicate = idx >= row1Photos.length;
                    const firstAttr = photo.authorAttributions[0];
                    return (
                      <figure
                        key={`row1-${photo.id}-${idx}`}
                        aria-hidden={isDuplicate || undefined}
                        className="w-[240px] sm:w-[280px] shrink-0 bg-white rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(22,20,18,0.05)] flex flex-col"
                      >
                        <a
                          href="#gallery"
                          tabIndex={isDuplicate ? -1 : undefined}
                          className="block aspect-[4/3] overflow-hidden bg-[#F4F2EE]"
                          aria-label="View Namaste Darbar photo in gallery"
                        >
                          <ImageWithFallback
                            src={photo.src}
                            alt="Real food and dining photograph from Namaste Darbar Tarapur"
                            fallbackTitle="Namaste Darbar"
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </a>
                        <figcaption className="px-3.5 py-2.5 text-[11px] text-[#5C5650] flex items-center justify-between gap-1.5">
                          <span className="truncate">
                            {firstAttr ? (
                              firstAttr.uri ? (
                                <a
                                  href={firstAttr.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  tabIndex={isDuplicate ? -1 : undefined}
                                  className="text-[#161412] font-medium hover:underline"
                                >
                                  {firstAttr.displayName}
                                </a>
                              ) : (
                                firstAttr.displayName
                              )
                            ) : (
                              'Namaste Darbar'
                            )}
                          </span>
                          <span className="text-[#C83226] font-medium shrink-0">Google</span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Smooth Auto-Scroll Left */}
              <div className="darbar-marquee-row overflow-hidden">
                <div className="darbar-marquee-track-left gap-4 pr-4">
                  {[...row2Photos, ...row2Photos].map((photo, idx) => {
                    const isDuplicate = idx >= row2Photos.length;
                    const firstAttr = photo.authorAttributions[0];
                    return (
                      <figure
                        key={`row2-${photo.id}-${idx}`}
                        aria-hidden={isDuplicate || undefined}
                        className="w-[240px] sm:w-[280px] shrink-0 bg-white rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(22,20,18,0.05)] flex flex-col"
                      >
                        <a
                          href="#gallery"
                          tabIndex={isDuplicate ? -1 : undefined}
                          className="block aspect-[4/3] overflow-hidden bg-[#F4F2EE]"
                          aria-label="View Namaste Darbar photo in gallery"
                        >
                          <ImageWithFallback
                            src={photo.src}
                            alt="Real food and dining photograph from Namaste Darbar Tarapur"
                            fallbackTitle="Namaste Darbar"
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </a>
                        <figcaption className="px-3.5 py-2.5 text-[11px] text-[#5C5650] flex items-center justify-between gap-1.5">
                          <span className="truncate">
                            {firstAttr ? (
                              firstAttr.uri ? (
                                <a
                                  href={firstAttr.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  tabIndex={isDuplicate ? -1 : undefined}
                                  className="text-[#161412] font-medium hover:underline"
                                >
                                  {firstAttr.displayName}
                                </a>
                              ) : (
                                firstAttr.displayName
                              )
                            ) : (
                              'Namaste Darbar'
                            )}
                          </span>
                          <span className="text-[#C83226] font-medium shrink-0">Google</span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full Menu Modal Sheet */}
      {fullMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="full-menu-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#161412]/70 backdrop-blur-xs"
          onClick={() => setFullMenuOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-white rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 sm:px-8 py-5 flex items-center justify-between border-b border-black/[0.07]">
              <div>
                <p className="text-xs font-semibold text-[#C83226]">Namaste Darbar · Tarapur</p>
                <h3
                  id="full-menu-modal-title"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#161412] mt-0.5"
                >
                  Complete Menu Directory
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFullMenuOpen(false)}
                aria-label="Close full menu"
                className="w-10 h-10 rounded-xl bg-[#F4F2EE] flex items-center justify-center text-[#161412] hover:bg-[#161412] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              <div className="rounded-2xl bg-[#F4F2EE] p-4 text-xs sm:text-sm text-[#5C5650]">
                Itemized dish prices are editable placeholders — confirm today’s live menu prices
                directly in-restaurant or via WhatsApp.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
                {groupedFullMenu.map(([category, items]) => (
                  <div key={category}>
                    <h4 className="font-serif text-2xl font-semibold text-[#161412] pb-2.5 border-b border-black/[0.08]">
                      {category}
                    </h4>
                    <ul className="mt-4 space-y-4">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="pb-3.5 border-b border-black/[0.06] last:border-b-0"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-[#161412] text-sm sm:text-base">
                                {item.name}
                              </p>
                              <div className="mt-1">
                                <DietaryMark type={item.dietary} />
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#C83226] whitespace-nowrap shrink-0 tabular-nums">
                              {item.price ?? 'Price on Menu'}
                            </span>
                          </div>
                          <p className="text-xs text-[#5C5650] mt-1.5 leading-relaxed">
                            {item.description}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="sticky bottom-0 bg-[#FAFAF8] border-t border-black/[0.07] px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5C5650] tabular-nums">
                Average spend: {RESTAURANT_INFO.priceRangeLabel} · Call {RESTAURANT_INFO.phoneDisplay}
              </span>
              <a
                href={buildWhatsAppUrl(WHATSAPP_MESSAGES.menuEnquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Ask Live Prices on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
