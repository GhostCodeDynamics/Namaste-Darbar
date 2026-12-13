import { useEffect, useMemo, useState } from 'react';
import { Download, Flame, Search, UtensilsCrossed, X } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { BackToTop } from '../components/BackToTop';
import { DietaryMark, PriceTag } from '../components/MenuShared';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { countItems, fetchMenu, imageKitSrc, type Menu, type MenuItem } from '../data/menu';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '../data/restaurant';

type DietFilter = 'all' | 'veg' | 'non-veg';

const DIET_FILTERS: { id: DietFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg' },
  { id: 'non-veg', label: 'Non-Veg' },
];

interface ItemWithCategory extends MenuItem {
  categoryName: string;
}

export function MenuPage() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [query, setQuery] = useState('');
  const [diet, setDiet] = useState<DietFilter>('all');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    const controller = new AbortController();
    document.title = 'Menu · Namaste Darbar';
    fetchMenu(controller.signal).then((data) => {
      if (!controller.signal.aborted) setMenu(data);
    });
    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => (menu ? menu.categories.filter((c) => c.items.some((i) => i.available)) : []),
    [menu],
  );

  const matches = (item: MenuItem) => {
    if (!item.available) return false;
    const q = query.trim().toLowerCase();
    if (q && !item.name.toLowerCase().includes(q)) return false;
    if (diet === 'veg' && item.dietary !== 'veg') return false;
    if (diet === 'non-veg' && item.dietary === 'veg') return false;
    return true;
  };

  const sections = useMemo(() => {
    if (!menu) return [];
    return menu.categories
      .filter((category) => activeCategory === 'all' || category.id === activeCategory)
      .map((category) => ({ ...category, items: category.items.filter(matches) }))
      .filter((category) => category.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, query, diet, activeCategory]);

  const chefPicks = useMemo<ItemWithCategory[]>(() => {
    if (!menu) return [];
    return menu.categories
      .flatMap((category) =>
        category.items
          .filter((item) => item.featured && item.available)
          .map((item) => ({ ...item, categoryName: category.name })),
      )
      .slice(0, 8);
  }, [menu]);

  const isFiltering = Boolean(query.trim()) || diet !== 'all' || activeCategory !== 'all';
  const totalShown = sections.reduce((sum, section) => sum + section.items.length, 0);

  function resetFilters() {
    setQuery('');
    setDiet('all');
    setActiveCategory('all');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161412] overflow-x-clip">
      <Navbar />

      <main className="flex-1 min-w-0 pt-16 md:pt-[74px]">
        {/* Compact editorial hero */}
        <section className="bg-[#161412] text-white relative overflow-hidden">
          <img
            src="/assets/menu-hero-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#161412]/75 via-[#161412]/25 to-[#161412]/50"
          />
          <div
            aria-hidden="true"
            className="absolute -top-28 right-0 w-72 h-72 rounded-full bg-[#C83226]/15 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 md:py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                <p className="text-[10px] sm:text-xs font-semibold tracking-[0.24em] uppercase text-[#D99B26]">
                  Namaste Darbar · Tarapur
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold mt-1.5 leading-none">
                  Our Menu
                </h1>
                <p className="mt-2.5 text-xs sm:text-sm text-white/75 tabular-nums">
                  {menu ? `${countItems(menu)} dishes` : 'Loading…'} · 25 sections · prices exactly
                  as printed
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/menu/Namaste-Darbar-Menu.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/15 rounded-xl transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Menu PDF
                </a>
                <a
                  href={buildWhatsAppUrl(WHATSAPP_MESSAGES.menuEnquiry)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold bg-[#25D366] hover:bg-[#1EBE5D] text-[#161412] rounded-xl transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  Ask us
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Compact sticky toolbar */}
        <div className="sticky top-16 md:top-[74px] z-30 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-black/[0.07]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 pb-2 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative w-full sm:flex-1 min-w-0">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a dish…"
                  aria-label="Search the menu"
                  className="w-full h-10 pl-10 pr-9 text-sm bg-white border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:outline-none placeholder:text-[#5C5650]/60"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Dietary filter"
                className="grid grid-cols-3 sm:inline-flex items-center bg-[#EAE6DF]/80 p-0.5 rounded-xl shrink-0 w-full sm:w-auto"
              >
                {DIET_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setDiet(filter.id)}
                    aria-pressed={diet === filter.id}
                    className={`min-h-[34px] px-2.5 sm:px-3 text-[11px] font-bold uppercase tracking-wide rounded-[10px] transition-colors cursor-pointer ${
                      diet === filter.id
                        ? filter.id === 'veg'
                          ? 'bg-[#157347] text-white'
                          : filter.id === 'non-veg'
                            ? 'bg-[#C83226] text-white'
                            : 'bg-white text-[#161412] shadow-sm'
                        : 'text-[#5C5650] hover:text-[#161412]'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category chips = filter (not just scroll target) */}
            {menu && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-2 pb-1 max-w-full">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`shrink-0 h-8 px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-[#161412] text-white'
                      : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
                  }`}
                >
                  All
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setActiveCategory(category.id)}
                    className={`shrink-0 h-8 px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      activeCategory === category.id
                        ? 'bg-[#161412] text-white'
                        : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 min-w-0 w-full">
          {!menu ? (
            <div className="flex items-center justify-center gap-2.5 py-24 text-sm text-[#5C5650]">
              <span className="w-4 h-4 rounded-full border-2 border-[#C83226] border-t-transparent animate-spin" />
              Menu load ho raha hai…
            </div>
          ) : (
            <>
              {/* Chef's picks - only on the unfiltered view */}
              {!isFiltering && chefPicks.length > 0 && (
                <section
                  aria-label="Chef's picks"
                  className="relative mb-8 md:mb-10 min-w-0 max-w-full overflow-x-hidden"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Flame className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                    <h2 className="font-serif text-lg sm:text-xl font-semibold">Chef&apos;s Picks</h2>
                    <span className="text-[11px] text-[#5C5650]">most-loved dishes</span>
                  </div>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 w-full max-w-full">
                    {chefPicks.map((item) => (
                      <div
                        key={item.id}
                        className="shrink-0 w-[210px] bg-white border border-black/[0.06] rounded-2xl p-3.5 shadow-[0_2px_8px_rgba(22,20,18,0.03)]"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#C83226]">
                          {item.categoryName}
                        </p>
                        <p className="mt-1 text-sm font-semibold leading-snug line-clamp-2 min-h-[2.5em]">
                          {item.name}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <DietaryMark dietary={item.dietary} withLabel={false} />
                          <PriceTag price={item.price} className="text-xs" />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Result meta */}
              <div className="flex items-center justify-between gap-3 pb-2 mb-1 border-b border-black/[0.06]">
                <p className="text-[11px] sm:text-xs text-[#5C5650] tabular-nums">
                  {totalShown} {totalShown === 1 ? 'dish' : 'dishes'}
                  {activeCategory !== 'all' && categories.find((c) => c.id === activeCategory)
                    ? ` in ${categories.find((c) => c.id === activeCategory)?.name}`
                    : ''}
                  {query.trim() ? ` matching “${query.trim()}”` : ''}
                </p>
                {isFiltering && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-semibold text-[#C83226] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {totalShown === 0 ? (
                <div className="text-center py-16">
                  <UtensilsCrossed className="w-7 h-7 mx-auto text-[#5C5650]/50" aria-hidden="true" />
                  <p className="mt-3 font-serif text-2xl font-semibold">Koi dish nahi mili</p>
                  <p className="mt-1 text-sm text-[#5C5650]">
                    Search ya filter change karke dobara try karein.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] rounded-xl cursor-pointer"
                  >
                    Show full menu
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 xl:gap-x-16">
                  {sections.map((section) => (
                    <section
                      key={section.id}
                      id={`cat-${section.id}`}
                      aria-labelledby={`cat-heading-${section.id}`}
                      className="pt-6 md:pt-8 break-inside-avoid min-w-0"
                    >
                      <div className="flex items-baseline justify-between gap-3 pb-2 border-b-2 border-[#161412]/[0.08] mb-1">
                        <h2
                          id={`cat-heading-${section.id}`}
                          className="font-serif text-xl sm:text-2xl font-semibold text-[#161412]"
                        >
                          {section.name}
                        </h2>
                        <span className="text-[10px] font-bold text-[#5C5650] bg-[#F4F2EE] rounded-full px-2 py-0.5 tabular-nums shrink-0">
                          {section.items.length}
                        </span>
                      </div>
                      <ul>
                        {section.items.map((item) => (
                          <li
                            key={item.id}
                            className="py-2.5 border-b border-black/[0.05] last:border-b-0 flex items-start gap-3"
                          >
                            {item.imageUrl && (
                              <img
                                src={imageKitSrc(item.imageUrl, 'w-140,h-140,fo-auto')}
                                alt={item.name}
                                loading="lazy"
                                className="w-11 h-11 rounded-xl object-cover shrink-0 bg-[#F4F2EE] border border-black/[0.06] mt-0.5"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2">
                                <span className="shrink-0 self-center">
                                  <DietaryMark dietary={item.dietary} withLabel={false} />
                                </span>
                                <span className="text-[14px] sm:text-[15px] font-medium text-[#161412] leading-snug">
                                  {item.name}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="flex-1 min-w-[12px] border-b border-dotted border-[#161412]/25 translate-y-[-3px]"
                                />
                                <PriceTag price={item.price} className="text-[13px] sm:text-sm shrink-0" />
                              </div>
                              {item.description && (
                                <p className="mt-1 pl-5 text-[11px] text-[#5C5650] leading-relaxed">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-2.5 text-xs text-[#5C5650]">
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="veg" withLabel={false} /> Pure veg
                </span>
                <span className="hidden sm:inline text-[#5C5650]/40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="egg" withLabel={false} /> Contains egg
                </span>
                <span className="hidden sm:inline text-[#5C5650]/40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="non-veg" withLabel={false} /> Non-veg
                </span>
              </div>
              {menu.note && (
                <p className="mt-3 max-w-3xl mx-auto text-center text-[11px] text-[#5C5650] leading-relaxed">
                  {menu.note}
                </p>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}
